/**
 * English message catalogue.
 *
 * Mirrors the key structure of `es.js`, which is the reference locale: any key
 * missing here falls back to Spanish. Placeholders are `{name}` and plural
 * forms are separated by `|` ("{n} warning | {n} warnings").
 */
export default {
  app: {
    title: 'Proxmox UI',
    demo: 'Demo',
    demoTooltip: 'Synthetic data: no Proxmox server is connected',
    refresh: 'Refresh now',
    refreshedAt: 'Updated {when}',
    openMenu: 'Open menu',
    toLight: 'Switch to light mode',
    toDark: 'Switch to dark mode',
    light: 'Light mode',
    dark: 'Dark mode',
    language: 'Language',
    changeLanguage: 'Change language',
    healthTooltip: 'Overall cluster health',
    allGood: 'All good',
    warnings: '{n} warning | {n} warnings',
    criticals: '{n} critical | {n} critical',
    exporterLink: 'Prometheus exporter',
    close: 'Close'
  },

  nav: {
    dashboard: 'Overview',
    cluster: 'Cluster',
    guest: 'Machine',
    node: 'Node',
    scripts: 'Scripts',
    metrics: 'Metrics',
    settings: 'Settings'
  },

  common: {
    cancel: 'Cancel',
    confirm: 'Confirm',
    close: 'Close',
    save: 'Save',
    run: 'Run',
    edit: 'Edit',
    delete: 'Delete',
    duplicate: 'Duplicate',
    clear: 'Clear',
    back: 'Back',
    search: 'Search',
    none: '—',
    noData: 'No data',
    copy: 'Copy',
    copied: '{what} copied to the clipboard',
    copyFailed: 'The browser did not allow copying',
    of: 'of',
    seeLess: 'Show less',
    cores: '{n} core | {n} cores',
    vcpu: '{n} vCPU',
    threshold: '{value}% threshold',
    updated: 'Data refreshed'
  },

  errors: {
    network: 'Could not reach the panel server',
    status: 'Error {status}'
  },

  time: {
    justNow: 'a few seconds ago',
    minutesAgo: '{n} min ago',
    hoursAgo: '{n} h ago',
    never: 'no data yet'
  },

  severity: {
    ok: 'Healthy',
    warning: 'Warning',
    critical: 'Critical',
    unknown: 'No data'
  },

  status: {
    running: 'Running',
    stopped: 'Stopped',
    paused: 'Paused',
    suspended: 'Suspended',
    online: 'Online',
    offline: 'Offline',
    unknown: 'Unknown',
    lockedBy: 'Locked: {lock}'
  },

  metric: {
    cpu: 'CPU',
    memory: 'Memory',
    disk: 'Disk',
    rootDisk: 'Root disk',
    network: 'Network',
    storage: 'Storage',
    diskIo: 'Disk I/O',
    diskUsage: 'Disk usage',
    read: 'Read',
    write: 'Write',
    in: 'Inbound',
    out: 'Outbound',
    memoryUsed: 'Memory used',
    memoryAssigned: 'Memory assigned',
    memoryTotal: 'Memory total',
    diskUsed: 'Disk used',
    diskAssigned: 'Disk assigned',
    rootUsed: 'Root disk used',
    rootTotal: 'Root disk total',
    usageAria: '{label}: {value}'
  },

  os: {
    label: 'Operating system',
    unknown: 'Not detected',
    unmanaged: 'Unmanaged',
    other: 'Other',
    detectedByAgent: 'Detected by the Guest Agent',
    fromConfig: 'From the Proxmox configuration',
    hint: 'Install the QEMU Guest Agent to see the exact distribution'
  },

  power: {
    menu: 'Power',
    more: 'More actions',
    start: 'Start',
    shutdown: 'Shut down',
    shutdownAcpi: 'Shut down (ACPI)',
    stop: 'Force stop',
    reboot: 'Reboot',
    reset: 'Hard reset',
    suspend: 'Suspend',
    resume: 'Resume',
    sent: '{action}: command sent',
    sentTo: '{action}: command sent to {name}',
    confirmBody:
      'You are about to run "{action}" on {name} ({vmid}). This affects a production machine.',
    confirmShort: 'You are about to run "{action}" on {name} ({vmid}).'
  },

  range: {
    label: 'Range',
    custom: 'Custom range',
    from: 'From',
    to: 'To',
    apply: 'Apply',
    hint: 'Proxmox stores metrics in fixed windows (hour, day, week, month, year); the panel picks the finest resolution that covers the requested range.',
    presets: {
      '1h': '1 h',
      '6h': '6 h',
      '24h': '24 h',
      '7d': '7 d',
      '30d': '30 d',
      '1y': '1 y'
    },
    options: {
      '1h': 'Last hour',
      '6h': 'Last 6 hours',
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      '1y': 'Last year'
    }
  },

  chart: {
    empty: 'No data for the selected range',
    aria: 'Usage chart',
    title: 'Usage charts',
    nodeTitle: 'Node charts',
    resolution: 'Proxmox resolution: {timeframe} · {points} points'
  },

  alerts: {
    title: 'Usage warnings',
    thresholds: 'Thresholds: CPU {cpu}% · RAM {memory}% · disk {disk}%',
    empty: 'No resource is above its threshold',
    emptyHint: 'CPU, memory and disk are below {threshold} % across the whole cluster.',
    more: 'Show {n} more warning | Show {n} more warnings'
  },

  dashboard: {
    title: 'Cluster overview',
    subtitle: 'Updated {when}',
    demoSuffix: 'demonstration data',
    seeMachines: 'View machines',
    proxmoxError: 'Could not reach Proxmox',
    health: {
      ok: 'Everything under control',
      warning: 'Some resources are above their threshold',
      critical: 'Immediate attention required',
      unknown: 'Not enough data'
    },
    counts: '{online}/{total} nodes online · {running}/{guests} machines running',
    clusterCpu: 'Cluster CPU',
    activeGuests: 'Running machines',
    guestsCaption: '{stopped} stopped · {templates} templates',
    nodes: 'Nodes',
    topGuests: 'Highest CPU right now',
    storages: 'Storages',
    storageTable: {
      name: 'Storage',
      node: 'Node',
      type: 'Type',
      usage: 'Usage',
      free: 'Free'
    },
    version: {
      title: 'Proxmox VE',
      unknown: 'Unknown version',
      release: 'Release {release}',
      repo: 'Build {repoid}',
      cluster: 'Cluster "{name}"',
      standalone: 'Standalone node',
      quorate: 'Quorate',
      noQuorum: 'No quorum'
    }
  },

  cluster: {
    title: 'Cluster machines',
    summary: '{total} machines · {running} running · {warning} with warnings',
    gridView: 'Grid view',
    listView: 'List view',
    searchPlaceholder: 'Search by name, VMID or tag',
    node: 'Node',
    state: 'State',
    tag: 'Tag',
    noMatches: 'No machine matches the filter',
    noMatchesHint: 'Try clearing the filters or changing the search term.',
    table: {
      machine: 'Machine',
      node: 'Node',
      state: 'State',
      uptime: 'Uptime',
      actions: 'Actions',
      charts: 'Charts'
    }
  },

  guest: {
    console: 'Console',
    consoleKvm: 'KVM console',
    openConsole: 'Open KVM console',
    scripts: 'Scripts',
    runScripts: 'Run scripts',
    charts: 'View charts',
    detail: 'VMID {vmid}',
    uptimeSince: 'up {uptime}',
    configuration: 'Configuration',
    node: 'Node',
    type: 'Type',
    assignedMemory: 'Assigned memory',
    system: 'System',
    guestAgent: 'Guest Agent',
    agentOn: 'Enabled',
    agentOff: 'Not available',
    tags: 'Tags',
    sshAddress: 'SSH address',
    sshAuto: 'automatic',
    description: 'Description',
    configureSsh: 'Configure SSH access',
    rawData: 'Raw Proxmox data',
    diskNoAgent: 'Proxmox cannot report disk usage without the Guest Agent',
    diskNoData: 'no data from the guest',
    vcpuAssigned: '{n} vCPU assigned',
    ssh: {
      title: 'SSH access for {name}',
      help: 'Only needed for scripts using the SSH transport. If left empty, the panel tries to resolve the IP through the Guest Agent or the container interfaces.',
      host: 'IP address or hostname',
      user: 'User',
      port: 'Port',
      saved: 'SSH address saved'
    }
  },

  node: {
    machines: 'Machines',
    machinesHere: 'Machines on this node',
    storages: '{n} storage | {n} storages',
    guestCount: '{n} machine | {n} machines',
    poweredFor: 'up {uptime}'
  },

  console: {
    title: 'Console · {name} ({vmid})',
    connected: 'Connected',
    ctrlAltDel: 'Ctrl+Alt+Del',
    fullscreen: 'Full screen',
    openInProxmox: 'Open in Proxmox',
    closeConsole: 'Close console',
    unavailable: 'Embedded console not available',
    openNative: 'Open the Proxmox console',
    keyboardHint: 'Keystrokes go to the machine while the console has focus.',
    interrupted: 'The console connection was interrupted.',
    authFailure: 'Console authentication failed.'
  },

  scripts: {
    title: 'Scripts',
    subtitle: 'Pre-configured commands you can run on any machine with one button.',
    new: 'New script',
    edit: 'Edit script',
    configure: 'Configure',
    disabledTitle: 'Execution disabled',
    disabledText:
      'The server has SCRIPTS_ENABLED=false: you can edit the catalogue, but not run it.',
    disabledServer: 'Script execution is disabled on the server (SCRIPTS_ENABLED=false).',
    demoNotice: 'In demo mode runs are simulated: nothing is sent to any machine.',
    emptyTitle: 'No scripts yet',
    emptyText: 'Create the first one with the "New script" button.',
    noneForGuest: 'No scripts apply to this machine. Create one under Scripts.',
    guestStopped: '{name} is stopped: start it to run scripts.',
    noDescription: 'No description',
    saved: 'Script saved',
    deleted: 'Script deleted',
    finishedOk: '"{name}" finished successfully',
    finishedError: '"{name}" finished with an error',
    confirmRunTitle: 'Confirm run',
    confirmRunBody: 'You are about to run "{script}" on {name} ({vmid}).',
    deleteTitle: 'Delete script',
    deleteBody: '"{name}" will be deleted. The run history is kept.',
    fields: {
      name: 'Name',
      icon: 'Icon',
      description: 'Description',
      command: 'Command',
      commandHint: 'Runs verbatim with the selected interpreter. Multiple lines are allowed.',
      interpreter: 'Interpreter',
      transport: 'Transport',
      timeout: 'Timeout (s)',
      confirm: 'Ask for confirmation',
      targets: 'Where it is offered',
      tags: 'Tags',
      vmids: 'Comma-separated VMIDs'
    },
    transports: {
      agent: 'QEMU Guest Agent',
      agentLong: 'QEMU Guest Agent (QEMU VMs only)',
      ssh: 'SSH',
      sshLong: 'SSH (VMs and containers)',
      agentHint:
        'The Guest Agent only exists on QEMU machines with qemu-guest-agent installed and enabled in Proxmox.',
      sshHint:
        'SSH needs SSH_PRIVATE_KEY_FILE or SSH_PASSWORD on the server, plus network access to the machine.'
    },
    targets: {
      all: 'All machines',
      tags: 'Only machines with certain tags',
      vmids: 'Only specific VMIDs',
      allShort: 'All',
      tagsShort: 'Tags: {list}',
      vmidsShort: 'VMIDs: {list}',
      confirmChip: 'Asks for confirmation'
    },
    history: {
      title: 'Run history',
      latest: 'Latest runs',
      script: 'Script',
      machine: 'Machine',
      when: 'When',
      duration: 'Duration',
      result: 'Result',
      ok: 'OK',
      error: 'Error',
      exitCode: 'exit code {code}',
      noOutput: 'The command produced no output.',
      hideOutput: 'Hide output'
    }
  },

  bulk: {
    title: 'Run on several machines',
    open: 'Bulk run',
    openShort: 'Run on several',
    step1: 'Script to run',
    step2: 'Run on these machines',
    selectScript: 'Pick a script',
    selected: '{n} machine selected | {n} machines selected',
    noneSelected: 'Select at least one machine',
    filterPlaceholder: 'Filter by name, VMID or tag',
    onlyRunning: 'Running machines only',
    selectAll: 'Select all',
    clearSelection: 'Clear selection',
    runButton: 'Run on {n} machine | Run on {n} machines',
    running: 'Running on {n} machine… | Running on {n} machines…',
    notApplicable: 'This script is not offered for this machine, but you can still run it.',
    stoppedExcluded: 'Stopped machines cannot run scripts.',
    results: 'Results',
    summary: '{ok} succeeded · {failed} failed out of {total}',
    allOk: 'All {n} machines finished successfully',
    someFailed: '{failed} of {total} machines finished with an error',
    confirmTitle: 'Confirm bulk run',
    confirmBody:
      'You are about to run "{script}" on {n} machine. | You are about to run "{script}" on {n} machines.',
    concurrency: '{n} at a time',
    noCandidates: 'There are no machines available for this script.',
    backToSelection: 'Back to selection',
    viewOutput: 'View output'
  },

  metrics: {
    title: 'Prometheus exporter',
    subtitle: 'The panel exposes all of its metrics in the Prometheus exposition format.',
    endpoint: 'Endpoint',
    open: 'Open',
    protected: 'Token protected',
    unprotected: 'No authentication',
    scrapeTitle: 'Scrape configuration',
    copyBlock: 'Copy block',
    scrapeBlock: 'Scrape block',
    samplesTitle: 'Example queries',
    copyQuery: 'Copy query',
    query: 'Query',
    previewTitle: 'Live preview',
    series: '{n} series | {n} series',
    reload: 'Reload',
    token: 'Token',
    endpointError: 'The endpoint returned {status}',
    samples: {
      cpu: 'Machines above 80 % CPU',
      memory: 'Memory used per machine, as a percentage',
      disk: 'Node disk above the threshold',
      stopped: 'Stopped machines',
      critical: 'Resources in a critical state',
      os: 'Operating system inventory'
    }
  },

  settings: {
    title: 'Settings',
    subtitle:
      'Interface preferences are stored in this browser. The Proxmox connection and the thresholds are configured with environment variables on the server.',
    appearance: 'Appearance',
    themeLight: 'Light',
    themeDark: 'Dark',
    followSystem: 'Follow the system theme',
    language: 'Interface language',
    languageHint: 'Also applies to the messages returned by the server.',
    defaultView: 'Default machine view',
    viewGrid: 'Card grid',
    viewList: 'Compact table',
    install: 'Install as an app',
    refreshTitle: 'Data refresh',
    autoRefresh: 'Refresh automatically',
    interval: 'Refresh interval',
    everySeconds: 'Every {n} s',
    defaultRange: 'Default chart range',
    refreshHint:
      'Refreshing pauses while the tab is hidden, to spare the Proxmox API and your phone battery.',
    connection: 'Proxmox connection',
    check: 'Check',
    mode: 'Mode',
    modeDemo: 'Demo (synthetic data)',
    modeLive: 'Connected to Proxmox',
    server: 'Server',
    auth: 'Authentication',
    authToken: 'API Token',
    authPassword: 'Username and password (ticket)',
    authNone: 'No credentials',
    embeddedConsole: 'Embedded console',
    consoleAvailable: 'Available',
    consoleNativeOnly: 'Native Proxmox console only',
    consoleDemo: 'Not available in demo mode',
    state: 'State',
    notChecked: 'not checked',
    thresholds: 'Alert thresholds',
    thresholdsValue: 'CPU {cpu} % · memory {memory} % · disk {disk} %',
    lastRead: 'Last cluster read',
    proxmoxVersion: 'Proxmox version',
    envHint:
      'To change the server, credentials or thresholds edit the {file} file and restart the container. See {doc} for the detail of every variable.'
  }
}
