# VigilantEye — The Trust Layer for the Synthetic Age

Real-time deepfake detection via multi-modal biological verification (rPPG + Audio + Lip-Sync).

## Architecture

```
/VigilantEye
├── backend/          FastAPI + WebSocket + MediaPipe + rPPG analysis
├── extension/        Plasmo Chrome extension (Google Meet HUD overlay)
└── web-dashboard/    Next.js 15 enterprise dashboard
```

## Quick Start

### 1. Backend (Python)

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Runs at `ws://localhost:8000/ws/analyze`

### 2. Chrome Extension

```bash
cd extension
npm install
npm run dev
```

Load `extension/build/chrome-mv3-dev/` in Chrome at `chrome://extensions` (Developer Mode → Load unpacked).

### 3. Dashboard

```bash
cd web-dashboard
npm install
npm run dev
```

Runs at `http://localhost:3000`

---

## Demo Mode

Press **Ctrl+Shift+D** anywhere (extension HUD or dashboard) to trigger:
- Trust Score drops from 96 → 18 over 3 seconds
- rPPG waveform flatlines — "No Pulse Detected"
- Audio channel → "Synthetic Artifacts Detected"
- Red Alert modal fires

---

## Trust Score Formula

```
Trust Score = (0.50 × Pulse) + (0.30 × Audio) + (0.20 × Lip-Sync)
Red Alert   = score < 40  OR  2+ channels independently fail
```

## Detection Channels

| Channel | Weight | Method |
|---------|--------|--------|
| Pulse (rPPG) | 50% | Green channel variance + Butterworth bandpass FFT |
| Audio | 30% | Spectral artifact detection (AASIST-L stub → full model post-hackathon) |
| Lip-Sync | 20% | Cross-correlation of mouth aperture vs audio energy |
