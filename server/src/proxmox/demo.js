import { td } from '../lib/i18n.js'

/**
 * Dataset sintético para poder usar el panel sin un cluster real.
 * Replica la forma de las respuestas de la API de Proxmox (`/cluster/resources`,
 * `rrddata`, `status/current`...) para que el resto del backend no distinga.
 */

const GiB = 1024 ** 3

/** PRNG determinista: la misma semilla produce siempre la misma serie. */
function hashSeed(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function rng(seed) {
  let state = seed || 1
  return () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    state >>>= 0
    return state / 4294967296
  }
}

const nodes = [
  { node: 'pve1', cpus: 16, maxmem: 64 * GiB, maxdisk: 480 * GiB, level: '' },
  { node: 'pve2', cpus: 12, maxmem: 32 * GiB, maxdisk: 960 * GiB, level: '' }
]

const guests = [
  { vmid: 100, name: 'srv-web-01', node: 'pve1', type: 'qemu', cores: 4, maxmem: 8 * GiB, maxdisk: 120 * GiB, status: 'running', load: 0.34, memLoad: 0.62, diskLoad: 0.48, tags: 'web;prod', agent: 1, ostype: 'l26', os: { id: 'debian', name: 'Debian GNU/Linux', version: '12 (bookworm)' } },
  { vmid: 101, name: 'srv-db-01', node: 'pve1', type: 'qemu', cores: 8, maxmem: 32 * GiB, maxdisk: 400 * GiB, status: 'running', load: 0.71, memLoad: 0.88, diskLoad: 0.84, tags: 'db;prod', agent: 1, ostype: 'l26', os: { id: 'ubuntu', name: 'Ubuntu', version: '24.04.1 LTS' } },
  { vmid: 102, name: 'srv-cache-01', node: 'pve1', type: 'lxc', cores: 2, maxmem: 4 * GiB, maxdisk: 40 * GiB, status: 'running', load: 0.12, memLoad: 0.41, diskLoad: 0.22, tags: 'cache', agent: 0, ostype: 'alpine' },
  { vmid: 103, name: 'srv-backup', node: 'pve1', type: 'lxc', cores: 2, maxmem: 2 * GiB, maxdisk: 900 * GiB, status: 'running', load: 0.05, memLoad: 0.27, diskLoad: 0.91, tags: 'backup', agent: 0, ostype: 'debian' },
  { vmid: 104, name: 'win-rdp-01', node: 'pve2', type: 'qemu', cores: 4, maxmem: 16 * GiB, maxdisk: 200 * GiB, status: 'running', load: 0.86, memLoad: 0.54, diskLoad: 0.37, tags: 'desktop', agent: 1, ostype: 'win11', os: { id: 'mswindows', name: 'Microsoft Windows', version: '11 Pro' } },
  { vmid: 105, name: 'srv-ci-runner', node: 'pve2', type: 'qemu', cores: 8, maxmem: 16 * GiB, maxdisk: 150 * GiB, status: 'running', load: 0.49, memLoad: 0.73, diskLoad: 0.66, tags: 'ci', agent: 1, ostype: 'l26', os: { id: 'rocky', name: 'Rocky Linux', version: '9.4' } },
  { vmid: 106, name: 'srv-monitor', node: 'pve2', type: 'lxc', cores: 2, maxmem: 4 * GiB, maxdisk: 60 * GiB, status: 'running', load: 0.21, memLoad: 0.58, diskLoad: 0.44, tags: 'infra;monitoring', agent: 0, ostype: 'ubuntu' },
  { vmid: 107, name: 'srv-test-01', node: 'pve2', type: 'qemu', cores: 2, maxmem: 4 * GiB, maxdisk: 60 * GiB, status: 'stopped', load: 0, memLoad: 0, diskLoad: 0.31, tags: 'lab', agent: 1, ostype: 'win10' },
  { vmid: 108, name: 'srv-mail', node: 'pve1', type: 'qemu', cores: 2, maxmem: 8 * GiB, maxdisk: 180 * GiB, status: 'running', load: 0.18, memLoad: 0.35, diskLoad: 0.52, tags: 'prod', agent: 1, ostype: 'l26', os: { id: 'debian', name: 'Debian GNU/Linux', version: '11 (bullseye)' } }
]

