import config from '../config.js'
import { pve, pveSafe } from './client.js'
import demoApi from './demo.js'
import TtlCache from '../lib/ttlCache.js'
import { badRequest, notFound } from '../lib/errors.js'
import { td } from '../lib/i18n.js'

const cache = new TtlCache(config.proxmox.cacheTtlMs)

/** Ventanas que ofrece el RRD de Proxmox, de menor a mayor. */
export const TIMEFRAMES = [
  { name: 'hour', seconds: 3600, step: 60 },
  { name: 'day', seconds: 86400, step: 1800 },
  { name: 'week', seconds: 604800, step: 3600 },
  { name: 'month', seconds: 2592000, step: 14400 },
  { name: 'year', seconds: 31536000, step: 86400 }
]

/** Elige la ventana RRD más pequeña que cubre el rango pedido. */
export function pickTimeframe(fromSeconds) {
  const age = Math.max(60, Math.floor(Date.now() / 1000) - fromSeconds)
  return TIMEFRAMES.find((frame) => frame.seconds >= age) ?? TIMEFRAMES.at(-1)
}

const guestPath = (node, type, vmid) => {
  if (type !== 'qemu' && type !== 'lxc') throw badRequest('guest.typeUnsupported', { type })
  return `/nodes/${encodeURIComponent(node)}/${type}/${Number(vmid)}`
}

const allowedNode = (node) =>
  config.proxmox.nodeFilter.length === 0 || config.proxmox.nodeFilter.includes(node)

