import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "VigilantEye — Deepfake Detection Dashboard",
  description: "Real-time multi-modal biological verification for video calls",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
