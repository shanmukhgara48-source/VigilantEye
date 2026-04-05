/**
 * VigilantEye Content Script — Google Meet Overlay
 * Injected into meet.google.com pages.
 * Captures video frames via Canvas API, sends to background, renders HUD.
 */

import type { PlasmoCSConfig } from "plasmo"
import { useEffect, useRef, useState } from "react"

export const config: PlasmoCSConfig = {
  matches: ["https://meet.google.com/*"],
  all_frames: false,
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface Scores {
  trust_score: number
  pulse_score: number
  audio_score: number
  lip_score: number
  bpm: number
  bpm_confidence: number
  red_alert: boolean
  channel_failures: number
  signal_samples: number
}

interface FrameResult {
  face_detected: boolean
  landmarks: { x: number; y: number }[]
  fps: number
  frame_count: number
}

// ─── Capture Engine ──────────────────────────────────────────────────────────

function startFrameCapture(
  onFrame: (b64: string) => void,
  targetFps = 12
): () => void {
  let running = true
  const interval = 1000 / targetFps

  async function captureLoop() {
    while (running) {
      const video = document.querySelector<HTMLVideoElement>(
        'video[data-is-muted="false"], video'
      )
      if (video && video.videoWidth > 0) {
        const canvas = document.createElement("canvas")
        canvas.width = Math.min(video.videoWidth, 320)  // downscale for perf
        canvas.height = Math.min(video.videoHeight, 240)
        const ctx = canvas.getContext("2d")!
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        // JPEG at 0.7 quality as per PRD
        const b64 = canvas.toDataURL("image/jpeg", 0.7).split(",")[1]
        onFrame(b64)
      }
      await new Promise((r) => setTimeout(r, interval))
    }
  }

  captureLoop()
  return () => { running = false }
}

// ─── EKG Waveform Data ───────────────────────────────────────────────────────

function generateEkgPoint(bpm: number, t: number): number {
  if (bpm < 40 || bpm > 220) return 0
  const freq = bpm / 60
  return Math.sin(2 * Math.PI * freq * t) * 0.6 +
         Math.sin(4 * Math.PI * freq * t) * 0.25 +
         Math.sin(6 * Math.PI * freq * t) * 0.1
}

// ─── HUD Components ──────────────────────────────────────────────────────────

function TrustScoreBadge({ score, redAlert }: { score: number; redAlert: boolean }) {
  const color = redAlert ? "#ef4444" : score > 70 ? "#22c55e" : score > 40 ? "#f59e0b" : "#ef4444"
  return (
    <div style={{
      background: `${color}22`,
      border: `2px solid ${color}`,
      borderRadius: 12,
      padding: "6px 14px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
    }}>
      <div style={{ fontSize: 11, color: "#94a3b8", letterSpacing: 1 }}>TRUST SCORE</div>
      <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1.1 }}>{Math.round(score)}</div>
    </div>
  )
}

function ChannelIndicator({ label, score, ok }: { label: string; score: number; ok: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11 }}>
      <span style={{ color: ok ? "#22c55e" : "#ef4444", fontSize: 14 }}>{ok ? "✓" : "✗"}</span>
      <span style={{ color: "#94a3b8", minWidth: 46 }}>{label}</span>
      <div style={{
        flex: 1, height: 4, background: "#1e293b", borderRadius: 2, overflow: "hidden",
      }}>
        <div style={{
          width: `${score}%`, height: "100%",
          background: ok ? "#22c55e" : "#ef4444",
          borderRadius: 2,
          transition: "width 0.5s ease",
        }} />
      </div>
      <span style={{ color: "#64748b", minWidth: 28 }}>{Math.round(score)}</span>
    </div>
  )
}

