"use client"

import DashboardShell from "@/components/DashboardShell"
import { MOCK_ALERTS, MAP_INCIDENTS } from "@/lib/mock-data"
import { useState, useEffect, useRef } from "react"

function StatCard({
  label, value, sub, accent = "#22d3ee", danger = false,
}: {
  label: string; value: string | number; sub: string; accent?: string; danger?: boolean
}) {
  return (
    <div style={{
      background: "#0f172a",
      border: `1px solid ${danger ? "#ef444433" : "#1e293b"}`,
      borderRadius: 12,
      padding: "20px 24px",
      boxShadow: danger ? "0 0 20px #ef444411" : "none",
    }}>
      <div style={{ fontSize: 12, color: "#475569", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 800, color: danger ? "#ef4444" : accent }}>{value}</div>
      <div style={{ fontSize: 12, color: "#334155", marginTop: 4 }}>{sub}</div>
    </div>
  )
}

function LiveFeedRow({ alert }: { alert: typeof MOCK_ALERTS[0] }) {
  const sev = alert.severity === "critical" ? "#ef4444" : "#f59e0b"
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "10px 16px",
      borderBottom: "1px solid #1e293b",
      fontSize: 13,
      animation: "slide-in 0.3s ease",
    }}>
      <div style={{
        width: 8, height: 8, borderRadius: "50%",
        background: sev, boxShadow: `0 0 6px ${sev}`,
        flexShrink: 0,
      }} />
      <div style={{ flex: 1 }}>
        <span style={{ color: "#e2e8f0" }}>{alert.location.city}</span>
        <span style={{ color: "#475569", marginLeft: 8 }}>· {alert.sessionId}</span>
      </div>
      <div style={{ color: sev, fontWeight: 700 }}>{alert.trustScore}</div>
      <div style={{ color: "#475569", fontSize: 11 }}>
        {new Date(alert.timestamp).toLocaleTimeString()}
      </div>
    </div>
  )
}

