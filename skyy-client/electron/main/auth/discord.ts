import http from 'node:http'
import { URL } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import { app, shell } from 'electron'
import { emitLog } from '../console'
import type { MicrosoftAccount } from '../../../src/types'

// ============================================================
// DISCORD OAUTH2 CONFIGURATION
//
// Los secrets NO se ponen en el codigo fuente. Se cargan desde
// variables de entorno o desde un archivo `.env` local (que esta
// ignorado por git via .gitignore). Configuralas de esta forma:
//
// 1. Crear una Application en https://discord.com/developers/applications
// 2. Copiar Client ID y Client Secret a un archivo `.env`
//    (copia `.env.example` y completa los valores)
// 3. En OAuth2 → General → Redirects, agregar:
//    http://localhost:PORT/callback  (el puerto se asigna solo)
//
// IMPORTANTE: Si un secret ya quedo expuesto en un repo, debe
// REGENERARSE desde el Developer Portal. Nunca dejar secrets
// hardcodeados en el codigo.
// ============================================================

function loadEnv() {
  // Rutas donde buscamos el `.env`. Incluimos las de la app EMPAQUETADA
  // (resourcesPath y junto al .exe) para que las credenciales de Discord
  // funcionen en las copias distribuidas y no solo en desarrollo.
  const exeDir = (() => {
    try {
      return path.dirname(app.getPath('exe'))
    } catch {
      return ''
    }
  })()
  const candidates = [
    path.join(process.cwd(), '.env'),
    exeDir && path.join(exeDir, '.env'),
    process.resourcesPath && path.join(process.resourcesPath, '.env'),
    process.resourcesPath && path.join(process.resourcesPath, 'resources', '.env'),
    path.join(app.getAppPath(), '.env'),
    path.join(app.getAppPath(), 'resources', '.env'),
    path.join(app.getPath('userData'), '.env'),
  ].filter(Boolean) as string[]
  for (const file of candidates) {
    try {
      if (!fs.existsSync(file)) continue
      const content = fs.readFileSync(file, 'utf-8')
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line || line.startsWith('#') || !line.includes('=')) continue
        const idx = line.indexOf('=')
        const key = line.slice(0, idx).trim()
        let value = line.slice(idx + 1).trim()
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1)
        }
        if (!(key in process.env)) process.env[key] = value
      }
      break
    } catch {
      // ignorar archivos .env ilegibles
    }
  }
}

loadEnv()

const DISCORD_CLIENT_ID = process.env.SKYY_DISCORD_CLIENT_ID || ''
const DISCORD_CLIENT_SECRET = process.env.SKYY_DISCORD_CLIENT_SECRET || ''
const REDIRECT_PORT = 29347
const SCOPE = 'identify'
const DISCORD_SERVER_INVITE = process.env.SKYY_DISCORD_SERVER_INVITE || 'https://discord.com/invite/u2KXcKdQTR'

interface DiscordTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  scope: string
}

interface DiscordUser {
  id: string
  username: string
  discriminator: string
  avatar: string | null
  global_name: string | null
}

function getStoredAccount(): MicrosoftAccount | null {
  try {
    const fs = require('node:fs') as typeof import('node:fs')
    const path = require('node:path') as typeof import('node:path')
    const filePath = path.join(app.getPath('appData'), '.skyyclient', 'skyy-auth.json')
    if (!fs.existsSync(filePath)) return null
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as MicrosoftAccount
  } catch {
    return null
  }
}

function storeAccount(account: MicrosoftAccount) {
  const fs = require('node:fs') as typeof import('node:fs')
  const path = require('node:path') as typeof import('node:path')
  const dir = path.join(app.getPath('appData'), '.skyyclient')
  fs.mkdirSync(dir, { recursive: true })
  const filePath = path.join(dir, 'skyy-auth.json')
  fs.writeFileSync(filePath, JSON.stringify(account, null, 2), 'utf-8')
}

