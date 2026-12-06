import { randomUUID } from 'node:crypto'
import { WebSocketServer, WebSocket } from 'ws'
import config from '../config.js'
import logger from '../lib/logger.js'
import provider from '../proxmox/provider.js'
import { getTicket } from '../proxmox/client.js'
import { notImplemented } from '../lib/errors.js'
import { t, getDefaultLocale } from '../lib/i18n.js'

/** Sesiones de consola de un solo uso: el vncticket nunca llega al navegador. */
const sessions = new Map()
const SESSION_TTL_MS = 60000

const purge = () => {
  const now = Date.now()
  for (const [id, session] of sessions) if (session.expires < now) sessions.delete(id)
}

/** URL de la consola nativa de Proxmox, para abrirla en una pestaña aparte. */
export function externalConsoleUrl(guest) {
  if (config.demo || !config.proxmox.host) return null
  const params = new URLSearchParams({
    console: guest.type === 'qemu' ? 'kvm' : 'lxc',
    novnc: '1',
    vmid: String(guest.vmid),
    vmname: guest.name ?? '',
    node: guest.node,
    resize: 'off',
    cmd: ''
  })
  return `${config.proxmox.host}/?${params.toString()}`
}

/** Prepara una sesión noVNC y devuelve lo que necesita el cliente. */
export async function createConsoleSession(guest, locale = getDefaultLocale()) {
  purge()
  const external = externalConsoleUrl(guest)

  if (config.demo) {
    return { embedded: false, demo: true, external: null, reason: t(locale, 'console.demo') }
  }
  if (!config.consoleEmbedded) {
    return {
      embedded: false,
      demo: false,
      external,
      reason: t(locale, 'console.tokenAuth')
    }
  }

  const proxy = await provider.vncProxy(guest.node, guest.type, guest.vmid)
  const id = randomUUID()
  sessions.set(id, {
    guest,
    port: proxy.port,
    vncticket: proxy.ticket,
    expires: Date.now() + SESSION_TTL_MS
  })

  return {
    embedded: true,
    demo: false,
    external,
    sessionId: id,
    path: `/api/console/ws?session=${id}`,
    password: proxy.password ?? null,
    expiresInSeconds: SESSION_TTL_MS / 1000
  }
}

/**
 * Conecta el servidor HTTP con el websocket VNC de Proxmox.
 * El navegador habla con nosotros; nosotros anadimos la cookie de sesión.
 */
export function attachConsoleProxy(server) {
  const wss = new WebSocketServer({ noServer: true })

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname !== '/api/console/ws') return

    purge()
    const sessionId = url.searchParams.get('session') ?? ''
    const session = sessions.get(sessionId)
    if (!session) {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n')
      socket.destroy()
      return
    }
    sessions.delete(sessionId)

    wss.handleUpgrade(req, socket, head, (client) => {
      bridge(client, session).catch((error) => {
        logger.warn(`Consola: no se pudo abrir el tunel: ${error.message}`)
        client.close(1011, 'No se pudo abrir la consola')
      })
    })
  })

  logger.info('Proxy de consola noVNC escuchando en /api/console/ws')
}

async function bridge(client, session) {
  if (!config.consoleEmbedded) throw notImplemented('console.unavailable')

  const { guest, port, vncticket } = session
  const ticket = await getTicket()
  const base = config.proxmox.host.replace(/^http/, 'ws')
  const path = `/api2/json/nodes/${encodeURIComponent(guest.node)}/${guest.type}/${guest.vmid}/vncwebsocket`
  const query = new URLSearchParams({ port: String(port), vncticket })

  const upstream = new WebSocket(`${base}${path}?${query}`, ['binary'], {
    headers: { cookie: `PVEAuthCookie=${encodeURIComponent(ticket.ticket)}` },
    rejectUnauthorized: config.proxmox.verifyTls
  })

  const closeBoth = (code, reason) => {
    if (client.readyState === WebSocket.OPEN) client.close(code, reason)
    if (upstream.readyState === WebSocket.OPEN) upstream.close()
  }

  upstream.on('open', () => logger.debug(`Consola abierta: ${guest.type}/${guest.vmid}`))
  upstream.on('message', (data) => {
    if (client.readyState === WebSocket.OPEN) client.send(data)
  })
  upstream.on('close', () => closeBoth(1000, 'Consola cerrada'))
  upstream.on('error', (error) => {
    logger.warn(`Consola: error con Proxmox: ${error.message}`)
    closeBoth(1011, 'Error de consola')
  })

  client.on('message', (data) => {
    if (upstream.readyState === WebSocket.OPEN) upstream.send(data)
  })
  client.on('close', () => closeBoth(1000, 'Cliente desconectado'))
  client.on('error', () => closeBoth(1011, 'Error de cliente'))
}

export default { attachConsoleProxy, createConsoleSession, externalConsoleUrl }
