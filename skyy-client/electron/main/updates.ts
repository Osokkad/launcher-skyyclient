import { ipcMain } from 'electron'
import { autoUpdater } from 'electron-updater'
import { emitLog } from './console'

// El sender se inyecta desde main.ts (setUpdateSender) para EVITAR una
// dependencia circular main ↔ updates. Importar sendToRenderer directamente
// hacía que quedara `undefined` (el módulo main aún no terminaba de cargar),
// lo que crasheaba el handler 'update-available' y el banner nunca aparecía.
let sendToRenderer: (channel: string, payload: unknown) => void = () => {}

export function setUpdateSender(fn: (channel: string, payload: unknown) => void) {
  sendToRenderer = fn
}

// ============================================================
// AUTO-UPDATE via electron-updater + GitHub Releases
//
// Al publicar una nueva versión:
// 1. Bumpeá la versión en package.json (ej: 1.0.2 → 1.0.3)
// 2. npm run dist   (genera los archivos en release/)
// 3. Crear un GitHub Release en tu repo con los archivos de release/
//    (el .exe del instalador + el latest.yml que genera electron-builder)
//
// El launcher detecta la nueva versión automáticamente al abrirse.
// ============================================================

let updateDownloaded = false
let updateFound = false

function setupAutoUpdater() {
  // No mostrar dialog nativo de electron-updater; manejamos la UI nosotros
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on('checking-for-update', () => {
    emitLog('INFO', 'Buscando actualizaciones…')
  })

  autoUpdater.on('update-available', (info) => {
    if (updateFound) return
    updateFound = true
    emitLog('INFO', `Nueva versión disponible: ${info.version}`)
    sendToRenderer('update:available', {
      version: info.version,
      releaseNotes: info.releaseNotes ?? '',
    })
  })

  autoUpdater.on('update-not-available', () => {
    emitLog('INFO', 'El launcher está actualizado.')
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
    emitLog('INFO', `Actualización ${info.version} descargada. Lista para instalar.`)
    sendToRenderer('update:ready', { version: info.version })
  })

  autoUpdater.on('error', (err) => {
    emitLog('ERROR', `Error en auto-update: ${err.message}`)
    sendToRenderer('update:error', { message: err.message })
  })
}

const UPDATE_CHECK_INTERVAL = 1 * 1000

export function startUpdateCheck() {
  if (!require('electron').app.isPackaged) {
    emitLog('INFO', 'Modo desarrollo: actualizaciones omitidas.')
    return
  }
  setupAutoUpdater()
  void autoUpdater.checkForUpdates()
  setInterval(() => {
    if (!updateDownloaded && !updateFound) {
      void autoUpdater.checkForUpdates()
    }
  }, UPDATE_CHECK_INTERVAL)
}

export function registerUpdateIpc() {
  // Mantener el handler legacy para compatibilidad con el store
  ipcMain.handle('updates:check', async () => {
    if (!require('electron').app.isPackaged) {
      return { available: false, current: require('electron').app.getVersion() }
    }
    try {
      const result = await autoUpdater.checkForUpdates()
      const current = require('electron').app.getVersion()
      if (!result) return { available: false, current }
      const available = result.updateInfo.version !== current
      return {
        available,
        version: result.updateInfo.version,
        current,
        changelog: String(result.updateInfo.releaseNotes ?? ''),
      }
    } catch {
      return { available: false, current: require('electron').app.getVersion() }
    }
  })

  // Iniciar descarga en segundo plano cuando el usuario confirma
  ipcMain.handle('updates:download', async () => {
    if (!require('electron').app.isPackaged) return false
    try {
      await autoUpdater.downloadUpdate()
      return true
    } catch {
      return false
    }
  })

  // Instalar y reiniciar (llamado cuando la descarga terminó)
  ipcMain.handle('updates:install', () => {
    if (updateDownloaded) {
      autoUpdater.quitAndInstall(false, true)
    }
  })
}