async function exchangeCode(code: string, redirectUri: string): Promise<DiscordTokenResponse> {
  const params = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    client_secret: DISCORD_CLIENT_SECRET,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  })

  const res = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Discord token exchange failed: ${res.status} ${text}`)
  }

  return (await res.json()) as DiscordTokenResponse
}

async function fetchDiscordUser(accessToken: string): Promise<DiscordUser> {
  const res = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) throw new Error(`Discord user fetch failed: ${res.status}`)
  return (await res.json()) as DiscordUser
}

function avatarUrl(userId: string, avatarHash: string): string {
  const ext = avatarHash.startsWith('a_') ? 'gif' : 'png'
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}?size=128`
}

export async function discordLogin(): Promise<MicrosoftAccount | null> {
  // Abre el servidor de Discord de la comunidad siempre
  if (DISCORD_SERVER_INVITE) {
    await shell.openExternal(DISCORD_SERVER_INVITE)
  }

  if (!DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET) {
    emitLog(
      'WARNING',
      'Discord OAuth no configurado. Configura SKYY_DISCORD_CLIENT_ID y SKYY_DISCORD_CLIENT_SECRET.'
    )
    return null
  }

  try {
    emitLog('INFO', 'Iniciando login con Discord')

    // Start a temporary server to catch the callback
    const { port, server, waitForCode } = await startCallbackServer()

    const redirectUri = `http://localhost:${port}/callback`
    const authUrl =
      `https://discord.com/api/oauth2/authorize?` +
      new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: SCOPE,
      }).toString()

    // Abrir en el navegador del sistema (mas confiable que ventana embebida)
    await shell.openExternal(authUrl)

    // Esperar a que el servidor local reciba el callback
    const code = await waitForCode

    server.close()

    if (!code) {
      emitLog('WARNING', 'Discord login cancelado o sin codigo')
      return null
    }

    emitLog('INFO', 'Intercambiando codigo de Discord por token')

    const tokenResponse = await exchangeCode(code, redirectUri)
    const discordUser = await fetchDiscordUser(tokenResponse.access_token)

    const account: MicrosoftAccount = {
      username: discordUser.global_name || discordUser.username,
      uuid: `discord-${discordUser.id}`,
      accessToken: tokenResponse.access_token,
      avatar: discordUser.avatar ? avatarUrl(discordUser.id, discordUser.avatar) : undefined,
      expiresAt: Date.now() + tokenResponse.expires_in * 1000,
    }

    storeAccount(account)
    emitLog('INFO', `Discord login exitoso: ${account.username}`)

    // Abrir link de invitacion al servidor de Discord
    if (DISCORD_SERVER_INVITE) {
      emitLog('INFO', `Abriendo invitacion al servidor: ${DISCORD_SERVER_INVITE}`)
      await shell.openExternal(DISCORD_SERVER_INVITE)
    }

    return account
  } catch (error) {
    emitLog('ERROR', `Discord login failed: ${error instanceof Error ? error.message : String(error)}`)
    return null
  }
}

function startCallbackServer(): Promise<{
  port: number
  server: http.Server
  waitForCode: Promise<string | null>
}> {
  return new Promise((resolve) => {
    let codeResolver: (code: string | null) => void
    const codePromise = new Promise<string | null>((res) => {
      codeResolver = res
    })

    const server = http.createServer((req, res) => {
      const url = new URL(req.url || '/', `http://localhost`)
      if (url.pathname === '/callback') {
        const code = url.searchParams.get('code')
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end('<html><body><h2 style="font-family:sans-serif">Sesion iniciada correctamente. Ya puedes cerrar esta ventana.</h2></body></html>')
        codeResolver(code)
      } else {
        res.writeHead(404)
        res.end('Not found')
      }
    })

    server.listen(REDIRECT_PORT, '127.0.0.1', () => {
      const addr = server.address()
      const port = typeof addr === 'object' && addr ? addr.port : REDIRECT_PORT
      resolve({ port, server, waitForCode: codePromise })
    })
  })
}