const storages = [
  { storage: 'local', node: 'pve1', type: 'dir', maxdisk: 480 * GiB, used: 0.42 },
  { storage: 'local-lvm', node: 'pve1', type: 'lvmthin', maxdisk: 1200 * GiB, used: 0.67 },
  { storage: 'local', node: 'pve2', type: 'dir', maxdisk: 960 * GiB, used: 0.29 },
  { storage: 'nas-backup', node: 'pve2', type: 'nfs', maxdisk: 4000 * GiB, used: 0.83 }
]

const bootedAt = Date.now() - 9 * 24 * 3600 * 1000

/** Estado mutable: los botones de encendido/apagado afectan al dataset. */
const runtime = new Map(
  guests.map((guest) => [
    `${guest.type}/${guest.vmid}`,
    { status: guest.status, since: bootedAt + guest.vmid * 3600_000 }
  ])
)

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))

/** Onda diaria + ruido estable: parece carga real y no cambia en cada recarga. */
function sample(seedKey, base, timestamp) {
  const random = rng(hashSeed(`${seedKey}:${Math.floor(timestamp / 60000)}`))
  const dayPhase = ((timestamp / 3600000) % 24) / 24
  const daily = Math.sin(dayPhase * Math.PI * 2 - Math.PI / 2) * 0.18
  const weekly = Math.sin((timestamp / (86400000 * 7)) * Math.PI * 2) * 0.05
  const noise = (random() - 0.5) * 0.12
  return clamp(base + daily * base + weekly + noise, 0.01, 0.99)
}

const stateOf = (type, vmid) => runtime.get(`${type}/${vmid}`) ?? { status: 'stopped', since: bootedAt }

function guestResource(guest, now = Date.now()) {
  const state = stateOf(guest.type, guest.vmid)
  const running = state.status === 'running'
  const cpu = running ? sample(`cpu:${guest.vmid}`, guest.load, now) : 0
  const memRatio = running ? sample(`mem:${guest.vmid}`, guest.memLoad, now) : 0
  const diskRatio = sample(`disk:${guest.vmid}`, guest.diskLoad, now)
  return {
    id: `${guest.type}/${guest.vmid}`,
    type: guest.type,
    vmid: guest.vmid,
    name: guest.name,
    node: guest.node,
    status: state.status,
    template: 0,
    tags: guest.tags,
    maxcpu: guest.cores,
    cpu,
    maxmem: guest.maxmem,
    mem: Math.round(guest.maxmem * memRatio),
    maxdisk: guest.maxdisk,
    disk: Math.round(guest.maxdisk * diskRatio),
    netin: running ? Math.round(sample(`netin:${guest.vmid}`, 0.4, now) * 8e6) : 0,
    netout: running ? Math.round(sample(`netout:${guest.vmid}`, 0.3, now) * 5e6) : 0,
    diskread: running ? Math.round(sample(`dr:${guest.vmid}`, 0.3, now) * 4e6) : 0,
    diskwrite: running ? Math.round(sample(`dw:${guest.vmid}`, 0.2, now) * 3e6) : 0,
    uptime: running ? Math.round((now - state.since) / 1000) : 0,
    agent: guest.agent
  }
}

