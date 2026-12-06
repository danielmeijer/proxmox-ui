/**
 * Traduce los identificadores de sistema operativo de Proxmox a algo que se
 * pueda enseñar: nombre legible, familia e icono de Material Design.
 *
 * Fuentes, por orden de preferencia:
 *   1. `get-osinfo` del QEMU Guest Agent (lo mas exacto: «Debian GNU/Linux 12»)
 *   2. `ostype` de la configuracion del invitado
 *
 * Los nombres son marcas comerciales y no se traducen.
 */

// Solo se usan iconos que existen de verdad en @mdi/font.
const ICONS = {
  debian: 'mdi-debian',
  ubuntu: 'mdi-ubuntu',
  fedora: 'mdi-fedora',
  centos: 'mdi-centos',
  rhel: 'mdi-redhat',
  arch: 'mdi-arch',
  gentoo: 'mdi-gentoo',
  nixos: 'mdi-nix',
  linux: 'mdi-linux',
  windows: 'mdi-microsoft-windows',
  bsd: 'mdi-freebsd',
  apple: 'mdi-apple',
  unknown: 'mdi-help-circle-outline'
}

/** `ostype` de contenedores LXC: ya identifica la distribucion. */
const LXC_TYPES = {
  debian: { name: 'Debian', family: 'linux', icon: ICONS.debian },
  devuan: { name: 'Devuan', family: 'linux', icon: ICONS.debian },
  ubuntu: { name: 'Ubuntu', family: 'linux', icon: ICONS.ubuntu },
  centos: { name: 'CentOS', family: 'linux', icon: ICONS.centos },
  fedora: { name: 'Fedora', family: 'linux', icon: ICONS.fedora },
  opensuse: { name: 'openSUSE', family: 'linux', icon: ICONS.linux },
  archlinux: { name: 'Arch Linux', family: 'linux', icon: ICONS.arch },
  alpine: { name: 'Alpine Linux', family: 'linux', icon: ICONS.linux },
  gentoo: { name: 'Gentoo', family: 'linux', icon: ICONS.gentoo },
  nixos: { name: 'NixOS', family: 'linux', icon: ICONS.nixos },
  // Sin nombre comercial: la interfaz traduce estos casos a partir del `id`.
  unmanaged: { name: null, family: 'other', icon: ICONS.unknown }
}

/** `ostype` de maquinas QEMU: solo distingue familia y version de Windows. */
const QEMU_TYPES = {
  wxp: { name: 'Windows XP', family: 'windows', icon: ICONS.windows },
  w2k: { name: 'Windows 2000', family: 'windows', icon: ICONS.windows },
  w2k3: { name: 'Windows Server 2003', family: 'windows', icon: ICONS.windows },
  w2k8: { name: 'Windows Server 2008', family: 'windows', icon: ICONS.windows },
  wvista: { name: 'Windows Vista', family: 'windows', icon: ICONS.windows },
  win7: { name: 'Windows 7', family: 'windows', icon: ICONS.windows },
  win8: { name: 'Windows 8', family: 'windows', icon: ICONS.windows },
  win10: { name: 'Windows 10', family: 'windows', icon: ICONS.windows },
  win11: { name: 'Windows 11', family: 'windows', icon: ICONS.windows },
  l24: { name: 'Linux 2.4', family: 'linux', icon: ICONS.linux },
  l26: { name: 'Linux', family: 'linux', icon: ICONS.linux },
  solaris: { name: 'Solaris', family: 'other', icon: ICONS.unknown },
  other: { name: null, family: 'other', icon: ICONS.unknown }
}

/** `id` que devuelve `get-osinfo` del Guest Agent. */
const AGENT_IDS = {
  debian: ICONS.debian,
  ubuntu: ICONS.ubuntu,
  fedora: ICONS.fedora,
  centos: ICONS.centos,
  rhel: ICONS.rhel,
  rocky: ICONS.rhel,
  almalinux: ICONS.rhel,
  ol: ICONS.rhel,
  arch: ICONS.arch,
  gentoo: ICONS.gentoo,
  nixos: ICONS.nixos,
  alpine: ICONS.linux,
  opensuse: ICONS.linux,
  'opensuse-leap': ICONS.linux,
  'opensuse-tumbleweed': ICONS.linux,
  sles: ICONS.linux,
  mswindows: ICONS.windows,
  freebsd: ICONS.bsd,
  openbsd: ICONS.bsd,
  darwin: ICONS.apple
}

const UNKNOWN = { id: null, name: null, version: null, family: 'unknown', icon: ICONS.unknown, source: null }

/**
 * Compone la informacion de SO de un invitado.
 *
 * @param {{type: string, ostype?: string, agentOsInfo?: object}} input
 * @returns {{id: string|null, name: string|null, version: string|null,
 *            family: string, icon: string, source: 'guest-agent'|'config'|null}}
 */
export function describeOs({ type, ostype, agentOsInfo }) {
  const agent = agentOsInfo?.result ?? agentOsInfo
  if (agent?.name || agent?.['pretty-name']) {
    const id = String(agent.id ?? '').toLowerCase()
    const pretty = agent['pretty-name'] || [agent.name, agent.version].filter(Boolean).join(' ')
    return {
      id: id || null,
      name: pretty,
      version: agent.version ?? agent['kernel-release'] ?? null,
      family: id === 'mswindows' ? 'windows' : agent.name?.includes('Windows') ? 'windows' : 'linux',
      icon: AGENT_IDS[id] ?? (id === 'mswindows' ? ICONS.windows : ICONS.linux),
      source: 'guest-agent'
    }
  }

  const key = String(ostype ?? '').toLowerCase()
  const table = type === 'lxc' ? LXC_TYPES : QEMU_TYPES
  const entry = table[key]
  if (!entry) return { ...UNKNOWN, id: key || null }

  return { id: key, name: entry.name, version: null, family: entry.family, icon: entry.icon, source: 'config' }
}

export { ICONS as OS_ICONS }
export default describeOs
