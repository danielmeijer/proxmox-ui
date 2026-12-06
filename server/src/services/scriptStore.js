import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import config from '../config.js'
import logger from '../lib/logger.js'
import { badRequest, notFound } from '../lib/errors.js'
import { td } from '../lib/i18n.js'

const SCRIPTS_FILE = () => join(config.dataDir, 'scripts.json')
const RUNS_FILE = () => join(config.dataDir, 'runs.json')

export const INTERPRETERS = {
  bash: { argv: ['/bin/bash', '-c'], label: 'Bash', family: 'linux' },
  sh: { argv: ['/bin/sh', '-c'], label: 'sh (POSIX)', family: 'linux' },
  powershell: { argv: ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command'], label: 'PowerShell', family: 'windows' },
  cmd: { argv: ['cmd.exe', '/c'], label: 'CMD', family: 'windows' }
}

export const TRANSPORTS = ['agent', 'ssh']

// El catalogo inicial se siembra una sola vez, en el idioma por defecto del
// servidor. A partir de ahi son datos del usuario y no se vuelven a traducir.
const DEFAULT_SCRIPTS = () => [
  {
    name: td('seed.uptime.name'),
    description: td('seed.uptime.description'),
    icon: 'mdi-clock-outline',
    interpreter: 'bash',
    command: 'uptime'
  },
  {
    name: td('seed.disk.name'),
    description: td('seed.disk.description'),
    icon: 'mdi-harddisk',
    interpreter: 'bash',
    command: 'df -h -x tmpfs -x devtmpfs'
  },
  {
    name: td('seed.memory.name'),
    description: td('seed.memory.description'),
    icon: 'mdi-memory',
    interpreter: 'bash',
    command: 'ps -eo pid,comm,%mem,%cpu --sort=-%mem | head -n 11'
  },
  {
    name: td('seed.apt.name'),
    description: td('seed.apt.description'),
    icon: 'mdi-package-down',
    interpreter: 'bash',
    confirm: true,
    timeoutMs: 600000,
    command: 'export DEBIAN_FRONTEND=noninteractive\napt-get update\napt-get -y upgrade'
  },
  {
    name: td('seed.service.name'),
    description: td('seed.service.description'),
    icon: 'mdi-restart',
    interpreter: 'bash',
    confirm: true,
    command: 'systemctl restart nginx\nsystemctl --no-pager status nginx'
  }
]

let scripts = null
let runs = null

async function ensureDataDir() {
  await mkdir(config.dataDir, { recursive: true })
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') logger.warn(`No se pudo leer ${file}: ${error.message}`)
    return fallback
  }
}

// Escritura atomica: evita dejar el JSON a medias si el proceso muere.
async function writeJson(file, value) {
  await ensureDataDir()
  const temp = `${file}.${process.pid}.tmp`
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
  await rename(temp, file)
}

function sanitize(input, existing) {
  const name = String(input.name ?? '').trim()
  const command = String(input.command ?? '').trim()
  if (!name) throw badRequest('script.nameRequired')
  if (!command) throw badRequest('script.commandRequired')

  const interpreter = String(input.interpreter ?? 'bash').toLowerCase()
  if (!INTERPRETERS[interpreter]) throw badRequest('script.interpreterUnsupported', { value: interpreter })

  const transport = String(input.transport ?? config.scripts.defaultTransport).toLowerCase()
  if (!TRANSPORTS.includes(transport)) throw badRequest('script.transportUnsupported', { value: transport })

  const targetMode = String(input.targets?.mode ?? 'all').toLowerCase()
  if (!['all', 'tags', 'vmids'].includes(targetMode)) {
    throw badRequest('script.targetModeUnsupported', { value: targetMode })
  }

  const now = new Date().toISOString()
  return {
    id: existing?.id ?? randomUUID(),
    name,
    description: String(input.description ?? '').trim(),
    icon: String(input.icon ?? 'mdi-console-line').trim() || 'mdi-console-line',
    command,
    interpreter,
    transport,
    confirm: Boolean(input.confirm),
    timeoutMs: Math.min(Math.max(Number(input.timeoutMs) || config.scripts.timeoutMs, 1000), 1800000),
    targets: {
      mode: targetMode,
      tags: (input.targets?.tags ?? []).map((tag) => String(tag).trim()).filter(Boolean),
      vmids: (input.targets?.vmids ?? []).map(Number).filter(Number.isInteger)
    },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  }
}

export const scriptStore = {
  async load() {
    if (scripts && runs) return
    await ensureDataDir()
    scripts = await readJson(SCRIPTS_FILE(), null)
    runs = await readJson(RUNS_FILE(), [])

    if (!Array.isArray(scripts)) {
      scripts = DEFAULT_SCRIPTS().map((script) => sanitize(script))
      await writeJson(SCRIPTS_FILE(), scripts)
      logger.info(td('script.catalogSeeded', { count: scripts.length }))
    }
  },

  async list() {
    await this.load()
    return [...scripts].sort((a, b) => a.name.localeCompare(b.name))
  },

  async get(id) {
    await this.load()
    const script = scripts.find((item) => item.id === id)
    if (!script) throw notFound('script.notFound', { id })
    return script
  },

  async create(input) {
    await this.load()
    const script = sanitize(input)
    scripts.push(script)
    await writeJson(SCRIPTS_FILE(), scripts)
    return script
  },

  async update(id, input) {
    const existing = await this.get(id)
    const updated = sanitize(input, existing)
    scripts = scripts.map((script) => (script.id === id ? updated : script))
    await writeJson(SCRIPTS_FILE(), scripts)
    return updated
  },

  async remove(id) {
    await this.get(id)
    scripts = scripts.filter((script) => script.id !== id)
    await writeJson(SCRIPTS_FILE(), scripts)
  },

  /** Scripts aplicables a un invitado según su modo de destino. */
  async forGuest(guest) {
    const all = await this.list()
    return all.filter((script) => {
      if (script.targets.mode === 'all') return true
      if (script.targets.mode === 'vmids') return script.targets.vmids.includes(guest.vmid)
      return script.targets.tags.some((tag) => guest.tags.includes(tag))
    })
  },

  async recordRun(run) {
    await this.load()
    runs.unshift(run)
    runs = runs.slice(0, config.scripts.historyLimit)
    await writeJson(RUNS_FILE(), runs)
    return run
  },

  async history({ vmid, scriptId, limit = 50 } = {}) {
    await this.load()
    return runs
      .filter((run) => (vmid ? run.vmid === Number(vmid) : true))
      .filter((run) => (scriptId ? run.scriptId === scriptId : true))
      .slice(0, limit)
  },

  /** Contadores agregados para el exporter Prometheus. */
  async runCounters() {
    await this.load()
    const counters = new Map()
    for (const run of runs) {
      const key = `${run.scriptName}|${run.status}`
      counters.set(key, (counters.get(key) ?? 0) + 1)
    }
    return [...counters.entries()].map(([key, count]) => {
      const [script, status] = key.split('|')
      return { script, status, count }
    })
  }
}

export default scriptStore
