import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { app } from 'electron'

const API_URL = 'https://skyyclient.site/api/online'
const HEARTBEAT_INTERVAL = 30_000

let deviceId: string = ''
let onlineCount = 0
let sendToRenderer: ((channel: string, payload: unknown) => void) | null = null

export function setOnlineSender(fn: (channel: string, payload: unknown) => void) {
  sendToRenderer = fn
}

export function getOnlineCount(): number {
  return onlineCount
}

// Persistimos el deviceId para que el contador cuente dispositivos únicos,
// no sesiones. Antes generábamos un UUID nuevo en cada arranque, así que
// un mismo user reiniciando el launcher inflaba el contador.
function getDeviceIdFilePath(): string {
  const dir = path.join(app.getPath('appData'), '.skyyclient')
  try { fs.mkdirSync(dir, { recursive: true }) } catch { /* existe */ }
  return path.join(dir, 'device-id')
}

function loadOrCreateDeviceId(): string {
  const file = getDeviceIdFilePath()
  try {
    if (fs.existsSync(file)) {
      const stored = fs.readFileSync(file, 'utf-8').trim()
      if (/^[0-9a-f-]{36}$/i.test(stored)) return stored
    }
  } catch { /* fallthrough */ }
  const fresh = randomUUID()
  try { fs.writeFileSync(file, fresh, 'utf-8') } catch { /* ignore */ }
  return fresh
}

async function heartbeat() {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'user-agent': 'skyy-client/1.0' },
      body: JSON.stringify({ deviceId }),
      // AbortSignal.timeout: sin esto, un endpoint colgado bloquea el interval
      // siguiente porque node fetch no tiene timeout default.
      signal: AbortSignal.timeout(10_000),
    })
    if (res.ok) {
      const data = (await res.json()) as { count: number }
      onlineCount = data.count
      sendToRenderer?.('online:count', onlineCount)
    }
  } catch {
    // Sin conexión — no es un error fatal
  }
}

export function startOnlineTracking() {
  deviceId = loadOrCreateDeviceId()
  void heartbeat()
  setInterval(() => void heartbeat(), HEARTBEAT_INTERVAL)
}