function nodeResource(node, now = Date.now()) {
  const owned = guests.filter((guest) => guest.node === node.node)
  const used = owned
    .map((guest) => guestResource(guest, now))
    .reduce(
      (acc, guest) => ({
        cpu: acc.cpu + guest.cpu * guest.maxcpu,
        mem: acc.mem + guest.mem
      }),
      { cpu: 0, mem: 2 * GiB }
    )
  return {
    id: `node/${node.node}`,
    type: 'node',
    node: node.node,
    status: 'online',
    maxcpu: node.cpus,
    cpu: clamp(used.cpu / node.cpus + 0.04, 0, 1),
    maxmem: node.maxmem,
    mem: Math.min(node.maxmem, used.mem),
    maxdisk: node.maxdisk,
    disk: Math.round(node.maxdisk * sample(`nodedisk:${node.node}`, 0.57, now)),
    uptime: Math.round((now - bootedAt) / 1000),
    level: node.level
  }
}

function storageResource(storage, now = Date.now()) {
  const ratio = sample(`stor:${storage.storage}:${storage.node}`, storage.used, now)
  return {
    id: `storage/${storage.node}/${storage.storage}`,
    type: 'storage',
    storage: storage.storage,
    node: storage.node,
    plugintype: storage.type,
    status: 'available',
    shared: storage.type === 'nfs' ? 1 : 0,
    maxdisk: storage.maxdisk,
    disk: Math.round(storage.maxdisk * ratio)
  }
}

