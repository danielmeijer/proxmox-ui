import https from 'node:https'
import http from 'node:http'
import { URL } from 'node:url'

/**
 * Petición HTTP(S) mínima sobre los modulos nativos.
 * Se usa en lugar de `fetch` porque necesitamos desactivar la verificación TLS
 * por petición (Proxmox usa certificados autofirmados por defecto) y `fetch`
 * de Node no expone esa opción sin depender de undici.
 *
 * @param {string} url
 * @param {{method?: string, headers?: Record<string,string>, body?: string,
 *          verifyTls?: boolean, timeoutMs?: number}} [options]
 * @returns {Promise<{status: number, headers: Record<string,string|string[]>, body: string}>}
 */
export function request(url, options = {}) {
  const { method = 'GET', headers = {}, body, verifyTls = true, timeoutMs = 20000 } = options
  const target = new URL(url)
  const transport = target.protocol === 'https:' ? https : http

  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || (target.protocol === 'https:' ? 443 : 80),
        path: `${target.pathname}${target.search}`,
        method,
        headers: body
          ? { 'content-length': Buffer.byteLength(body), ...headers }
          : headers,
        rejectUnauthorized: verifyTls,
        timeout: timeoutMs
      },
      (res) => {
        const chunks = []
        res.on('data', (chunk) => chunks.push(chunk))
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8')
          })
        )
      }
    )

    req.on('timeout', () => req.destroy(new Error(`Timeout tras ${timeoutMs} ms: ${method} ${url}`)))
    req.on('error', reject)
    if (body) req.write(body)
    req.end()
  })
}

export default request
