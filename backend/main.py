"""
VigilantEye FastAPI Backend
Handles WebSocket frame streaming, rPPG pulse detection, audio analysis, and lip-sync drift.
"""

import asyncio
import base64
import json
import logging
import time
from collections import deque
from typing import Optional

import cv2
import mediapipe as mp
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from scipy.fft import fft, fftfreq
from scipy.signal import butter, filtfilt

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="VigilantEye Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MediaPipe face mesh
mp_face_mesh = mp.solutions.face_mesh

# rPPG forehead + cheek landmark indices
FOREHEAD_LANDMARKS = [10, 151, 9, 107, 336]
CHEEK_LEFT_LANDMARKS = [116, 123, 147, 213, 192]
CHEEK_RIGHT_LANDMARKS = [345, 352, 376, 433, 416]

# Signal buffer: 10-second rolling window at ~12 FPS = ~120 samples
SIGNAL_BUFFER_SIZE = 120
FPS_ESTIMATE = 12


def butter_bandpass(lowcut: float, highcut: float, fs: float, order: int = 4):
    nyq = 0.5 * fs
    low = lowcut / nyq
    high = highcut / nyq
    b, a = butter(order, [low, high], btype="band")
    return b, a


def bandpass_filter(signal: np.ndarray, lowcut: float, highcut: float, fs: float) -> np.ndarray:
    b, a = butter_bandpass(lowcut, highcut, fs)
    return filtfilt(b, a, signal)


def extract_bpm_from_signal(green_signal: np.ndarray, fps: float) -> tuple[float, float]:
    """Returns (bpm, confidence) from green channel signal."""
    if len(green_signal) < 30:
        return 0.0, 0.0

    # Detrend and normalize
    signal = green_signal - np.mean(green_signal)
    std = np.std(signal)
    if std < 1e-6:
        return 0.0, 0.0  # Zero variance — likely rendered/looped video
    signal = signal / std

    # Bandpass 0.75–3.5 Hz (45–210 BPM)
    try:
        filtered = bandpass_filter(signal, 0.75, 3.5, fps)
    except Exception:
        return 0.0, 0.0

    # FFT
    n = len(filtered)
    freqs = fftfreq(n, d=1.0 / fps)
    magnitudes = np.abs(fft(filtered))

    # Only positive freqs in pulse range
    valid = (freqs >= 0.75) & (freqs <= 3.5)
    if not np.any(valid):
        return 0.0, 0.0

    peak_idx = np.argmax(magnitudes[valid])
    peak_freq = freqs[valid][peak_idx]
    bpm = peak_freq * 60.0

    # Confidence: ratio of peak power to total power in band
    peak_power = magnitudes[valid][peak_idx] ** 2
    total_power = np.sum(magnitudes[valid] ** 2)
    confidence = float(peak_power / total_power) if total_power > 0 else 0.0

    return float(bpm), min(confidence, 1.0)


def score_from_bpm(bpm: float, confidence: float) -> float:
    """Returns 0-100 pulse channel score."""
    if bpm == 0.0 or confidence < 0.6:
        return 0.0
    if bpm < 40 or bpm > 220:
        return 0.0
    # Normal BPM 55–100 scores highest
    bpm_score = 100.0 - abs(bpm - 72) * 0.5
    bpm_score = max(0.0, min(100.0, bpm_score))
    return bpm_score * confidence


def analyze_audio_chunk(audio_data: Optional[list]) -> tuple[float, bool]:
    """
    Stub audio analysis — returns (authenticity_score 0-100, is_synthetic).
    Real implementation uses AASIST-L model.
    For hackathon: heuristic on energy variance.
    """
    if not audio_data:
        return 50.0, False
    arr = np.array(audio_data, dtype=np.float32)
    variance = float(np.var(arr))
    # Very low variance → suspicious (silence or perfect loop)
    if variance < 1e-8:
        return 10.0, True
    score = min(100.0, 50.0 + variance * 1000)
    return score, score < 40.0