export const demoApi = {
  clusterResources(now = Date.now()) {
    return [
      ...nodes.map((node) => nodeResource(node, now)),
      ...guests.map((guest) => guestResource(guest, now)),
      ...storages.map((storage) => storageResource(storage, now))
    ]
  },

  nodes(now = Date.now()) {
    return nodes.map((node) => nodeResource(node, now))
  },

  nodeStatus(nodeName, now = Date.now()) {
    const node = nodes.find((item) => item.node === nodeName)
    if (!node) return null
    const resource = nodeResource(node, now)
    return {
      cpu: resource.cpu,
      cpuinfo: { cpus: node.cpus, model: 'Demo vCPU @ 3.4GHz' },
      memory: { total: node.maxmem, used: resource.mem, free: node.maxmem - resource.mem },
      rootfs: { total: node.maxdisk, used: resource.disk, free: node.maxdisk - resource.disk },
      uptime: resource.uptime,
      loadavg: [(resource.cpu * node.cpus).toFixed(2), '1.84', '1.42'],
      pveversion: 'pve-manager/8.3.0/demo',
      kversion: 'Linux 6.8.12-demo'
    }
  },

  guest(type, vmid) {
    return guests.find((guest) => guest.type === type && guest.vmid === Number(vmid)) ?? null
  },

  guestStatus(type, vmid, now = Date.now()) {
    const guest = this.guest(type, vmid)
    if (!guest) return null
    const resource = guestResource(guest, now)
    return {
      ...resource,
      qmpstatus: resource.status,
      ha: { managed: 0 },
      balloon: guest.maxmem,
      pid: resource.status === 'running' ? 10000 + guest.vmid : undefined
    }
  },

  guestConfig(type, vmid) {
    const guest = this.guest(type, vmid)
    if (!guest) return null
    return {
      name: guest.name,
      cores: guest.cores,
      sockets: 1,
      memory: Math.round(guest.maxmem / 1024 / 1024),
      ostype: guest.ostype,
      agent: guest.agent ? 'enabled=1' : undefined,
      tags: guest.tags,
      description: td('demo.guestDescription'),
      scsi0: `local-lvm:vm-${guest.vmid}-disk-0,size=${Math.round(guest.maxdisk / GiB)}G`,
      net0: 'virtio=AA:BB:CC:DD:EE:FF,bridge=vmbr0'
    }
  },

  /**
   * Serie temporal sintética con la misma forma que `rrddata`.
   * @param {{kind: 'node'|'guest', id: string, base: object}} target
   */
  rrd(target, { stepSeconds, from, to }) {
    const points = []
    for (let time = Math.ceil(from / stepSeconds) * stepSeconds; time <= to; time += stepSeconds) {
      const ms = time * 1000
      const entry = { time }
      if (target.kind === 'node') {
        const node = nodes.find((item) => item.node === target.id)
        if (!node) break
        entry.cpu = sample(`ncpu:${node.node}`, 0.38, ms)
        entry.maxcpu = node.cpus
        entry.memused = Math.round(node.maxmem * sample(`nmem:${node.node}`, 0.61, ms))
        entry.memtotal = node.maxmem
        entry.rootused = Math.round(node.maxdisk * sample(`nodedisk:${node.node}`, 0.57, ms))
        entry.roottotal = node.maxdisk
        entry.netin = Math.round(sample(`nnetin:${node.node}`, 0.4, ms) * 2.4e7)
        entry.netout = Math.round(sample(`nnetout:${node.node}`, 0.35, ms) * 1.8e7)
        entry.loadavg = Number((entry.cpu * node.cpus).toFixed(2))
      } else {
        const guest = target.base
        const running = stateOf(guest.type, guest.vmid).status === 'running' || ms < Date.now() - 3600_000
        entry.cpu = running ? sample(`cpu:${guest.vmid}`, guest.load, ms) : 0
        entry.maxcpu = guest.cores
        entry.mem = running ? Math.round(guest.maxmem * sample(`mem:${guest.vmid}`, guest.memLoad, ms)) : 0
        entry.maxmem = guest.maxmem
        entry.disk = Math.round(guest.maxdisk * sample(`disk:${guest.vmid}`, guest.diskLoad, ms))
        entry.maxdisk = guest.maxdisk
        entry.netin = running ? Math.round(sample(`netin:${guest.vmid}`, 0.4, ms) * 8e6) : 0
        entry.netout = running ? Math.round(sample(`netout:${guest.vmid}`, 0.3, ms) * 5e6) : 0
        entry.diskread = running ? Math.round(sample(`dr:${guest.vmid}`, 0.3, ms) * 4e6) : 0
        entry.diskwrite = running ? Math.round(sample(`dw:${guest.vmid}`, 0.2, ms) * 3e6) : 0
      }
      points.push(entry)
    }
    return points
  },

  power(type, vmid, action) {
    const key = `${type}/${Number(vmid)}`
    const state = runtime.get(key)
    if (!state) return null
    const transitions = {
      start: 'running',
      resume: 'running',
      stop: 'stopped',
      shutdown: 'stopped',
      suspend: 'paused',
      reboot: 'running',
      reset: 'running'
    }
    const next = transitions[action]
    if (!next) return null
    if (next === 'running' && state.status !== 'running') state.since = Date.now()
    state.status = next
    return `UPID:demo:0000:${action}:${vmid}:demo@pam:`
  },

  fsinfo(type, vmid) {
    const guest = this.guest(type, vmid)
    if (!guest || stateOf(type, vmid).status !== 'running') return null
    const ratio = sample(`disk:${guest.vmid}`, guest.diskLoad, Date.now())
    return {
      result: [
        {
          name: 'sda1',
          mountpoint: '/',
          type: 'ext4',
          'total-bytes': guest.maxdisk,
          'used-bytes': Math.round(guest.maxdisk * ratio)
        }
      ]
    }
  },

  osinfo(type, vmid) {
    const guest = this.guest(type, vmid)
    if (!guest?.os || stateOf(type, vmid).status !== 'running') return null
    return {
      result: {
        id: guest.os.id,
        name: guest.os.name,
        version: guest.os.version,
        'pretty-name': `${guest.os.name} ${guest.os.version}`,
        'kernel-release': guest.os.id === 'mswindows' ? '10.0.22631' : '6.8.0-45-generic'
      }
    }
  },

  exec(type, vmid, command) {
    const guest = this.guest(type, vmid)
    if (!guest) return null
    return {
      exitcode: 0,
      stdout: `[demo] ${guest.name} (${type}/${vmid})\n$ ${command}\n${td('demo.execOutput')}\n`,
      stderr: ''
    }
  }
}

export default demoApi
