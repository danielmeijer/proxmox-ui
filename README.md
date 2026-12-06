<p align="center">
  <img src="public/favicon.svg" width="88" alt="Proxmox UI" />
</p>

<h1 align="center">Proxmox UI</h1>

<p align="center">
  A control panel for <a href="https://www.proxmox.com/en/proxmox-virtual-environment">Proxmox VE</a>:
  cluster overview, automatic warnings, VM cards, historical charts,
  a one-click script runner and a built-in Prometheus exporter.
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/version-0.1.0-6d5efc?style=for-the-badge" />
  <img alt="Node" src="https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img alt="Vue" src="https://img.shields.io/badge/Vue-3-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white" />
  <img alt="Docker" src="https://img.shields.io/badge/Docker-ready-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2ea44f?style=for-the-badge" /></a>
</p>

<p align="center">
  <img alt="Languages" src="https://img.shields.io/badge/languages-English_%7C_Spanish-111827?style=flat-square" />
  <img alt="Material Design" src="https://img.shields.io/badge/UI-Material_Design_3-6750A4?style=flat-square" />
  <img alt="Themes" src="https://img.shields.io/badge/theme-light_%2F_dark-0f172a?style=flat-square" />
  <img alt="PWA" src="https://img.shields.io/badge/installable-PWA-0ea5e9?style=flat-square" />
</p>

<p align="center">
  <strong>MIT licensed</strong> · Use it, modify it, share it, and build commercial projects with it.
</p>

<p align="center">
  <a href="#try-it-in-two-minutes">Quick start</a> ·
  <a href="#what-you-get">Features</a> ·
  <a href="#how-it-is-built">Architecture</a> ·
  <a href="#api">API</a> ·
  <a href="INSTALLATION.md">Installation guide</a>
</p>

---

## Try it in two minutes

No Proxmox cluster required. Demo mode invents a lab so you can see the UI first.

```bash
cp .env.example .env
docker compose up -d --build
```

Open **http://localhost:8443**. The full walkthrough is in [INSTALLATION.md](INSTALLATION.md).

## Publish a Docker Hub image

The GitHub Actions workflow builds the production image for pull requests without publishing it.
It publishes `latest` from the default branch and a version tag for each pushed `v*` Git tag. Each
published build also gets a `sha-<commit>` tag. Images target `linux/amd64` and `linux/arm64`.

To enable publishing:

1. Create a Docker Hub repository named `proxmox-ui`.
2. In the GitHub repository, add Actions secrets `DOCKERHUB_USERNAME` (your Docker Hub username
   or organization) and `DOCKERHUB_TOKEN` (a Docker Hub access token with write permission).

Pull the latest image with:

```bash
docker pull <dockerhub-username>/proxmox-ui:latest
```

