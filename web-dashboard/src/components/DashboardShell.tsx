"use client"
import Sidebar from "./Sidebar"

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#020617" }}>
      <Sidebar />
      <main style={{ flex: 1, marginLeft: 220, padding: "32px", overflowY: "auto" }}>
        {children}
      </main>
    </div>
  )
}
