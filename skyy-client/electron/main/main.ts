import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import {
  fetchVersions,
  getInstalledVersions,
} from './minecraft/versions'
import { installVersion, uninstallVersion } from './minecraft/installer'
import { cancelTask, getTasks, pauseTask, subscribeToTasks } from './minecraft/downloader'
import { detectJava, validateJavaPath } from './minecraft/java'
import { launchProfile, stopGame } from './minecraft/launcher'
import { installModLoader } from './minecraft/modloaders'
import { getSettings, setSettings, getProfiles, saveProfile, deleteProfile } from './database/database'
import {
  microsoftLogin,
  getStoredAccount,
  logoutAccount,
} from './auth/microsoft'
import { emitLog, getRecentLogs, subscribeToLogs } from './console'
import { getNews } from '../data/news'
import { registerUpdateIpc, checkForUpdates } from './updates'
import type { DownloadTask } from '../../src/types'

const VERSION = app.getVersion()

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#050816',
    title: 'SKYY CLIENT',
    frame: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })

  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    void mainWindow.loadFile(path.join(__dirname, '../../../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function registerIpc() {
  // Window controls
  ipcMain.handle('window:minimize', () => mainWindow?.minimize())
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize()
    else mainWindow?.maximize()
  })
  ipcMain.handle('window:close', () => mainWindow?.close())

  ipcMain.handle('app:info', () => ({
    version: VERSION,
    platform: process.platform,
  }))

  // Console
  ipcMain.handle('console:recent', () => getRecentLogs())
  ipcMain.handle('console:clear', () => {
    // clearLogBuffer()
  })

  // Versions
  ipcMain.handle('versions:list', () => fetchVersions())
  ipcMain.handle('versions:installed', () => {
    // Ensure the version list is loaded so statuses are complete
    return getInstalledVersions()
  })
  ipcMain.handle('versions:install', (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid version id')
    return installVersion(id)
  })
  ipcMain.handle('versions:uninstall', (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid version id')
    uninstallVersion(id)
  })
  ipcMain.handle('versions:cancelDownload', (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid id')
    cancelTask(id)
  })

  // Mod loaders
  ipcMain.handle('modloaders:install', (_e, version: string, loader: string) => {
    if (typeof version !== 'string' || typeof loader !== 'string') {
      throw new Error('Invalid args')
    }
    return installModLoader(version, loader as never)
  })

  // Java
  ipcMain.handle('java:detect', () => detectJava())
  ipcMain.handle('java:validate', (_e, p: string) => validateJavaPath(String(p)))

  // Settings
  ipcMain.handle('settings:get', () => getSettings())
  ipcMain.handle('settings:set', (_e, patch: unknown) => {
    if (!patch || typeof patch !== 'object') throw new Error('Invalid settings')
    setSettings(patch as never)
    return getSettings()
  })

  // Profiles
  ipcMain.handle('profiles:list', () => getProfiles())
  ipcMain.handle('profiles:save', (_e, profile: unknown) => {
    if (!profile || typeof profile !== 'object') throw new Error('Invalid profile')
    saveProfile(profile as never)
    return getProfiles()
  })
  ipcMain.handle('profiles:delete', (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid profile id')
    deleteProfile(id)
  })

  // News
  ipcMain.handle('news:list', () => getNews())

  // Launch
  ipcMain.handle('launch:game', (_e, profileId: string) => {
    if (typeof profileId !== 'string') throw new Error('Invalid profile id')
    return launchProfile(profileId)
  })
  ipcMain.handle('launch:stop', () => stopGame())

  // Auth
  ipcMain.handle('auth:login', () => microsoftLogin())
  ipcMain.handle('auth:account', () => getStoredAccount())
  ipcMain.handle('auth:logout', () => logoutAccount())

  // Downloads
  ipcMain.handle('downloads:list', () => getTasks())
  ipcMain.handle('downloads:pause', (_e, id: string) => {
    pauseTask(id)
  })
  ipcMain.handle('downloads:cancel', (_e, id: string) => {
    cancelTask(id)
  })
}

export function sendToRenderer(channel: string, payload: unknown) {
  mainWindow?.webContents.send(channel, payload)
}

function broadcastTasks() {
  subscribeToTasks((task: DownloadTask) => {
    sendToRenderer('downloads:update', task)
  })
}

function broadcastLogs() {
  subscribeToLogs((entry) => {
    sendToRenderer('console:log', entry)
  })
}

app.whenReady().then(() => {
  registerIpc()
  registerUpdateIpc()
  broadcastTasks()
  broadcastLogs()

  // Preload version list so the UI is ready quickly
  void fetchVersions().catch(() => {
    /* network may be offline; UI handles errors */
  })

  emitLog('INFO', `Starting SKYY Client v${VERSION}`)
  emitLog('INFO', `Platform: ${process.platform}`)

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Remove default menu (frame is custom already, but keep menu-less)
Menu.setApplicationMenu(null)
