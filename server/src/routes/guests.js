import { Router } from 'express'
import provider from '../proxmox/provider.js'
import { getInventory } from '../services/summary.js'
import scriptStore from '../services/scriptStore.js'
import { runScript, sshHosts } from '../services/exec.js'
import { createConsoleSession } from '../ws/console.js'
import { wrap, notFound, badRequest } from '../lib/errors.js'
import resolveRange from '../lib/range.js'

export const guestsRouter = Router()

/** Localiza el invitado en el inventario normalizado y lo deja en `req.guest`. */
const loadGuest = wrap(async (req, _res, next) => {
  const { node, type, vmid } = req.params
  if (type !== 'qemu' && type !== 'lxc') throw badRequest('guest.typeUnsupported', { type })
  const { guests } = await getInventory()
  const guest = guests.find(
    (item) => item.node === node && item.type === type && item.vmid === Number(vmid)
  )
  if (!guest) throw notFound('guest.notFoundOnNode', { type, vmid, node })
  req.guest = guest
  next()
})

guestsRouter.get(
  '/guests',
  wrap(async (req, res) => {
    const { guests } = await getInventory()
    const { node, status, search, tag } = req.query
    const needle = String(search ?? '').toLowerCase()
    res.json(
      guests
        .filter((guest) => (node ? guest.node === node : true))
        .filter((guest) => (status ? guest.status === status : true))
        .filter((guest) => (tag ? guest.tags.includes(tag) : true))
        .filter((guest) =>
          needle ? `${guest.name} ${guest.vmid}`.toLowerCase().includes(needle) : true
        )
    )
  })
)

guestsRouter.get(
  '/guests/:node/:type/:vmid',
  loadGuest,
  wrap(async (req, res) => {
    const { node, type, vmid } = req.params
    const [detail, configuration, scripts, sshHost] = await Promise.all([
      provider.guestStatus(node, type, vmid).catch(() => null),
      provider.guestConfig(node, type, vmid),
      scriptStore.forGuest(req.guest),
      sshHosts.get(type, Number(vmid))
    ])
    res.json({ ...req.guest, detail, config: configuration, scripts, sshHost })
  })
)

guestsRouter.get(
  '/guests/:node/:type/:vmid/rrd',
  loadGuest,
  wrap(async (req, res) => {
    const range = resolveRange(req.query)
    const { node, type, vmid } = req.params
    res.json(await provider.rrd({ kind: 'guest', node, type, vmid: Number(vmid) }, range))
  })
)

guestsRouter.post(
  '/guests/:node/:type/:vmid/power',
  loadGuest,
  wrap(async (req, res) => {
    const { node, type, vmid } = req.params
    const action = String(req.body?.action ?? '').toLowerCase()
    const upid = await provider.power(node, type, Number(vmid), action)
    res.json({ ok: true, action, upid })
  })
)

guestsRouter.post(
  '/guests/:node/:type/:vmid/console',
  loadGuest,
  wrap(async (req, res) => res.json(await createConsoleSession(req.guest, req.locale)))
)

guestsRouter.get(
  '/guests/:node/:type/:vmid/scripts',
  loadGuest,
  wrap(async (req, res) => res.json(await scriptStore.forGuest(req.guest)))
)

guestsRouter.post(
  '/guests/:node/:type/:vmid/scripts/:scriptId/run',
  loadGuest,
  wrap(async (req, res) => {
    const script = await scriptStore.get(req.params.scriptId)
    const run = await runScript(req.guest, script, { locale: req.locale })
    await scriptStore.recordRun(run)
    res.status(run.status === 'success' ? 200 : 207).json(run)
  })
)

guestsRouter.get(
  '/guests/:node/:type/:vmid/runs',
  loadGuest,
  wrap(async (req, res) =>
    res.json(await scriptStore.history({ vmid: Number(req.params.vmid), limit: 25 }))
  )
)

guestsRouter.put(
  '/guests/:node/:type/:vmid/ssh',
  loadGuest,
  wrap(async (req, res) => {
    const saved = await sshHosts.set(req.params.type, Number(req.params.vmid), req.body ?? {})
    res.json(saved ?? { host: null })
  })
)

export default guestsRouter
