"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"

const NAV = [
  { href: "/", label: "Overview", icon: "⬡" },
  { href: "/logs", label: "Security Logs", icon: "🛡" },
  { href: "/analytics", label: "Analytics", icon: "📊" },
  { href: "/api-access", label: "API Access", icon: "🔑" },
]

export default function Sidebar() {
  const path = usePathname()

  return (
    <aside style={{
      width: 220,
      minHeight: "100vh",
      background: "#0f172a",
      borderRight: "1px solid #1e293b",
      display: "flex",
      flexDirection: "column",
      padding: "24px 0",
      position: "fixed",
      top: 0,
      left: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: "0 20px 24px", borderBottom: "1px solid #1e293b" }}>
        <div style={{ fontSize: 18, fontWeight: 800, color: "#22d3ee", letterSpacing: 1 }}>
          👁 VigilantEye
        </div>
        <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>
          The Trust Layer for the Synthetic Age
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: "16px 12px", flex: 1 }}>
        {NAV.map((item) => {
          const active = path === item.href
          return (
            <Link key={item.href} href={item.href} style={{ textDecoration: "none" }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 8,
                marginBottom: 4,
                background: active ? "#22d3ee15" : "transparent",
                border: active ? "1px solid #22d3ee33" : "1px solid transparent",
                color: active ? "#22d3ee" : "#64748b",
                fontSize: 14,
                cursor: "pointer",
                transition: "all 0.15s",
              }}>
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                {item.label}
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: "16px 20px", borderTop: "1px solid #1e293b" }}>
        <div style={{ fontSize: 10, color: "#334155" }}>v1.0 · April 2026</div>
        <div style={{ fontSize: 10, color: "#334155" }}>Hackathon Build</div>
      </div>
    </aside>
  )
}
