import config from '../config.js'
import provider from '../proxmox/provider.js'
import { normalizeNode, normalizeGuest, normalizeStorage, severityFor, worst } from '../proxmox/normalize.js'
import { describeOs } from '../proxmox/osinfo.js'
import { t, getDefaultLocale } from '../lib/i18n.js'
import logger from '../lib/logger.js'

/** Ejecuta tareas con concurrencia limitada para no saturar la API de Proxmox. */
async function pooled(items, limit, worker) {
  const queue = [...items]
  const runners = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift()
      try {
        await worker(item)
      } catch (error) {
        logger.debug(`Tarea en pool fallida: ${error.message}`)
      }
    }
  })
  await Promise.all(runners)
}

/**
 * Proxmox no reporta el uso real de disco de las VM QEMU: `disk` llega a 0.
 * Si el Guest Agent responde, sumamos los filesystems reales montados.
 */
async function enrichQemuDisk(guests) {
  if (!config.proxmox.agentFsinfo) return
  // Sin agente la llamada siempre falla: no merece la pena intentarlo.
  const candidates = guests.filter(
    (guest) =>
      guest.type === 'qemu' && guest.running && guest.agent && guest.usage.disk.percent === null
  )

  await pooled(candidates, 5, async (guest) => {
    const info = await provider.agentFsinfo(guest.node, guest.type, guest.vmid)
    const filesystems = (info?.result ?? []).filter(
      (fs) => Number(fs['total-bytes']) > 0 && !['tmpfs', 'devtmpfs', 'overlay'].includes(fs.type)
    )
    if (!filesystems.length) return

    const total = filesystems.reduce((sum, fs) => sum + Number(fs['total-bytes']), 0)
    const used = filesystems.reduce((sum, fs) => sum + Number(fs['used-bytes'] ?? 0), 0)
    const percent = Number(((used / total) * 100).toFixed(1))

    guest.usage.disk = {
      percent,
      used,
      total,
      severity: severityFor(percent, config.thresholds.disk),
      source: 'guest-agent',
      filesystems: filesystems.map((fs) => ({
        mount: fs.mountpoint,
        type: fs.type,
        used: Number(fs['used-bytes'] ?? 0),
        total: Number(fs['total-bytes'])
      }))
    }
    guest.severity = guest.running
      ? worst([guest.usage.cpu.severity, guest.usage.memory.severity, guest.usage.disk.severity])
      : guest.severity
  })
}

/**
 * `/cluster/resources` no incluye el sistema operativo: hay que leer la
 * configuracion de cada invitado, que se cachea 10 minutos porque casi nunca
 * cambia. En las VM QEMU encendidas se intenta ademas `get-osinfo`, que da el
 * nombre real de la distribucion en lugar de un generico «Linux».
 */
async function enrichOs(guests) {
  if (!config.proxmox.guestOs) return

  await pooled(guests, 6, async (guest) => {
    const configuration = await provider.guestConfig(guest.node, guest.type, guest.vmid)

    // `/cluster/resources` no trae el campo `agent` en todas las versiones de
    // Proxmox; la configuracion del invitado si es fiable.
    if (guest.type === 'qemu') guest.agent = isAgentEnabled(configuration?.agent)

    const agentOsInfo =
      guest.type === 'qemu' && guest.running && guest.agent
        ? await provider.agentOsInfo(guest.node, guest.type, guest.vmid)
        : null

    guest.os = describeOs({ type: guest.type, ostype: configuration?.ostype, agentOsInfo })
  })
}

/** El campo `agent` llega como `1`, `0` o `enabled=1,fstrim_cloned_disks=1`. */
function isAgentEnabled(value) {
  if (value === undefined || value === null) return false
  const text = String(value).trim()
  if (text === '1') return true
  if (text === '0' || text === '') return false
  return /(^|,)\s*enabled=1/.test(text) || text.startsWith('1,')
}

/** Inventario normalizado del cluster: nodos, invitados y almacenamientos. */
export async function getInventory({ withAgentDisk = true, withOs = true } = {}) {
  const resources = await provider.clusterResources()

  const nodes = resources.filter((item) => item.type === 'node').map((item) => normalizeNode(item))
  const guests = resources
    .filter((item) => item.type === 'qemu' || item.type === 'lxc')
    .map((item) => normalizeGuest(item))
    .sort((a, b) => a.vmid - b.vmid)
  const storages = resources
    .filter((item) => item.type === 'storage')
    .map((item) => normalizeStorage(item))
    .sort((a, b) => a.name.localeCompare(b.name))

  // El SO va primero porque fija `guest.agent` a partir de la configuracion,
  // y de ese dato depende si tiene sentido pedir el uso de disco al agente.
  if (withOs) await enrichOs(guests)
  if (withAgentDisk) await enrichQemuDisk(guests)

  return { nodes, guests, storages, generatedAt: new Date().toISOString() }
}

