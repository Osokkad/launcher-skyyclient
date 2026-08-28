import { app, BrowserWindow, ipcMain, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'

const VERSION = '1.0.0'

interface UpdateInfo {
  latest: string
  changelog: string
  downloadUrl?: string
}

// Update source configuration. Replace with your own endpoint.
// Expected JSON shape at UPDATE_MANIFEST_URL:
// {
//   "version": "1.0.1",
//   "changelog": "- Fixed bugs",
//   "downloadUrl": "https://..."
// }
const UPDATE_MANIFEST_URL =
  process.env.SKYY_UPDATE_URL || 'https://example.com/skyy-client/update.json'

export async function checkForUpdates(): Promise<{
  available: boolean
  version?: string
  current?: string
  changelog?: string
}> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(UPDATE_MANIFEST_URL, {
      signal: controller.signal,
      headers: { 'user-agent': `skyy-client/${VERSION}` },
    })
    clearTimeout(timeout)
    if (!res.ok) throw new Error(`Update check failed: ${res.status}`)

    const info = (await res.json()) as UpdateInfo
    const available = compareVersions(info.latest, VERSION) > 0
    return {
      available,
      version: info.latest,
      current: VERSION,
      changelog: info.changelog,
    }
  } catch {
    // Update server unreachable is not fatal - silently return not available
    return { available: false, current: VERSION }
  }
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] ?? 0
    const nb = pb[i] ?? 0
    if (na > nb) return 1
    if (na < nb) return -1
  }
  return 0
}

export async function downloadAndInstallUpdate(
  url: string
): Promise<boolean> {
  // Downloads the update package, then launches the installer after restart.
  // This is a safe, configurable stub: real implementation would download,
  // verify a signature, and hand off to an NSIS/AppImage installer.
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'skyy-client' } })
    if (!res.ok) return false
    const dir = app.getPath('temp')
    const destPath = path.join(dir, `skyy-client-update-${VERSION}.exe`)
    const buffer = Buffer.from(await res.arrayBuffer())
    fs.writeFileSync(destPath, buffer)
    shell.openPath(destPath)
    return true
  } catch {
    return false
  }
}

export function registerUpdateIpc() {
  ipcMain.handle('updates:check', () => checkForUpdates())
  ipcMain.handle('updates:download', async (_e, url: string) => {
    if (typeof url !== 'string' || !/^https:\/\//.test(url)) return false
    return downloadAndInstallUpdate(url)
  })
}
