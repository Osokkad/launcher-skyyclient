import fs from 'node:fs'
import path from 'node:path'
import { getVersionsDir, getVersionManifestUrl } from './versions'
import { downloadFile } from './downloader'
import { emitLog } from '../console'
import type { InstalledVersion } from '../../../src/types'

interface VersionManifest {
  id: string
  downloads: {
    client?: { url: string; size: number }
    server?: { url: string; size: number }
  }
  libraries?: Array<{ name: string; downloads?: { artifact?: { url: string; size: number; path: string } } }>
  assetIndex?: { id: string; url: string }
}

export async function installVersion(id: string): Promise<InstalledVersion> {
  emitLog('INFO', `Starting installation of version ${id}`)

  const taskId = `version-${id}`
  const versionDir = path.join(getVersionsDir(), id)
  const jarName = `${id}.jar`
  const jarPath = path.join(versionDir, jarName)
  const jsonPath = path.join(versionDir, `${id}.json`)
  fs.mkdirSync(versionDir, { recursive: true })

  const manifestUrl = await getVersionManifestUrl(id)

  try {
    // 1. Download the version manifest JSON
    emitLog('INFO', `Downloading version JSON: ${id}`)
    await downloadFile(manifestUrl, jsonPath, {
      taskId: `${taskId}-json`,
      name: `${id} (version json)`,
      category: 'version',
    })

    // 2. Parse and download the client jar
    const json = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as VersionManifest

    if (json.downloads?.client?.url) {
      emitLog('INFO', `Downloading client jar: ${id}`)
      await downloadFile(json.downloads.client.url, jarPath, {
        taskId: `${taskId}-jar`,
        name: `${id} (client)`,
        category: 'client',
        expectedSize: json.downloads.client.size,
      })
    }

    // 3. Download libraries
    const libraries = json.libraries ?? []
    const libsDir = path.join(getVersionsDir(), '..', 'libraries')
    let libCount = 0
    for (const lib of libraries) {
      const artifact = lib.downloads?.artifact
      if (!artifact) continue
      const dest = path.join(libsDir, artifact.path)
      if (fs.existsSync(dest)) {
        libCount++
        continue
      }
      await downloadFile(artifact.url, dest, {
        taskId: `${taskId}-lib-${libCount}`,
        name: `${lib.name} (libraries)`,
        category: 'libraries',
        expectedSize: artifact.size,
      })
      libCount++
    }
    emitLog('INFO', `Downloaded ${libCount} libraries for ${id}`)

    // 4. Asset index
    if (json.assetIndex?.url) {
      const assetDir = path.join(getVersionsDir(), '..', 'assets', 'indexes')
      fs.mkdirSync(assetDir, { recursive: true })
      const assetIndexPath = path.join(assetDir, `${json.assetIndex.id}.json`)
      if (!fs.existsSync(assetIndexPath)) {
        await downloadFile(json.assetIndex.url, assetIndexPath, {
          taskId: `${taskId}-assets`,
          name: `${id} (asset index)`,
          category: 'assets',
        })
      }
    }

    emitLog('INFO', `Installation complete for ${id}`)
    return { id, installed: true, progress: 100, status: 'installed' }
  } catch (error) {
    emitLog('ERROR', `Installation failed for ${id}: ${error instanceof Error ? error.message : String(error)}`)
    return { id, installed: false, progress: 0, status: 'error' }
  }
}

export function uninstallVersion(id: string): void {
  emitLog('INFO', `Uninstalling version ${id}`)
  const versionDir = path.join(getVersionsDir(), id)
  if (fs.existsSync(versionDir)) {
    fs.rmSync(versionDir, { recursive: true, force: true })
  }
}
