import { createServer } from 'node:http'
import { createServer as createSecureServer } from 'node:https'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import express from 'express'
import config, { projectRoot } from './config.js'
import logger from './lib/logger.js'
import { HttpError } from './lib/errors.js'
import { resolveLocale, normalizeLocale, setDefaultLocale, t as translate } from './lib/i18n.js'
import clusterRouter from './routes/cluster.js'
import guestsRouter from './routes/guests.js'
import scriptsRouter from './routes/scripts.js'
import renderMetrics from './services/metrics.js'
import scriptStore from './services/scriptStore.js'
import { attachConsoleProxy } from './ws/console.js'

setDefaultLocale(config.i18n.defaultLocale)

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '256kb' }))

// Idioma de la respuesta: `?lang=` manda sobre `Accept-Language`, que a su vez
// manda sobre DEFAULT_LOCALE. La interfaz envia el idioma que tenga elegido.
app.use((req, res, next) => {
  req.locale = normalizeLocale(req.query.lang) ?? resolveLocale(req.get('accept-language'))
  res.setHeader('content-language', req.locale)
  next()
})

app.use((req, res, next) => {
  const started = Date.now()
  res.on('finish', () => {
    if (req.path === '/metrics' || req.path.startsWith('/assets')) return
    logger.debug(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - started} ms)`)
  })
  next()
})

// --- Exporter Prometheus -----------------------------------------------------
app.get('/metrics', async (req, res, next) => {
  if (config.metrics.token) {
    const header = req.get('authorization') ?? ''
    const provided = header.startsWith('Bearer ') ? header.slice(7) : req.query.token
    if (provided !== config.metrics.token) {
      res.setHeader('www-authenticate', 'Bearer')
      return res
        .status(401)
        .type('text/plain')
        .send(`# ${translate(req.locale, 'error.metricsToken')}\n`)
    }
  }
  try {
    res.setHeader('content-type', 'text/plain; version=0.0.4; charset=utf-8')
    res.setHeader('cache-control', 'no-store')
    res.send(await renderMetrics())
  } catch (error) {
    next(error)
  }
})

// --- API ---------------------------------------------------------------------
app.use('/api', clusterRouter, guestsRouter, scriptsRouter)

app.use('/api', (req, res) =>
  res.status(404).json({ error: translate(req.locale, 'error.endpointNotFound') })
)

// --- Estaticos ---------------------------------------------------------------
const distDir = join(projectRoot, 'dist')
if (existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      index: false,
      setHeaders: (res, path) => {
        if (path.includes('/assets/')) res.setHeader('cache-control', 'public, max-age=31536000, immutable')
        if (path.endsWith('sw.js')) res.setHeader('cache-control', 'no-cache')
      }
    })
  )
  // SPA: cualquier ruta desconocida devuelve el index para que entre vue-router.
  app.get('*', (_req, res) => res.sendFile(join(distDir, 'index.html')))
} else {
  app.get('/', (req, res) =>
    res.status(503).type('text/plain').send(`${translate(req.locale, 'error.uiNotBuilt')}\n`)
  )
}

// --- Errores -----------------------------------------------------------------
app.use((error, req, res, _next) => {
  const status = error instanceof HttpError ? error.status : 500
  if (status >= 500) logger.error(error.stack ?? error.message)
  else logger.warn(`${status}: ${error.message}`)
  const message =
    error instanceof HttpError ? error.translate(req.locale ?? config.i18n.defaultLocale) : error.message
  res.status(status).json({ error: message, key: error.key ?? null, details: error.details ?? null })
})

// --- Arranque ----------------------------------------------------------------
const useTls = Boolean(config.server.tlsCertFile && config.server.tlsKeyFile)
const server = useTls
  ? createSecureServer(
      {
        cert: readFileSync(config.server.tlsCertFile),
        key: readFileSync(config.server.tlsKeyFile)
      },
      app
    )
  : createServer(app)

attachConsoleProxy(server)

await scriptStore.load().catch((error) => logger.warn(`Scripts: ${error.message}`))

server.listen(config.server.port, config.server.host, () => {
  const scheme = useTls ? 'https' : 'http'
  logger.info(`Proxmox UI escuchando en ${scheme}://${config.server.host}:${config.server.port}`)
  logger.info(`Modo: ${config.demo ? 'DEMO (datos sintéticos)' : `conectado a ${config.proxmox.host}`}`)
  logger.info(`Autenticación: ${config.proxmox.authMode} | consola embebida: ${config.consoleEmbedded ? 'si' : 'no'}`)
  logger.info(`Umbrales de aviso: CPU ${config.thresholds.cpu}% | RAM ${config.thresholds.memory}% | disco ${config.thresholds.disk}%`)
  logger.info(`Idioma por defecto: ${config.i18n.defaultLocale}`)
})

const shutdown = (signal) => {
  logger.info(`Recibido ${signal}, cerrando...`)
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 5000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
