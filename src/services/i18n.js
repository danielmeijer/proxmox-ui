/**
 * i18n de la interfaz.
 *
 * Usa la misma sintaxis que el diccionario del backend (`server/src/lib/i18n.js`):
 * claves planas separadas por puntos y parametros entre llaves, `{nombre}`.
 * Para los plurales se separan las formas con `|`: «{n} aviso | {n} avisos».
 *
 * El idioma vive en un `ref`, asi que cualquier plantilla que llame a `t()`
 * se vuelve a pintar sola al cambiarlo.
 */
import { computed, ref } from 'vue'
import es from '@/locales/es.js'
import en from '@/locales/en.js'

const messages = { es, en }

export const AVAILABLE_LOCALES = [
  { code: 'es', name: 'Español', english: 'Spanish' },
  { code: 'en', name: 'English', english: 'English' }
]

export const FALLBACK_LOCALE = 'es'

const current = ref(FALLBACK_LOCALE)

/** Normaliza `en-GB`, `ES`, `en_US`... al codigo de un idioma soportado. */
export function normalizeLocale(value) {
  const tag = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace('_', '-')
    .split('-')[0]
  return messages[tag] ? tag : null
}

/** Primer idioma soportado entre las preferencias del navegador. */
export function detectLocale() {
  const candidates = [...(navigator.languages ?? []), navigator.language]
  for (const candidate of candidates) {
    const match = normalizeLocale(candidate)
    if (match) return match
  }
  return FALLBACK_LOCALE
}

const lookup = (table, key) =>
  key.split('.').reduce((node, part) => (node === undefined ? undefined : node?.[part]), table)

const interpolate = (template, params) =>
  template.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined || params[name] === null ? match : String(params[name])
  )

/**
 * Traduce una clave.
 * Si falta en el idioma activo cae al español y, como ultimo recurso, devuelve
 * la propia clave para que el hueco se vea en pantalla en lugar de quedar vacio.
 */
export function t(key, params = {}) {
  const template =
    lookup(messages[current.value], key) ?? lookup(messages[FALLBACK_LOCALE], key) ?? key
  if (typeof template !== 'string') return key
  return interpolate(template, params)
}

/**
 * Traduce eligiendo forma singular o plural segun `count`.
 * El valor queda disponible en la plantilla como `{n}`.
 */
export function tn(key, count, params = {}) {
  const template =
    lookup(messages[current.value], key) ?? lookup(messages[FALLBACK_LOCALE], key) ?? key
  if (typeof template !== 'string') return key
  const forms = template.split('|').map((form) => form.trim())
  const form = count === 1 ? forms[0] : (forms[1] ?? forms[0])
  return interpolate(form, { n: count, count, ...params })
}

/** Etiqueta BCP 47 para las APIs de `Intl`. */
export const intlLocale = computed(() => (current.value === 'en' ? 'en-GB' : 'es-ES'))

export const locale = computed(() => current.value)

export function setLocale(code) {
  const next = normalizeLocale(code) ?? FALLBACK_LOCALE
  current.value = next
  if (typeof document !== 'undefined') document.documentElement.setAttribute('lang', next)
  return next
}

/** Comprueba si una clave existe en el idioma activo (util para datos opcionales). */
export const hasKey = (key) => lookup(messages[current.value], key) !== undefined

/** Plugin de Vue: deja `$t` y `$tn` disponibles en todas las plantillas. */
export const i18n = {
  install(app) {
    app.config.globalProperties.$t = t
    app.config.globalProperties.$tn = tn
  }
}

export default { t, tn, setLocale, locale, intlLocale, AVAILABLE_LOCALES, detectLocale }