def analyze_lip_sync(mouth_aperture_history: list, audio_energy_history: list) -> tuple[float, bool]:
    """
    Returns (sync_score 0-100, drift_detected).
    Computes cross-correlation between mouth openness and audio energy.
    """
    if len(mouth_aperture_history) < 10 or len(audio_energy_history) < 10:
        return 75.0, False

    mouth = np.array(mouth_aperture_history[-30:], dtype=np.float32)
    audio = np.array(audio_energy_history[-30:], dtype=np.float32)

    # Normalize
    for arr in [mouth, audio]:
        std = np.std(arr)
        if std > 1e-6:
            arr -= np.mean(arr)
            arr /= std

    # Cross-correlation peak
    min_len = min(len(mouth), len(audio))
    corr = np.correlate(mouth[:min_len], audio[:min_len], mode="full")
    max_lag = np.argmax(np.abs(corr)) - (min_len - 1)

    # Drift > 3 frames at 12 FPS ≈ 250ms → suspicious
    drift_detected = abs(max_lag) > 3
    sync_score = max(0.0, 100.0 - abs(max_lag) * 15)
    return sync_score, drift_detected


def compute_trust_score(pulse_score: float, audio_score: float, lip_score: float) -> dict:
    """
    Trust Score = 0.50 * Pulse + 0.30 * Audio + 0.20 * Lip-Sync
    Red Alert when score < 40 OR 2+ channels fail.
    """
    trust = 0.50 * pulse_score + 0.30 * audio_score + 0.20 * lip_score

    channel_failures = sum([
        pulse_score < 40,
        audio_score < 40,
        lip_score < 40,
    ])

    red_alert = trust < 40 or channel_failures >= 2

    return {
        "trust_score": round(trust, 1),
        "pulse_score": round(pulse_score, 1),
        "audio_score": round(audio_score, 1),
        "lip_score": round(lip_score, 1),
        "red_alert": red_alert,
        "channel_failures": channel_failures,
    }


class AnalysisSession:
    """Per-connection state for one video call participant."""

    def __init__(self):
        self.green_signal: deque = deque(maxlen=SIGNAL_BUFFER_SIZE)
        self.mouth_aperture: deque = deque(maxlen=60)
        self.audio_energy: deque = deque(maxlen=60)
        self.frame_count: int = 0
        self.last_frame_time: float = time.time()
        self.fps: float = FPS_ESTIMATE
        self.face_mesh = mp_face_mesh.FaceMesh(
            static_image_mode=False,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )

    def process_frame(self, frame_b64: str) -> dict:
        """Decode frame, run face mesh, extract rPPG signal."""
        # Decode JPEG
        img_bytes = base64.b64decode(frame_b64)
        img_array = np.frombuffer(img_bytes, dtype=np.uint8)
        frame = cv2.imdecode(img_array, cv2.IMREAD_COLOR)

        if frame is None:
            return {"error": "invalid_frame"}

        h, w = frame.shape[:2]
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(rgb)

        # Update FPS estimate
        now = time.time()
        dt = now - self.last_frame_time
        if dt > 0:
            self.fps = 0.8 * self.fps + 0.2 * (1.0 / dt)
        self.last_frame_time = now
        self.frame_count += 1

        face_detected = False
        landmarks_out = []
        mouth_aperture = 0.0

        if results.multi_face_landmarks:
            face_detected = True
            lm = results.multi_face_landmarks[0].landmark

            # Extract forehead ROI green channel mean
            green_values = []
            for idx in FOREHEAD_LANDMARKS + CHEEK_LEFT_LANDMARKS + CHEEK_RIGHT_LANDMARKS:
                x = int(lm[idx].x * w)
                y = int(lm[idx].y * h)
                x = max(0, min(w - 1, x))
                y = max(0, min(h - 1, y))
                # Sample 5x5 patch
                patch = frame[max(0, y-2):y+3, max(0, x-2):x+3, 1]  # Green channel
                if patch.size > 0:
                    green_values.append(float(np.mean(patch)))

            if green_values:
                self.green_signal.append(np.mean(green_values))

            # Mouth aperture: distance between landmarks 13 (upper lip) and 14 (lower lip)
            upper = lm[13]
            lower = lm[14]
            mouth_aperture = abs(upper.y - lower.y) * h
            self.mouth_aperture.append(mouth_aperture)

            # Landmarks for HUD (sparse subset: face oval)
            oval_ids = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288,
                        397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
                        172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
            for lid in oval_ids:
                landmarks_out.append({
                    "x": lm[lid].x,
                    "y": lm[lid].y,
                })

        return {
            "face_detected": face_detected,
            "landmarks": landmarks_out,
            "mouth_aperture": mouth_aperture,
            "frame_count": self.frame_count,
            "fps": round(self.fps, 1),
        }

    def compute_scores(self, audio_data: Optional[list] = None) -> dict:
        """Run all analysis channels and return trust score."""
        # rPPG pulse
        if len(self.green_signal) >= 30:
            bpm, confidence = extract_bpm_from_signal(np.array(self.green_signal), self.fps)
            pulse_score = score_from_bpm(bpm, confidence)
        else:
            bpm, confidence = 0.0, 0.0
            pulse_score = 50.0  # Not enough data yet

        # Audio analysis
        audio_score, _ = analyze_audio_chunk(audio_data)

        # Lip sync
        self.audio_energy.append(float(np.mean(np.abs(audio_data))) if audio_data else 0.0)
        lip_score, _ = analyze_lip_sync(
            list(self.mouth_aperture),
            list(self.audio_energy),
        )

        result = compute_trust_score(pulse_score, audio_score, lip_score)
        result["bpm"] = round(bpm, 1)
        result["bpm_confidence"] = round(confidence, 3)
        result["signal_samples"] = len(self.green_signal)
        return result

    def close(self):
        self.face_mesh.close()


