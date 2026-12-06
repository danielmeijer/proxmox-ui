/**
 * Traducciones del backend.
 *
 * El panel devuelve al navegador mensajes ya traducidos: la interfaz manda su
 * idioma en la cabecera `Accept-Language` y el middleware lo deja en
 * `req.locale`. Las respuestas sin peticion de por medio (el exporter, los
 * registros, el catalogo inicial de scripts) usan `DEFAULT_LOCALE`.
 */

export const LOCALES = ['es', 'en']

const dictionaries = {
  es: {
    // --- Errores genericos ---
    'error.notFound': 'Recurso no encontrado',
    'error.endpointNotFound': 'Endpoint no encontrado',
    'error.uiNotBuilt': 'La interfaz no está compilada. Ejecuta `npm run build` o usa `npm run dev`.',
    'error.metricsToken': 'Token de metricas no válido',

    // --- Conexión con Proxmox ---
    'proxmox.nonJson': 'Respuesta no JSON de Proxmox ({status}) en {path}',
    'proxmox.badCredentials': 'Proxmox rechazó las credenciales de usuario',
    'proxmox.noTicket': 'Proxmox no devolvió ticket de sesión',
    'proxmox.ticketModeRequired':
      'La sesión por ticket requiere PROXMOX_USERNAME y PROXMOX_PASSWORD (modo password)',
    'proxmox.hostMissing': 'PROXMOX_HOST no está configurado',
    'proxmox.credentialsMissing': 'No hay credenciales de Proxmox configuradas',
    'proxmox.statusError': 'Proxmox respondió {status} en {path}',

    // --- Invitados y acciones ---
    'guest.typeUnsupported': 'Tipo de invitado no soportado: {type}',
    'guest.notFound': 'No existe {type}/{vmid}',
    'guest.notFoundOnNode': 'No existe {type}/{vmid} en el nodo {node}',
    'guest.notRunning': '{name} no está en ejecución',
    'node.notFound': 'No existe el nodo {node}',
    'power.actionNotAllowed': 'Acción no permitida: {action}',
    'power.lxcNoReset': 'Los contenedores LXC no admiten reset',

    // --- Rangos de fechas ---
    'range.invalidDate': 'Fecha no válida: {value}',
    'range.endBeforeStart': 'El fin del rango debe ser posterior al inicio',

    // --- Scripts ---
    'script.nameRequired': 'El script necesita un nombre',
    'script.commandRequired': 'El script necesita un comando',
    'script.interpreterUnsupported': 'Intérprete no soportado: {value}',
    'script.transportUnsupported': 'Transporte no soportado: {value}',
    'script.targetModeUnsupported': 'Modo de destino no soportado: {value}',
    'script.notFound': 'No existe el script {id}',
    'script.disabled': 'La ejecución de scripts está desactivada (SCRIPTS_ENABLED=false)',
    'script.agentOnlyQemu':
      'El QEMU Guest Agent solo existe en máquinas QEMU. Usa el transporte SSH para contenedores LXC.',
    'script.agentNoPid': 'El Guest Agent no devolvió un PID de ejecución',
    'script.agentTimeout': 'El comando no terminó en {seconds} s',
    'script.catalogSeeded': 'Catálogo de scripts inicializado con {count} ejemplos',
    'batch.noTargets': 'Selecciona al menos una máquina',
    'batch.tooManyTargets': 'Demasiadas máquinas seleccionadas: el máximo es {max}',
    'batch.noValidTargets': 'Ninguna de las máquinas seleccionadas existe en el cluster',

    // --- SSH ---
    'ssh.hostUnknown':
      'No se pudo averiguar la IP de {name}. Configura una dirección SSH manual para esta máquina.',
    'ssh.credentialsMissing': 'Define SSH_PRIVATE_KEY_FILE o SSH_PASSWORD para usar el transporte SSH',
    'ssh.timeout': 'La conexión SSH con {host} superó {ms} ms',
    'ssh.error': 'Error SSH con {host}: {message}',

    // --- Consola ---
    'console.demo': 'El panel está en modo demo: no hay consola real.',
    'console.tokenAuth':
      'La consola embebida necesita autenticación por usuario y contraseña (PROXMOX_AUTH_MODE=password). Con API Token solo es posible abrir la consola nativa de Proxmox.',
    'console.unavailable': 'Consola embebida no disponible',

    // --- Avisos de consumo ---
    'metric.cpu': 'CPU',
    'metric.memory': 'memoria',
    'metric.disk': 'disco',
    'alert.nodeTarget': 'Nodo {name}',
    'alert.storageTarget': 'Almacenamiento {name}',
    'alert.message': '{target} supera el {threshold}% de {metric} ({percent}%)',

    // --- Demo ---
    'demo.guestDescription': 'Máquina del dataset de demostración',
    'demo.execOutput': 'Ejecución simulada: el panel está en modo demo.',
    'demo.agentTruncated': '[salida truncada por el Guest Agent]',

    // --- Catálogo inicial de scripts ---
    'seed.uptime.name': 'Uptime y carga',
    'seed.uptime.description': 'Muestra el tiempo encendido y la carga media del sistema.',
    'seed.disk.name': 'Espacio en disco',
    'seed.disk.description': 'Uso de disco por punto de montaje, en formato legible.',
    'seed.memory.name': 'Top 10 procesos por memoria',
    'seed.memory.description': 'Procesos que mas memoria residente consumen.',
    'seed.apt.name': 'Actualizar paquetes (APT)',
    'seed.apt.description': 'Actualiza indices e instala actualizaciones sin interaccion.',
    'seed.service.name': 'Reiniciar servicio',
    'seed.service.description':
      'Reinicia nginx y muestra su estado. Edita el nombre del servicio si lo necesitas.',

    // --- Ayuda del exporter Prometheus ---
    'help.build_info': 'Información del panel',
    'help.alert_threshold_percent': 'Umbral de aviso configurado, en porcentaje',
    'help.node_up': 'Nodo online (1) u offline (0)',
    'help.node_cpu_ratio': 'Uso de CPU del nodo, de 0 a 1',
    'help.node_cpu_cores': 'Núcleos de CPU del nodo',
    'help.node_memory_used_bytes': 'Memoria usada del nodo en bytes',
    'help.node_memory_total_bytes': 'Memoria total del nodo en bytes',
    'help.node_disk_used_bytes': 'Disco raíz usado del nodo en bytes',
    'help.node_disk_total_bytes': 'Disco raíz total del nodo en bytes',
    'help.node_uptime_seconds': 'Tiempo encendido del nodo en segundos',
    'help.node_severity': 'Severidad del nodo: 0 ok, 1 aviso, 2 crítico',
    'help.guest_up': 'Invitado en ejecución (1) o parado (0)',
    'help.guest_template': 'El invitado es una plantilla',
    'help.guest_cpu_ratio': 'Uso de CPU del invitado, de 0 a 1',
    'help.guest_cpu_cores': 'Núcleos asignados al invitado',
    'help.guest_memory_used_bytes': 'Memoria usada por el invitado en bytes',
    'help.guest_memory_total_bytes': 'Memoria asignada al invitado en bytes',
    'help.guest_disk_used_bytes': 'Disco usado por el invitado en bytes',
    'help.guest_disk_total_bytes': 'Disco asignado al invitado en bytes',
    'help.guest_uptime_seconds': 'Tiempo encendido del invitado en segundos',
    'help.guest_network_receive_bytes_total': 'Bytes recibidos por el invitado',
    'help.guest_network_transmit_bytes_total': 'Bytes enviados por el invitado',
    'help.guest_disk_read_bytes_total': 'Bytes leidos de disco por el invitado',
    'help.guest_disk_write_bytes_total': 'Bytes escritos a disco por el invitado',
    'help.guest_severity': 'Severidad del invitado: 0 ok, 1 aviso, 2 crítico',
    'help.storage_used_bytes': 'Espacio usado del almacenamiento en bytes',
    'help.storage_total_bytes': 'Espacio total del almacenamiento en bytes',
    'help.storage_severity': 'Severidad del almacenamiento: 0 ok, 1 aviso, 2 crítico',
    'help.alerts': 'Número de recursos por encima del umbral',
    'help.cluster_nodes': 'Nodos conocidos por el panel',
    'help.cluster_guests': 'Invitados conocidos por el panel',
    'help.scrape_error': 'Último error de scrape',
    'help.script_runs_total': 'Ejecuciones de scripts registradas por el panel',
    'help.up': 'La API de Proxmox respondió correctamente',
    'help.scrape_duration_seconds': 'Duración de la recoleccion de metricas',
    'help.demo_mode': 'El panel sirve datos sintéticos',
    'help.guest_os_info': 'Sistema operativo detectado en el invitado',
    'help.version_info': 'Versión de Proxmox VE que sirve la API'
  },

  en: {
    // --- Generic errors ---
    'error.notFound': 'Resource not found',
    'error.endpointNotFound': 'Endpoint not found',
    'error.uiNotBuilt': 'The interface is not built. Run `npm run build` or use `npm run dev`.',
    'error.metricsToken': 'Invalid metrics token',

    // --- Proxmox connection ---
    'proxmox.nonJson': 'Non-JSON response from Proxmox ({status}) at {path}',
    'proxmox.badCredentials': 'Proxmox rejected the user credentials',
    'proxmox.noTicket': 'Proxmox did not return a session ticket',
    'proxmox.ticketModeRequired':
      'Ticket sessions require PROXMOX_USERNAME and PROXMOX_PASSWORD (password mode)',
    'proxmox.hostMissing': 'PROXMOX_HOST is not configured',
    'proxmox.credentialsMissing': 'No Proxmox credentials are configured',
    'proxmox.statusError': 'Proxmox returned {status} at {path}',

    // --- Guests and actions ---
    'guest.typeUnsupported': 'Unsupported guest type: {type}',
    'guest.notFound': '{type}/{vmid} does not exist',
    'guest.notFoundOnNode': '{type}/{vmid} does not exist on node {node}',
    'guest.notRunning': '{name} is not running',
    'node.notFound': 'Node {node} does not exist',
    'power.actionNotAllowed': 'Action not allowed: {action}',
    'power.lxcNoReset': 'LXC containers do not support reset',

    // --- Date ranges ---
    'range.invalidDate': 'Invalid date: {value}',
    'range.endBeforeStart': 'The end of the range must be after the start',

    // --- Scripts ---
    'script.nameRequired': 'The script needs a name',
    'script.commandRequired': 'The script needs a command',
    'script.interpreterUnsupported': 'Unsupported interpreter: {value}',
    'script.transportUnsupported': 'Unsupported transport: {value}',
    'script.targetModeUnsupported': 'Unsupported target mode: {value}',
    'script.notFound': 'Script {id} does not exist',
    'script.disabled': 'Script execution is disabled (SCRIPTS_ENABLED=false)',
    'script.agentOnlyQemu':
      'The QEMU Guest Agent only exists on QEMU machines. Use the SSH transport for LXC containers.',
    'script.agentNoPid': 'The Guest Agent did not return an execution PID',
    'script.agentTimeout': 'The command did not finish within {seconds} s',
    'script.catalogSeeded': 'Script catalogue seeded with {count} examples',
    'batch.noTargets': 'Select at least one machine',
    'batch.tooManyTargets': 'Too many machines selected: the maximum is {max}',
    'batch.noValidTargets': 'None of the selected machines exist in the cluster',

    // --- SSH ---
    'ssh.hostUnknown':
      'Could not determine the IP address of {name}. Set a manual SSH address for this machine.',
    'ssh.credentialsMissing': 'Set SSH_PRIVATE_KEY_FILE or SSH_PASSWORD to use the SSH transport',
    'ssh.timeout': 'The SSH connection to {host} exceeded {ms} ms',
    'ssh.error': 'SSH error with {host}: {message}',

    // --- Console ---
    'console.demo': 'The panel is in demo mode: there is no real console.',
    'console.tokenAuth':
      'The embedded console requires username and password authentication (PROXMOX_AUTH_MODE=password). With an API Token you can only open the native Proxmox console.',
    'console.unavailable': 'Embedded console not available',

    // --- Usage alerts ---
    'metric.cpu': 'CPU',
    'metric.memory': 'memory',
    'metric.disk': 'disk',
    'alert.nodeTarget': 'Node {name}',
    'alert.storageTarget': 'Storage {name}',
    'alert.message': '{target} is above {threshold}% {metric} usage ({percent}%)',

    // --- Demo ---
    'demo.guestDescription': 'Machine from the demonstration dataset',
    'demo.execOutput': 'Simulated run: the panel is in demo mode.',
    'demo.agentTruncated': '[output truncated by the Guest Agent]',

    // --- Seeded script catalogue ---
    'seed.uptime.name': 'Uptime and load',
    'seed.uptime.description': 'Shows how long the system has been up and its load average.',
    'seed.disk.name': 'Disk space',
    'seed.disk.description': 'Disk usage per mount point, in human-readable form.',
    'seed.memory.name': 'Top 10 processes by memory',
    'seed.memory.description': 'Processes using the most resident memory.',
    'seed.apt.name': 'Update packages (APT)',
    'seed.apt.description': 'Refreshes the indexes and installs updates without interaction.',
    'seed.service.name': 'Restart service',
    'seed.service.description': 'Restarts nginx and shows its status. Edit the service name if needed.',

    // --- Prometheus exporter help ---
    'help.build_info': 'Panel information',
    'help.alert_threshold_percent': 'Configured alert threshold, as a percentage',
    'help.node_up': 'Node online (1) or offline (0)',
    'help.node_cpu_ratio': 'Node CPU usage, from 0 to 1',
    'help.node_cpu_cores': 'Node CPU cores',
    'help.node_memory_used_bytes': 'Node memory used, in bytes',
    'help.node_memory_total_bytes': 'Node memory total, in bytes',
    'help.node_disk_used_bytes': 'Node root disk used, in bytes',
    'help.node_disk_total_bytes': 'Node root disk total, in bytes',
    'help.node_uptime_seconds': 'Node uptime, in seconds',
    'help.node_severity': 'Node severity: 0 ok, 1 warning, 2 critical',
    'help.guest_up': 'Guest running (1) or stopped (0)',
    'help.guest_template': 'The guest is a template',
    'help.guest_cpu_ratio': 'Guest CPU usage, from 0 to 1',
    'help.guest_cpu_cores': 'CPU cores assigned to the guest',
    'help.guest_memory_used_bytes': 'Memory used by the guest, in bytes',
    'help.guest_memory_total_bytes': 'Memory assigned to the guest, in bytes',
    'help.guest_disk_used_bytes': 'Disk used by the guest, in bytes',
    'help.guest_disk_total_bytes': 'Disk assigned to the guest, in bytes',
    'help.guest_uptime_seconds': 'Guest uptime, in seconds',
    'help.guest_network_receive_bytes_total': 'Bytes received by the guest',
    'help.guest_network_transmit_bytes_total': 'Bytes sent by the guest',
    'help.guest_disk_read_bytes_total': 'Bytes read from disk by the guest',
    'help.guest_disk_write_bytes_total': 'Bytes written to disk by the guest',
    'help.guest_severity': 'Guest severity: 0 ok, 1 warning, 2 critical',
    'help.storage_used_bytes': 'Storage space used, in bytes',
    'help.storage_total_bytes': 'Storage space total, in bytes',
    'help.storage_severity': 'Storage severity: 0 ok, 1 warning, 2 critical',
    'help.alerts': 'Number of resources above their threshold',
    'help.cluster_nodes': 'Nodes known to the panel',
    'help.cluster_guests': 'Guests known to the panel',
    'help.scrape_error': 'Last scrape error',
    'help.script_runs_total': 'Script runs recorded by the panel',
    'help.up': 'The Proxmox API responded successfully',
    'help.scrape_duration_seconds': 'Duration of the metrics collection',
    'help.demo_mode': 'The panel is serving synthetic data',
    'help.guest_os_info': 'Operating system detected on the guest',
    'help.version_info': 'Proxmox VE version serving the API'
  }
}

