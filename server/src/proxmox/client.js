import config from '../config.js'
import request from '../lib/httpRequest.js'
import logger from '../lib/logger.js'
import { HttpError, upstream } from '../lib/errors.js'

const API = '/api2/json'

/** Ticket PVE: Proxmox lo emite con 2 h de validez; renovamos antes de la hora. */
const TICKET_TTL_MS = 50 * 60 * 1000

let ticketPromise = null
let ticket = null

// Proxmox recibe las listas como la misma clave repetida (`command=a&command=b`).
const encodeForm = (payload) =>
  Object.entries(payload)
    .filter(([, value]) => value !== undefined && value !== null)
    .flatMap(([key, value]) =>
      (Array.isArray(value) ? value : [value]).map(
        (item) => `${encodeURIComponent(key)}=${encodeURIComponent(item)}`
      )
    )
    .join('&')

function parseBody(raw, status, path) {
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    throw upstream('proxmox.nonJson', { status, path }, raw.slice(0, 400))
  }
}

async function login() {
  const { host, username, password, verifyTls } = config.proxmox
  const response = await request(`${host}${API}/access/ticket`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: encodeForm({ username, password }),
    verifyTls
  })

  if (response.status !== 200) {
    throw new HttpError(401, 'proxmox.badCredentials', {}, response.body?.slice(0, 300))
  }

  const data = parseBody(response.body, response.status, '/access/ticket')?.data
  if (!data?.ticket) throw new HttpError(401, 'proxmox.noTicket')

  logger.info(`Ticket de Proxmox obtenido para ${data.username}`)
  return { ticket: data.ticket, csrf: data.CSRFPreventionToken, obtainedAt: Date.now() }
}

/** Devuelve un ticket vigente, reutilizando la sesión mientras no caduque. */
export async function getTicket({ force = false } = {}) {
  if (config.proxmox.authMode !== 'password') {
    throw new HttpError(501, 'proxmox.ticketModeRequired')
  }
  if (!force && ticket && Date.now() - ticket.obtainedAt < TICKET_TTL_MS) return ticket
  if (!ticketPromise || force) {
    ticketPromise = login()
      .then((value) => {
        ticket = value
        return value
      })
      .finally(() => {
        ticketPromise = null
      })
  }
  return ticketPromise
}

async function authHeaders(method) {
  if (config.proxmox.authMode === 'token') {
    const { tokenId, tokenSecret } = config.proxmox
    return { authorization: `PVEAPIToken=${tokenId}=${tokenSecret}` }
  }
  const session = await getTicket()
  const headers = { cookie: `PVEAuthCookie=${encodeURIComponent(session.ticket)}` }
  if (method !== 'GET') headers.csrfpreventiontoken = session.csrf
  return headers
}

/**
 * Llamada a la API de Proxmox. Devuelve directamente el campo `data`.
 *
 * @param {string} path Ruta bajo /api2/json, por ejemplo `/cluster/resources`
 * @param {{method?: string, query?: Record<string, any>, body?: Record<string, any>,
 *          timeoutMs?: number, retryAuth?: boolean}} [options]
 */
export async function pve(path, options = {}) {
  const { method = 'GET', query, body, timeoutMs = 20000, retryAuth = true } = options
  const { host, verifyTls, authMode } = config.proxmox

  if (!host) throw new HttpError(503, 'proxmox.hostMissing')
  if (authMode === 'none') throw new HttpError(503, 'proxmox.credentialsMissing')

  const search = query ? `?${encodeForm(query)}` : ''
  const headers = { accept: 'application/json', ...(await authHeaders(method)) }
  let payload
  if (body) {
    payload = encodeForm(body)
    headers['content-type'] = 'application/x-www-form-urlencoded'
  }

  const response = await request(`${host}${API}${path}${search}`, {
    method,
    headers,
    body: payload,
    verifyTls,
    timeoutMs
  })

  // El ticket puede haber caducado antes de tiempo: renovamos una vez.
  if (response.status === 401 && authMode === 'password' && retryAuth) {
    await getTicket({ force: true })
    return pve(path, { ...options, retryAuth: false })
  }

  if (response.status >= 400) {
    const parsed = (() => {
      try {
        return JSON.parse(response.body)
      } catch {
        return null
      }
    })()
    const detail =
      parsed?.errors && Object.values(parsed.errors).join('; ') ||
      parsed?.message ||
      response.body?.slice(0, 300)
    throw new HttpError(
      response.status === 403 ? 403 : 502,
      'proxmox.statusError',
      { status: response.status, path },
      detail
    )
  }

  return parseBody(response.body, response.status, path)?.data ?? null
}

/** Variante tolerante: devuelve `fallback` en lugar de propagar el error. */
export async function pveSafe(path, options = {}, fallback = null) {
  try {
    return await pve(path, options)
  } catch (error) {
    logger.debug(`pveSafe ${path}: ${error.message}`)
    return fallback
  }
}

export const apiBase = API
export default pve
