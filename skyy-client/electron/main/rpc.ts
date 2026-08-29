import { Client } from '@xhayper/discord-rpc'
import { emitLog } from './console'

// ============================================================
// DISCORD RICH PRESENCE — SKYY CLIENT
//
// Muestra en el perfil de Discord del usuario una tarjeta bonita
// con imágenes, tiempo transcurrido y DOS BOTONES clicables que
// llevan a la comunidad de Discord y a la descarga del launcher.
//
// ── IMÁGENES (Art Assets) ────────────────────────────────────
// Para que se vean los iconos hay que subirlos UNA vez en:
//   Discord Developer Portal → tu app → Rich Presence → Art Assets
// con estas claves EXACTAS:
//   • "skyy_logo"  → logo grande del launcher (imagen principal)
//   • "minecraft"  → icono chico de Minecraft (cuando se juega)
//   • "estrella"   → icono chico decorativo (cuando está en el menú)
// (Si una clave no existe todavía, Discord simplemente no la muestra.)
// ============================================================

const CLIENT_ID = '1542876598825517066'
const DISCORD_INVITE = 'https://discord.gg/VrETNfpeRC'
const DOWNLOAD_URL = 'https://github.com/SkyyClient/launcher-updates/releases/latest'

// Los dos botones clicables que aparecen en el perfil.
// (label ≤ 32 caracteres; Discord no renderiza emojis en los botones.)
const BUTTONS = [
  { label: 'Unirse a la comunidad', url: DISCORD_INVITE },
  { label: 'Descargar SKYY CLIENT', url: DOWNLOAD_URL },
]

let client: Client | null = null
let ready = false
// Marca el inicio de la sesión: el "tiempo transcurrido" cuenta desde
// que se abrió el launcher (no se reinicia al entrar a una versión).
const sessionStart = Date.now()

// Estado actual (details/state/imagen chica) para re-aplicarlo al reconectar.
let current: {
  details: string
  state: string
  smallImageKey?: string
  smallImageText?: string
} = {
  details: '🌌 En el launcher',
  state: 'Elevate Your Game ✨',
  smallImageKey: 'estrella',
  smallImageText: 'En el menú principal',
}

async function apply() {
  if (!client || !ready) return
  try {
    await client.user?.setActivity({
      details: current.details,
      state: current.state,
      startTimestamp: sessionStart,
      largeImageKey: 'skyy_logo',
      largeImageText: 'SKYY CLIENT · El launcher definitivo de Minecraft',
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
    emitLog('INFO', 'Discord Rich Presence conectado ✨')
    void apply()
  })

  client.login().catch((err) => {
    // Discord no está abierto: no es un error fatal, simplemente no hay RPC.
    emitLog('INFO', `Rich Presence no disponible (¿Discord cerrado?): ${err instanceof Error ? err.message : String(err)}`)
    client = null
  })
}

/** Estado cuando el usuario está jugando una versión. */
export function setPlaying(versionId: string) {
  current = {
    details: '⛏️ Jugando Minecraft',
    state: `Versión ${versionId}`,
    smallImageKey: 'minecraft',
    smallImageText: `Minecraft ${versionId}`,
  }
  void apply()
}

/** Estado cuando el usuario está navegando el launcher. */
export function setIdle() {
  current = {
    details: '🌌 En el launcher',
    state: 'Elevate Your Game ✨',
    smallImageKey: 'estrella',
    smallImageText: 'En el menú principal',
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
