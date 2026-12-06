import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const projectRoot = resolve(here, '../..')

// Parser mínimo de `.env`: evita arrastrar dotenv solo para leer un fichero.
// No soporta multilinea ni sustitución de variables, que no necesitamos.
function loadEnvFile(path) {
  if (!existsSync(path)) return
  for (const rawLine of readFileSync(path, 'utf8').split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 1) continue
    const key = line.slice(0, eq).trim()
    if (process.env[key] !== undefined) continue
    let value = line.slice(eq + 1).trim()
    if (value.length > 1 && /^(".*"|'.*')$/s.test(value)) value = value.slice(1, -1)
    process.env[key] = value
  }
}

loadEnvFile(resolve(projectRoot, '.env'))

const env = process.env

const bool = (value, fallback = false) => {
  if (value === undefined || value === '') return fallback
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase())
}

const num = (value, fallback) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const list = (value) =>
  String(value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

const tokenId = env.PROXMOX_TOKEN_ID?.trim() ?? ''
const tokenSecret = env.PROXMOX_TOKEN_SECRET?.trim() ?? ''
const username = env.PROXMOX_USERNAME?.trim() ?? ''
const password = env.PROXMOX_PASSWORD ?? ''

const hasToken = Boolean(tokenId && tokenSecret)
const hasPassword = Boolean(username && password)

const requestedAuthMode = (env.PROXMOX_AUTH_MODE || 'auto').toLowerCase()

// `auto` elige token si esta completo; el ticket solo entra si no hay token.
const authMode = (() => {
  if (requestedAuthMode === 'token') return hasToken ? 'token' : 'none'
  if (requestedAuthMode === 'password') return hasPassword ? 'password' : 'none'
  if (hasToken) return 'token'
  if (hasPassword) return 'password'
  return 'none'
})()

const host = (env.PROXMOX_HOST || '').trim().replace(/\/+$/, '')

const demoRequested = (env.DEMO_MODE || 'auto').toLowerCase()
const demo = demoRequested === 'true' || (demoRequested !== 'false' && (!host || authMode === 'none'))

export const config = {
  server: {
    port: num(env.PORT, 8080),
    host: env.HOST || '0.0.0.0',
    logLevel: (env.LOG_LEVEL || 'info').toLowerCase(),
    tlsCertFile: env.TLS_CERT_FILE || '',
    tlsKeyFile: env.TLS_KEY_FILE || ''
  },
  proxmox: {
    host,
    authMode,
    hasToken,
    hasPassword,
    tokenId,
    tokenSecret,
    username,
    password,
    verifyTls: bool(env.PROXMOX_VERIFY_TLS, false),
    nodeFilter: list(env.PROXMOX_NODE_FILTER),
    cacheTtlMs: num(env.CACHE_TTL_MS, 5000),
    agentFsinfo: bool(env.AGENT_FSINFO_ENABLED, true),
    guestOs: bool(env.GUEST_OS_ENABLED, true),
    // La configuracion de un invitado cambia muy de vez en cuando: cache larga.
    configTtlMs: num(env.GUEST_CONFIG_TTL_MS, 600000)
  },
  i18n: {
    defaultLocale: ['es', 'en'].includes((env.DEFAULT_LOCALE || 'es').toLowerCase())
      ? (env.DEFAULT_LOCALE || 'es').toLowerCase()
      : 'es'
  },
  demo,
  thresholds: {
    cpu: num(env.ALERT_THRESHOLD_CPU, 80),
    memory: num(env.ALERT_THRESHOLD_MEMORY, 80),
    disk: num(env.ALERT_THRESHOLD_DISK, 80)
  },
  scripts: {
    enabled: bool(env.SCRIPTS_ENABLED, true),
    defaultTransport: (env.SCRIPTS_DEFAULT_TRANSPORT || 'agent').toLowerCase(),
    timeoutMs: num(env.SCRIPTS_TIMEOUT_MS, 60000),
    historyLimit: num(env.SCRIPTS_HISTORY_LIMIT, 200),
    // Maquinas que se atacan a la vez en una ejecucion masiva.
    bulkConcurrency: Math.min(Math.max(num(env.SCRIPTS_BULK_CONCURRENCY, 4), 1), 20),
    bulkMaxTargets: num(env.SCRIPTS_BULK_MAX_TARGETS, 100)
  },
  ssh: {
    user: env.SSH_USER || 'root',
    port: num(env.SSH_PORT, 22),
    privateKeyFile: env.SSH_PRIVATE_KEY_FILE || '',
    passphrase: env.SSH_PASSPHRASE || '',
    password: env.SSH_PASSWORD || ''
  },
  metrics: {
    token: env.METRICS_TOKEN || '',
    prefix: env.METRICS_PREFIX || 'proxmox'
  },
  dataDir: resolve(projectRoot, env.DATA_DIR || './data'),
  // La consola noVNC embebida usa el websocket de Proxmox, que solo acepta
  // la cookie PVEAuthCookie: con API Token no hay ticket y no es posible.
  // En modo demo tampoco hay consola real detras.
  get consoleEmbedded() {
    return !this.demo && this.proxmox.authMode === 'password'
  }
}

export default config
