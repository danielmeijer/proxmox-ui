import { t, getDefaultLocale } from './i18n.js'

/**
 * Error HTTP con mensaje traducible.
 *
 * `key` es una clave del diccionario de `i18n.js`; el middleware de errores la
 * resuelve con el idioma de la peticion. Si se pasa una cadena que no existe en
 * el diccionario se usa tal cual, de modo que un mensaje suelto sigue valiendo.
 */
export class HttpError extends Error {
  constructor(status, key, params = {}, details = null) {
    super(t(getDefaultLocale(), key, params))
    this.name = 'HttpError'
    this.status = status
    this.key = key
    this.params = params
    this.details = details
  }

  /** Mensaje en el idioma pedido. */
  translate(locale) {
    return t(locale, this.key, this.params)
  }
}

export const badRequest = (key, params, details) => new HttpError(400, key, params, details)
export const unauthorized = (key, params, details) => new HttpError(401, key, params, details)
export const forbidden = (key, params, details) => new HttpError(403, key, params, details)
export const notFound = (key = 'error.notFound', params, details) =>
  new HttpError(404, key, params, details)
export const conflict = (key, params, details) => new HttpError(409, key, params, details)
export const notImplemented = (key, params, details) => new HttpError(501, key, params, details)
export const unavailable = (key, params, details) => new HttpError(503, key, params, details)
export const upstream = (key, params, details) => new HttpError(502, key, params, details)

// Envuelve handlers async para que los rechazos lleguen al middleware de error.
export const wrap = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next)
