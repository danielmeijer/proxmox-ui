import config from '../config.js'

const ratio = (used, total) => {
  const u = Number(used)
  const t = Number(total)
  if (!Number.isFinite(u) || !Number.isFinite(t) || t <= 0) return null
  return Math.min(1, Math.max(0, u / t))
}

const pct = (value) => (value === null ? null : Number((value * 100).toFixed(1)))

const parseTags = (tags) =>
  String(tags ?? '')
    .split(/[;,]/)
    .map((tag) => tag.trim())
    .filter(Boolean)

/**
 * Severidad de un recurso frente a su umbral.
 * `critical` a partir de umbral + 10 puntos para distinguir lo urgente.
 */
export function severityFor(percent, threshold) {
  if (percent === null || percent === undefined) return 'unknown'
  if (percent >= Math.min(100, threshold + 10)) return 'critical'
  if (percent >= threshold) return 'warning'
  return 'ok'
}

const worst = (severities) => {
  if (severities.includes('critical')) return 'critical'
  if (severities.includes('warning')) return 'warning'
  if (severities.every((item) => item === 'unknown')) return 'unknown'
  return 'ok'
}

function buildUsage({ cpu, mem, maxmem, disk, maxdisk }, thresholds) {
  const cpuPct = pct(cpu === null || cpu === undefined ? null : Math.min(1, Number(cpu)))
  const memPct = pct(ratio(mem, maxmem))
  const diskPct = pct(ratio(disk, maxdisk))

  return {
    cpu: { percent: cpuPct, severity: severityFor(cpuPct, thresholds.cpu) },
    memory: {
      percent: memPct,
      used: Number(mem) || 0,
      total: Number(maxmem) || 0,
      severity: severityFor(memPct, thresholds.memory)
    },
    disk: {
      percent: diskPct,
      used: Number(disk) || 0,
      total: Number(maxdisk) || 0,
      severity: severityFor(diskPct, thresholds.disk)
    }
  }
}

/** Normaliza una entrada `type: node` de /cluster/resources. */
export function normalizeNode(raw, thresholds = config.thresholds) {
  const usage = buildUsage(raw, thresholds)
  return {
    kind: 'node',
    id: `node/${raw.node}`,
    node: raw.node,
    name: raw.node,
    status: raw.status ?? 'unknown',
    online: raw.status === 'online',
    cores: Number(raw.maxcpu) || 0,
    uptime: Number(raw.uptime) || 0,
    level: raw.level ?? '',
    usage,
    severity: raw.status === 'online' ? worst(Object.values(usage).map((item) => item.severity)) : 'critical'
  }
}

/** Normaliza una entrada `type: qemu|lxc` de /cluster/resources. */
export function normalizeGuest(raw, thresholds = config.thresholds) {
  const usage = buildUsage(raw, thresholds)
  const running = raw.status === 'running'
  const isTemplate = Number(raw.template) === 1

  return {
    kind: 'guest',
    id: `${raw.type}/${raw.vmid}`,
    type: raw.type,
    vmid: Number(raw.vmid),
    name: raw.name ?? `${raw.type}-${raw.vmid}`,
    node: raw.node,
    status: raw.status ?? 'unknown',
    running,
    template: isTemplate,
    tags: parseTags(raw.tags),
    cores: Number(raw.maxcpu) || 0,
    uptime: Number(raw.uptime) || 0,
    agent: Number(raw.agent) === 1,
    lock: raw.lock ?? null,
    network: { in: Number(raw.netin) || 0, out: Number(raw.netout) || 0 },
    io: { read: Number(raw.diskread) || 0, write: Number(raw.diskwrite) || 0 },
    usage,
    // Una máquina parada no genera avisos de consumo: solo el disco es real.
    severity: running
      ? worst(Object.values(usage).map((item) => item.severity))
      : isTemplate
        ? 'unknown'
        : 'ok'
  }
}

/** Normaliza una entrada `type: storage` de /cluster/resources. */
export function normalizeStorage(raw, thresholds = config.thresholds) {
  const percent = pct(ratio(raw.disk, raw.maxdisk))
  return {
    kind: 'storage',
    id: raw.id ?? `storage/${raw.node}/${raw.storage}`,
    name: raw.storage,
    node: raw.node ?? null,
    type: raw.plugintype ?? raw.type ?? 'unknown',
    shared: Number(raw.shared) === 1,
    status: raw.status ?? 'unknown',
    used: Number(raw.disk) || 0,
    total: Number(raw.maxdisk) || 0,
    percent,
    severity: severityFor(percent, thresholds.disk)
  }
}

export { ratio, pct, parseTags, worst }
