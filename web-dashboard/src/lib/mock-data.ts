/**
 * Realistic mock data for hackathon demo.
 * Replace with real backend API calls post-hackathon.
 */

export interface Alert {
  id: string
  timestamp: string
  sessionId: string
  participantHash: string
  trustScore: number
  channels: {
    pulse: number
    audio: number
    sync: number
  }
  failedChannels: string[]
  location: { city: string; country: string; lat: number; lng: number }
  severity: "critical" | "high" | "medium"
}

export const MOCK_ALERTS: Alert[] = [
  {
    id: "alert-001",
    timestamp: "2026-04-05T09:14:22Z",
    sessionId: "mtg-7f2a9c",
    participantHash: "sha256:3a8f...c21d",
    trustScore: 12,
    channels: { pulse: 0, audio: 8, sync: 22 },
    failedChannels: ["Pulse", "Audio"],
    location: { city: "Singapore", country: "SG", lat: 1.35, lng: 103.82 },
    severity: "critical",
  },
  {
    id: "alert-002",
    timestamp: "2026-04-05T08:47:05Z",
    sessionId: "mtg-2d1b8e",
    participantHash: "sha256:9c4a...f83b",
    trustScore: 31,
    channels: { pulse: 18, audio: 55, sync: 28 },
    failedChannels: ["Pulse", "Sync"],
    location: { city: "London", country: "GB", lat: 51.51, lng: -0.13 },
    severity: "high",
  },
  {
    id: "alert-003",
    timestamp: "2026-04-04T22:31:44Z",
    sessionId: "mtg-9k3p1q",
    participantHash: "sha256:1f7e...a90c",
    trustScore: 7,
    channels: { pulse: 2, audio: 4, sync: 11 },
    failedChannels: ["Pulse", "Audio", "Sync"],
    location: { city: "Lagos", country: "NG", lat: 6.45, lng: 3.39 },
    severity: "critical",
  },
  {
    id: "alert-004",
    timestamp: "2026-04-04T16:09:17Z",
    sessionId: "mtg-4n8w2r",
    participantHash: "sha256:6b2d...e14f",
    trustScore: 38,
    channels: { pulse: 22, audio: 61, sync: 35 },
    failedChannels: ["Pulse", "Sync"],
    location: { city: "São Paulo", country: "BR", lat: -23.55, lng: -46.63 },
    severity: "high",
  },
  {
    id: "alert-005",
    timestamp: "2026-04-04T11:55:30Z",
    sessionId: "mtg-6h7y3t",
    participantHash: "sha256:8e3c...b72a",
    trustScore: 19,
    channels: { pulse: 5, audio: 12, sync: 44 },
    failedChannels: ["Pulse", "Audio"],
    location: { city: "Nairobi", country: "KE", lat: -1.28, lng: 36.82 },
    severity: "critical",
  },
  {
    id: "alert-006",
    timestamp: "2026-04-03T14:22:11Z",
    sessionId: "mtg-3m5e9p",
    participantHash: "sha256:2a9f...c38d",
    trustScore: 35,
    channels: { pulse: 30, audio: 42, sync: 25 },
    failedChannels: ["Pulse", "Sync"],
    location: { city: "New York", country: "US", lat: 40.71, lng: -74.01 },
    severity: "high",
  },
]

export interface TrendPoint {
  time: string
  bpm_confidence: number
  audio_spoofing: number
  lip_drift: number
  trust: number
}

export const MOCK_TRENDS: TrendPoint[] = Array.from({ length: 24 }, (_, i) => ({
  time: `${String(i).padStart(2, "0")}:00`,
  bpm_confidence: 70 + Math.sin(i * 0.4) * 20 + Math.random() * 5,
  audio_spoofing: Math.max(0, 15 + Math.cos(i * 0.7) * 10 + Math.random() * 8),
  lip_drift: Math.max(0, 10 + Math.sin(i * 0.5 + 1) * 8 + Math.random() * 5),
  trust: 75 + Math.sin(i * 0.3) * 15 + Math.random() * 5,
}))

export const MAP_INCIDENTS = [
  { lat: 1.35, lng: 103.82, weight: 3 },
  { lat: 51.51, lng: -0.13, weight: 2 },
  { lat: 6.45, lng: 3.39, weight: 3 },
  { lat: -23.55, lng: -46.63, weight: 2 },
  { lat: -1.28, lng: 36.82, weight: 3 },
  { lat: 40.71, lng: -74.01, weight: 2 },
  { lat: 35.69, lng: 139.69, weight: 1 },
  { lat: 48.85, lng: 2.35, weight: 1 },
  { lat: 28.61, lng: 77.21, weight: 2 },
  { lat: -33.87, lng: 151.21, weight: 1 },
]

export const MOCK_API_KEYS = [
  { id: "key-001", name: "Production SIEM", key: "ve_live_sk_••••••••••••••••3a9f", created: "2026-03-01", lastUsed: "2026-04-05" },
  { id: "key-002", name: "CRM Integration", key: "ve_live_sk_••••••••••••••••8b2c", created: "2026-03-15", lastUsed: "2026-04-04" },
]
