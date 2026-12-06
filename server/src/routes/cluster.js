import { Router } from 'express'
import config from '../config.js'
import provider from '../proxmox/provider.js'
import { getSummary, getInventory } from '../services/summary.js'
import { wrap, notFound } from '../lib/errors.js'
import resolveRange from '../lib/range.js'
import { INTERPRETERS, TRANSPORTS } from '../services/scriptStore.js'
import { LOCALES } from '../lib/i18n.js'

export const clusterRouter = Router()

clusterRouter.get(
  '/health',
  wrap(async (_req, res) => {
    const started = Date.now()
    let proxmox = { reachable: config.demo, error: null }
    if (!config.demo) {
      try {
        await provider.ping()
        proxmox = { reachable: true, error: null }
      } catch (error) {
        proxmox = { reachable: false, error: error.message }
      }
    }
    res.json({
      status: proxmox.reachable ? 'ok' : 'degraded',
      demo: config.demo,
      proxmox,
      latencyMs: Date.now() - started,
      uptimeSeconds: Math.round(process.uptime())
    })
  })
)

/** Configuración publica que la interfaz necesita conocer en caliente. */
clusterRouter.get(
  '/config',
  wrap(async (req, res) => {
    res.json({
      version: '0.2.0',
      demo: config.demo,
      authMode: config.proxmox.authMode,
      proxmoxHost: config.demo ? null : config.proxmox.host,
      consoleEmbedded: config.consoleEmbedded,
      scriptsEnabled: config.scripts.enabled,
      thresholds: config.thresholds,
      defaultRange: '7d',
      locale: req.locale,
      defaultLocale: config.i18n.defaultLocale,
      locales: LOCALES,
      bulk: {
        concurrency: config.scripts.bulkConcurrency,
        maxTargets: config.scripts.bulkMaxTargets
      },
      interpreters: Object.entries(INTERPRETERS).map(([id, item]) => ({
        id,
        label: item.label,
        family: item.family
      })),
      transports: TRANSPORTS,
      metricsPath: '/metrics',
      metricsProtected: Boolean(config.metrics.token)
    })
  })
)

clusterRouter.get(
  '/summary',
  wrap(async (req, res) => res.json(await getSummary(req.locale)))
)

clusterRouter.get(
  '/inventory',
  wrap(async (_req, res) => res.json(await getInventory()))
)

clusterRouter.get(
  '/nodes',
  wrap(async (_req, res) => {
    const { nodes } = await getInventory({ withAgentDisk: false })
    res.json(nodes)
  })
)

clusterRouter.get(
  '/nodes/:node',
  wrap(async (req, res) => {
    const { nodes, guests, storages } = await getInventory()
    const node = nodes.find((item) => item.name === req.params.node)
    if (!node) throw notFound('node.notFound', { node: req.params.node })
    res.json({
      ...node,
      detail: await provider.nodeStatus(node.name),
      guests: guests.filter((guest) => guest.node === node.name),
      storages: storages.filter((storage) => storage.node === node.name)
    })
  })
)

clusterRouter.get(
  '/nodes/:node/rrd',
  wrap(async (req, res) => {
    const range = resolveRange(req.query)
    res.json(await provider.rrd({ kind: 'node', node: req.params.node }, range))
  })
)

export default clusterRouter
