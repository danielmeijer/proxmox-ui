/** Cache en memoria con TTL por clave. Evita martillear la API de Proxmox. */
export class TtlCache {
  constructor(ttlMs) {
    this.ttlMs = ttlMs
    this.entries = new Map()
  }

  get(key) {
    const entry = this.entries.get(key)
    if (!entry) return undefined
    if (Date.now() > entry.expires) {
      this.entries.delete(key)
      return undefined
    }
    return entry.value
  }

  set(key, value, ttlMs = this.ttlMs) {
    this.entries.set(key, { value, expires: Date.now() + ttlMs })
    return value
  }

  /** Igual que `get` pero deduplica las cargas concurrentes de la misma clave. */
  async wrap(key, loader, ttlMs = this.ttlMs) {
    const cached = this.get(key)
    if (cached !== undefined) return cached
    const pending = loader()
    this.set(key, pending, ttlMs)
    try {
      const value = await pending
      this.set(key, Promise.resolve(value), ttlMs)
      return value
    } catch (error) {
      this.entries.delete(key)
      throw error
    }
  }

  clear() {
    this.entries.clear()
  }
}

export default TtlCache
