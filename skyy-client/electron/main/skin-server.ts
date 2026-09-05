import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { app } from 'electron'
import { emitLog } from './console'
import { getActiveSkinFile } from './skins'
import { getStoredAccount } from './auth/microsoft'

const AUTHLIB_VERSION = '1.2.5'
const AUTHLIB_URL = `https://github.com/yushijinhun/authlib-injector/releases/download/v${AUTHLIB_VERSION}/authlib-injector-${AUTHLIB_VERSION}.jar`

let serverPort: number | null = null
let httpServer: http.Server | null = null

function authlibDir(): string {
  const dir = path.join(app.getPath('appData'), '.skyyclient', 'authlib')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function authlibJarPath(): string {
  return path.join(authlibDir(), `authlib-injector-${AUTHLIB_VERSION}.jar`)
}

async function download(url: string, dest: string): Promise<void> {
  const https = await import('node:https')
  return new Promise((resolve, reject) => {
    const doGet = (target: string, redirects = 0) => {
      https.get(target, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          if (redirects > 5) return reject(new Error('Too many redirects'))
          return doGet(res.headers.location, redirects + 1)
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode}`))
        }
        const tmp = dest + '.part'
        const file = fs.createWriteStream(tmp)
        res.pipe(file)
        file.on('finish', () => {
          file.close(() => {
            fs.renameSync(tmp, dest)
            resolve()
          })
        })
        file.on('error', reject)
      }).on('error', reject)
    }
    doGet(url)
  })
}

export async function ensureAuthlibInjector(): Promise<string | null> {
  const jar = authlibJarPath()
  if (fs.existsSync(jar) && fs.statSync(jar).size > 100 * 1024) return jar
  try {
    emitLog('INFO', `Descargando authlib-injector ${AUTHLIB_VERSION}…`)
    await download(AUTHLIB_URL, jar)
    emitLog('INFO', `authlib-injector listo: ${jar}`)
    return jar
  } catch (err) {
    emitLog('ERROR', `No se pudo descargar authlib-injector: ${(err as Error).message}`)
    return null
  }
}

function stripDashes(uuid: string): string {
  return uuid.replace(/-/g, '')
}

function buildTexturesProperty(base: {
  uuid: string
  name: string
  skinUrl: string
  model: 'classic' | 'slim'
}): string {
  const payload = {
    timestamp: Date.now(),
    profileId: stripDashes(base.uuid),
    profileName: base.name,
    textures: {
      SKIN: {
        url: base.skinUrl,
        ...(base.model === 'slim' ? { metadata: { model: 'slim' } } : {}),
      },
    },
  }
  return Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64')
}

function json(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

function textureHashFromFile(file: string): string {
  const buf = fs.readFileSync(file)
  return crypto.createHash('sha256').update(buf).digest('hex')
}

async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse) {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`)
  const pathname = url.pathname

  // Root meta (authlib-injector consulta al arrancar)
  if (pathname === '/' || pathname === '') {
    return json(res, 200, {
      meta: {
        serverName: 'SKYY CLIENT',
        implementationName: 'skyy-skin-server',
        implementationVersion: '1.0.0',
        'feature.non_email_login': true,
      },
      skinDomains: ['127.0.0.1', 'localhost', '.localhost'],
      // Sin signaturePublickey — modo unsigned
    })
  }

  // Traducción nombre -> perfil (bulk)
  if (pathname === '/api/profiles/minecraft' && req.method === 'POST') {
    const account = await getStoredAccount()
    let body = ''
    let bytes = 0
    // Cap de 16KB — un batch legítimo de nombres son ~100 chars cada uno.
    // Sin cap, cualquier proceso local (mod malicioso corriendo con la JVM,
    // otro launcher, browser en dev) puede tirar el proceso mandando GBs.
    const MAX_BODY = 16 * 1024
    let aborted = false
    req.on('data', (c: Buffer) => {
      if (aborted) return
      bytes += c.length
      if (bytes > MAX_BODY) {
        aborted = true
        try { res.writeHead(413, { 'Content-Type': 'application/json' }); res.end('{"error":"PayloadTooLarge"}') } catch { /* ignore */ }
        req.destroy()
        return
      }
      body += c.toString('utf-8')
    })
    req.on('end', () => {
      if (aborted) return
      try {
        const names = JSON.parse(body) as string[]
        if (!account) return json(res, 200, [])
        const match = names.find((n) => n.toLowerCase() === account.username.toLowerCase())
        if (!match) return json(res, 200, [])
        json(res, 200, [{ id: stripDashes(account.uuid), name: account.username }])
      } catch {
        json(res, 400, { error: 'IllegalArgumentException' })
      }
    })
    return
  }

  // Traducción nombre -> perfil (single)
  const nameMatch = pathname.match(/^\/api\/profiles\/minecraft\/(.+)$/)
  if (nameMatch) {
    const account = await getStoredAccount()
    const asked = decodeURIComponent(nameMatch[1])
    if (!account || asked.toLowerCase() !== account.username.toLowerCase()) {
      res.writeHead(204).end()
      return
    }
    return json(res, 200, { id: stripDashes(account.uuid), name: account.username })
  }

  // Perfil con texturas
  const profileMatch = pathname.match(/^\/sessionserver\/session\/minecraft\/profile\/([0-9a-fA-F-]{32,36})$/)
  if (profileMatch) {
    const uuid = profileMatch[1]
    const account = await getStoredAccount()
    if (!account || stripDashes(account.uuid) !== stripDashes(uuid)) {
      res.writeHead(204).end()
      return
    }
    const skin = getActiveSkinFile()
    if (!skin) {
      // Perfil sin skin activa
      return json(res, 200, {
        id: stripDashes(account.uuid),
        name: account.username,
        properties: [],
      })
    }
    const hash = textureHashFromFile(skin.path)
    const skinUrl = `http://127.0.0.1:${serverPort}/textures/${hash}.png`
    const value = buildTexturesProperty({
      uuid: account.uuid,
      name: account.username,
      skinUrl,
      model: skin.model,
    })
    return json(res, 200, {
      id: stripDashes(account.uuid),
      name: account.username,
      properties: [{ name: 'textures', value }],
    })
  }

  // Servir la PNG
  const textureMatch = pathname.match(/^\/textures\/([0-9a-f]{64})\.png$/)
  if (textureMatch) {
    const skin = getActiveSkinFile()
    if (!skin) {
      res.writeHead(404).end()
      return
    }
    const hash = textureHashFromFile(skin.path)
    if (hash !== textureMatch[1]) {
      // Skin cambió — devolver la actual con Location al nuevo hash
      res.writeHead(302, {
        Location: `/textures/${hash}.png`,
      })
      res.end()
      return
    }
    const buf = fs.readFileSync(skin.path)
    res.writeHead(200, {
      'Content-Type': 'image/png',
      'Content-Length': String(buf.length),
      'Cache-Control': 'no-cache',
    })
    res.end(buf)
    return
  }

  // Estado de servidor auth (Minecraft algunas veces hace GET a /authserver)
  if (pathname === '/authserver' || pathname.startsWith('/authserver/')) {
    return json(res, 200, {})
  }

  // Fallback
  res.writeHead(404, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: 'NotFound', path: pathname }))
}

export async function startSkinServer(): Promise<number | null> {
  if (httpServer && serverPort) return serverPort
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      handleRequest(req, res).catch((err) => {
        emitLog('ERROR', `Skin-server error: ${err.message}`)
        try { res.writeHead(500).end() } catch { /* stream cerrado */ }
      })
    })
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      if (!addr || typeof addr === 'string') {
        emitLog('ERROR', 'Skin-server no obtuvo puerto')
        resolve(null)
        return
      }
      serverPort = addr.port
      httpServer = server
      emitLog('INFO', `Skin-server escuchando en http://127.0.0.1:${serverPort}`)
      resolve(serverPort)
    })
    server.on('error', (err) => {
      emitLog('ERROR', `Skin-server no pudo iniciar: ${err.message}`)
      resolve(null)
    })
  })
}

export function getSkinServerUrl(): string | null {
  return serverPort ? `http://127.0.0.1:${serverPort}` : null
}

export async function prepareSkinInjection(): Promise<{ jvmArgs: string[] } | null> {
  // Si no hay skin activa, no inyectamos nada
  const skin = getActiveSkinFile()
  if (!skin) return null

  const jar = await ensureAuthlibInjector()
  if (!jar) return null

  const port = await startSkinServer()
  if (!port) return null

  return {
    jvmArgs: [
      `-javaagent:${jar}=http://127.0.0.1:${port}`,
      `-Dauthlibinjector.side=client`,
      `-Dauthlibinjector.noShowServerName`,
    ],
  }
}
