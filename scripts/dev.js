#!/usr/bin/env node
/**
 * Arranque de desarrollo: levanta la API (con recarga) y el servidor de Vite
 * en un unico comando, y los apaga juntos.
 */
import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx'

const children = [
  spawn(process.execPath, ['--watch', 'server/src/index.js'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, LOG_LEVEL: process.env.LOG_LEVEL ?? 'debug' }
  }),
  spawn(npx, ['vite', '--host'], { cwd: root, stdio: 'inherit' })
]

const stopAll = () => {
  for (const child of children) if (!child.killed) child.kill('SIGTERM')
}

for (const child of children) child.on('exit', (code) => {
  stopAll()
  process.exit(code ?? 0)
})

process.on('SIGINT', stopAll)
process.on('SIGTERM', stopAll)
