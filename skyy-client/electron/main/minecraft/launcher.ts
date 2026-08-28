import fs from 'node:fs'
import path from 'node:path'
import { spawn, type ChildProcess } from 'node:child_process'
import type { MinecraftProfile, MicrosoftAccount } from '../../../src/types'
import { getVersionsDir, getMinecraftDir } from './versions'
import { getStoredAccount } from '../auth/microsoft'
import { emitLog, subscribeToLogs } from '../console'

interface VersionManifest {
  id: string
  mainClass: string
  libraries: Array<{
    downloads?: { artifact?: { path: string } }
    natives?: Record<string, string>
  }>
  assetIndex: { id: string }
  arguments?: {
    game?: Array<string | { rules?: Array<{ action: string; os?: { name?: string } }>; value: string | string[] }>
    jvm?: Array<string | { rules?: Array<{ action: string; os?: { name?: string } }>; value: string | string[] }>
  }
  minecraftArguments?: string
  javaVersion?: { majorVersion: number }
}

let gameProcess: ChildProcess | null = null

function buildClasspath(meta: VersionManifest): string {
  const libsDir = path.join(getMinecraftDir(), 'libraries')
  const cp: string[] = []

  for (const lib of meta.libraries) {
    const artifact = lib.downloads?.artifact
    if (!artifact) continue
    const full = path.join(libsDir, artifact.path)
    if (fs.existsSync(full)) cp.push(full)
  }

  // Version jar
  const versionJar = path.join(getVersionsDir(), meta.id, `${meta.id}.jar`)
  if (fs.existsSync(versionJar)) cp.push(versionJar)

  // Add a mod loader jar if present (fabric/forge placed in version dir)
  const loaderJar = path.join(getVersionsDir(), meta.id, `${meta.id}-loader.jar`)
  if (fs.existsSync(loaderJar)) cp.push(loaderJar)

  return cp.join(process.platform === 'win32' ? ';' : ':')
}

function resolveGameArgs(
  meta: VersionManifest,
  profile: MinecraftProfile,
  account: MicrosoftAccount
): string[] {
  const args: string[] = []
  let legacy = ''

  const pushValue = (
    value: string | string[],
    rules?: Array<{ action: string; os?: { name?: string } }>
  ) => {
    if (rules) {
      // Evaluate OS rules (simplified: only check os.name == current)
      const currentOs = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux'
      let allow = true
      for (const rule of rules) {
        const osMatches = !rule.os || rule.os.name === currentOs
        if (rule.action === 'allow' && !osMatches) allow = false
        if (rule.action === 'disallow' && osMatches) allow = false
      }
      if (!allow) return
    }
    const values = Array.isArray(value) ? value : [value]
    for (const v of values) {
      if (v.includes('${')) legacy += `${v} `
      else args.push(v)
    }
  }

  if (meta.arguments?.game) {
    for (const arg of meta.arguments.game) {
      if (typeof arg === 'string') {
        if (arg.includes('${')) legacy += `${arg} `
        else args.push(arg)
      } else {
        pushValue(arg.value, arg.rules)
      }
    }
  }

  // Substitute tokens
  const tokens: Record<string, string> = {
    auth_player_name: account.username,
    version_name: meta.id,
    game_directory: profile.gameDir || getMinecraftDir(),
    assets_root: path.join(getMinecraftDir(), 'assets'),
    assets_index_name: meta.assetIndex.id,
    auth_uuid: account.uuid,
    auth_access_token: account.accessToken,
    clientid: 'skyy-client',
    auth_xuid: '',
    user_type: 'msa',
    version_type: 'release',
    user_properties: '{}',
  }

  const substituted = (legacy + ' ' + args.join(' '))
    .trim()
    .split(/\s+/)
    .map((arg) => {
      let replaced = arg
      for (const [key, value] of Object.entries(tokens)) {
        replaced = replaced.replaceAll(`\${${key}}`, value)
      }
      return replaced
    })
    .filter(Boolean)

  return substituted
}

