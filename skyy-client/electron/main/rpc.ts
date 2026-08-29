import { Client } from '@xhayper/discord-rpc'
import { emitLog } from './console'

// ============================================================
// DISCORD RICH PRESENCE
//
// Muestra en el perfil de Discord del usuario que está usando
// SKYY CLIENT ("Jugando SKYY CLIENT · En el launcher").
//
// El CLIENT_ID es el de la aplicación de Discord del launcher.
// Para que se vean los iconos, hay que subir las imágenes en:
//   Discord Developer Portal → Rich Presence → Art Assets
//   con las claves: "skyy_logo" (imagen grande) y "minecraft" (opcional)
// ============================================================

const CLIENT_ID = '1542876598825517066'

let client: Client | null = null
let ready = false
let startTimestamp = Date.now()

// Estado actual para poder re-aplicarlo si reconecta
let current: { details: string; state: string; smallKey?: string; smallText?: string } = {
  details: 'En el launcher',
  state: 'Explorando SKYY CLIENT',
}

async function apply() {
  if (!client || !ready) return
  try {
    await client.user?.setActivity({
      details: current.details,
      state: current.state,
      startTimestamp,
      largeImageKey: 'skyy_logo',
      largeImageText: 'SKYY CLIENT',
      smallImageKey: current.smallKey,
      smallImageText: current.smallText,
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
    startTimestamp = Date.now()
    emitLog('INFO', 'Discord Rich Presence conectado')
    void apply()
  })

  client.login().catch((err) => {
    // Discord no está abierto: no es un error fatal, simplemente no hay RPC
    emitLog('INFO', `Rich Presence no disponible (¿Discord cerrado?): ${err instanceof Error ? err.message : String(err)}`)
    client = null
  })
}

/** Estado cuando el usuario está jugando una versión. */
export function setPlaying(versionId: string) {
  startTimestamp = Date.now()
  current = {
    details: 'Jugando Minecraft',
    state: versionId,
    smallKey: 'minecraft',
    smallText: `Versión ${versionId}`,
  }
  void apply()
}

/** Estado cuando el usuario está navegando el launcher. */
export function setIdle() {
  current = {
    details: 'En el launcher',
    state: 'Explorando SKYY CLIENT',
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
