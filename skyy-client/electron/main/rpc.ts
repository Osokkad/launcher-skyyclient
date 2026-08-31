import { Client } from '@xhayper/discord-rpc'
import { emitLog } from './console'

const CLIENT_ID = '1542876598825517066'
const DISCORD_INVITE = 'https://discord.gg/VrETNfpeRC'
const DOWNLOAD_URL = 'https://github.com/SkyyClient/launcher-updates/releases/latest'

const BUTTONS = [
  { label: 'Comunidad Discord', url: DISCORD_INVITE },
  { label: 'Descargar SKYY CLIENT', url: DOWNLOAD_URL },
]

let client: Client | null = null
let ready = false
const sessionStart = Date.now()

let current: {
  details: string
  state: string
  smallImageKey?: string
  smallImageText?: string
  largeImageKey: string
  largeImageText: string
} = {
  details: '🌌 Explorando el launcher',
  state: '🔎 Navegando versiones',
  smallImageKey: 'estrella',
  smallImageText: '✨ Menú principal',
  largeImageKey: 'skyy_logo',
  largeImageText: '🚀 SKYY CLIENT — Tu launcher, tu mundo',
}

async function apply() {
  if (!client || !ready) return
  try {
    await client.user?.setActivity({
      details: current.details,
      state: current.state,
      startTimestamp: sessionStart,
      largeImageKey: current.largeImageKey,
      largeImageText: current.largeImageText,
      smallImageKey: current.smallImageKey,
      smallImageText: current.smallImageText,
      buttons: BUTTONS,
      instance: false,
    })
  } catch (err) {
    emitLog('WARNING', `RPC setActivity falló: ${err instanceof Error ? err.message : String(err)}`)
  }
}

export function startRichPresence() {
  if (client) return
  client = new Client({ clientId: CLIENT_ID })

  client.on('ready', () => {
    ready = true
    emitLog('INFO', 'Discord Rich Presence conectado')
    void apply()
  })

  client.login().catch((err) => {
    emitLog('INFO', `Rich Presence no disponible (¿Discord cerrado?): ${err instanceof Error ? err.message : String(err)}`)
    client = null
  })
}

export function setPlaying(versionId: string) {
  current = {
    details: `⛏️ Jugando Minecraft ${versionId}`,
    state: '🎮 En partida',
    smallImageKey: 'minecraft',
    smallImageText: `🎯 Minecraft ${versionId}`,
    largeImageKey: 'skyy_logo',
    largeImageText: '🚀 SKYY CLIENT — Tu launcher, tu mundo',
  }
  void apply()
}

export function setIdle() {
  current = {
    details: '🌌 Explorando el launcher',
    state: '🔎 Navegando versiones',
    smallImageKey: 'estrella',
    smallImageText: '✨ Menú principal',
    largeImageKey: 'skyy_logo',
    largeImageText: '🚀 SKYY CLIENT — Tu launcher, tu mundo',
  }
  void apply()
}

export function stopRichPresence() {
  try {
    void client?.destroy()
  } catch {
    /* ignorar errores al cerrar */
  }
  client = null
  ready = false
}
