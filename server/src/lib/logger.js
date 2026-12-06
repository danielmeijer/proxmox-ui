import config from '../config.js'

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 }
const threshold = LEVELS[config.server.logLevel] ?? LEVELS.info

const emit = (level, args) => {
  if ((LEVELS[level] ?? LEVELS.info) > threshold) return
  const stamp = new Date().toISOString()
  const target = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log
  target(`${stamp} ${level.toUpperCase().padEnd(5)}`, ...args)
}

export const logger = {
  error: (...args) => emit('error', args),
  warn: (...args) => emit('warn', args),
  info: (...args) => emit('info', args),
  debug: (...args) => emit('debug', args)
}

export default logger
