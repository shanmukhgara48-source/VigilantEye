"use client"

import DashboardShell from "@/components/DashboardShell"
import { MOCK_API_KEYS } from "@/lib/mock-data"
import { useState } from "react"

export default function ApiAccessPage() {
  const [copied, setCopied] = useState<string | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [newKeyName, setNewKeyName] = useState("")
  const [keys, setKeys] = useState(MOCK_API_KEYS)

  function copyKey(key: string) {
    navigator.clipboard.writeText(key)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  function createKey() {
    if (!newKeyName.trim()) return
    const newKey = {
      id: `key-${Date.now()}`,
      name: newKeyName,
      key: `ve_live_sk_${"•".repeat(16)}${Math.random().toString(36).slice(2, 6)}`,
      created: new Date().toISOString().split("T")[0],
      lastUsed: "Never",
    }
    setKeys([...keys, newKey])
    setNewKeyName("")
    setShowNew(false)
  }

  return (
    <DashboardShell>
      <div style={{ maxWidth: 800 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#f1f5f9", margin: 0 }}>API Access</h1>
          <p style={{ color: "#475569", fontSize: 14, marginTop: 4 }}>
            Manage API keys for CRM and SIEM integrations
          </p>
        </div>

        {/* API reference */}
        <div style={{
          background: "#0f172a", border: "1px solid #1e293b",
          borderRadius: 12, padding: 24, marginBottom: 24,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8", marginBottom: 16 }}>
            Quick Reference
          </div>
          <div style={{ fontFamily: "monospace", fontSize: 12, background: "#020617", borderRadius: 8, padding: 16 }}>
            <div style={{ color: "#64748b", marginBottom: 8 }}># Analyze a session via REST API</div>
            <div style={{ color: "#22d3ee" }}>POST <span style={{ color: "#e2e8f0" }}>https://api.vigilanteye.io/v1/analyze</span></div>
            <div style={{ color: "#f59e0b", marginTop: 8 }}>Authorization: <span style={{ color: "#e2e8f0" }}>Bearer ve_live_sk_...</span></div>
            <div style={{ color: "#f59e0b" }}>Content-Type: <span style={{ color: "#e2e8f0" }}>application/json</span></div>
            <div style={{ marginTop: 12, color: "#94a3b8" }}>{`{`}</div>
            <div style={{ color: "#22c55e", marginLeft: 16 }}>"session_id": <span style={{ color: "#e2e8f0" }}>"mtg-abc123"</span>,</div>
            <div style={{ color: "#22c55e", marginLeft: 16 }}>"frame": <span style={{ color: "#e2e8f0" }}>"&lt;base64-jpeg&gt;"</span></div>
            <div style={{ color: "#94a3b8" }}>{`}`}</div>
          </div>
        </div>

        {/* Keys table */}
        <div style={{
          background: "#0f172a", border: "1px solid #1e293b",
          borderRadius: 12, overflow: "hidden", marginBottom: 16,
        }}>
          <div style={{
            padding: "16px 24px", borderBottom: "1px solid #1e293b",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#94a3b8" }}>API Keys</div>
            <button
              onClick={() => setShowNew(!showNew)}
              style={{
                background: "#22d3ee22", border: "1px solid #22d3ee44",
                color: "#22d3ee", borderRadius: 8, padding: "6px 14px",
                cursor: "pointer", fontSize: 13, fontWeight: 600,
              }}
            >
              + New Key
            </button>
          </div>

          {showNew && (
            <div style={{
              padding: "16px 24px", borderBottom: "1px solid #1e293b",
              display: "flex", gap: 10, alignItems: "center",
              background: "#22d3ee08",
            }}>
              <input
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key name (e.g. Production SIEM)"
                onKeyDown={(e) => e.key === "Enter" && createKey()}
                style={{
                  flex: 1, background: "#0f172a", border: "1px solid #1e293b",
                  borderRadius: 8, padding: "8px 12px", color: "#e2e8f0",
                  fontSize: 13, outline: "none",
                }}
              />
              <button
                onClick={createKey}
                style={{
                  background: "#22d3ee", color: "#0f172a", border: "none",
                  borderRadius: 8, padding: "8px 16px", cursor: "pointer",
                  fontWeight: 700, fontSize: 13,
                }}
              >
                Create
              </button>
              <button
                onClick={() => setShowNew(false)}
                style={{
                  background: "none", border: "1px solid #1e293b", color: "#64748b",
                  borderRadius: 8, padding: "8px 12px", cursor: "pointer", fontSize: 13,
                }}
              >
                Cancel
              </button>
            </div>
          )}

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #1e293b" }}>
                {["Name", "Key", "Created", "Last Used", ""].map((h) => (
                  <th key={h} style={{ padding: "10px 24px", textAlign: "left", color: "#475569", fontWeight: 600, fontSize: 11 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id} style={{ borderBottom: "1px solid #0f2040" }}>
                  <td style={{ padding: "14px 24px", color: "#e2e8f0", fontWeight: 500 }}>{k.name}</td>
                  <td style={{ padding: "14px 24px", fontFamily: "monospace", color: "#64748b", fontSize: 12 }}>
                    {k.key}
                  </td>
                  <td style={{ padding: "14px 24px", color: "#475569" }}>{k.created}</td>
                  <td style={{ padding: "14px 24px", color: "#475569" }}>{k.lastUsed}</td>
                  <td style={{ padding: "14px 24px" }}>
                    <button
                      onClick={() => copyKey(k.key)}
                      style={{
                        background: copied === k.key ? "#22c55e22" : "#1e293b",
                        border: `1px solid ${copied === k.key ? "#22c55e44" : "#334155"}`,
                        color: copied === k.key ? "#22c55e" : "#64748b",
                        borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 11,
                      }}
                    >
                      {copied === k.key ? "Copied!" : "Copy"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ fontSize: 12, color: "#334155" }}>
          API keys rotate every 30 days. Use HMAC-signed payloads in production.
        </div>
      </div>
    </DashboardShell>
  )
}
