export function currentOs(): string {
  if (process.platform === 'win32') return 'windows'
  if (process.platform === 'darwin') return 'osx'
  return 'linux'
}

export function currentArch(): string {
  return process.arch === 'arm64' ? 'arm64' : 'x86'
}

export interface OsRule {
  action?: string
  os?: { name?: string; arch?: string; version?: string }
  features?: Record<string, boolean>
}

/**
 * Evaluate the rules array from a library/argument entry.
 * - If no rules, default = allow.
 * - For each rule, check os AND features conditions.
 * - Features rule: all listed features must be true in the provided features map.
 * - Return true only if the final accumulated result is "allow".
 */
export function evalRules(rules?: OsRule[], features?: Record<string, boolean>): boolean {
  if (!rules || rules.length === 0) return true
  const os = currentOs()
  const arch = currentArch()
  let allowed = false
  for (const rule of rules) {
    const action = rule.action === 'disallow' ? 'disallow' : 'allow'
    let matches = true

    // Check OS conditions
    if (rule.os) {
      if (rule.os.name && rule.os.name !== os) matches = false
      if (rule.os.arch && rule.os.arch !== arch) matches = false
      if (rule.os.version && rule.os.version === 'windows_11' && os !== 'windows') matches = false
    }

    // Check features conditions — all listed features must be true
    if (matches && rule.features) {
      for (const [key, required] of Object.entries(rule.features)) {
        if ((features?.[key] ?? false) !== required) {
          matches = false
          break
        }
      }
    }

    if (matches) {
      if (action === 'disallow') return false
      allowed = true
    }
  }
  return allowed
}

/** Which natives classifier matches this OS from a `natives` map. */
export function nativeClassifier(natives?: Record<string, string>): string | null {
  if (!natives) return null
  return natives[currentOs()] ?? null
}
