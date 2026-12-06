<p align="center">
  <img src="public/favicon.svg" width="72" alt="Proxmox UI" />
</p>

<h1 align="center">Installation</h1>

<p align="center">
  From a blank checkout to a running panel.<br/>
  Want to look around first? Jump to <a href="#1-quick-start-demo-mode">demo mode</a> — no cluster required.
</p>

<p align="center">
  <a href="#1-quick-start-demo-mode">Quick start</a> ·
  <a href="#3-connect-to-proxmox">Connect</a> ·
  <a href="#4-environment-variables">Variables</a> ·
  <a href="#5-deploy-with-docker">Docker</a> ·
  <a href="#6-https-and-the-installable-web-app">HTTPS</a> ·
  <a href="#7-scripts-guest-agent-ssh-and-bulk-runs">Scripts</a> ·
  <a href="#12-security">Security</a> ·
  <a href="#13-troubleshooting">Troubleshooting</a>
</p>

---

## Contents

1. [Quick start (demo mode)](#1-quick-start-demo-mode)
2. [Requirements](#2-requirements)
3. [Connect to Proxmox](#3-connect-to-proxmox)
4. [Environment variables](#4-environment-variables)
5. [Deploy with Docker](#5-deploy-with-docker)
6. [HTTPS and the installable web app](#6-https-and-the-installable-web-app)
7. [Scripts: Guest Agent, SSH and bulk runs](#7-scripts-guest-agent-ssh-and-bulk-runs)
8. [Prometheus](#8-prometheus)
9. [Local development](#9-local-development)
10. [Upgrade](#10-upgrade)
11. [Backups](#11-backups)
12. [Security](#12-security)
13. [Troubleshooting](#13-troubleshooting)

---

## 1. Quick start (demo mode)

Leave your infrastructure alone:

```bash
cd proxmox-ui
cp .env.example .env
docker compose up -d --build
```

Open **http://localhost:8443**. The example `.env` has no credentials, so `DEMO_MODE=auto` turns on a synthetic cluster: nodes, machines, warnings above 80% and charts that look real.

Stop it with:

```bash
docker compose down
```

---

## 2. Requirements

| Component | Minimum | Notes |
| --- | --- | --- |
| Docker Engine | 24 | With the Compose v2 plugin |
| Proxmox VE | 7.0 | Tested against the `/api2/json` API of PVE 7 and 8 |
| Browser | Chrome / Edge 111, Firefox 115, Safari 16.4 | Needed for `color-scheme` and modern CSS |

Development without Docker needs **Node.js ≥ 20.19** and npm 10.

The container must be able to reach:

- **port 8006** on Proxmox (API and the console websocket),
- **port 22** on the guests, only if you run scripts over SSH.

---

## 3. Connect to Proxmox

### 3.1 Recommended: API token

A token does not expire on a timer, it is revoked with one click, and its privileges can be trimmed.

**In the Proxmox UI:**

1. `Datacenter → Permissions → Users`: create `panel@pve` (realm *Proxmox VE authentication server*).
2. `Datacenter → Permissions → API Tokens → Add`:
   - *User*: `panel@pve`
   - *Token ID*: `panel`
   - **Uncheck** *Privilege Separation* if you want the token to inherit the user's permissions (the simple path). Leave it checked only if you will grant permissions to the token itself.
3. **Copy the secret.** It is shown once.
4. `Datacenter → Permissions → Add → User Permission`:
   - *Path*: `/`
   - *User*: `panel@pve`
   - *Role*: `PVEAuditor` (read only) or `PVEVMAdmin` (required to power machines and run scripts)

**From the Proxmox node:**

```bash
pveum user add panel@pve
pveum acl modify / --users panel@pve --roles PVEVMAdmin
pveum user token add panel@pve panel --privsep 0
# The printed value is PROXMOX_TOKEN_SECRET
```

In `.env`:

```ini
PROXMOX_HOST=https://pve.example.lan:8006
PROXMOX_AUTH_MODE=token
PROXMOX_TOKEN_ID=panel@pve!panel
PROXMOX_TOKEN_SECRET=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
PROXMOX_VERIFY_TLS=false
```

The address above is an example. Use your own node or cluster VIP.

#### Smallest role that still works

| You want to | Role you need |
| --- | --- |
| Status, charts and metrics | `PVEAuditor` |
| Start, stop, reboot | `PVEVMAdmin` (or `VM.PowerMgmt`) |
| KVM console | `VM.Console` |
| Guest Agent scripts | `VM.Monitor` + `VM.GuestAgent.Audit` (on PVE 8, `VM.GuestAgent.FileSystemMgmt` for `get-fsinfo`) |

### 3.2 Alternative: username and password

Required **only if you want the noVNC console inside the panel**. The Proxmox websocket demands the `PVEAuthCookie`, which a token cannot create.

```ini
PROXMOX_AUTH_MODE=password
PROXMOX_USERNAME=panel@pve
PROXMOX_PASSWORD=<your-password>
```

The panel requests a ticket at startup and renews it on its own. Proxmox issues tickets for 2 hours; the panel refreshes them at 50 minutes.

### 3.3 Certificates

Proxmox ships with a self-signed certificate. Keep `PROXMOX_VERIFY_TLS=false` unless you installed a certificate you trust, in which case set it to `true`.

---

## 4. Environment variables

All of them live in `.env`. The commented template is [.env.example](.env.example). A change needs a restart: `docker compose up -d`.

### Server

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `8080` | Port the Node process listens on |
| `HOST` | `0.0.0.0` | Bind address |
| `PUBLISH_PORT` | `8443` | Host port published by Compose |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info` or `debug` |
| `TLS_CERT_FILE` | — | Certificate; together with the key, the panel starts on HTTPS |
| `TLS_KEY_FILE` | — | Private key |

### Proxmox connection

| Variable | Default | What it does |
| --- | --- | --- |
| `PROXMOX_HOST` | — | Full URL with port, `https://host:8006` |
| `PROXMOX_AUTH_MODE` | `auto` | `token`, `password`, or `auto` (token when one exists) |
| `PROXMOX_TOKEN_ID` | — | `user@realm!tokenid` |
| `PROXMOX_TOKEN_SECRET` | — | Token secret |
| `PROXMOX_USERNAME` | — | `user@realm` |
| `PROXMOX_PASSWORD` | — | Password |
| `PROXMOX_VERIFY_TLS` | `false` | Verify the Proxmox certificate |
| `PROXMOX_NODE_FILTER` | — | Comma-separated list; the panel only shows these nodes |

### Language

| Variable | Default | What it does |
| --- | --- | --- |
| `DEFAULT_LOCALE` | `es` | Server language: `es` or `en` |

The UI sends its language in `Accept-Language`, so errors and consumption warnings come back already translated. `DEFAULT_LOCALE` only decides text that **does not** come from a browser request:

- Prometheus `# HELP` strings,
- server log messages,
- the **starter script catalog**, seeded once on the first boot.

> For the example scripts in English, set `DEFAULT_LOCALE=en` **before** the first start, or delete `data/scripts.json` so it is seeded again.

Force one call with `?lang=en`. Handy when poking the API:

```bash
curl -s 'http://localhost:8443/api/summary?lang=en'
```

### Behavior

| Variable | Default | What it does |
| --- | --- | --- |
| `DEMO_MODE` | `auto` | `true`, `false`, or `auto` (demo when credentials are missing) |
| `ALERT_THRESHOLD_CPU` | `80` | CPU warning threshold, percent |
| `ALERT_THRESHOLD_MEMORY` | `80` | Memory warning threshold |
| `ALERT_THRESHOLD_DISK` | `80` | Disk warning threshold |
| `CACHE_TTL_MS` | `5000` | Cache for Proxmox responses |
| `AGENT_FSINFO_ENABLED` | `true` | Read real QEMU disk usage through the Guest Agent |
| `GUEST_OS_ENABLED` | `true` | Detect each machine's operating system |
| `GUEST_CONFIG_TTL_MS` | `600000` | Cache for guest config (OS and agent state) |

### Scripts

| Variable | Default | What it does |
| --- | --- | --- |
| `SCRIPTS_ENABLED` | `true` | Master switch for script execution |
| `SCRIPTS_DEFAULT_TRANSPORT` | `agent` | Transport used by newly created scripts |
| `SCRIPTS_TIMEOUT_MS` | `60000` | Default timeout |
| `SCRIPTS_HISTORY_LIMIT` | `200` | Runs kept in history |
| `SCRIPTS_BULK_CONCURRENCY` | `4` | Machines hit at once in a bulk run |
| `SCRIPTS_BULK_MAX_TARGETS` | `100` | Maximum machines per batch |
| `SSH_USER` | `root` | Default SSH user |
| `SSH_PORT` | `22` | Default SSH port |
| `SSH_PRIVATE_KEY_FILE` | — | Path **inside the container** to the private key |
| `SSH_PASSPHRASE` | — | Passphrase for that key |
| `SSH_PASSWORD` | — | Password fallback (prefer a key) |

### Metrics and data

| Variable | Default | What it does |
| --- | --- | --- |
| `METRICS_TOKEN` | — | When set, `/metrics` requires `Authorization: Bearer …` |
| `METRICS_PREFIX` | `proxmox` | Prefix of every metric |
| `DATA_DIR` | `/data` | Persistent directory (scripts, history, SSH hosts) |

---

## 5. Deploy with Docker

### Production

```bash
docker compose up -d --build
docker compose logs -f proxmox-ui
```

The image is built in stages. The final stage contains only `dist/`, `server/` and the runtime dependencies. The process runs as **`node`**, not root.

| Piece | Value |
| --- | --- |
| Internal port | `8080` |
| Published port | `${PUBLISH_PORT}` → `8443` |
| Data volume | `./data` → `/data` |
| Certificate volume | `./certs` → `/certs` (read only) |
| Healthcheck | `GET /api/health` every 30 s |

Useful checks:

```bash
docker compose ps
curl -fsS http://localhost:8443/api/health
curl -fsS http://localhost:8443/metrics | head -30
```

Use `-k` and `https://` once TLS is on.

### A single image, without Compose

```bash
docker build --target prod -t proxmox-ui .
docker run -d --name proxmox-ui \
  -p 8443:8080 \
  --env-file .env \
  -v "$PWD/data:/data" \
  --restart unless-stopped \
  proxmox-ui
```

### Published Docker Hub image

The [GitHub Actions workflow](README.md#publish-a-docker-hub-image) publishes a multi-platform
image when changes reach the default branch or a `v*` tag is pushed. To run it instead of building
locally, create `data/` and use the same environment file and persistent volume:

```bash
mkdir -p data
docker run -d --name proxmox-ui \
  -p 8443:8080 \
  --env-file .env \
  -v "$PWD/data:/data" \
  --restart unless-stopped \
  <dockerhub-username>/proxmox-ui:latest
```

Replace `<dockerhub-username>` with the Docker Hub account or organization that owns the image.
Use a version tag such as `v1.2.0` instead of `latest` to pin a release.

### Behind a reverse proxy

The console uses a **WebSocket**. The proxy has to forward the upgrade.

```nginx
location / {
    proxy_pass http://127.0.0.1:8443;
    proxy_http_version 1.1;
    proxy_set_header Upgrade    $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host       $host;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 3600s;   # the console keeps the connection open
}
```

Traefik handles websockets with its default configuration.

---

## 6. HTTPS and the installable web app

Browsers only offer **Install app** on a secure origin: `localhost` or HTTPS.

### Self-signed certificate

```bash
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
  -keyout certs/panel.key -out certs/panel.crt \
  -subj "/CN=panel.example.lan" \
  -addext "subjectAltName=DNS:panel.example.lan"
chmod 644 certs/panel.crt
chmod 600 certs/panel.key
```

Replace the example DNS name with your own. If you connect by IP address, add that address to the
certificate's subject alternative names. In `.env`:

```ini
TLS_CERT_FILE=/certs/panel.crt
TLS_KEY_FILE=/certs/panel.key
HEALTHCHECK_URL=https://127.0.0.1:8080/api/health
```

Restart with `docker compose up -d`. The panel is then at `https://localhost:8443`.

> A self-signed certificate still triggers the browser warning, and some browsers refuse to install the web app. For a clean install, use a real CA (Let's Encrypt) or import your own CA on the devices.

### Install the app

| Device | How |
| --- | --- |
| Android / Chrome | Menu → *Install app*, or **Install as app** under Settings |
| iOS / Safari | *Share* → *Add to Home Screen* |
| Desktop Chrome or Edge | Install icon in the address bar |

---

## 7. Scripts: Guest Agent, SSH and bulk runs

### 7.1 QEMU Guest Agent (preferred for VMs)

**In Proxmox:** `VM → Options → QEMU Guest Agent → Enabled`, then reboot the VM.

**Inside the VM:**

```bash
# Debian / Ubuntu
apt-get install -y qemu-guest-agent && systemctl enable --now qemu-guest-agent

# RHEL / Rocky / Alma
dnf install -y qemu-guest-agent && systemctl enable --now qemu-guest-agent
```

On Windows, install `virtio-win-guest-tools` from the VirtIO ISO.

Check from the Proxmox node:

```bash
qm agent 101 ping
```

LXC has no Guest Agent. Use SSH for containers.

### 7.2 SSH

Create a dedicated key and install it:

```bash
mkdir -p data/ssh
ssh-keygen -t ed25519 -f data/ssh/id_ed25519 -N "" -C "proxmox-ui"
ssh-copy-id -i data/ssh/id_ed25519.pub admin@guest.example.lan
chmod 600 data/ssh/id_ed25519
```

Replace `admin@guest.example.lan` with the account and hostname of the guest you want to reach.

In `.env`:

```ini
SSH_PRIVATE_KEY_FILE=/data/ssh/id_ed25519
SSH_USER=root
SSH_PORT=22
```

The panel discovers the guest address on its own (Guest Agent, or the container interfaces). If it cannot, set it on the machine page under **Configure SSH access**.

### 7.3 Create a script

`Scripts → New script`. Example that frees space on Debian:

| Field | Value |
| --- | --- |
| Name | `Clean APT cache` |
| Interpreter | `bash` |
| Transport | `agent` |
| Command | `apt-get clean && journalctl --vacuum-time=7d && df -h /` |
| Ask for confirmation | yes |
| Offered on | Tags only: `debian` |

### 7.4 Run one script on many machines

Three doors, one dialog:

| From | What happens |
| --- | --- |
| `Cluster` → **Run on several** | Dialog opens with no script selected |
| `Scripts` → **Bulk run** | Same dialog, starting from the catalog |
| `Scripts` → **Run on several** on a card | That script is already selected |

Check the machines, filter by name, VMID or tag, hide stopped ones, or hit **Select all**. Machines outside the script's tags or VMIDs are **not hidden**: they are marked, and you can still run them.

The batch runs `SCRIPTS_BULK_CONCURRENCY` machines at a time. **One failure does not stop the rest.** Each machine gets its own record, and each row shows the result with the full output one click away.

The same call over HTTP:

```bash
curl -X POST http://localhost:8443/api/scripts/<ID>/run-batch \
  -H 'content-type: application/json' \
  -d '{"targets":[{"node":"pve1","type":"qemu","vmid":101},
                  {"node":"pve1","type":"lxc","vmid":102}]}'
```

`200` means every target succeeded. `207` means at least one failed, with the per-machine detail in the body.

> A bulk run multiplies a mistake. Turn on **Ask for confirmation** for anything that touches production: the dialog always asks when more than one machine is selected.

---

## 8. Prometheus

```yaml
scrape_configs:
  - job_name: proxmox-ui
    scrape_interval: 30s
    metrics_path: /metrics
    scheme: https
    tls_config:
      insecure_skip_verify: true    # only with a self-signed certificate
    static_configs:
      - targets: ['panel.example.lan:8443']
```

If `METRICS_TOKEN` is set:

```yaml
    authorization:
      type: Bearer
      credentials: <METRICS_TOKEN>
```

The **Metrics** screen in the panel prints this block already filled in. The metric catalog is in [README.md · Prometheus exporter](README.md#prometheus-exporter).

---

## 9. Local development

```bash
npm install
cp .env.example .env
npm run dev
```

`npm run dev` starts both:

- the **API** on `http://localhost:8080`, reloaded with `node --watch`,
- the **Vite server** on `http://localhost:5173`, with HMR, proxying `/api` to the API.

Work in `http://localhost:5173`.

| Command | What it does |
| --- | --- |
| `npm run dev` | API and Vite together |
| `npm run dev:web` | Frontend only |
| `npm run dev:api` | API only |
| `npm run build` | Build the frontend into `dist/` |
| `npm start` | Serve `dist/` and the API with Node, as in production |
| `npm run clean` | Delete `dist/` and the Vite cache |

Or develop inside Docker:

```bash
docker compose --profile dev up
```

---

## 10. Upgrade

```bash
git pull
docker compose up -d --build
```

`./data` is kept. If dependencies changed, the `deps` stage rebuilds on its own.

---

## 11. Backups

Every persistent file is under `./data`:

```text
data/
├── scripts.json      script catalog
├── runs.json         run history, including output
└── ssh-hosts.json    SSH addresses set by hand
```

```bash
tar czf "proxmox-ui-backup-$(date +%F).tar.gz" data .env
```

> `.env` holds credentials. Encrypt the archive, or store the secrets in a manager instead of the tarball.

---

## 12. Security

The panel **has no login of its own**. Anyone who can open the URL can power machines off and run the saved scripts. In order:

1. **Do not publish it on the internet.** Keep it on the management network or behind a VPN (WireGuard, Tailscale).
2. For remote access, put an **authenticating reverse proxy** in front (Authelia, oauth2-proxy, nginx basic auth).
3. Use an **API token with the smallest role** that still does the job. `PVEAuditor` is enough to watch.
4. Protect `/metrics` with `METRICS_TOKEN` when Prometheus is not on the same trusted network.
5. Set `SCRIPTS_ENABLED=false` if you do not use scripts.
6. `.env` holds secrets. `chmod 600 .env`, and never commit it. The same goes for `data/`, `certs/` and any SSH key.
7. Set `PROXMOX_VERIFY_TLS=true` once you have a certificate you trust.

---

## 13. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| The **Demo** chip is on and you did not want it | Missing `PROXMOX_HOST` or credentials | Check `.env`, restart, read `docker compose logs` |
| `Proxmox responded 401` | Token copied wrong, or it was revoked | `PROXMOX_TOKEN_ID` must look like `user@realm!tokenid` |
| `Proxmox responded 403` | Not enough privileges | Add the right role under `Datacenter → Permissions` |
| `self signed certificate` | TLS verification is on against a self-signed cert | `PROXMOX_VERIFY_TLS=false` |
| `ECONNREFUSED` or a timeout | No route to port 8006 | From the container: `docker compose exec proxmox-ui wget -qO- --no-check-certificate https://HOST:8006/api2/json/version` |
| Console says it is unavailable | You are using an API token | Switch to `PROXMOX_AUTH_MODE=password`, or open the native console |
| Console opens and closes | The proxy is not forwarding the websocket upgrade | See [behind a reverse proxy](#behind-a-reverse-proxy) |
| A VM disk is empty | QEMU does not report disk without the Guest Agent | Install `qemu-guest-agent` and enable it in Proxmox |
| A Guest Agent script fails | Agent missing, stopped, or the guest is LXC | `qm agent <vmid> ping` on the node; use SSH for LXC |
| An SSH script fails | Key not authorized, or the address was not found | Check `SSH_PRIVATE_KEY_FILE` and pin the address on the machine page |
| Charts are empty | The range is outside what RRD kept | Try `24h` or `7d`; Proxmox does not keep everything forever |
| `/metrics` returns 401 | `METRICS_TOKEN` is set | Send `Authorization: Bearer …` |
| The container restarts in a loop | Startup error | `docker compose logs proxmox-ui` prints the cause |
| `EACCES` on `/data` | Host volume permissions | `sudo chown -R 1000:1000 data` (the `node` user's uid) |

### A thirty-second check

```bash
docker compose ps
docker compose logs --tail=100 proxmox-ui
curl -fsS http://localhost:8443/api/health
curl -fsS http://localhost:8443/api/summary
curl -fsS http://localhost:8443/metrics | grep proxmox_up
```

Set `LOG_LEVEL=debug` in `.env` when you need every call the panel makes to Proxmox. Do not leave it on: debug logs can include more of a response than you want to keep.
