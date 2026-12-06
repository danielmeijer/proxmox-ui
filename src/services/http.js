import { locale, t } from './i18n.js'

/**
 * Cliente HTTP mínimo sobre fetch con errores normalizados.
 * Manda el idioma activo en `Accept-Language` para que los mensajes del
 * servidor (errores y avisos de consumo) lleguen ya traducidos.
 */
const BASE = '/api'

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function send(path, { method = 'GET', body, signal, query } = {}) {
  const search = query
    ? `?${new URLSearchParams(
        Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== '')
      )}`
    : ''

  let response
  try {
    response = await fetch(`${BASE}${path}${search}`, {
      method,
      signal,
      headers: {
        'accept-language': locale.value,
        ...(body ? { 'content-type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, t('errors.network'))
  }

  if (response.status === 204) return null

  const payload = await response.json().catch(() => null)
  // 207 lo usa la ejecución de scripts: la llamada fue bien, el comando no.
  if (!response.ok && response.status !== 207) {
    throw new ApiError(
      response.status,
      payload?.error ?? t('errors.status', { status: response.status }),
      payload?.details
    )
  }
  return payload
}

export const http = {
  get: (path, options) => send(path, { ...options, method: 'GET' }),
  post: (path, body, options) => send(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => send(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => send(path, { ...options, method: 'DELETE' })
}

export default http