let defaultLocale = 'es'

export const setDefaultLocale = (locale) => {
  defaultLocale = LOCALES.includes(locale) ? locale : 'es'
}

export const getDefaultLocale = () => defaultLocale

/** Normaliza cualquier entrada (`en-GB`, `ES`, basura) a un idioma soportado. */
export function normalizeLocale(value) {
  const tag = String(value ?? '').trim().toLowerCase().split('-')[0]
  return LOCALES.includes(tag) ? tag : null
}

/**
 * Elige idioma a partir de `Accept-Language`, respetando los factores de
 * calidad. Si nada encaja, devuelve el idioma por defecto del servidor.
 */
export function resolveLocale(acceptLanguage) {
  const candidates = String(acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag, ...rest] = part.trim().split(';')
      const quality = rest
        .map((item) => item.trim())
        .find((item) => item.startsWith('q='))
      return { tag, quality: quality ? Number(quality.slice(2)) : 1 }
    })
    .filter((item) => item.tag && Number.isFinite(item.quality))
    .sort((a, b) => b.quality - a.quality)

  for (const candidate of candidates) {
    const match = normalizeLocale(candidate.tag)
    if (match) return match
  }
  return defaultLocale
}

/**
 * Traduce una clave. Si no existe en el idioma pedido cae al español y, como
 * ultimo recurso, devuelve la propia clave para que el fallo sea visible.
 *
 * @param {string} locale
 * @param {string} key
 * @param {Record<string, string|number>} [params]
 */
export function t(locale, key, params = {}) {
  const table = dictionaries[locale] ?? dictionaries[defaultLocale] ?? dictionaries.es
  const template = table[key] ?? dictionaries.es[key] ?? key
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    params[name] === undefined ? match : String(params[name])
  )
}

/** Traduce con el idioma por defecto del servidor (exporter, registros, semillas). */
export const td = (key, params) => t(defaultLocale, key, params)

export default { t, td, resolveLocale, normalizeLocale, LOCALES, setDefaultLocale, getDefaultLocale }
