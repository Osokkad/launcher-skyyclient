import { create } from 'zustand'
import type {
  GameVersion,
  InstalledVersion,
  MicrosoftAccount,
  MinecraftProfile,
  NewsItem,
  JavaInfo,
  LauncherSettings,
  DownloadTask,
  LogEntry,
  LauncherUpdate,
} from '@/types'

// UUID vacío — el main proceso (token-store.ts) lo regenera al formato Java v3
// correcto vía `mcOfflineUuid()` la primera vez que se lee la cuenta. Mantenerlo
// aquí evita duplicar el algoritmo MD5 en el renderer.
const PLACEHOLDER_UUID = '00000000-0000-0000-0000-000000000000'

// Guard para no re-suscribirse a los streams del main en cada bootstrap().
// Con HMR/StrictMode/re-mount del provider, bootstrap se llamaba N veces y
// cada listener quedaba registrado N veces: logs duplicados y setGameRunning
// invocado varias veces por evento. Como no tenemos handle de unsubscribe
// (la API preload sólo expone on*), usamos un flag idempotente.
let streamsSubscribed = false

interface SkyyState {
  // bootstrap state
  initialized: boolean
  bootError: string | null

  // account
  account: MicrosoftAccount | null

  // versions
  versions: GameVersion[]
  installedVersions: InstalledVersion[]
  versionsLoading: boolean
  versionsError: string | null

  // java
  java: JavaInfo | null
  javaChecked: boolean

  // profiles
  profiles: MinecraftProfile[]

  // settings
  settings: LauncherSettings | null

  // news
  news: NewsItem[]

  // download tasks
  tasks: DownloadTask[]

  // console logs
  logs: LogEntry[]

  // updater
  update: LauncherUpdate

  // game state
  gameRunning: boolean
  gameVersionId: string | null

  // actions
  bootstrap: () => Promise<void>
  setAccount: (account: MicrosoftAccount | null) => void
  setVersions: (versions: GameVersion[]) => void
  setInstalledVersions: (versions: InstalledVersion[]) => void
  setJava: (java: JavaInfo | null) => void
  setProfiles: (profiles: MinecraftProfile[]) => void
  setSettings: (settings: LauncherSettings) => void
  setNews: (news: NewsItem[]) => void
  setTasks: (tasks: DownloadTask[]) => void
  upsertTask: (task: DownloadTask) => void
  addLog: (entry: LogEntry) => void
  setLogs: (entries: LogEntry[]) => void
  setUpdate: (update: LauncherUpdate) => void
  logout: () => Promise<void>
  loginOffline: (name: string) => Promise<void>
  loginDiscord: () => Promise<void>
  setGameRunning: (running: boolean, versionId: string | null) => void
}

export const useSkyyStore = create<SkyyState>((set, get) => ({
  initialized: false,
  bootError: null,

  account: null,
  versions: [],
  installedVersions: [],
  versionsLoading: false,
  versionsError: null,

  java: null,
  javaChecked: false,

  profiles: [],
  settings: null,
  news: [],
  tasks: [],
  logs: [],
  update: { available: false },
  gameRunning: false,
  gameVersionId: null,

  bootstrap: async () => {
    try {
      const api = window.skyy

      const results = await Promise.allSettled([
        api.getAccount(),
        api.getVersions().catch(() => []),
        api.getInstalledVersions().catch(() => []),
        api.detectJava().catch(() => null),
        api.getProfiles().catch(() => []),
        api.getSettings().catch(() => null),
        api.getNews().catch(() => []),
        api.getDownloads().catch(() => []),
        api.checkForUpdates().catch(() => ({ available: false })),
        api.getGameState().catch(() => ({ running: false, versionId: null })),
      ])

      set({
        account: results[0].status === 'fulfilled' ? results[0].value : null,
        versions: results[1].status === 'fulfilled' ? results[1].value : [],
        installedVersions: results[2].status === 'fulfilled' ? results[2].value : [],
        java: results[3].status === 'fulfilled' ? results[3].value : null,
        javaChecked: true,
        profiles: results[4].status === 'fulfilled' ? results[4].value : [],
        settings: results[5].status === 'fulfilled' ? results[5].value : null,
        news: results[6].status === 'fulfilled' ? results[6].value : [],
        tasks: results[7].status === 'fulfilled' ? results[7].value : [],
        update: results[8].status === 'fulfilled' ? results[8].value : { available: false },
        gameRunning: results[9].status === 'fulfilled' ? results[9].value.running : false,
        gameVersionId: results[9].status === 'fulfilled' ? results[9].value.versionId : null,
        initialized: true,
      })

      // Subscribe to streams — sólo la primera vez, ver comentario en streamsSubscribed
      if (!streamsSubscribed) {
        streamsSubscribed = true
        window.skyy.onConsoleLog?.((entry) => get().addLog(entry))
        window.skyy.onGameState?.((state) => get().setGameRunning(state.running, state.versionId))
        window.skyy.onNewsUpdate?.((fresh) => get().setNews(fresh as NewsItem[]))
      }
    } catch (error) {
      console.error('bootstrap error', error)
      set({
        initialized: true,
        bootError: error instanceof Error ? error.message : String(error),
      })
    }
  },

  setAccount: (account) => set({ account }),

  setVersions: (versions) => set({ versions }),

  setInstalledVersions: (installedVersions) => set({ installedVersions }),

  setJava: (java) => set({ java }),

  setProfiles: (profiles) => set({ profiles }),

  setSettings: (settings) => set({ settings }),

  setNews: (news) => set({ news }),

  setTasks: (tasks) => set({ tasks }),

  upsertTask: (task) =>
    set((state) => {
      const exists = state.tasks.some((t) => t.id === task.id)
      return {
        tasks: exists
          ? state.tasks.map((t) => (t.id === task.id ? task : t))
          : [...state.tasks, task],
      }
    }),

  addLog: (entry) =>
    set((state) => ({
      logs: [...state.logs.slice(-400), entry],
    })),

  setLogs: (logs) => set({ logs }),

  setUpdate: (update) => set({ update }),

  setGameRunning: (running, versionId) => set({ gameRunning: running, gameVersionId: versionId }),

  logout: async () => {
    await window.skyy.logout()
    set({ account: null })
  },

  loginOffline: async (name: string) => {
    // Guardamos con un UUID placeholder; el main proceso (token-store.ts)
    // regenera el UUID al formato MD5 v3 correcto la primera vez que se
    // vuelve a leer la cuenta. Luego releemos para tener el UUID definitivo
    // en el store.
    const draft: MicrosoftAccount = {
      username: name,
      uuid: PLACEHOLDER_UUID,
      accessToken: 'offline',
      avatar: undefined,
      expiresAt: undefined,
    }
    window.skyy.saveOfflineAccount(draft)
    const stored = await window.skyy.getAccount()
    set({ account: stored ?? draft })
  },

  loginDiscord: async () => {
    const result = await window.skyy.discordLogin()
    if (result) {
      set({ account: result })
    }
  },
}))