export const provider = {
  get demo() {
    return config.demo
  },

  async version() {
    if (config.demo) return { version: '8.3.0', release: '8.3', repoid: 'demo1234' }
    return cache.wrap('version', () => pveSafe('/version', {}, null), 300000)
  },

  /** Comprobacion de salud: a diferencia de `version()`, propaga el error. */
  async ping() {
    if (config.demo) return { version: '8.3.0', release: '8.3', repoid: 'demo1234' }
    return pve('/version')
  },

  async clusterResources() {
    const resources = config.demo
      ? demoApi.clusterResources()
      : await cache.wrap('cluster/resources', () => pve('/cluster/resources'))
    const list = Array.isArray(resources) ? resources : []
    if (config.proxmox.nodeFilter.length === 0) return list
    return list.filter((item) => !item.node || allowedNode(item.node))
  },

  async clusterStatus() {
    if (config.demo) {
      return [
        { type: 'cluster', name: 'demo-cluster', quorate: 1, nodes: 2 },
        { type: 'node', name: 'pve1', online: 1, local: 1 },
        { type: 'node', name: 'pve2', online: 1, local: 0 }
      ]
    }
    return cache.wrap('cluster/status', () => pveSafe('/cluster/status', {}, []))
  },

  async nodeStatus(node) {
    if (config.demo) return demoApi.nodeStatus(node)
    return cache.wrap(`node/${node}/status`, () =>
      pveSafe(`/nodes/${encodeURIComponent(node)}/status`, {}, null)
    )
  },

  async guestConfig(node, type, vmid) {
    if (config.demo) return demoApi.guestConfig(type, vmid)
    return cache.wrap(
      `${node}/${type}/${vmid}/config`,
      () => pveSafe(`${guestPath(node, type, vmid)}/config`, {}, null),
      config.proxmox.configTtlMs
    )
  },

  /** `get-osinfo` del Guest Agent: el nombre real del sistema del invitado. */
  async agentOsInfo(node, type, vmid) {
    if (type !== 'qemu') return null
    if (config.demo) return demoApi.osinfo(type, vmid)
    return cache.wrap(
      `${node}/${vmid}/osinfo`,
      () => pveSafe(`${guestPath(node, type, vmid)}/agent/get-osinfo`, { timeoutMs: 8000 }, null),
      config.proxmox.configTtlMs
    )
  },

  async guestStatus(node, type, vmid) {
    if (config.demo) {
      const status = demoApi.guestStatus(type, vmid)
      if (!status) throw notFound('guest.notFound', { type, vmid })
      return status
    }
    return cache.wrap(`${node}/${type}/${vmid}/status`, () =>
      pve(`${guestPath(node, type, vmid)}/status/current`)
    )
  },

  /**
   * Serie temporal de un nodo o invitado, recortada al rango solicitado.
   * @param {{kind:'node'|'guest', node:string, type?:string, vmid?:number}} target
   */
  async rrd(target, { from, to }) {
    const frame = pickTimeframe(from)

    const points = await (async () => {
      if (config.demo) {
        const base =
          target.kind === 'guest' ? demoApi.guest(target.type, target.vmid) : null
        if (target.kind === 'guest' && !base)
          throw notFound('guest.notFound', { type: target.type, vmid: target.vmid })
        return demoApi.rrd(
          { kind: target.kind, id: target.node, base },
          { stepSeconds: frame.step, from, to }
        )
      }
      const path =
        target.kind === 'node'
          ? `/nodes/${encodeURIComponent(target.node)}/rrddata`
          : `${guestPath(target.node, target.type, target.vmid)}/rrddata`
      const key = `rrd:${path}:${frame.name}`
      return cache.wrap(key, () => pveSafe(path, { query: { timeframe: frame.name, cf: 'AVERAGE' } }, []), 30000)
    })()

    const series = (points ?? []).filter(
      (point) => Number(point.time) >= from && Number(point.time) <= to
    )
    return { timeframe: frame.name, step: frame.step, from, to, series }
  },

  async power(node, type, vmid, action) {
    const allowed = ['start', 'stop', 'shutdown', 'reboot', 'suspend', 'resume', 'reset']
    if (!allowed.includes(action)) throw badRequest('power.actionNotAllowed', { action })
    if (type === 'lxc' && action === 'reset') throw badRequest('power.lxcNoReset')

    if (config.demo) {
      const upid = demoApi.power(type, vmid, action)
      if (!upid) throw notFound('guest.notFound', { type, vmid })
      cache.clear()
      return upid
    }

    const upid = await pve(`${guestPath(node, type, vmid)}/status/${action}`, { method: 'POST' })
    cache.clear()
    return upid
  },

  /** Información de filesystems vía QEMU Guest Agent (QEMU no reporta disco sin agente). */
  async agentFsinfo(node, type, vmid) {
    if (type !== 'qemu') return null
    if (config.demo) return demoApi.fsinfo(type, vmid)
    return cache.wrap(
      `${node}/${vmid}/fsinfo`,
      () => pveSafe(`${guestPath(node, type, vmid)}/agent/get-fsinfo`, { timeoutMs: 8000 }, null),
      60000
    )
  },

  async agentExec(node, vmid, argv, { timeoutMs = 60000 } = {}) {
    if (config.demo) return demoApi.exec('qemu', vmid, argv.join(' '))

    const started = await pve(`/nodes/${encodeURIComponent(node)}/qemu/${Number(vmid)}/agent/exec`, {
      method: 'POST',
      body: { command: argv },
      timeoutMs
    })
    const pid = started?.pid
    if (!pid) throw badRequest('script.agentNoPid')

    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const status = await pve(
        `/nodes/${encodeURIComponent(node)}/qemu/${Number(vmid)}/agent/exec-status`,
        { query: { pid } }
      )
      if (status?.exited) {
        return {
          exitcode: status['exit-code'] ?? status.exitcode ?? 0,
          stdout: withTruncationNote(status['out-data'], status['out-truncated']),
          stderr: withTruncationNote(status['err-data'], status['err-truncated'])
        }
      }
      await new Promise((done) => setTimeout(done, 700))
    }
    throw badRequest('script.agentTimeout', { seconds: Math.round(timeoutMs / 1000) })
  },

  /** Ticket VNC + puerto para la consola noVNC embebida. */
  async vncProxy(node, type, vmid) {
    if (config.demo) {
      return { ticket: 'demo-ticket', port: 5900, user: 'demo@pam', cert: '' }
    }
    const body = type === 'qemu' ? { websocket: 1, 'generate-password': 0 } : { websocket: 1 }
    return pve(`${guestPath(node, type, vmid)}/vncproxy`, { method: 'POST', body })
  },

  invalidate() {
    cache.clear()
  }
}

// La API de Proxmox ya entrega la salida del Guest Agent decodificada.
function withTruncationNote(data, truncated) {
  const text = data ?? ''
  return truncated ? `${text}\n${td('demo.agentTruncated')}` : text
}

export default provider