Push a Git tag such as `v1.2.0` to publish a matching Docker image tag. See
[INSTALLATION.md](INSTALLATION.md#published-docker-hub-image) to run the published image.

---

## What you get

<table>
<tr>
<td width="50%" valign="top">

### Overview
Cluster health, **Proxmox VE version**, quorum, aggregated CPU / memory / storage and a **warning panel** for everything over 80%.

### Cluster
**One square card per machine** with status, **operating system**, CPU, memory and disk. Power, console and scripts sit on the card. Filter, search, or run a script on many machines at once.

### Machine
CPU, memory, disk and network charts with a **date range** (last 7 days by default), full power actions, configuration, console and script history.

</td>
<td width="50%" valign="top">

### Node
The same charts for a hypervisor, plus the grid of machines running on it.

### Scripts
Create, edit, duplicate and delete predefined commands. Run one script against many machines and keep the full output.

### Metrics and settings
A Prometheus endpoint with a copy-ready scrape config, plus language, theme, refresh interval and install-as-app.

</td>
</tr>
</table>

```text
┌ Overview ──────────────────────────────────────────────────────────┐
│  Proxmox VE 8.3.0 · Release 8.3          [cluster "lab"] [quorate] │
│  [CPU 46%]   [RAM 71%]   [Disk 63%]   [12 / 15 machines running]   │
│  ! Consumption warnings                              threshold 80% │
│    srv-db-01 (101)   memory over 80%                        88.4%  │
│    nas-backup        disk over 80%                          83.1%  │
└────────────────────────────────────────────────────────────────────┘

┌ Cluster ───────────────────────────────────────────────────────────┐
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │ srv-web  │ │ srv-db   │ │ cache    │ │ win-rdp  │  one card     │
│  │ running  │ │ warning  │ │ running  │ │ warning  │  per machine  │
│  │ Debian12 │ │ Ubuntu   │ │ Alpine   │ │ Win 11   │  detected OS  │
│  │ CPU ▇▇▁  │ │ CPU ▇▇▇▇ │ │ CPU ▇▁   │ │ CPU ▇▇▇▇ │               │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘               │
└────────────────────────────────────────────────────────────────────┘
```

---

## Highlights

| | |
| --- | --- |
| Warnings | CPU, memory and disk turn **warning** at the threshold and **critical** ten points above it |
| Power | Start, shutdown, stop, reboot, suspend, resume and reset |
| Console | Embedded noVNC **and** a link to the native Proxmox console |
| Charts | CPU, memory, disk and network, default range **7 days** |
| Exporter | `GET /metrics` in Prometheus text format |
| Scripts | Guest Agent or SSH, one machine or a whole batch |
| Interface | Material Design 3, light / dark, responsive, installable |
| Languages | English and Spanish, switchable in the top bar |
| Deploy | One container: `docker compose up -d --build` |

---

## How it is built

The browser never talks to Proxmox. A small Node backend holds the credentials, normalizes the API, exposes metrics, bridges the console and runs scripts.

```text
        browser / installed web app
                    │
           HTTP(S) + WebSocket
                    │
   ┌────────────────▼─────────────────────────┐
   │            proxmox-ui container          │
   │  Node 22 + Express                       │
   │   dist/              Vue 3 + Vuetify SPA │
   │   /api/**            normalized API      │
   │   /metrics           Prometheus exporter │
   │   /api/console/ws    noVNC bridge        │
   │  /data   scripts · run history · SSH     │
   └────────────────┬─────────────────────────┘
                    │  Proxmox API (token or ticket) + SSH
             ┌──────▼──────┐
             │   Proxmox   │
             └─────────────┘
```

Why a backend exists at all:

1. Proxmox credentials **never** reach the browser.
2. Prometheus needs a process that can scrape the API.
3. The console websocket requires a cookie only the server can set.
4. SSH cannot run inside the browser.
5. Self-signed certificates and CORS stay on the server side.

There is no database. Persistent state is a few JSON files in `/data`.

### Stack

| Layer | Choice | Why |
| --- | --- | --- |
| UI | Vue 3, `<script setup>` | Small SPA, straightforward reactivity |
| Components | Vuetify 3, Material Design 3 | Themes, layout and responsive behavior included |
| State | Pinia | Explicit shared state |
| Routing | Vue Router 4 | Clean HTML5 routes |
| Charts | Chart.js 4 | Time series, light, no extra runtime |
| Console | `@novnc/novnc` | The VNC client used by the ecosystem |
| Build | Vite 7 | Fast dev server and production build |
| Backend | Node 22 + Express 4 | Small and stable |
| WebSocket | `ws` | Console bridge |
| SSH | `ssh2` | Second script transport |
| Languages | In-house `i18n` (~100 lines) | Same `{param}` syntax on client and server |
| Icons | `@mdi/font` | Material Design Icons |

---

## Repository map

```text
proxmox-ui/
├── README.md                 this file
├── INSTALLATION.md           setup, environment, troubleshooting
├── AGENTS.md                 rules for people and AI agents
├── Dockerfile                multi-stage image (deps / build / dev / prod)
├── docker-compose.yml        production service + optional dev profile
├── .github/workflows/        Docker Hub image build and publish
├── .env.example              configuration template (safe to commit)
│
├── server/src/
│   ├── index.js              Express, static files, TLS, startup
│   ├── config.js             .env and derived settings
│   ├── lib/                  logger, errors, HTTP, TTL cache, ranges, i18n
│   ├── proxmox/              API client, demo dataset, normalization, OS names
│   ├── services/             summary, metrics, script store, execution
│   ├── routes/               cluster · guests · scripts
│   └── ws/console.js         noVNC bridge
│
├── src/
│   ├── App.vue               shell: bar, navigation, theme, language
│   ├── locales/              es.js (source of truth) · en.js
│   ├── views/                Dashboard · Cluster · Guest · Node · Scripts · Metrics · Settings
│   ├── components/           cards, charts, console, script runner
│   ├── stores/  services/  composables/
│
└── public/                   icons, manifest, service worker
```

---

## Languages

The panel ships in **Spanish** (the reference catalog) and **English**. Pick either from the translate icon in the top bar, or from **Settings**.

The browser sends `Accept-Language` on every call. The API returns errors, consumption warnings and console messages already translated, and confirms the language in `Content-Language`. Force a single call with `?lang=en` or `?lang=es`.

`DEFAULT_LOCALE` only covers text that is **not** born from a browser request: Prometheus `# HELP` lines, server logs, and the script catalog seeded on first start.

| Where | How |
| --- | --- |
| Interface | `src/locales/es.js` and `en.js` |
| API errors | The server throws **keys**, never sentences |
| Dates and numbers | `Intl`, recomputed when the language changes |
| Exporter help text | `DEFAULT_LOCALE` |
| First script catalog | `DEFAULT_LOCALE`, seeded once |

A missing key falls back to Spanish instead of rendering blank.

### Add a language

1. Copy [src/locales/es.js](src/locales/es.js) to `src/locales/<code>.js` and translate the values.
2. Register it in [src/services/i18n.js](src/services/i18n.js) (`messages` and `AVAILABLE_LOCALES`).
3. Add the matching block in [server/src/lib/i18n.js](server/src/lib/i18n.js) and the code to `LOCALES`.
4. Check that both catalogs have the **same keys**:

```bash
node -e "const u=require('url').pathToFileURL;
Promise.all([import(u('src/locales/es.js').href),import(u('src/locales/<code>.js').href)])
 .then(([a,b])=>{const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'?f(v,p+k+'.'):[p+k]);
 const A=new Set(f(a.default)),B=new Set(f(b.default));
 console.log('missing:',[...A].filter(k=>!B.has(k)),'extra:',[...B].filter(k=>!A.has(k)))})"
```

---

## API

Everything under `/api` returns normalized JSON: percentages and severity are already computed, so the UI does not need to know the Proxmox shape.

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Panel status and Proxmox connectivity |
| `GET` | `/api/config` | Public config: demo mode, auth, thresholds, interpreters |
| `GET` | `/api/summary` | Home summary, totals and the **warning list** |
| `GET` | `/api/inventory` | Normalized nodes, guests and storages |
| `GET` | `/api/nodes` | Node list |
| `GET` | `/api/nodes/:node` | Node detail, its machines and storages |
| `GET` | `/api/nodes/:node/rrd` | Node time series |
| `GET` | `/api/guests` | Machines (`node`, `status`, `tag`, `search`) |
| `GET` | `/api/guests/:node/:type/:vmid` | Detail, config, applicable scripts, SSH host |
| `GET` | `/api/guests/:node/:type/:vmid/rrd` | Machine time series |
| `POST` | `/api/guests/:node/:type/:vmid/power` | `{ "action": "start\|shutdown\|stop\|reboot\|suspend\|resume\|reset" }` |
| `POST` | `/api/guests/:node/:type/:vmid/console` | Opens a one-shot console session |
| `GET` | `/api/guests/:node/:type/:vmid/scripts` | Scripts offered on that machine |
| `POST` | `/api/guests/:node/:type/:vmid/scripts/:id/run` | Runs the script and returns the output |
| `GET` | `/api/guests/:node/:type/:vmid/runs` | Run history for that machine |
| `PUT` | `/api/guests/:node/:type/:vmid/ssh` | Pins a manual SSH address |
| `GET` `POST` `PUT` `DELETE` | `/api/scripts[/:id]` | Script catalog |
| `POST` | `/api/scripts/:id/run-batch` | Same script, many machines |
| `GET` | `/api/scripts/runs` | Global run history |
| `WS` | `/api/console/ws?session=…` | noVNC bridge to Proxmox |
| `GET` | `/metrics` | Prometheus exporter (outside `/api`) |

### Chart ranges

RRD endpoints accept:

- `?range=7d` — shortcuts `1h`, `6h`, `24h`, `7d`, `30d`, `1y`. **`7d` is the default.**
- `?from=…&to=…` — epoch seconds or ISO 8601, for a custom window.

Proxmox stores series in fixed windows (`hour`, `day`, `week`, `month`, `year`). The backend picks the **finest window that covers the request** and trims the points to the exact interval.

---

## Prometheus exporter

`GET /metrics` answers `text/plain; version=0.0.4`. Change the prefix with `METRICS_PREFIX` (default `proxmox`).

| Metric | Type | Labels |
| --- | --- | --- |
| `proxmox_up` | gauge | — |
| `proxmox_build_info` | gauge | `version`, `mode` |
| `proxmox_version_info` | gauge | `version`, `release`, `repoid` |
| `proxmox_scrape_duration_seconds` | gauge | — |
| `proxmox_demo_mode` | gauge | — |
| `proxmox_alert_threshold_percent` | gauge | `metric` |
| `proxmox_alerts` | gauge | `severity` |
| `proxmox_node_up` | gauge | `node` |
| `proxmox_node_cpu_ratio` / `_cpu_cores` | gauge | `node` |
| `proxmox_node_memory_used_bytes` / `_total_bytes` | gauge | `node` |
| `proxmox_node_disk_used_bytes` / `_total_bytes` | gauge | `node` |
| `proxmox_node_uptime_seconds` | gauge | `node` |
| `proxmox_node_severity` | gauge | `node` |
| `proxmox_guest_up` / `_template` | gauge | `node`, `vmid`, `name`, `type` |
| `proxmox_guest_cpu_ratio` / `_cores` | gauge | same |
| `proxmox_guest_memory_used_bytes` / `_total_bytes` | gauge | same |
| `proxmox_guest_disk_used_bytes` / `_total_bytes` | gauge | same |
| `proxmox_guest_uptime_seconds` | gauge | same |
| `proxmox_guest_network_receive_bytes_total` / `_transmit_` | counter | same |
| `proxmox_guest_disk_read_bytes_total` / `_write_` | counter | same |
| `proxmox_guest_severity` | gauge | same |
| `proxmox_guest_os_info` | gauge | same + `os_id`, `os_name`, `os_family` |
| `proxmox_storage_used_bytes` / `_total_bytes` | gauge | `storage`, `node`, `type` |
| `proxmox_storage_severity` | gauge | same |
| `proxmox_script_runs_total` | counter | `script`, `status` |
| `proxmox_cluster_nodes` / `proxmox_cluster_guests` | gauge | — |

`*_severity` is `0` (ok), `1` (warning) or `2` (critical), so Prometheus can alert with the same scale the UI shows.

<details>
<summary><strong>Scrape config, alert rules and an inventory query</strong></summary>

```yaml
scrape_configs:
  - job_name: proxmox-ui
    scrape_interval: 30s
    metrics_path: /metrics
    scheme: https
    static_configs:
      - targets: ['panel.example.lan:8443']
    # Only if METRICS_TOKEN is set
    authorization:
      type: Bearer
      credentials: <METRICS_TOKEN>
```

```yaml
groups:
  - name: proxmox
    rules:
      - alert: ProxmoxGuestCpuHigh
        expr: proxmox_guest_cpu_ratio * 100 > 80
        for: 10m
        labels: { severity: warning }
        annotations:
          summary: "{{ $labels.name }} ({{ $labels.vmid }}) is over 80% CPU"

      - alert: ProxmoxResourceCritical
        expr: proxmox_guest_severity == 2 or proxmox_node_severity == 2
        for: 5m
        labels: { severity: critical }
```

```promql
count by (os_name) (proxmox_guest_os_info)
```

</details>

---

## Scripts

A script is a saved command launched with a button. Define it under **Scripts**; it then shows up on each matching machine.

| Field | Meaning |
| --- | --- |
| Name, description, icon | How it appears in the UI |
| Command | Executed as written; multiple lines are fine |
| Interpreter | `bash`, `sh`, `powershell` or `cmd` |
| Transport | `agent` (QEMU Guest Agent) or `ssh` |
| Timeout | The run is cut off if it takes longer |
| Ask for confirmation | Shows a dialog before running |
| Where it is offered | Every machine, selected tags, or specific VMIDs |

**Guest Agent** uses the Proxmox API (`/agent/exec`). No extra network path and no extra credentials, but it only works on QEMU VMs with `qemu-guest-agent` installed and the option enabled in Proxmox.

**SSH** also works for LXC. The panel resolves the address in this order: a manual address on the machine → Guest Agent → the container interfaces. Set `SSH_PRIVATE_KEY_FILE` or `SSH_PASSWORD` on the server.

The catalog lives in `/data/scripts.json`, full output history in `/data/runs.json`, and manual SSH addresses in `/data/ssh-hosts.json`.

> A script is remote code execution. Anyone who can open the panel can run any saved script. Keep it behind a VPN or an authenticating proxy, and set `SCRIPTS_ENABLED=false` if you do not want the feature.

### Bulk runs

One script, many machines, with checkboxes. Open it from **Cluster → Run on several**, from **Scripts → Bulk run**, or from a script card (the script is already selected).

| Detail | Behavior |
| --- | --- |
| Concurrency | `SCRIPTS_BULK_CONCURRENCY` machines at a time (default 4) |
| Batch cap | `SCRIPTS_BULK_MAX_TARGETS` (default 100) |
| Failures | One failure **does not stop** the batch; each machine gets its own record |
| Stopped machines | Cannot be selected; an API attempt is recorded as an error |
| Out of scope | Machines outside the script tags or VMIDs are flagged, but can still be run |
| Confirmation | Always asked when more than one machine is selected, or when the script requires it |
| Result | `n ok · m failed`, with full output one click away |

HTTP `200` means every target succeeded. `207` means at least one failed.

---

## Operating system detection

Each card shows the guest OS and an icon. The value is resolved in order:

| Order | Source | Result |
| --- | --- | --- |
| 1 | QEMU Guest Agent `get-osinfo` | Exact name, for example `Debian GNU/Linux 12 (bookworm)` |
| 2 | Guest config `ostype` | LXC distribution, or on QEMU only the family (`Linux`) or the declared Windows version |
| 3 | Neither | `Undetected system` |

Guest config is cached for `GUEST_CONFIG_TTL_MS` (10 minutes). The same query tells the panel whether the Guest Agent is enabled — `/cluster/resources` does not report that reliably. Turn detection off with `GUEST_OS_ENABLED=false`.

---

## KVM console

| Authentication | Embedded noVNC | Native Proxmox console |
| --- | --- | --- |
| Username + password (`PROXMOX_AUTH_MODE=password`) | Yes | Yes |
| API token (`PROXMOX_AUTH_MODE=token`) | No | Yes |

Proxmox `vncwebsocket` only accepts the `PVEAuthCookie`, which exists only for a ticket session. With an API token the panel detects that and offers the native console in a new tab.

The VNC ticket never reaches the browser. The backend opens a one-shot session, valid for 60 seconds, and bridges the browser to Proxmox.

---

## Demo mode

With `DEMO_MODE=auto` (the default) the panel boots a **synthetic cluster** when no credentials are configured: 2 nodes, 9 machines, 4 storages and deterministic time series with a daily and weekly wave. Some machines sit above 80% on purpose, so warnings and the exporter can be checked without a real cluster.

In demo mode, power buttons really change the dataset, and script runs return simulated output.

---

## Thresholds

```text
percent < threshold                  →  ok
threshold ≤ percent < threshold + 10 →  warning
percent ≥ threshold + 10             →  critical
```

CPU, memory and disk are scored for **nodes**, **running machines** and **storages**. Stopped machines do not raise consumption warnings. Tune the lines with `ALERT_THRESHOLD_CPU`, `ALERT_THRESHOLD_MEMORY` and `ALERT_THRESHOLD_DISK` (default 80). The same scale is exposed as `*_severity`.

**QEMU disk usage.** Proxmox cannot see disk used inside a VM. If the Guest Agent is present, the panel sums real filesystems (`get-fsinfo`). Otherwise disk is shown as *no data* instead of a misleading 0%. Disable this with `AGENT_FSINFO_ENABLED=false`.

---

## Install

```bash
cp .env.example .env     # then set PROXMOX_HOST and credentials
docker compose up -d --build
```

The panel listens on **http://localhost:8443**. Requirements, token permissions, TLS, SSH keys, local development and troubleshooting are in **[INSTALLATION.md](INSTALLATION.md)**.

---

## Project docs

| Document | Use it for |
| --- | --- |
| [INSTALLATION.md](INSTALLATION.md) | Setup, every environment variable, common failures |
| [AGENTS.md](AGENTS.md) | Project conventions and contribution workflow |
| [LICENSE](LICENSE) | MIT license terms |

Public-facing project documentation is maintained in English. Private maintainer and AI-agent
notes are kept locally and excluded from the public repository.

---

## Known limits

- **The panel has no login of its own.** Put it on a VPN, behind an authenticating proxy, or on an isolated network. See [INSTALLATION.md · Security](INSTALLATION.md#12-security).
- The **embedded console** needs username-and-password authentication.
- **Guest Agent scripts do not work on LXC.** Use SSH.
- Run history keeps the last **200** entries (`SCRIPTS_HISTORY_LIMIT`).
- Charts use **Proxmox RRD**. Resolution gets coarser the further back you look, and nothing exists before what Proxmox retained.
- No backups, snapshots, replication or firewall management. This panel observes and does basic operations.
- An **exact QEMU OS name** needs the Guest Agent. Without it you only get the family (`Linux`) or the Windows version declared in the config.

---

<p align="center">
  <sub>Built as a single container. Credentials stay on the server. Demo mode is the safety net.</sub>
</p>
