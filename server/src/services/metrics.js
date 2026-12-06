import config from '../config.js'
import provider from '../proxmox/provider.js'
import { getInventory } from './summary.js'
import scriptStore from './scriptStore.js'
import { severityFor } from '../proxmox/normalize.js'
import { td } from '../lib/i18n.js'

const PREFIX = config.metrics.prefix

const escapeLabel = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')

const renderLabels = (labels) => {
  const pairs = Object.entries(labels)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}="${escapeLabel(value)}"`)
  return pairs.length ? `{${pairs.join(',')}}` : ''
}

/**
 * Acumulador del formato de exposicion de Prometheus
 * (`text/plain; version=0.0.4`). El texto de `# HELP` sale del diccionario con
 * la clave `help.<metrica>`, en el idioma por defecto del servidor: un scrape
 * no lleva `Accept-Language`.
 */
class Registry {
  constructor() {
    this.families = new Map()
  }

  add(name, type, labels, value) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return
    const metric = `${PREFIX}_${name}`
    if (!this.families.has(metric)) {
      this.families.set(metric, { help: td(`help.${name}`), type, samples: [] })
    }
    // Los ratios arrastran ruido de coma flotante; 6 decimales sobran de sobra.
    const numeric = Number(value)
    const rendered = Number.isInteger(numeric) ? numeric : Number(numeric.toFixed(6))
    this.families.get(metric).samples.push(`${metric}${renderLabels(labels)} ${rendered}`)
  }

  render() {
    const blocks = []
    for (const [metric, family] of this.families) {
      blocks.push(`# HELP ${metric} ${family.help}`)
      blocks.push(`# TYPE ${metric} ${family.type}`)
      blocks.push(...family.samples)
    }
    return `${blocks.join('\n')}\n`
  }
}

const SEVERITY_VALUE = { ok: 0, unknown: 0, warning: 1, critical: 2 }

/** Genera el texto completo del exporter Prometheus. */
export async function renderMetrics() {
  const startedAt = Date.now()
  const registry = new Registry()
  let up = 1

  registry.add('build_info', 'gauge', { version: '0.2.0', mode: config.demo ? 'demo' : 'live' }, 1)

  for (const [metric, value] of Object.entries(config.thresholds)) {
    registry.add('alert_threshold_percent', 'gauge', { metric }, value)
  }

  const pveVersion = await provider.version().catch(() => null)
  if (pveVersion?.version) {
    registry.add(
      'version_info',
      'gauge',
      { version: pveVersion.version, release: pveVersion.release, repoid: pveVersion.repoid },
      1
    )
  }

  try {
    const { nodes, guests, storages } = await getInventory()

    for (const node of nodes) {
      const labels = { node: node.name }
      registry.add('node_up', 'gauge', labels, node.online ? 1 : 0)
      registry.add('node_cpu_ratio', 'gauge', labels, (node.usage.cpu.percent ?? 0) / 100)
      registry.add('node_cpu_cores', 'gauge', labels, node.cores)
      registry.add('node_memory_used_bytes', 'gauge', labels, node.usage.memory.used)
      registry.add('node_memory_total_bytes', 'gauge', labels, node.usage.memory.total)
      registry.add('node_disk_used_bytes', 'gauge', labels, node.usage.disk.used)
      registry.add('node_disk_total_bytes', 'gauge', labels, node.usage.disk.total)
      registry.add('node_uptime_seconds', 'gauge', labels, node.uptime)
      registry.add('node_severity', 'gauge', labels, SEVERITY_VALUE[node.severity] ?? 0)
    }

    for (const guest of guests) {
      const labels = { node: guest.node, vmid: guest.vmid, name: guest.name, type: guest.type }
      registry.add('guest_up', 'gauge', labels, guest.running ? 1 : 0)
      registry.add('guest_template', 'gauge', labels, guest.template ? 1 : 0)
      registry.add('guest_cpu_ratio', 'gauge', labels, (guest.usage.cpu.percent ?? 0) / 100)
      registry.add('guest_cpu_cores', 'gauge', labels, guest.cores)
      registry.add('guest_memory_used_bytes', 'gauge', labels, guest.usage.memory.used)
      registry.add('guest_memory_total_bytes', 'gauge', labels, guest.usage.memory.total)
      registry.add('guest_disk_used_bytes', 'gauge', labels, guest.usage.disk.used)
      registry.add('guest_disk_total_bytes', 'gauge', labels, guest.usage.disk.total)
      registry.add('guest_uptime_seconds', 'gauge', labels, guest.uptime)
      registry.add('guest_network_receive_bytes_total', 'counter', labels, guest.network.in)
      registry.add('guest_network_transmit_bytes_total', 'counter', labels, guest.network.out)
      registry.add('guest_disk_read_bytes_total', 'counter', labels, guest.io.read)
      registry.add('guest_disk_write_bytes_total', 'counter', labels, guest.io.write)
      registry.add('guest_severity', 'gauge', labels, SEVERITY_VALUE[guest.severity] ?? 0)
      if (guest.os?.id || guest.os?.name) {
        registry.add(
          'guest_os_info',
          'gauge',
          { ...labels, os_id: guest.os.id, os_name: guest.os.name, os_family: guest.os.family },
          1
        )
      }
    }

    for (const storage of storages) {
      const labels = { storage: storage.name, node: storage.node, type: storage.type }
      registry.add('storage_used_bytes', 'gauge', labels, storage.used)
      registry.add('storage_total_bytes', 'gauge', labels, storage.total)
      registry.add('storage_severity', 'gauge', labels, SEVERITY_VALUE[storage.severity] ?? 0)
    }

    const alertCount = { warning: 0, critical: 0 }
    const bump = (severity) => {
      if (severity === 'warning' || severity === 'critical') alertCount[severity] += 1
    }
    for (const node of nodes) Object.values(node.usage).forEach((metric) => bump(metric.severity))
    for (const guest of guests.filter((item) => item.running)) {
      Object.values(guest.usage).forEach((metric) => bump(metric.severity))
    }
    for (const storage of storages) bump(severityFor(storage.percent, config.thresholds.disk))

    for (const [severity, value] of Object.entries(alertCount)) {
      registry.add('alerts', 'gauge', { severity }, value)
    }

    registry.add('cluster_nodes', 'gauge', {}, nodes.length)
    registry.add('cluster_guests', 'gauge', {}, guests.length)
  } catch (error) {
    up = 0
    registry.add('scrape_error', 'gauge', { message: error.message.slice(0, 120) }, 1)
  }

  for (const counter of await scriptStore.runCounters()) {
    registry.add('script_runs_total', 'counter', { script: counter.script, status: counter.status }, counter.count)
  }

  registry.add('up', 'gauge', {}, up)
  registry.add('scrape_duration_seconds', 'gauge', {}, Number(((Date.now() - startedAt) / 1000).toFixed(4)))
  registry.add('demo_mode', 'gauge', {}, provider.demo ? 1 : 0)

  return registry.render()
}

export default renderMetrics
