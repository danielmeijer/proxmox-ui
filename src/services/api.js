import http from './http.js'

const guestBase = ({ node, type, vmid }) =>
  `/guests/${encodeURIComponent(node)}/${type}/${vmid}`

export const api = {
  config: () => http.get('/config'),
  health: () => http.get('/health'),
  summary: (options) => http.get('/summary', options),
  inventory: (options) => http.get('/inventory', options),
  guests: (query, options) => http.get('/guests', { ...options, query }),
  guest: (ref, options) => http.get(guestBase(ref), options),
  guestRrd: (ref, range, options) => http.get(`${guestBase(ref)}/rrd`, { ...options, query: range }),
  guestRuns: (ref, options) => http.get(`${guestBase(ref)}/runs`, options),
  node: (name, options) => http.get(`/nodes/${encodeURIComponent(name)}`, options),
  nodeRrd: (name, range, options) =>
    http.get(`/nodes/${encodeURIComponent(name)}/rrd`, { ...options, query: range }),
  power: (ref, action) => http.post(`${guestBase(ref)}/power`, { action }),
  console: (ref) => http.post(`${guestBase(ref)}/console`),
  saveSshHost: (ref, host) => http.put(`${guestBase(ref)}/ssh`, host),
  runScript: (ref, scriptId) => http.post(`${guestBase(ref)}/scripts/${scriptId}/run`),
  runScriptBatch: (scriptId, targets) => http.post(`/scripts/${scriptId}/run-batch`, { targets }),
  scripts: () => http.get('/scripts'),
  createScript: (script) => http.post('/scripts', script),
  updateScript: (id, script) => http.put(`/scripts/${id}`, script),
  deleteScript: (id) => http.delete(`/scripts/${id}`),
  runs: (query) => http.get('/scripts/runs', { query })
}

export default api