function resolveJvmArgs(
  meta: VersionManifest,
  profile: MinecraftProfile
): string[] {
  const jvm: string[] = []
  let legacy = ''

  const nativesDir = path.join(
    getMinecraftDir(),
    'natives',
    meta.id,
    process.platform === 'win32' ? 'windows' : process.platform
  )

  if (meta.arguments?.jvm) {
    for (const arg of meta.arguments.jvm) {
      if (typeof arg === 'string') {
        if (arg.includes('${')) legacy += `${arg} `
        else jvm.push(arg)
      } else {
        const value = Array.isArray(arg.value) ? arg.value : [arg.value]
        for (const v of value) {
          if (arg.rules) {
            const currentOs = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux'
            let allow = true
            for (const rule of arg.rules) {
              const osMatches = !rule.os || rule.os.name === currentOs
              if (rule.action === 'allow' && !osMatches) allow = false
              if (rule.action === 'disallow' && osMatches) allow = false
            }
            if (allow) jvm.push(v)
          } else {
            jvm.push(v)
          }
        }
      }
    }
  }

  const tokens: Record<string, string> = {
    natives_directory: nativesDir,
    launcher_name: 'skyy-client',
    launcher_version: '1.0.0',
    classpath: buildClasspath(meta),
    classpath_separator: process.platform === 'win32' ? ';' : ':',
    library_directory: path.join(getMinecraftDir(), 'libraries'),
  }

  const base = [
    ...jvm,
    ...legacy.trim().split(/\s+/),
  ]
    .map((arg) => {
      let replaced = arg
      for (const [key, value] of Object.entries(tokens)) {
        replaced = replaced.replaceAll(`\${${key}}`, value)
      }
      return replaced
    })
    .filter((arg) => arg.includes('-') || arg.includes(':'))

  // Memory args
  const maxMem = profile.memory * 1024
  const minMem = Math.min(256, maxMem)

  const command = [
    ...base,
    `-Xmx${maxMem}M`,
    `-Xms${minMem}M`,
    ...(profile.jvmArgs ?? []),
    '-Djava.library.path=' +
      (base.find((a) => a.includes('natives_directory'))?.replace('${natives_directory}', nativesDir) ?? nativesDir),
    meta.mainClass,
  ]

  return command.filter(Boolean)
}

export async function launchProfile(
  profileId: string
): Promise<{ success: boolean; error?: string }> {
  const account = await getStoredAccount()
  if (!account) {
    emitLog('ERROR', 'No Microsoft account logged in')
    return { success: false, error: 'Inicia sesión para jugar' }
  }

  const { getProfiles } = await import('../database/database')
  const profile = getProfiles().find((p) => p.id === profileId)
  if (!profile) {
    emitLog('ERROR', `Profile not found: ${profileId}`)
    return { success: false, error: 'Perfil no encontrado' }
  }

  const metaPath = path.join(getVersionsDir(), profile.version, `${profile.version}.json`)
  if (!fs.existsSync(metaPath)) {
    emitLog('ERROR', `Version ${profile.version} is not installed`)
    return { success: false, error: 'La versión no está instalada' }
  }

  let meta: VersionManifest
  try {
    meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as VersionManifest
  } catch (error) {
    emitLog('ERROR', `Invalid version manifest: ${error instanceof Error ? error.message : String(error)}`)
    return { success: false, error: 'Manifest de versión inválido' }
  }

  // Check Java requirement
  const javaVersion = meta.javaVersion?.majorVersion ?? 8
  emitLog('INFO', `Launch requires Java ${javaVersion}`)

  let javaExe = profile.javaPath
  if (!javaExe) {
    const { detectJava } = await import('./java')
    const detected = detectJava()
    javaExe = detected?.path ?? 'java'
  }

  const gameDir = profile.gameDir || getMinecraftDir()
  fs.mkdirSync(gameDir, { recursive: true })

  const classpath = buildClasspath(meta)
  const gameArgs = resolveGameArgs(meta, profile, account)
  const jvmArgs = resolveJvmArgs(meta, profile)

  // jvmArgs last element is mainClass
  const mainClass = jvmArgs.pop()!
  const memory = `-Xmx${profile.memory * 1024}M`

  const fullArgs = [
    memory,
    ...profile.jvmArgs ?? [],
    '-Djava.library.path=' + path.join(getMinecraftDir(), 'natives', meta.id, process.platform === 'win32' ? 'windows' : process.platform),
    '-cp', classpath,
    mainClass,
    ...gameArgs,
  ]

  emitLog('INFO', `Launching ${profile.name} (${profile.version}${profile.modLoader !== 'vanilla' ? ' + ' + profile.modLoader : ''})`)
  emitLog('INFO', `Java: ${javaExe}`)
  emitLog('INFO', `Working directory: ${gameDir}`)

  try {
    gameProcess = spawn(javaExe, fullArgs, {
      cwd: gameDir,
      windowsHide: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (error) {
    emitLog('ERROR', `Failed to spawn Java: ${error instanceof Error ? error.message : String(error)}`)
    return { success: false, error: 'Error al iniciar Java' }
  }

  gameProcess.stdout?.on('data', (data: Buffer) => {
    for (const line of data.toString().split(/\r?\n/)) {
      if (line.trim()) emitLog('INFO', line)
    }
  })
  gameProcess.stderr?.on('data', (data: Buffer) => {
    for (const line of data.toString().split(/\r?\n/)) {
      if (!line.trim()) continue
      const text = line.trim()
      if (/error|exception|failed/i.test(text)) emitLog('ERROR', text)
      else emitLog('WARNING', text)
    }
  })

  gameProcess.on('error', (error) => {
    emitLog('ERROR', `Minecraft process error: ${error.message}`)
  })

  gameProcess.on('exit', (code) => {
    emitLog('INFO', `Minecraft exited with code ${code}`)
    gameProcess = null
  })

  return { success: true }
}

export function stopGame(): Promise<void> {
  return new Promise((resolve) => {
    if (gameProcess) {
      gameProcess.kill()
      gameProcess = null
      emitLog('INFO', 'Minecraft process stopped')
    }
    resolve()
  })
}
