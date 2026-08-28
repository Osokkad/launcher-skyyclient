import type {
  GameVersion,
  InstalledVersion,
  JavaInfo,
  LauncherSettings,
  LauncherUpdate,
  LogEntry,
  MicrosoftAccount,
  MinecraftProfile,
  NewsItem,
  DownloadTask,
} from './index'

export interface SkyyAPI {
  getAppInfo: () => Promise<{ version: string; platform: NodeJS.Platform }>
  minimize: () => Promise<void>
  maximize: () => Promise<void>
  close: () => Promise<void>
  onConsoleLog: (callback: (entry: LogEntry) => void) => () => void
  onDownloadUpdate: (callback: (task: DownloadTask) => void) => () => void

  getVersions: () => Promise<GameVersion[]>
  getInstalledVersions: () => Promise<InstalledVersion[]>
  installVersion: (id: string) => Promise<InstalledVersion>
  uninstallVersion: (id: string) => Promise<void>
  cancelDownload: (id: string) => Promise<void>

  detectJava: () => Promise<JavaInfo | null>
  getJavaInfo: () => Promise<JavaInfo | null>

  getSettings: () => Promise<LauncherSettings | null>
  setSettings: (settings: Partial<LauncherSettings>) => Promise<LauncherSettings>

  getProfiles: () => Promise<MinecraftProfile[]>
  saveProfile: (profile: MinecraftProfile) => Promise<MinecraftProfile[]>
  deleteProfile: (id: string) => Promise<void>

  getNews: () => Promise<NewsItem[]>

  launchGame: (profileId: string) => Promise<{ success: boolean; error?: string }>
  stopGame: () => Promise<void>

  microsoftLogin: () => Promise<MicrosoftAccount | null>
  getAccount: () => Promise<MicrosoftAccount | null>
  logout: () => Promise<void>

  getDownloads: () => Promise<DownloadTask[]>

  checkForUpdates: () => Promise<LauncherUpdate>
}

declare global {
  interface Window {
    skyy: SkyyAPI
  }
}

export {}
