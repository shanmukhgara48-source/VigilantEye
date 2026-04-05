/**
 * VigilantEye Background Service Worker
 * Manages WebSocket connection to backend, relays messages to content script.
 */

import { PlasmoMessaging } from "@plasmohq/messaging"

const BACKEND_WS = "ws://localhost:8000/ws/analyze"

let ws: WebSocket | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let activeTabId: number | null = null

function connectWebSocket() {
  if (ws && ws.readyState === WebSocket.OPEN) return

  ws = new WebSocket(BACKEND_WS)

  ws.onopen = () => {
    console.log("[VigilantEye] WebSocket connected")
    ws!.send(JSON.stringify({ type: "hello" }))
    broadcastToContent({ type: "ws_status", connected: true })
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      broadcastToContent({ type: "backend_result", payload: data })
    } catch (e) {
      console.error("[VigilantEye] Parse error", e)
    }
  }

  ws.onclose = () => {
    console.log("[VigilantEye] WebSocket closed — reconnecting in 3s")
    broadcastToContent({ type: "ws_status", connected: false })
    reconnectTimer = setTimeout(connectWebSocket, 3000)
  }

  ws.onerror = (err) => {
    console.error("[VigilantEye] WebSocket error", err)
  }
}

function broadcastToContent(msg: object) {
  if (activeTabId !== null) {
    chrome.tabs.sendMessage(activeTabId, msg).catch(() => {})
  }
}

// Listen for frames from content script → forward to backend
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === "send_frame" && ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: "frame",
      data: msg.frame,
      audio: msg.audio || null,
      force_score: msg.force_score || false,
    }))
    if (sender.tab?.id) activeTabId = sender.tab.id
  }

  if (msg.type === "set_active_tab" && sender.tab?.id) {
    activeTabId = sender.tab.id
    connectWebSocket()
  }
})

// Auto-connect on install
chrome.runtime.onInstalled.addListener(connectWebSocket)
connectWebSocket()
