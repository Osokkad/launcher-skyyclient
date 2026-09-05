import { ipcMain, app } from 'electron'
import { autoUpdater } from 'electron-updater'
import { emitLog } from './console'

let sendToRenderer: (channel: string, payload: unknown) => void = () => {}

export function setUpdateSender(fn: (channel: string, payload: unknown) => void) {
  sendToRenderer = fn
}

let updateDownloaded = false
// Solo en memoria — evita spam de banner dentro de UNA sesión, pero permite
// que el banner reaparezca en el próximo arranque. Persistirlo a disco (como
// se intentó antes) tiene un efecto no deseado: si el user cierra el banner
// sin actualizar, o descarga sin instalar, en el siguiente arranque nunca
// vuelve a aparecer el prompt para instalar la versión pendiente.
let lastNotifiedVersion: string | null = null
let downloadingVersion: string | null = null

function setupAutoUpdater() {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false
  // Antes estaba en `true` — v2.0.0-beta subido por error hizo que
  // electron-updater eligiera ese release por semver (2.0.0-beta > 1.5.2) y
  // v1.5.2 nunca se propuso como update. Con `false`, sólo canal stable.
  autoUpdater.allowPrerelease = false
  autoUpdater.allowDowngrade = false

  autoUpdater.requestHeaders = {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  }

  autoUpdater.on('checking-for-update', () => {
    emitLog('INFO', 'Buscando actualizaciones…')
  })

  autoUpdater.on('update-available', (info) => {
    const current = app.getVersion()
    if (info.version === current) return
    if (info.version === lastNotifiedVersion) return
    lastNotifiedVersion = info.version
    // Nueva versión encontrada → resetear estado de descarga
    updateDownloaded = false
    downloadingVersion = null
    emitLog('INFO', `Nueva versión disponible: ${info.version}`)
    sendToRenderer('update:available', {
      version: info.version,
      releaseNotes: info.releaseNotes ?? '',
    })
  })

  autoUpdater.on('update-not-available', () => {
    // Silencioso: se chequea cada 30s
  })

  autoUpdater.on('download-progress', (progress) => {
    sendToRenderer('update:progress', {
      percent: Math.round(progress.percent),
      transferred: progress.transferred,
      total: progress.total,
      bytesPerSecond: progress.bytesPerSecond,
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    updateDownloaded = true
    downloadingVersion = info.version
    emitLog('INFO', `Actualización ${info.version} descargada. Lista para instalar.`)
    sendToRenderer('update:ready', { version: info.version })
  })

  autoUpdater.on('error', (err) => {
    emitLog('ERROR', `Error en auto-update: ${err.message}`)
    sendToRenderer('update:error', { message: err.message })
  })
}

const UPDATE_CHECK_INTERVAL = 30_000

export function startUpdateCheck() {
  if (!app.isPackaged) {
    emitLog('INFO', 'Modo desarrollo: actualizaciones omitidas.')
    return
  }
  setupAutoUpdater()
  void autoUpdater.checkForUpdates().catch(() => { /* red no disponible */ })

  setInterval(() => {
    // Polling continuo cada 30s. Si ya bajamos una versión, no revisamos
    // hasta que se instale (evita loop de descarga).
    if (updateDownloaded) return
    void autoUpdater.checkForUpdates().catch(() => { /* silencioso */ })
  }, UPDATE_CHECK_INTERVAL)
}

export function registerUpdateIpc() {
  ipcMain.handle('updates:check', async () => {
    if (!app.isPackaged) {
      return { available: false, current: app.getVersion() }
    }
    try {
      const result = await autoUpdater.checkForUpdates()
      const current = app.getVersion()
      if (!result) return { available: false, current }
      const available = result.updateInfo.version !== current
      return {
        available,
        version: result.updateInfo.version,
        current,
        changelog: String(result.updateInfo.releaseNotes ?? ''),
      }
    } catch {
      return { available: false, current: app.getVersion() }
    }
  })

  ipcMain.handle('updates:download', async () => {
    if (!app.isPackaged) return false
    const attempted = lastNotifiedVersion
    downloadingVersion = attempted
    try {
      await autoUpdater.downloadUpdate()
      return true
    } catch (err) {
      // Antes: dejábamos `downloadingVersion` seteado aunque la descarga fallara,
      // y `updateDownloaded` seguía en false. Resultado: el botón "Instalar" en
      // el renderer no hacía nada porque `updates:install` es no-op cuando
      // `updateDownloaded === false`. Ahora reseteamos y avisamos al renderer.
      downloadingVersion = null
      const msg = err instanceof Error ? err.message : String(err)
      emitLog('ERROR', `Descarga de update falló: ${msg}`)
      sendToRenderer('update:error', { message: msg })
      return false
    }
  })

  ipcMain.handle('updates:install', () => {
    if (updateDownloaded) {
      autoUpdater.quitAndInstall(false, true)
    }
  })
}