@app.get("/")
async def root():
    return {"status": "ok", "service": "VigilantEye Backend", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "healthy", "timestamp": time.time()}


@app.websocket("/ws/analyze")
async def websocket_analyze(websocket: WebSocket):
    """
    Main analysis WebSocket endpoint.
    Client sends JSON: { "type": "frame", "data": "<base64 jpeg>", "audio": [...] }
    Server responds JSON: { trust_score, bpm, red_alert, landmarks, ... }
    """
    await websocket.accept()
    session = AnalysisSession()
    logger.info("New analysis session started")

    try:
        # Handshake
        await websocket.send_json({
            "type": "connected",
            "message": "VigilantEye analysis session ready",
            "timestamp": time.time(),
        })

        async for raw in websocket.iter_text():
            t_start = time.perf_counter()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "message": "invalid json"})
                continue

            msg_type = msg.get("type", "frame")

            if msg_type == "hello":
                await websocket.send_json({
                    "type": "hello_ack",
                    "timestamp": time.time(),
                    "server": "VigilantEye v1.0",
                })
                continue

            if msg_type == "frame":
                frame_b64 = msg.get("data", "")
                audio_data = msg.get("audio")  # Optional float array

                # Process video frame
                frame_result = session.process_frame(frame_b64)

                # Compute trust scores every 2 seconds or on demand
                scores = {}
                if session.frame_count % max(1, int(session.fps * 2)) == 0 or msg.get("force_score"):
                    scores = session.compute_scores(audio_data)

                latency_ms = (time.perf_counter() - t_start) * 1000

                await websocket.send_json({
                    "type": "result",
                    "frame_result": frame_result,
                    "scores": scores,
                    "latency_ms": round(latency_ms, 1),
                    "timestamp": time.time(),
                })

            elif msg_type == "audio":
                audio_data = msg.get("data", [])
                session.audio_energy.append(float(np.mean(np.abs(audio_data))) if audio_data else 0.0)
                scores = session.compute_scores(audio_data)
                await websocket.send_json({
                    "type": "audio_result",
                    "scores": scores,
                    "timestamp": time.time(),
                })

    except WebSocketDisconnect:
        logger.info("Client disconnected")
    except Exception as e:
        logger.error(f"Session error: {e}")
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except Exception:
            pass
    finally:
        session.close()
        logger.info("Session cleaned up")
