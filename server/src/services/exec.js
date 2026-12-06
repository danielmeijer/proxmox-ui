import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { Client as SshClient } from 'ssh2'
import config from '../config.js'
import logger from '../lib/logger.js'
import provider from '../proxmox/provider.js'
import { pveSafe } from '../proxmox/client.js'
import { badRequest, notImplemented, HttpError } from '../lib/errors.js'
import { INTERPRETERS } from './scriptStore.js'
import { td } from '../lib/i18n.js'

const HOSTS_FILE = () => join(config.dataDir, 'ssh-hosts.json')

let hosts = null

async function loadHosts() {
  if (hosts) return hosts
  try {
    hosts = JSON.parse(await readFile(HOSTS_FILE(), 'utf8'))
  } catch {
    hosts = {}
  }
  return hosts
}

async function saveHosts() {
  await mkdir(config.dataDir, { recursive: true })
  await writeFile(HOSTS_FILE(), `${JSON.stringify(hosts, null, 2)}\n`, 'utf8')
}

export const sshHosts = {
  async get(type, vmid) {
    const all = await loadHosts()
    return all[`${type}/${vmid}`] ?? null
  },
  async set(type, vmid, value) {
    await loadHosts()
    const key = `${type}/${vmid}`
    if (!value || !value.host) delete hosts[key]
    else
      hosts[key] = {
        host: String(value.host).trim(),
        user: String(value.user || config.ssh.user).trim(),
        port: Number(value.port) || config.ssh.port
      }
    await saveHosts()
    return hosts[key] ?? null
  },
  async all() {
    return { ...(await loadHosts()) }
  }
}

const isUsableAddress = (address) =>
  address &&
  address !== '127.0.0.1' &&
  address !== '::1' &&
  !address.startsWith('169.254.') &&
  !address.startsWith('fe80:')

/** Busca una IP alcanzable del invitado: override manual, agente o interfaces LXC. */
async function resolveHost(guest) {
  const override = await sshHosts.get(guest.type, guest.vmid)
  if (override?.host) return override

  if (guest.type === 'qemu') {
    const info = await pveSafe(
      `/nodes/${encodeURIComponent(guest.node)}/qemu/${guest.vmid}/agent/network-get-interfaces`,
      { timeoutMs: 8000 },
      null
    )
    for (const iface of info?.result ?? []) {
      for (const entry of iface['ip-addresses'] ?? []) {
        if (entry['ip-address-type'] === 'ipv4' && isUsableAddress(entry['ip-address'])) {
          return { host: entry['ip-address'], user: config.ssh.user, port: config.ssh.port }
        }
      }
    }
  } else {
    const interfaces = await pveSafe(
      `/nodes/${encodeURIComponent(guest.node)}/lxc/${guest.vmid}/interfaces`,
      { timeoutMs: 8000 },
      null
    )
    for (const iface of interfaces ?? []) {
      const address = (iface.inet ?? '').split('/')[0]
      if (isUsableAddress(address)) {
        return { host: address, user: config.ssh.user, port: config.ssh.port }
      }
    }
  }

  throw badRequest('ssh.hostUnknown', { name: guest.name })
}

async function runOverSsh(guest, script) {
  if (config.demo) {
    return {
      exitcode: 0,
      stdout: `[demo] ssh ${guest.name}\n$ ${script.command}\n${td('demo.execOutput')}\n`,
      stderr: ''
    }
  }

  const target = await resolveHost(guest)
  const auth = {}
  if (config.ssh.privateKeyFile) {
    auth.privateKey = await readFile(config.ssh.privateKeyFile)
    if (config.ssh.passphrase) auth.passphrase = config.ssh.passphrase
  } else if (config.ssh.password) {
    auth.password = config.ssh.password
  } else {
    throw badRequest('ssh.credentialsMissing')
  }

  return new Promise((resolve, reject) => {
    const client = new SshClient()
    const timer = setTimeout(() => {
      client.end()
      reject(badRequest('ssh.timeout', { host: target.host, ms: script.timeoutMs }))
    }, script.timeoutMs)

    client
      .on('ready', () => {
        client.exec(script.command, (error, stream) => {
          if (error) {
            clearTimeout(timer)
            client.end()
            return reject(error)
          }
          let stdout = ''
          let stderr = ''
          stream
            .on('close', (code) => {
              clearTimeout(timer)
              client.end()
              resolve({ exitcode: code ?? 0, stdout, stderr })
            })
            .on('data', (chunk) => {
              stdout += chunk.toString('utf8')
            })
            .stderr.on('data', (chunk) => {
              stderr += chunk.toString('utf8')
            })
        })
      })
      .on('error', (error) => {
        clearTimeout(timer)
        reject(badRequest('ssh.error', { host: target.host, message: error.message }))
      })
      .connect({
        host: target.host,
        port: target.port,
        username: target.user,
        readyTimeout: Math.min(script.timeoutMs, 20000),
        ...auth
      })
  })
}

