import { contextBridge, ipcRenderer } from 'electron'
import type { IpcRendererEvent } from 'electron'
import type { SkyyAPI } from '../../src/types/global'

function subscribe<T>(channel: string, callback: (payload: T) => void) {
  const listener = (_event: IpcRendererEvent, payload: unknown) => callback(payload as T)
  ipcRenderer.on(channel, listener)
  return () => {
    ipcRenderer.removeListener(channel, listener)
  }
}

const api: SkyyAPI = {
  getAppInfo: () => ipcRenderer.invoke('app:info'),

  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),

  onConsoleLog: (callback) =>
    subscribe('console:log', callback) as ReturnType<SkyyAPI['onConsoleLog']>,

  onDownloadUpdate: (callback) =>
    subscribe('downloads:update', callback) as ReturnType<SkyyAPI['onDownloadUpdate']>,

  getVersions: () => ipcRenderer.invoke('versions:list'),
  getInstalledVersions: () => ipcRenderer.invoke('versions:installed'),
  installVersion: (id) => ipcRenderer.invoke('versions:install', id),
  uninstallVersion: (id) => ipcRenderer.invoke('versions:uninstall', id),
  cancelDownload: (id) => ipcRenderer.invoke('versions:cancelDownload', id),

  detectJava: () => ipcRenderer.invoke('java:detect'),
  getJavaInfo: () => ipcRenderer.invoke('java:detect'),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),

  getProfiles: () => ipcRenderer.invoke('profiles:list'),
  saveProfile: (profile) => ipcRenderer.invoke('profiles:save', profile),
  deleteProfile: (id) => ipcRenderer.invoke('profiles:delete', id),

  getNews: () => ipcRenderer.invoke('news:list'),

  launchGame: (profileId) => ipcRenderer.invoke('launch:game', profileId),
  stopGame: () => ipcRenderer.invoke('launch:stop'),

  microsoftLogin: () => ipcRenderer.invoke('auth:login'),
  getAccount: () => ipcRenderer.invoke('auth:account'),
  logout: () => ipcRenderer.invoke('auth:logout'),

  getDownloads: () => ipcRenderer.invoke('downloads:list'),

  checkForUpdates: () => ipcRenderer.invoke('updates:check'),
}

contextBridge.exposeInMainWorld('skyy', api)
