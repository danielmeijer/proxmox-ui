import { badRequest } from '../lib/errors.js'

const UNITS = { m: 60, h: 3600, d: 86400, w: 604800, y: 31536000 }

/** Convierte `24h`, `7d`, `30d`... a segundos. */
export function parseRange(text) {
  const match = /^(\d+)\s*([mhdwy])$/i.exec(String(text ?? '').trim())
  if (!match) return null
  return Number(match[1]) * UNITS[match[2].toLowerCase()]
}

const toEpochSeconds = (value) => {
  if (value === undefined || value === '') return null
  const numeric = Number(value)
  if (Number.isFinite(numeric)) return numeric > 1e11 ? Math.floor(numeric / 1000) : Math.floor(numeric)
  const parsed = Date.parse(value)
  if (Number.isNaN(parsed)) throw badRequest('range.invalidDate', { value })
  return Math.floor(parsed / 1000)
}

/**
 * Resuelve el rango temporal de una petición de gráficas.
 * Acepta `range=7d` o el par `from`/`to` (epoch en segundos o ISO 8601).
 * Por defecto, los últimos 7 días.
 */
export function resolveRange(query = {}) {
  const now = Math.floor(Date.now() / 1000)
  const from = toEpochSeconds(query.from)
  const to = toEpochSeconds(query.to)

  if (from !== null && to !== null) {
    if (to <= from) throw badRequest('range.endBeforeStart')
    return { from, to }
  }

  const span = parseRange(query.range) ?? parseRange('7d')
  if (from !== null) return { from, to: Math.min(now, from + span) }
  if (to !== null) return { from: to - span, to }
  return { from: now - span, to: now }
}

export default resolveRange
