"use client"

import DashboardShell from "@/components/DashboardShell"
import { MOCK_ALERTS, type Alert } from "@/lib/mock-data"
import { useState } from "react"

function SeverityBadge({ severity }: { severity: Alert["severity"] }) {
  const colors = {
    critical: { bg: "#ef444415", border: "#ef444444", text: "#ef4444" },
    high: { bg: "#f59e0b15", border: "#f59e0b44", text: "#f59e0b" },
    medium: { bg: "#22c55e15", border: "#22c55e44", text: "#22c55e" },
  }
  const c = colors[severity]
  return (
    <span style={{
      background: c.bg, border: `1px solid ${c.border}`, color: c.text,
      borderRadius: 6, padding: "2px 8px", fontSize: 11, fontWeight: 600,
      textTransform: "uppercase",
    }}>
      {severity}
    </span>
  )
}

function ChannelBar({ score, label }: { score: number; label: string }) {
  const color = score >= 60 ? "#22c55e" : score >= 40 ? "#f59e0b" : "#ef4444"
  return (
    <div style={{ marginBottom: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#64748b", marginBottom: 2 }}>
        <span>{label}</span><span style={{ color }}>{Math.round(score)}</span>
      </div>
      <div style={{ height: 4, background: "#1e293b", borderRadius: 2 }}>
        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: 2, transition: "width 0.4s" }} />
      </div>
    </div>
  )
}

export default function LogsPage() {
  const [selected, setSelected] = useState<Alert | null>(null)
  const [filter, setFilter] = useState<"all" | "critical" | "high">("all")

  const filtered = MOCK_ALERTS.filter((a) => filter === "all" || a.severity === filter)

  return (
    <DashboardShell>
      <div style={{ maxWidth: 1100 }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9", margin: 0 }}>Security Logs</h1>
          <p style={{ color: "#475569", fontSize: 14, marginTop: 4 }}>
            Red Alert history with per-channel failure analysis
          </p>
        </div>

        {/* Filter bar */}
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["all", "critical", "high"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                background: filter === f ? "#22d3ee22" : "#0f172a",
                border: `1px solid ${filter === f ? "#22d3ee55" : "#1e293b"}`,
                color: filter === f ? "#22d3ee" : "#64748b",
                borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 13,
              }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f !== "all" && (
                <span style={{ marginLeft: 6, fontSize: 11, opacity: 0.7 }}>
                  ({MOCK_ALERTS.filter((a) => a.severity === f).length})
                </span>
              )}
            </button>
          ))}
          <button
            style={{
              marginLeft: "auto", background: "#0f172a", border: "1px solid #1e293b",
              color: "#64748b", borderRadius: 8, padding: "6px 14px", cursor: "pointer", fontSize: 13,
            }}
            onClick={() => {
              const csv = [
                "id,timestamp,sessionId,trustScore,severity,city,failedChannels",
                ...MOCK_ALERTS.map((a) =>
                  `${a.id},${a.timestamp},${a.sessionId},${a.trustScore},${a.severity},${a.location.city},"${a.failedChannels.join("; ")}"`
                ),
              ].join("\n")
              const blob = new Blob([csv], { type: "text/csv" })
              const url = URL.createObjectURL(blob)
              const link = document.createElement("a")
              link.href = url
              link.download = "vigilanteye-alerts.csv"
              link.click()
            }}
          >
            ↓ Export CSV
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 340px" : "1fr", gap: 16 }}>
          {/* Table */}
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 12, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #1e293b" }}>
                  {["Time", "Session", "Trust Score", "Location", "Failed Channels", "Severity", ""].map((h) => (
                    <th key={h} style={{ padding: "12px 16px", textAlign: "left", color: "#475569", fontWeight: 600, fontSize: 11 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((alert) => (
                  <tr
                    key={alert.id}
                    style={{
                      borderBottom: "1px solid #1e293b",
                      cursor: "pointer",
                      background: selected?.id === alert.id ? "#22d3ee08" : "transparent",
                    }}
                    onClick={() => setSelected(selected?.id === alert.id ? null : alert)}
                  >
                    <td style={{ padding: "12px 16px", color: "#64748b" }}>
                      {new Date(alert.timestamp).toLocaleString()}
                    </td>
                    <td style={{ padding: "12px 16px", color: "#94a3b8", fontFamily: "monospace" }}>
                      {alert.sessionId}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{
                        color: alert.trustScore < 20 ? "#ef4444" : "#f59e0b",
                        fontWeight: 700, fontSize: 16,
                      }}>{alert.trustScore}</span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "#94a3b8" }}>
                      {alert.location.city}, {alert.location.country}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {alert.failedChannels.map((ch) => (
                          <span key={ch} style={{
                            background: "#ef444415", border: "1px solid #ef444433",
                            color: "#ef4444", borderRadius: 4, padding: "1px 6px", fontSize: 11,
                          }}>{ch}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <SeverityBadge severity={alert.severity} />
                    </td>
                    <td style={{ padding: "12px 16px", color: "#22d3ee", fontSize: 11 }}>
                      {selected?.id === alert.id ? "▲" : "▼"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Detail panel */}
          {selected && (
            <div style={{
              background: "#0f172a", border: "1px solid #1e293b",
              borderRadius: 12, padding: 20, alignSelf: "start",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>Alert Detail</div>
                <button
                  onClick={() => setSelected(null)}
                  style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 16 }}
                >×</button>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "#475569", marginBottom: 4 }}>TRUST SCORE</div>
                <div style={{ fontSize: 40, fontWeight: 900, color: "#ef4444" }}>{selected.trustScore}</div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 11, color: "#475569", marginBottom: 8 }}>CHANNEL ANALYSIS</div>
                <ChannelBar score={selected.channels.pulse} label="Pulse (rPPG)" />
                <ChannelBar score={selected.channels.audio} label="Audio Authenticity" />
                <ChannelBar score={selected.channels.sync} label="Lip-Sync Integrity" />
              </div>

              <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.8 }}>
                <div><span style={{ color: "#64748b" }}>Session:</span> <span style={{ color: "#94a3b8", fontFamily: "monospace" }}>{selected.sessionId}</span></div>
                <div><span style={{ color: "#64748b" }}>Participant:</span> <span style={{ color: "#94a3b8", fontFamily: "monospace", fontSize: 10 }}>{selected.participantHash}</span></div>
                <div><span style={{ color: "#64748b" }}>Location:</span> <span style={{ color: "#94a3b8" }}>{selected.location.city}, {selected.location.country}</span></div>
                <div><span style={{ color: "#64748b" }}>Time:</span> <span style={{ color: "#94a3b8" }}>{new Date(selected.timestamp).toLocaleString()}</span></div>
              </div>

              {/* Simulated anomaly frame */}
              <div style={{
                marginTop: 16, background: "#1e293b", borderRadius: 8,
                height: 120, display: "flex", alignItems: "center", justifyContent: "center",
                border: "1px solid #ef444433",
              }}>
                <div style={{ textAlign: "center", color: "#475569", fontSize: 12 }}>
                  <div style={{ fontSize: 24, marginBottom: 4 }}>🖼</div>
                  Anomaly frame screenshot<br />
                  <span style={{ fontSize: 10 }}>(stored in audit log)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  )
}