// Simplified SVG world map dot overlay
function ThreatMap() {
  return (
    <div style={{
      position: "relative",
      background: "#0f172a",
      borderRadius: 12,
      border: "1px solid #1e293b",
      overflow: "hidden",
      height: 280,
    }}>
      <div style={{ padding: "16px 20px 8px", borderBottom: "1px solid #1e293b" }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8" }}>
          Global Threat Map — Live Incidents
        </div>
      </div>
      <svg
        viewBox="0 0 800 400"
        style={{ width: "100%", height: 232 }}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Simple world grid background */}
        <rect width="800" height="400" fill="#0a1628" />
        {Array.from({ length: 16 }, (_, i) => (
          <line key={`v${i}`} x1={i * 53} y1="0" x2={i * 53} y2="400" stroke="#1e293b" strokeWidth="0.5" />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 53} x2="800" y2={i * 53} stroke="#1e293b" strokeWidth="0.5" />
        ))}

        {/* Continent outlines (simplified rects) */}
        <rect x="60" y="80" width="160" height="200" rx="20" fill="#1e293b" opacity="0.6" />  {/* Americas */}
        <rect x="280" y="60" width="200" height="160" rx="20" fill="#1e293b" opacity="0.6" /> {/* Europe/Africa */}
        <rect x="480" y="50" width="260" height="200" rx="20" fill="#1e293b" opacity="0.6" /> {/* Asia/Oceania */}

        {/* Incident markers */}
        {MAP_INCIDENTS.map((inc, i) => {
          // Convert lat/lng to SVG coords (rough Mercator)
          const x = ((inc.lng + 180) / 360) * 800
          const y = ((90 - inc.lat) / 180) * 400
          const r = inc.weight * 5
          const color = inc.weight >= 3 ? "#ef4444" : "#f59e0b"
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={r * 2} fill={color} opacity="0.15" />
              <circle cx={x} cy={y} r={r} fill={color} opacity="0.8" />
              <circle cx={x} cy={y} r={r * 0.4} fill="white" opacity="0.9" />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function OverviewPage() {
  const criticals = MOCK_ALERTS.filter((a) => a.severity === "critical").length
  const [liveAlerts, setLiveAlerts] = useState(MOCK_ALERTS.slice(0, 5))
  const [demoActive, setDemoActive] = useState(false)
  const [demoScore, setDemoScore] = useState(96)

  // Demo mode: Ctrl+Shift+D
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && e.key === "D") {
        setDemoActive(true)
        setDemoScore(96)
        let score = 96
        const timer = setInterval(() => {
          score = Math.max(18, score - 2.6)
          setDemoScore(Math.round(score))
          if (score <= 18) clearInterval(timer)
        }, 100)
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [])

  return (
    <DashboardShell>
      {/* Demo overlay */}
      {demoActive && demoScore < 40 && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 9999,
          background: "rgba(239,68,68,0.15)",
          display: "flex", alignItems: "center", justifyContent: "center",
          backdropFilter: "blur(2px)",
        }}>
          <div style={{
            background: "#0f172a", border: "2px solid #ef4444",
            borderRadius: 16, padding: "40px 56px", textAlign: "center",
            boxShadow: "0 0 80px #ef444455",
          }}>
            <div style={{ fontSize: 56, marginBottom: 12 }}>🚨</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: "#ef4444", marginBottom: 8 }}>
              RED ALERT
            </div>
            <div style={{ fontSize: 16, color: "#94a3b8", marginBottom: 8 }}>
              Trust Score: <span style={{ color: "#ef4444", fontWeight: 800 }}>{demoScore}</span>
            </div>
            <div style={{ fontSize: 14, color: "#64748b", marginBottom: 24 }}>
              Synthetic media detected — Pulse + Audio channels failed
            </div>
            <button
              onClick={() => setDemoActive(false)}
              style={{
                background: "#ef4444", color: "white", border: "none",
                borderRadius: 8, padding: "12px 28px", cursor: "pointer",
                fontWeight: 700, fontSize: 15,
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div style={{ maxWidth: 1200 }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#f1f5f9", margin: 0 }}>
            Security Overview
          </h1>
          <p style={{ color: "#475569", fontSize: 14, marginTop: 4 }}>
            Real-time deepfake detection · Multi-modal consensus model
            <span style={{ marginLeft: 12, color: "#22c55e", fontSize: 12 }}>● Live</span>
          </p>
        </div>

        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          <StatCard label="Red Alerts (24h)" value={MOCK_ALERTS.length} sub="+2 from yesterday" danger />
          <StatCard label="Critical Incidents" value={criticals} sub="Across 5 regions" danger />
          <StatCard label="Sessions Monitored" value="1,247" sub="Today" accent="#22d3ee" />
          <StatCard label="Avg Trust Score" value="81.4" sub="Across all sessions" accent="#22c55e" />
        </div>

        {/* Map + Live Feed */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16, marginBottom: 24 }}>
          <ThreatMap />

          {/* Live alert feed */}
          <div style={{
            background: "#0f172a", border: "1px solid #1e293b",
            borderRadius: 12, overflow: "hidden",
          }}>
            <div style={{
              padding: "16px 20px 12px",
              borderBottom: "1px solid #1e293b",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8" }}>
                Live Alert Feed
              </div>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ef4444", animation: "pulse-ring 1.5s infinite" }} />
            </div>
            {liveAlerts.map((alert) => (
              <LiveFeedRow key={alert.id} alert={alert} />
            ))}
          </div>
        </div>

        {/* Demo mode hint */}
        <div style={{
          background: "#0f172a", border: "1px solid #1e293b",
          borderRadius: 8, padding: "12px 20px",
          display: "flex", alignItems: "center", gap: 10,
          fontSize: 13, color: "#475569",
        }}>
          <span style={{ color: "#f59e0b" }}>⚡</span>
          Press <kbd style={{
            background: "#1e293b", borderRadius: 4, padding: "2px 6px",
            fontSize: 11, color: "#94a3b8", fontFamily: "monospace",
          }}>Ctrl+Shift+D</kbd> anywhere to trigger Red Alert demo mode.
        </div>
      </div>
    </DashboardShell>
  )
}