function alertsFor(entity, { scope, label, link, locale }) {
  const metrics =
    scope === 'storage'
      ? [['disk', { percent: entity.percent, severity: entity.severity }]]
      : Object.entries(entity.usage)

  return metrics
    .filter(([, metric]) => metric.severity === 'warning' || metric.severity === 'critical')
    .map(([key, metric]) => {
      const threshold = config.thresholds[key] ?? config.thresholds.disk
      return {
        id: `${entity.id}:${key}`,
        scope,
        target: label,
        node: entity.node ?? null,
        metric: key,
        percent: metric.percent,
        threshold,
        severity: metric.severity,
        link,
        message: t(locale, 'alert.message', {
          target: label,
          threshold,
          metric: t(locale, `metric.${key}`),
          percent: metric.percent
        })
      }
    })
}

const sumBy = (items, pick) => items.reduce((total, item) => total + (pick(item) || 0), 0)

/** Resumen de portada: totales del cluster, avisos y estado global. */
export async function getSummary(locale = getDefaultLocale()) {
  const [inventory, version, clusterStatus] = await Promise.all([
    getInventory(),
    provider.version().catch(() => null),
    provider.clusterStatus().catch(() => [])
  ])
  const { nodes, guests, storages } = inventory

  const onlineNodes = nodes.filter((node) => node.online)
  const activeGuests = guests.filter((guest) => guest.running && !guest.template)

  const alerts = [
    ...nodes.flatMap((node) =>
      alertsFor(node, {
        scope: 'node',
        label: t(locale, 'alert.nodeTarget', { name: node.name }),
        link: `/nodes/${node.name}`,
        locale
      })
    ),
    ...guests
      .filter((guest) => guest.running)
      .flatMap((guest) =>
        alertsFor(guest, {
          scope: 'guest',
          label: `${guest.name} (${guest.vmid})`,
          link: `/guests/${guest.node}/${guest.type}/${guest.vmid}`,
          locale
        })
      ),
    ...storages.flatMap((storage) =>
      alertsFor(storage, {
        scope: 'storage',
        label: t(locale, 'alert.storageTarget', { name: storage.name }),
        link: '/cluster',
        locale
      })
    )
  ].sort(
    (a, b) =>
      (b.severity === 'critical' ? 1 : 0) - (a.severity === 'critical' ? 1 : 0) || b.percent - a.percent
  )

  const offlineNodes = nodes.filter((node) => !node.online)

  const cpuTotal = sumBy(nodes, (node) => node.cores)
  const cpuUsed = sumBy(nodes, (node) => ((node.usage.cpu.percent ?? 0) / 100) * node.cores)
  const memTotal = sumBy(nodes, (node) => node.usage.memory.total)
  const memUsed = sumBy(nodes, (node) => node.usage.memory.used)
  const storageTotal = sumBy(storages, (storage) => storage.total)
  const storageUsed = sumBy(storages, (storage) => storage.used)

  const ratioPct = (used, total) => (total > 0 ? Number(((used / total) * 100).toFixed(1)) : null)

  const totals = {
    cpu: {
      percent: ratioPct(cpuUsed, cpuTotal),
      cores: cpuTotal,
      severity: severityFor(ratioPct(cpuUsed, cpuTotal), config.thresholds.cpu)
    },
    memory: {
      percent: ratioPct(memUsed, memTotal),
      used: memUsed,
      total: memTotal,
      severity: severityFor(ratioPct(memUsed, memTotal), config.thresholds.memory)
    },
    storage: {
      percent: ratioPct(storageUsed, storageTotal),
      used: storageUsed,
      total: storageTotal,
      severity: severityFor(ratioPct(storageUsed, storageTotal), config.thresholds.disk)
    }
  }

  const health = offlineNodes.length ? 'critical' : worst([...alerts.map((alert) => alert.severity), 'ok'])

  const clusterEntry = (clusterStatus ?? []).find((item) => item.type === 'cluster')

  return {
    generatedAt: inventory.generatedAt,
    demo: provider.demo,
    health,
    thresholds: config.thresholds,
    // Version de Proxmox VE que sirve la API, mas el estado del cluster.
    cluster: {
      name: clusterEntry?.name ?? null,
      quorate: clusterEntry ? Number(clusterEntry.quorate) === 1 : null,
      version: version?.version ?? null,
      release: version?.release ?? null,
      repoid: version?.repoid ?? null
    },
    counts: {
      nodes: nodes.length,
      nodesOnline: onlineNodes.length,
      guests: guests.filter((guest) => !guest.template).length,
      guestsRunning: activeGuests.length,
      guestsStopped: guests.filter((guest) => !guest.running && !guest.template).length,
      templates: guests.filter((guest) => guest.template).length,
      storages: storages.length,
      alerts: alerts.length,
      critical: alerts.filter((alert) => alert.severity === 'critical').length
    },
    totals,
    alerts,
    nodes,
    storages,
    topGuests: [...guests]
      .filter((guest) => guest.running)
      .sort((a, b) => (b.usage.cpu.percent ?? 0) - (a.usage.cpu.percent ?? 0))
      .slice(0, 5)
  }
}

export default { getInventory, getSummary }
