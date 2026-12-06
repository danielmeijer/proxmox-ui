import { Router } from 'express'
import config from '../config.js'
import scriptStore from '../services/scriptStore.js'
import { runScriptBatch } from '../services/exec.js'
import { getInventory } from '../services/summary.js'
import { wrap, badRequest } from '../lib/errors.js'

export const scriptsRouter = Router()

scriptsRouter.get(
  '/scripts',
  wrap(async (_req, res) => res.json(await scriptStore.list()))
)

scriptsRouter.get(
  '/scripts/runs',
  wrap(async (req, res) =>
    res.json(
      await scriptStore.history({
        vmid: req.query.vmid,
        scriptId: req.query.scriptId,
        limit: Math.min(Number(req.query.limit) || 50, 200)
      })
    )
  )
)

scriptsRouter.post(
  '/scripts',
  wrap(async (req, res) => res.status(201).json(await scriptStore.create(req.body ?? {})))
)

/**
 * Ejecucion masiva: un script sobre varias maquinas.
 * Cuerpo: `{ "targets": [{ "node": "pve1", "type": "qemu", "vmid": 101 }, ...] }`
 */
scriptsRouter.post(
  '/scripts/:id/run-batch',
  wrap(async (req, res) => {
    const script = await scriptStore.get(req.params.id)
    const targets = Array.isArray(req.body?.targets) ? req.body.targets : []

    if (!targets.length) throw badRequest('batch.noTargets')
    if (targets.length > config.scripts.bulkMaxTargets) {
      throw badRequest('batch.tooManyTargets', { max: config.scripts.bulkMaxTargets })
    }

    const { guests } = await getInventory({ withAgentDisk: false, withOs: false })
    const selected = targets
      .map((target) =>
        guests.find(
          (guest) =>
            guest.vmid === Number(target.vmid) &&
            guest.type === target.type &&
            guest.node === target.node
        )
      )
      .filter(Boolean)

    if (!selected.length) throw badRequest('batch.noValidTargets')

    const result = await runScriptBatch(selected, script, { locale: req.locale })
    for (const run of result.runs) await scriptStore.recordRun(run)

    res.status(result.failed ? 207 : 200).json(result)
  })
)

scriptsRouter.get(
  '/scripts/:id',
  wrap(async (req, res) => res.json(await scriptStore.get(req.params.id)))
)

scriptsRouter.put(
  '/scripts/:id',
  wrap(async (req, res) => res.json(await scriptStore.update(req.params.id, req.body ?? {})))
)

scriptsRouter.delete(
  '/scripts/:id',
  wrap(async (req, res) => {
    await scriptStore.remove(req.params.id)
    res.status(204).end()
  })
)

export default scriptsRouter
