import crypto from 'node:crypto'

/**
 * Genera un UUID versión 3 (MD5) compatible con `java.util.UUID.nameUUIDFromBytes`.
 * Vanilla Minecraft usa `UUID.nameUUIDFromBytes(("OfflinePlayer:" + name).getBytes(UTF_8))`
 * para asignar UUIDs a jugadores offline. Reproducimos ese mismo algoritmo para que
 * el UUID que le pasemos a Minecraft sea uno que el juego reconozca como válido.
 */
export function mcOfflineUuid(name: string): string {
  const bytes = crypto.createHash('md5').update('OfflinePlayer:' + name, 'utf-8').digest()
  // Version 3 (name-based, MD5)
  bytes[6] = (bytes[6] & 0x0f) | 0x30
  // Variant IETF (RFC 4122)
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

/**
 * Detecta si el UUID guardado tiene un formato inválido para Java
 * (por ejemplo, el prefijo `discord-` que usábamos antes).
 */
export function isValidJavaUuid(uuid: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid)
}
