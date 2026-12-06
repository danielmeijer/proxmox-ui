/**
 * Catalogo de textos en español. Es el idioma de referencia: si una clave falta
 * en otro idioma, se usa la de aqui.
 *
 * Sintaxis: parametros entre llaves `{nombre}` y plurales separados por `|`
 * («{n} aviso | {n} avisos»), igual que en el diccionario del backend.
 */
export default {
  app: {
    title: 'Proxmox UI',
    demo: 'Demo',
    demoTooltip: 'Datos sintéticos: no hay ningún Proxmox conectado',
    refresh: 'Actualizar ahora',
    refreshedAt: 'Actualizado {when}',
    openMenu: 'Abrir menú',
    toLight: 'Cambiar a modo claro',
    toDark: 'Cambiar a modo oscuro',
    light: 'Modo claro',
    dark: 'Modo oscuro',
    language: 'Idioma',
    changeLanguage: 'Cambiar idioma',
    healthTooltip: 'Estado global del clúster',
    allGood: 'Todo correcto',
    warnings: '{n} aviso | {n} avisos',
    criticals: '{n} crítico | {n} críticos',
    exporterLink: 'Exporter Prometheus',
    close: 'Cerrar'
  },

  nav: {
    dashboard: 'Resumen',
    cluster: 'Clúster',
    guest: 'Máquina',
    node: 'Nodo',
    scripts: 'Scripts',
    metrics: 'Métricas',
    settings: 'Ajustes'
  },

  common: {
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    close: 'Cerrar',
    save: 'Guardar',
    run: 'Ejecutar',
    edit: 'Editar',
    delete: 'Eliminar',
    duplicate: 'Duplicar',
    clear: 'Limpiar',
    back: 'Volver',
    search: 'Buscar',
    none: '—',
    noData: 'Sin datos',
    copy: 'Copiar',
    copied: '{what} copiado al portapapeles',
    copyFailed: 'El navegador no permitió copiar',
    of: 'de',
    seeLess: 'Ver menos',
    cores: '{n} núcleo | {n} núcleos',
    vcpu: '{n} vCPU',
    threshold: 'umbral {value}%',
    updated: 'Datos actualizados'
  },

  errors: {
    network: 'No se pudo contactar con el servidor del panel',
    status: 'Error {status}'
  },

  time: {
    justNow: 'hace unos segundos',
    minutesAgo: 'hace {n} min',
    hoursAgo: 'hace {n} h',
    never: 'sin datos'
  },

  severity: {
    ok: 'Correcto',
    warning: 'Aviso',
    critical: 'Crítico',
    unknown: 'Sin datos'
  },

  status: {
    running: 'En ejecución',
    stopped: 'Parada',
    paused: 'Pausada',
    suspended: 'Suspendida',
    online: 'Online',
    offline: 'Offline',
    unknown: 'Desconocido',
    lockedBy: 'Bloqueada: {lock}'
  },

  metric: {
    cpu: 'CPU',
    memory: 'Memoria',
    disk: 'Disco',
    rootDisk: 'Disco raíz',
    network: 'Red',
    storage: 'Almacenamiento',
    diskIo: 'E/S de disco',
    diskUsage: 'Uso de disco',
    read: 'Lectura',
    write: 'Escritura',
    in: 'Entrada',
    out: 'Salida',
    memoryUsed: 'Memoria usada',
    memoryAssigned: 'Memoria asignada',
    memoryTotal: 'Memoria total',
    diskUsed: 'Disco usado',
    diskAssigned: 'Disco asignado',
    rootUsed: 'Disco raíz usado',
    rootTotal: 'Disco raíz total',
    usageAria: '{label}: {value}'
  },

  os: {
    label: 'Sistema operativo',
    unknown: 'Sistema sin detectar',
    unmanaged: 'Sin gestionar',
    other: 'Otro',
    detectedByAgent: 'Detectado por el Guest Agent',
    fromConfig: 'Según la configuración de Proxmox',
    hint: 'Instala el QEMU Guest Agent para ver la distribución exacta'
  },

  power: {
    menu: 'Energía',
    more: 'Más acciones',
    start: 'Encender',
    shutdown: 'Apagar',
    shutdownAcpi: 'Apagar (ACPI)',
    stop: 'Forzar apagado',
    reboot: 'Reiniciar',
    reset: 'Reset en frío',
    suspend: 'Suspender',
    resume: 'Reanudar',
    sent: '{action}: orden enviada',
    sentTo: '{action}: orden enviada a {name}',
    confirmBody:
      'Vas a ejecutar «{action}» sobre {name} ({vmid}). Esta acción afecta a una máquina en producción.',
    confirmShort: 'Vas a ejecutar «{action}» sobre {name} ({vmid}).'
  },

  range: {
    label: 'Rango',
    custom: 'Rango personalizado',
    from: 'Desde',
    to: 'Hasta',
    apply: 'Aplicar',
    hint: 'Proxmox guarda los datos en ventanas (hora, día, semana, mes, año); el panel elige la resolución más fina que cubre el rango pedido.',
    presets: {
      '1h': '1 h',
      '6h': '6 h',
      '24h': '24 h',
      '7d': '7 d',
      '30d': '30 d',
      '1y': '1 año'
    },
    options: {
      '1h': 'Última hora',
      '6h': 'Últimas 6 horas',
      '24h': 'Últimas 24 horas',
      '7d': 'Últimos 7 días',
      '30d': 'Últimos 30 días',
      '1y': 'Último año'
    }
  },

  chart: {
    empty: 'Sin datos para el rango seleccionado',
    aria: 'Gráfica de uso',
    title: 'Gráficas de uso',
    nodeTitle: 'Gráficas del nodo',
    resolution: 'Resolución de Proxmox: {timeframe} · {points} puntos'
  },

  alerts: {
    title: 'Avisos de consumo',
    thresholds: 'Umbrales: CPU {cpu}% · RAM {memory}% · disco {disk}%',
    empty: 'Ningún recurso supera sus umbrales',
    emptyHint: 'CPU, memoria y disco están por debajo del {threshold} % en todo el clúster.',
    more: 'Ver {n} aviso más | Ver {n} avisos más'
  },

  dashboard: {
    title: 'Resumen del clúster',
    subtitle: 'Actualizado {when}',
    demoSuffix: 'datos de demostración',
    seeMachines: 'Ver máquinas',
    proxmoxError: 'No se pudo consultar Proxmox',
    health: {
      ok: 'Todo bajo control',
      warning: 'Hay recursos por encima del umbral',
      critical: 'Atención inmediata requerida',
      unknown: 'Sin datos suficientes'
    },
    counts: '{online}/{total} nodos online · {running}/{guests} máquinas en ejecución',
    clusterCpu: 'CPU del clúster',
    activeGuests: 'Máquinas activas',
    guestsCaption: '{stopped} paradas · {templates} plantillas',
    nodes: 'Nodos',
    topGuests: 'Máquinas con más CPU ahora',
    storages: 'Almacenamientos',
    storageTable: {
      name: 'Almacenamiento',
      node: 'Nodo',
      type: 'Tipo',
      usage: 'Uso',
      free: 'Libre'
    },
    version: {
      title: 'Proxmox VE',
      unknown: 'Versión desconocida',
      release: 'Release {release}',
      repo: 'Build {repoid}',
      cluster: 'Clúster «{name}»',
      standalone: 'Nodo independiente',
      quorate: 'Con quórum',
      noQuorum: 'Sin quórum'
    }
  },

  cluster: {
    title: 'Máquinas del clúster',
    summary: '{total} máquinas · {running} activas · {warning} con avisos',
    gridView: 'Vista en cuadrícula',
    listView: 'Vista en lista',
    searchPlaceholder: 'Buscar por nombre, VMID o etiqueta',
    node: 'Nodo',
    state: 'Estado',
    tag: 'Etiqueta',
    noMatches: 'Ninguna máquina coincide con el filtro',
    noMatchesHint: 'Prueba a limpiar los filtros o a cambiar el término de búsqueda.',
    table: {
      machine: 'Máquina',
      node: 'Nodo',
      state: 'Estado',
      uptime: 'Uptime',
      actions: 'Acciones',
      charts: 'Gráficas'
    }
  },

  guest: {
    console: 'Consola',
    consoleKvm: 'Consola KVM',
    openConsole: 'Abrir consola KVM',
    scripts: 'Scripts',
    runScripts: 'Ejecutar scripts',
    charts: 'Ver gráficas',
    detail: 'VMID {vmid}',
    uptimeSince: 'encendida {uptime}',
    configuration: 'Configuración',
    node: 'Nodo',
    type: 'Tipo',
    assignedMemory: 'Memoria asignada',
    system: 'Sistema',
    guestAgent: 'Guest Agent',
    agentOn: 'Activado',
    agentOff: 'No disponible',
    tags: 'Etiquetas',
    sshAddress: 'Dirección SSH',
    sshAuto: 'automática',
    description: 'Descripción',
    configureSsh: 'Configurar acceso SSH',
    rawData: 'Datos crudos de Proxmox',
    diskNoAgent: 'Proxmox no reporta disco sin Guest Agent',
    diskNoData: 'sin dato del invitado',
    vcpuAssigned: '{n} vCPU asignadas',
    ssh: {
      title: 'Acceso SSH de {name}',
      help: 'Solo es necesario para los scripts con transporte SSH. Si lo dejas vacío, el panel intenta averiguar la IP con el Guest Agent o con las interfaces del contenedor.',
      host: 'Dirección IP o nombre',
      user: 'Usuario',
      port: 'Puerto',
      saved: 'Dirección SSH guardada'
    }
  },

  node: {
    machines: 'Máquinas',
    machinesHere: 'Máquinas en este nodo',
    storages: '{n} almacenamiento | {n} almacenamientos',
    guestCount: '{n} máquina | {n} máquinas',
    poweredFor: 'encendido {uptime}'
  },

  console: {
    title: 'Consola · {name} ({vmid})',
    connected: 'Conectada',
    ctrlAltDel: 'Ctrl+Alt+Supr',
    fullscreen: 'Pantalla completa',
    openInProxmox: 'Abrir en Proxmox',
    closeConsole: 'Cerrar consola',
    unavailable: 'Consola embebida no disponible',
    openNative: 'Abrir la consola de Proxmox',
    keyboardHint: 'El teclado se envía a la máquina mientras la consola tiene el foco.',
    interrupted: 'La conexión con la consola se interrumpió.',
    authFailure: 'Fallo de autenticación en la consola.'
  },

  scripts: {
    title: 'Scripts',
    subtitle: 'Comandos preconfigurados que se lanzan con un botón sobre cualquier máquina.',
    new: 'Nuevo script',
    edit: 'Editar script',
    configure: 'Configurar',
    disabledTitle: 'Ejecución desactivada',
    disabledText:
      'El servidor tiene SCRIPTS_ENABLED=false: puedes editar el catálogo, pero no ejecutarlo.',
    disabledServer: 'La ejecución de scripts está desactivada en el servidor (SCRIPTS_ENABLED=false).',
    demoNotice: 'En modo demo las ejecuciones son simuladas: no se envía nada a ninguna máquina.',
    emptyTitle: 'Todavía no hay scripts',
    emptyText: 'Crea el primero con el botón «Nuevo script».',
    noneForGuest: 'No hay scripts aplicables a esta máquina. Crea uno en Scripts.',
    guestStopped: '{name} está parada: enciéndela para poder ejecutar scripts.',
    noDescription: 'Sin descripción',
    saved: 'Script guardado',
    deleted: 'Script eliminado',
    finishedOk: '«{name}» terminó correctamente',
    finishedError: '«{name}» terminó con error',
    confirmRunTitle: 'Confirmar ejecución',
    confirmRunBody: 'Vas a ejecutar «{script}» sobre {name} ({vmid}).',
    deleteTitle: 'Eliminar script',
    deleteBody: 'Se eliminará «{name}». El historial de ejecuciones se conserva.',
    fields: {
      name: 'Nombre',
      icon: 'Icono',
      description: 'Descripción',
      command: 'Comando',
      commandHint: 'Se ejecuta tal cual con el intérprete elegido. Admite varias líneas.',
      interpreter: 'Intérprete',
      transport: 'Transporte',
      timeout: 'Tiempo máximo (s)',
      confirm: 'Pedir confirmación',
      targets: 'Dónde se ofrece',
      tags: 'Etiquetas',
      vmids: 'VMID separados por comas'
    },
    transports: {
      agent: 'QEMU Guest Agent',
      agentLong: 'QEMU Guest Agent (solo VM QEMU)',
      ssh: 'SSH',
      sshLong: 'SSH (VM y contenedores)',
      agentHint:
        'El Guest Agent solo existe en máquinas QEMU con qemu-guest-agent instalado y activado en Proxmox.',
      sshHint:
        'SSH necesita SSH_PRIVATE_KEY_FILE o SSH_PASSWORD en el servidor, y acceso de red a la máquina.'
    },
    targets: {
      all: 'Todas las máquinas',
      tags: 'Solo las que tengan ciertas etiquetas',
      vmids: 'Solo VMID concretos',
      allShort: 'Todas',
      tagsShort: 'Etiquetas: {list}',
      vmidsShort: 'VMID: {list}',
      confirmChip: 'Pide confirmación'
    },
    history: {
      title: 'Historial de ejecuciones',
      latest: 'Últimas ejecuciones',
      script: 'Script',
      machine: 'Máquina',
      when: 'Cuándo',
      duration: 'Duración',
      result: 'Resultado',
      ok: 'OK',
      error: 'Error',
      exitCode: 'código {code}',
      noOutput: 'El comando no produjo salida.',
      hideOutput: 'Ocultar salida'
    }
  },

  bulk: {
    title: 'Ejecutar en varias máquinas',
    open: 'Ejecución masiva',
    openShort: 'Ejecutar en varias',
    step1: 'Script a ejecutar',
    step2: 'Ejecutar en estas máquinas',
    selectScript: 'Elige un script',
    selected: '{n} máquina seleccionada | {n} máquinas seleccionadas',
    noneSelected: 'Selecciona al menos una máquina',
    filterPlaceholder: 'Filtrar por nombre, VMID o etiqueta',
    onlyRunning: 'Solo las encendidas',
    selectAll: 'Seleccionar todas',
    clearSelection: 'Quitar selección',
    runButton: 'Ejecutar en {n} máquina | Ejecutar en {n} máquinas',
    running: 'Ejecutando sobre {n} máquina… | Ejecutando sobre {n} máquinas…',
    notApplicable: 'Este script no se ofrece para esta máquina, pero puedes ejecutarlo igualmente.',
    stoppedExcluded: 'Las máquinas paradas no pueden ejecutar scripts.',
    results: 'Resultados',
    summary: '{ok} correctas · {failed} con error de {total}',
    allOk: 'Las {n} máquinas terminaron correctamente',
    someFailed: '{failed} de {total} máquinas terminaron con error',
    confirmTitle: 'Confirmar ejecución masiva',
    confirmBody:
      'Vas a ejecutar «{script}» sobre {n} máquina. | Vas a ejecutar «{script}» sobre {n} máquinas.',
    concurrency: 'Se lanzan {n} a la vez',
    noCandidates: 'No hay máquinas disponibles para este script.',
    backToSelection: 'Volver a la selección',
    viewOutput: 'Ver salida'
  },

  metrics: {
    title: 'Exporter Prometheus',
    subtitle: 'El panel expone todas sus métricas en formato de exposición de Prometheus.',
    endpoint: 'Endpoint',
    open: 'Abrir',
    protected: 'Protegido con token',
    unprotected: 'Sin autenticación',
    scrapeTitle: 'Configuración de scrape',
    copyBlock: 'Copiar bloque',
    scrapeBlock: 'Bloque de scrape',
    samplesTitle: 'Consultas de ejemplo',
    copyQuery: 'Copiar consulta',
    query: 'Consulta',
    previewTitle: 'Vista previa en vivo',
    series: '{n} serie | {n} series',
    reload: 'Recargar',
    token: 'Token',
    endpointError: 'El endpoint respondió {status}',
    samples: {
      cpu: 'Máquinas con CPU por encima del 80 %',
      memory: 'Memoria usada por máquina, en porcentaje',
      disk: 'Disco de nodo por encima del umbral',
      stopped: 'Máquinas apagadas',
      critical: 'Recursos en estado crítico',
      os: 'Inventario de sistemas operativos'
    }
  },

  settings: {
    title: 'Ajustes',
    subtitle:
      'Las preferencias de interfaz se guardan en este navegador. La conexión con Proxmox y los umbrales se configuran con variables de entorno en el servidor.',
    appearance: 'Apariencia',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    followSystem: 'Seguir el tema del sistema',
    language: 'Idioma de la interfaz',
    languageHint: 'Afecta también a los mensajes que devuelve el servidor.',
    defaultView: 'Vista de máquinas por defecto',
    viewGrid: 'Cuadrícula de tarjetas',
    viewList: 'Tabla compacta',
    install: 'Instalar como aplicación',
    refreshTitle: 'Actualización de datos',
    autoRefresh: 'Refrescar automáticamente',
    interval: 'Intervalo de refresco',
    everySeconds: 'Cada {n} s',
    defaultRange: 'Rango por defecto de las gráficas',
    refreshHint:
      'El refresco se detiene cuando la pestaña no está visible, para no castigar la API de Proxmox ni la batería del móvil.',
    connection: 'Conexión con Proxmox',
    check: 'Comprobar',
    mode: 'Modo',
    modeDemo: 'Demo (datos sintéticos)',
    modeLive: 'Conectado a Proxmox',
    server: 'Servidor',
    auth: 'Autenticación',
    authToken: 'API Token',
    authPassword: 'Usuario y contraseña (ticket)',
    authNone: 'Sin credenciales',
    embeddedConsole: 'Consola embebida',
    consoleAvailable: 'Disponible',
    consoleNativeOnly: 'Solo consola nativa de Proxmox',
    consoleDemo: 'No disponible en modo demo',
    state: 'Estado',
    notChecked: 'sin comprobar',
    thresholds: 'Umbrales de aviso',
    thresholdsValue: 'CPU {cpu} % · memoria {memory} % · disco {disk} %',
    lastRead: 'Última lectura del clúster',
    proxmoxVersion: 'Versión de Proxmox',
    envHint:
      'Para cambiar servidor, credenciales o umbrales edita el archivo {file} y reinicia el contenedor. Consulta {doc} para el detalle de cada variable.'
  }
}
