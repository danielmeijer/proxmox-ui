import { intlLocale, t, tn } from './i18n.js'

const BYTE_UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']

/** Tamaño legible en unidades binarias, que es lo que reporta Proxmox. */
export function formatBytes(bytes, decimals = 1) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value <= 0) return '0 B'
  const exponent = Math.min(Math.floor(Math.log(value) / Math.log(1024)), BYTE_UNITS.length - 1)
  const scaled = value / 1024 ** exponent
  return `${scaled.toFixed(exponent === 0 ? 0 : decimals)} ${BYTE_UNITS[exponent]}`
}

export function formatRate(bytesPerSecond) {
  return `${formatBytes(bytesPerSecond)}/s`
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return `${Number(value).toFixed(decimals)} %`
}

/** Duración compacta: 9d 4h, 3h 12m, 45s. Las unidades son universales. */
export function formatUptime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0))
  if (total === 0) return '—'
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m`
  return `${total}s`
}

export function formatDuration(ms) {
  const value = Number(ms) || 0
  if (value < 1000) return `${value} ms`
  if (value < 60000) return `${(value / 1000).toFixed(1)} s`
  return formatUptime(value / 1000)
}

// Los formateadores de Intl se reconstruyen al cambiar de idioma, por eso se
// crean bajo demanda en lugar de guardarlos en una constante de modulo.
const dateTimeFormat = () =>
  new Intl.DateTimeFormat(intlLocale.value, { dateStyle: 'short', timeStyle: 'medium' })
const shortTimeFormat = () =>
  new Intl.DateTimeFormat(intlLocale.value, { hour: '2-digit', minute: '2-digit' })
const shortDateFormat = () =>
  new Intl.DateTimeFormat(intlLocale.value, { day: '2-digit', month: '2-digit' })

export function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormat().format(date)
}

export function formatNumber(value) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric.toLocaleString(intlLocale.value) : '—'
}

/** Etiqueta del eje X: hora si el rango es corto, fecha si es largo. */
export function formatAxisLabel(epochSeconds, spanSeconds) {
  const date = new Date(epochSeconds * 1000)
  if (spanSeconds <= 86400 * 2) return shortTimeFormat().format(date)
  if (spanSeconds <= 86400 * 40) return `${shortDateFormat().format(date)} ${shortTimeFormat().format(date)}`
  return shortDateFormat().format(date)
}

export function formatRelative(value) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const deltaSeconds = Math.round((Date.now() - date.getTime()) / 1000)
  if (deltaSeconds < 60) return t('time.justNow')
  if (deltaSeconds < 3600) return t('time.minutesAgo', { n: Math.floor(deltaSeconds / 60) })
  if (deltaSeconds < 86400) return t('time.hoursAgo', { n: Math.floor(deltaSeconds / 3600) })
  return formatDateTime(date)
}

const SEVERITY_META = {
  ok: { color: 'success', icon: 'mdi-check-circle' },
  warning: { color: 'warning', icon: 'mdi-alert' },
  critical: { color: 'error', icon: 'mdi-alert-octagon' },
  unknown: { color: 'grey', icon: 'mdi-help-circle' }
}

const STATUS_META = {
  running: { color: 'success', icon: 'mdi-play-circle' },
  stopped: { color: 'grey', icon: 'mdi-stop-circle' },
  paused: { color: 'warning', icon: 'mdi-pause-circle' },
  suspended: { color: 'warning', icon: 'mdi-pause-circle' },
  online: { color: 'success', icon: 'mdi-server' },
  offline: { color: 'error', icon: 'mdi-server-off' },
  unknown: { color: 'grey', icon: 'mdi-help-circle' }
}

export const severityMeta = (severity) => {
  const key = SEVERITY_META[severity] ? severity : 'unknown'
  return { ...SEVERITY_META[key], label: t(`severity.${key}`) }
}

export const statusMeta = (status) => {
  const key = STATUS_META[status] ? status : 'unknown'
  return { ...STATUS_META[key], label: t(`status.${key}`) }
}

/**
 * Nombre legible del sistema operativo de un invitado.
 * Los nombres comerciales («Debian GNU/Linux 12») llegan del backend tal cual;
 * solo se traducen los casos genericos.
 */
export function osLabel(os) {
  if (!os) return t('os.unknown')
  if (os.name) return os.name
  if (os.id === 'unmanaged') return t('os.unmanaged')
  if (os.id === 'other') return t('os.other')
  return t('os.unknown')
}

export const osIcon = (os) => os?.icon ?? 'mdi-help-circle-outline'

export { t, tn }
