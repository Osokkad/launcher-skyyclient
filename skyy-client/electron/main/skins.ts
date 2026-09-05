import { app, ipcMain } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { emitLog } from './console'

export type SkinModel = 'classic' | 'slim'

export interface SavedSkin {
  id: string
  name: string
  model: SkinModel
  createdAt: number
  dataUrl: string
}

interface SkinsIndex {
  active: string | null
  skins: Array<Omit<SavedSkin, 'dataUrl'>>
}

const APP_DATA = path.join(app.getPath('appData'), '.skyyclient')
const SKINS_DIR = path.join(APP_DATA, 'skins')
const INDEX_FILE = path.join(SKINS_DIR, 'index.json')

// IDs se generan con crypto.randomUUID() → sólo hex + guiones. Cualquier otra cosa
// (p. ej. "../..") es un intento de path traversal y se rechaza en skinPath().
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function ensureDir() {
  try {
    fs.mkdirSync(SKINS_DIR, { recursive: true })
  } catch { /* la carpeta ya existe */ }
}

export function getSkinsDir(): string {
  ensureDir()
  return SKINS_DIR
}

export function getActiveSkinFile(): { id: string; model: SkinModel; path: string; name: string } | null {
  const index = readIndex()
  if (!index.active) return null
  const meta = index.skins.find((s) => s.id === index.active)
  if (!meta) return null
  const p = skinPath(index.active)
  if (!fs.existsSync(p)) return null
  return { id: meta.id, model: meta.model, path: p, name: meta.name }
}

function readIndex(): SkinsIndex {
  ensureDir()
  try {
    if (!fs.existsSync(INDEX_FILE)) return { active: null, skins: [] }
    const raw = fs.readFileSync(INDEX_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as SkinsIndex
    return {
      active: parsed.active ?? null,
      skins: Array.isArray(parsed.skins) ? parsed.skins : [],
    }
  } catch {
    return { active: null, skins: [] }
  }
}

function writeIndex(index: SkinsIndex) {
  ensureDir()
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2), 'utf-8')
}

function skinPath(id: string) {
  if (!UUID_RE.test(id)) throw new Error('Skin id inválido')
  return path.join(SKINS_DIR, `${id}.png`)
}

function toDataUrl(buffer: Buffer): string {
  return `data:image/png;base64,${buffer.toString('base64')}`
}

function loadSkin(id: string): SavedSkin | null {
  const index = readIndex()
  const meta = index.skins.find((s) => s.id === id)
  if (!meta) return null
  try {
    const buf = fs.readFileSync(skinPath(id))
    return { ...meta, dataUrl: toDataUrl(buf) }
  } catch {
    return null
  }
}

function listAll(): { active: string | null; skins: SavedSkin[] } {
  const index = readIndex()
  const skins: SavedSkin[] = []
  for (const meta of index.skins) {
    try {
      const buf = fs.readFileSync(skinPath(meta.id))
      skins.push({ ...meta, dataUrl: toDataUrl(buf) })
    } catch {
      // archivo faltante — se ignora
    }
  }
  return { active: index.active, skins }
}

function isValidSkinDimensions(buffer: Buffer): boolean {
  // PNG mínimo: firma (8) + IHDR (25). Ancho/alto en offsets 16-23 big-endian.
  if (buffer.length < 24) return false
  const width = buffer.readUInt32BE(16)
  const height = buffer.readUInt32BE(20)
  // Skins válidas: 64x64 (nueva), 64x32 (legacy)
  return width === 64 && (height === 64 || height === 32)
}

function saveSkin(input: { name: string; model: SkinModel; data: ArrayBuffer }): SavedSkin {
  const buffer = Buffer.from(input.data)
  if (!isValidSkinDimensions(buffer)) {
    throw new Error('Skin inválida: debe ser PNG 64x64 o 64x32')
  }
  const id = crypto.randomUUID()
  const name = (input.name || 'Skin').slice(0, 40)
  const model: SkinModel = input.model === 'slim' ? 'slim' : 'classic'

  ensureDir()
  fs.writeFileSync(skinPath(id), buffer)

  const index = readIndex()
  const meta = { id, name, model, createdAt: Date.now() }
  index.skins.unshift(meta)
  // Si es la primera, activarla automáticamente
  if (!index.active) index.active = id
  writeIndex(index)

  return { ...meta, dataUrl: toDataUrl(buffer) }
}

function deleteSkin(id: string): void {
  if (!UUID_RE.test(id)) throw new Error('Skin id inválido')
  const index = readIndex()
  const exists = index.skins.some((s) => s.id === id)
  if (!exists) return
  index.skins = index.skins.filter((s) => s.id !== id)
  if (index.active === id) index.active = index.skins[0]?.id ?? null
  writeIndex(index)
  try {
    fs.unlinkSync(skinPath(id))
  } catch { /* ya no existe */ }
}

function setActive(id: string | null): void {
  const index = readIndex()
  if (id && !index.skins.some((s) => s.id === id)) {
    throw new Error('Skin no encontrada')
  }
  index.active = id
  writeIndex(index)
  if (id) copyActiveToVersions(id)
}

/**
 * Copia la skin activa a la carpeta compartida de .minecraft para que mods
 * como CustomSkinLoader / SkinFix la puedan leer con cualquier versión.
 */
function copyActiveToVersions(id: string) {
  try {
    const active = skinPath(id)
    if (!fs.existsSync(active)) return

    // Carpeta compartida .skyyclient/game/skins
    const shared = path.join(APP_DATA, 'game', 'skins')
    fs.mkdirSync(shared, { recursive: true })
    fs.copyFileSync(active, path.join(shared, 'active.png'))

    // También a la carpeta estándar de Minecraft si existe
    const mcDir = path.join(app.getPath('appData'), '.minecraft', 'skins')
    try {
      fs.mkdirSync(mcDir, { recursive: true })
      fs.copyFileSync(active, path.join(mcDir, 'skyy-active.png'))
    } catch { /* .minecraft puede no existir */ }
  } catch (err) {
    emitLog('WARNING', `No se pudo propagar skin activa: ${(err as Error).message}`)
  }
}

export function registerSkinsIpc() {
  ipcMain.handle('skins:list', () => listAll())

  ipcMain.handle('skins:get', (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid skin id')
    return loadSkin(id)
  })

  ipcMain.handle('skins:save', (_e, payload: unknown) => {
    if (!payload || typeof payload !== 'object') throw new Error('Invalid payload')
    const p = payload as { name: string; model: SkinModel; data: ArrayBuffer }
    const saved = saveSkin(p)
    emitLog('INFO', `Skin guardada: ${saved.name}`)
    return saved
  })

  ipcMain.handle('skins:delete', (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid skin id')
    deleteSkin(id)
    return listAll()
  })

  ipcMain.handle('skins:setActive', (_e, id: string | null) => {
    if (id !== null && typeof id !== 'string') throw new Error('Invalid skin id')
    setActive(id)
    return listAll()
  })
}