function EkgWaveform({ bpm, flatline }: { bpm: number; flatline: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const timeRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")!
    const W = canvas.width, H = canvas.height
    let raf: number

    function draw() {
      ctx.fillStyle = "#0f172a"
      ctx.fillRect(0, 0, W, H)

      if (flatline) {
        // Flatline animation
        ctx.strokeStyle = "#ef4444"
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(0, H / 2)
        ctx.lineTo(W, H / 2)
        ctx.stroke()
        // "No Pulse" text
        ctx.fillStyle = "#ef444488"
        ctx.font = "10px monospace"
        ctx.fillText("NO PULSE", W / 2 - 28, H / 2 - 6)
      } else {
        ctx.strokeStyle = "#22c55e"
        ctx.lineWidth = 1.5
        ctx.beginPath()
        const points = 80
        for (let i = 0; i < points; i++) {
          const t = (timeRef.current - (points - i) * 0.04)
          const y = H / 2 - generateEkgPoint(bpm || 72, t) * (H * 0.4)
          i === 0 ? ctx.moveTo((i / points) * W, y) : ctx.lineTo((i / points) * W, y)
        }
        ctx.stroke()
      }

      timeRef.current += 0.04
      raf = requestAnimationFrame(draw)
    }

    draw()
    return () => cancelAnimationFrame(raf)
  }, [bpm, flatline])

  return <canvas ref={canvasRef} width={200} height={48} style={{ borderRadius: 4 }} />
}

function RedAlertModal({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 2147483647,
      background: "#ef444422",
      display: "flex", alignItems: "center", justifyContent: "center",
      animation: "vigilant-pulse 1s ease-in-out infinite",
    }}>
      <div style={{
        background: "#0f172a",
        border: "2px solid #ef4444",
        borderRadius: 16,
        padding: "32px 40px",
        maxWidth: 420,
        textAlign: "center",
        boxShadow: "0 0 60px #ef444466",
      }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>🚨</div>
        <div style={{ fontSize: 22, fontWeight: 800, color: "#ef4444", marginBottom: 8 }}>
          DEEPFAKE DETECTED
        </div>
        <div style={{ color: "#94a3b8", fontSize: 14, marginBottom: 20 }}>
          Multi-modal consensus indicates synthetic media. Biological verification failed on 2+ channels.
        </div>
        <button
          onClick={onDismiss}
          style={{
            background: "#ef4444", color: "white", border: "none",
            borderRadius: 8, padding: "10px 24px", cursor: "pointer", fontWeight: 700,
          }}
        >
          Acknowledge
        </button>
      </div>
    </div>
  )
}

// ─── Main Overlay Component ───────────────────────────────────────────────────

