"use client"

import DashboardShell from "@/components/DashboardShell"
import { MOCK_TRENDS } from "@/lib/mock-data"
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts"

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: "#0f172a", border: "1px solid #1e293b",
      borderRadius: 12, padding: "20px 24px",
    }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8", marginBottom: 16 }}>{title}</div>
      {children}
    </div>
  )
}

const tooltipStyle = {
  contentStyle: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, fontSize: 12 },
  labelStyle: { color: "#64748b" },
}

export default function AnalyticsPage() {
  return (
    <DashboardShell>
      <div style={{ maxWidth: 1100 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9", margin: 0 }}>Analytics</h1>
          <p style={{ color: "#475569", fontSize: 14, marginTop: 4 }}>
            24-hour signal trends across all detection channels
          </p>
        </div>

        {/* Summary tiles */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
          {[
            { label: "Avg BPM Confidence", value: "83.2%", color: "#22d3ee" },
            { label: "Audio Spoofing Events", value: "14", color: "#f59e0b" },
            { label: "Lip Drift Detections", value: "9", color: "#ef4444" },
          ].map((s) => (
            <div key={s.label} style={{
              background: "#0f172a", border: "1px solid #1e293b",
              borderRadius: 12, padding: "18px 24px",
            }}>
              <div style={{ fontSize: 11, color: "#475569" }}>{s.label}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: s.color, marginTop: 4 }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Trust score over time */}
        <div style={{ marginBottom: 20 }}>
          <ChartCard title="Trust Score Trend (24h)">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={MOCK_TRENDS}>
                <defs>
                  <linearGradient id="trustGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#334155" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis domain={[0, 100]} stroke="#334155" tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="trust" stroke="#22d3ee" fill="url(#trustGrad)" strokeWidth={2} name="Trust Score" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Multi-channel comparison */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <ChartCard title="BPM Confidence vs Audio Spoofing Rate">
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={MOCK_TRENDS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#334155" tick={{ fontSize: 10, fill: "#475569" }} />
                <YAxis stroke="#334155" tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11, color: "#64748b" }} />
                <Line type="monotone" dataKey="bpm_confidence" stroke="#22c55e" dot={false} strokeWidth={2} name="BPM Confidence" />
                <Line type="monotone" dataKey="audio_spoofing" stroke="#f59e0b" dot={false} strokeWidth={2} name="Audio Spoofing %" />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Lip-Sync Drift Distribution">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={MOCK_TRENDS}>
                <defs>
                  <linearGradient id="driftGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#334155" tick={{ fontSize: 10, fill: "#475569" }} />
                <YAxis stroke="#334155" tick={{ fontSize: 10, fill: "#475569" }} />
                <Tooltip {...tooltipStyle} />
                <Area type="monotone" dataKey="lip_drift" stroke="#ef4444" fill="url(#driftGrad)" strokeWidth={2} name="Lip Drift ms" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </DashboardShell>
  )
}
