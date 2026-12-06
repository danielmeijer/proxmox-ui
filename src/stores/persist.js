/** Persistencia en localStorage tolerante a fallos (modo privado, cuota llena). */
const PREFIX = 'proxmox-ui:'

export function readState(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writeState(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    /* sin persistencia: la app sigue funcionando con los valores en memoria */
  }
}

export function removeState(key) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignorado */
  }
}