async function runOverAgent(guest, script) {
  if (guest.type !== 'qemu') {
    throw notImplemented('script.agentOnlyQemu')
  }
  const interpreter = INTERPRETERS[script.interpreter]
  return provider.agentExec(guest.node, guest.vmid, [...interpreter.argv, script.command], {
    timeoutMs: script.timeoutMs
  })
}

/**
 * Ejecuta un script sobre un invitado y devuelve el registro de la ejecución.
 * @param {{node:string,type:string,vmid:number,name:string,running:boolean}} guest
 * @param {object} script
 */
export async function runScript(guest, script, { locale } = {}) {
  if (!config.scripts.enabled) {
    throw notImplemented('script.disabled')
  }
  if (!guest.running) throw badRequest('guest.notRunning', { name: guest.name })

  const startedAt = new Date()
  const base = {
    id: randomUUID(),
    scriptId: script.id,
    scriptName: script.name,
    node: guest.node,
    type: guest.type,
    vmid: guest.vmid,
    guestName: guest.name,
    transport: script.transport,
    interpreter: script.interpreter,
    startedAt: startedAt.toISOString()
  }

  try {
    const result =
      script.transport === 'ssh' ? await runOverSsh(guest, script) : await runOverAgent(guest, script)
    const finishedAt = new Date()
    logger.info(
      `Script "${script.name}" ejecutado en ${guest.name} (${script.transport}) -> código ${result.exitcode}`
    )
    return {
      ...base,
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt - startedAt,
      status: Number(result.exitcode) === 0 ? 'success' : 'error',
      exitCode: Number(result.exitcode) || 0,
      stdout: result.stdout ?? '',
      stderr: result.stderr ?? ''
    }
  } catch (error) {
    const finishedAt = new Date()
    logger.warn(`Script "${script.name}" fallo en ${guest.name}: ${error.message}`)
    return {
      ...base,
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt - startedAt,
      status: 'error',
      exitCode: null,
      stdout: '',
      stderr: '',
      error: error instanceof HttpError && locale ? error.translate(locale) : error.message
    }
  }
}

/**
 * Ejecuta el mismo script sobre varias maquinas a la vez.
 *
 * Un fallo en una maquina no detiene al resto: cada destino produce su propia
 * acta, igual que una ejecucion individual, y los errores de validacion
 * (maquina parada, LXC sin Guest Agent) se convierten en actas con error en
 * lugar de abortar el lote.
 *
 * @param {Array<object>} guests
 * @param {object} script
 * @param {{concurrency?: number, locale?: string, onRun?: (run: object) => void}} [options]
 */
export async function runScriptBatch(guests, script, { concurrency, locale, onRun } = {}) {
  const limit = Math.min(Math.max(concurrency ?? config.scripts.bulkConcurrency, 1), 20)
  const queue = [...guests]
  const runs = []

  const errorRun = (guest, error) => {
    const stamp = new Date().toISOString()
    return {
      id: randomUUID(),
      scriptId: script.id,
      scriptName: script.name,
      node: guest.node,
      type: guest.type,
      vmid: guest.vmid,
      guestName: guest.name,
      transport: script.transport,
      interpreter: script.interpreter,
      startedAt: stamp,
      finishedAt: stamp,
      durationMs: 0,
      status: 'error',
      exitCode: null,
      stdout: '',
      stderr: '',
      error: error instanceof HttpError && locale ? error.translate(locale) : error.message
    }
  }

  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) {
      const guest = queue.shift()
      let run
      try {
        run = await runScript(guest, script, { locale })
      } catch (error) {
        run = errorRun(guest, error)
      }
      runs.push(run)
      await onRun?.(run)
    }
  })

  await Promise.all(workers)

  // El orden de llegada depende de la concurrencia: se devuelve por VMID.
  runs.sort((a, b) => a.vmid - b.vmid)

  return {
    scriptId: script.id,
    scriptName: script.name,
    total: runs.length,
    succeeded: runs.filter((run) => run.status === 'success').length,
    failed: runs.filter((run) => run.status !== 'success').length,
    runs
  }
}

export default { runScript, runScriptBatch, sshHosts }