export default function MeetOverlay() {
  const [scores, setScores] = useState<Scores | null>(null)
  const [frameResult, setFrameResult] = useState<FrameResult | null>(null)
  const [wsConnected, setWsConnected] = useState(false)
  const [alertDismissed, setAlertDismissed] = useState(false)
  const [demoMode, setDemoMode] = useState(false)
  const demoScoreRef = useRef(96)

  // Demo mode state
  const demoScores: Scores = {
    trust_score: demoScoreRef.current,
    pulse_score: demoScoreRef.current > 40 ? 90 : 0,
    audio_score: demoScoreRef.current > 40 ? 85 : 5,
    lip_score: demoScoreRef.current > 40 ? 88 : 15,
    bpm: demoScoreRef.current > 40 ? 72 : 0,
    bpm_confidence: demoScoreRef.current > 40 ? 0.88 : 0,
    red_alert: demoScoreRef.current < 40,
    channel_failures: demoScoreRef.current < 40 ? 2 : 0,
    signal_samples: 120,
  }

  // Demo mode: Ctrl+Shift+D
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && e.key === "D") {
        setDemoMode(true)
        setAlertDismissed(false)
        demoScoreRef.current = 96
        // Animate score drop 96 → 18 over 3 seconds
        const steps = 30
        let step = 0
        const timer = setInterval(() => {
          step++
          demoScoreRef.current = Math.max(18, 96 - (78 * step) / steps)
          if (step >= steps) clearInterval(timer)
        }, 100)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  // Register as active tab + receive backend messages
  useEffect(() => {
    chrome.runtime.sendMessage({ type: "set_active_tab" })

    const listener = (msg: any) => {
      if (msg.type === "ws_status") setWsConnected(msg.connected)
      if (msg.type === "backend_result") {
        const { payload } = msg
        if (payload.scores && Object.keys(payload.scores).length > 0) {
          setScores(payload.scores)
          if (payload.scores.red_alert) setAlertDismissed(false)
        }
        if (payload.frame_result) setFrameResult(payload.frame_result)
      }
    }

    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  // Start frame capture
  useEffect(() => {
    const stop = startFrameCapture((frame) => {
      chrome.runtime.sendMessage({ type: "send_frame", frame })
    }, 12)
    return stop
  }, [])

  const displayScores = demoMode ? demoScores : scores

  return (
    <>
      <style>{`
        @keyframes vigilant-pulse {
          0%, 100% { background: #ef444411; }
          50% { background: #ef444433; }
        }
        @keyframes vigilant-border-flash {
          0%, 100% { border-color: #ef4444; }
          50% { border-color: #ef444488; }
        }
      `}</style>

      {/* HUD Sidebar */}
      <div style={{
        position: "fixed",
        top: 16,
        right: 16,
        zIndex: 2147483646,
        width: 220,
        background: "rgba(15, 23, 42, 0.92)",
        backdropFilter: "blur(12px)",
        border: displayScores?.red_alert
          ? "1.5px solid #ef4444"
          : "1.5px solid rgba(100, 116, 139, 0.4)",
        borderRadius: 16,
        padding: 14,
        fontFamily: "'SF Mono', 'Fira Code', monospace",
        color: "white",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        animation: displayScores?.red_alert ? "vigilant-border-flash 1s ease-in-out infinite" : "none",
        boxShadow: displayScores?.red_alert
          ? "0 0 24px #ef444444"
          : "0 8px 32px rgba(0,0,0,0.5)",
      }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: wsConnected ? "#22c55e" : "#ef4444",
              boxShadow: wsConnected ? "0 0 6px #22c55e" : "0 0 6px #ef4444",
            }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: "#22d3ee", letterSpacing: 1 }}>
              VIGILANTEYE
            </span>
          </div>
          {demoMode && (
            <span style={{ fontSize: 9, color: "#f59e0b", background: "#f59e0b22", padding: "2px 6px", borderRadius: 4 }}>
              DEMO
            </span>
          )}
        </div>

        {/* Trust Score */}
        {displayScores ? (
          <TrustScoreBadge score={displayScores.trust_score} redAlert={displayScores.red_alert} />
        ) : (
          <div style={{ color: "#475569", fontSize: 12, textAlign: "center" }}>
            {frameResult?.face_detected === false ? "No face detected" : "Initializing..."}
          </div>
        )}

        {/* EKG Waveform */}
        <EkgWaveform
          bpm={displayScores?.bpm ?? 72}
          flatline={!!displayScores && (displayScores.bpm < 40 || displayScores.pulse_score < 20)}
        />

        {/* BPM display */}
        {displayScores && (
          <div style={{ fontSize: 11, color: "#64748b", textAlign: "center" }}>
            {displayScores.bpm > 40
              ? `♥ ${Math.round(displayScores.bpm)} BPM  ·  conf ${(displayScores.bpm_confidence * 100).toFixed(0)}%`
              : "♥ No Pulse Detected"}
          </div>
        )}

        {/* Channel indicators */}
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <ChannelIndicator
            label="Pulse"
            score={displayScores?.pulse_score ?? 0}
            ok={(displayScores?.pulse_score ?? 0) >= 40}
          />
          <ChannelIndicator
            label="Audio"
            score={displayScores?.audio_score ?? 0}
            ok={(displayScores?.audio_score ?? 0) >= 40}
          />
          <ChannelIndicator
            label="Sync"
            score={displayScores?.lip_score ?? 0}
            ok={(displayScores?.lip_score ?? 0) >= 40}
          />
        </div>

        {/* Status footer */}
        <div style={{ fontSize: 10, color: "#334155", textAlign: "center" }}>
          {frameResult ? `${frameResult.fps} FPS · ${displayScores?.signal_samples ?? 0} samples` : "No stream"}
        </div>
      </div>

      {/* Red Alert Modal */}
      {displayScores?.red_alert && !alertDismissed && (
        <RedAlertModal onDismiss={() => setAlertDismissed(true)} />
      )}
    </>
  )
}
