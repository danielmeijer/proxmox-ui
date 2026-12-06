# AGENTS.md · Proxmox UI

> **Scope:** These instructions apply to any AI agent (GitHub Copilot, Claude, Cursor, Codex,
> and others) that reads, changes, or extends the **Proxmox UI** repository. Contributors should
> follow them as well.

---

## 0. The two golden rules

These rules take precedence over every other instruction in this document.

### 🔴 Rule 1 — Documentation must always be accurate and up to date

**A change is not complete until the documentation reflects the actual state of the code.**

- Whenever behavior, structure, dependencies, environment variables, endpoints, or metrics change,
  update the documentation in the same change.
- Outdated documentation is a high-severity bug. If you find a mismatch between code and docs,
  correct it or explicitly record it as unresolved.
- Before finishing, work through the
  [required close-out checklist](#8-required-close-out-checklist).

### 🔴 Rule 2 — Never lose session context

**Every AI-assisted work session that changes the repository must be recorded in writing.**

- At the end of any session that changes files, create or update an entry at
  `docs/context/sessions/YYYY-MM-DD-<slug>.md`, following [`docs/context/_TEMPLATE.md`](docs/context/_TEMPLATE.md).
- `docs/context/` is private maintainer/agent history and is excluded from GitHub by `.gitignore`.
  Do not link it from public-facing documentation or copy its contents into public files.
- At the beginning of each session, read these files in order:
  1. [`AGENTS.md`](AGENTS.md)
  2. [`docs/context/README.md`](docs/context/README.md)
  3. The **three most recent** session records in `docs/context/sessions/`
  4. [`docs/context/DECISIONS.md`](docs/context/DECISIONS.md)
- If a conversation is getting long or may be truncated, write an interim record before continuing.
- Record technical decisions and rejected alternatives in
  [`docs/context/DECISIONS.md`](docs/context/DECISIONS.md), with the reasoning—not only in chat.
- Keep all project documentation and session records in English.

---

## 1. Project overview

Proxmox UI is a control panel for **Proxmox VE**, made up of:

1. A **Node + Express BFF** that calls the Proxmox API, normalizes data, evaluates thresholds,
   exposes a **Prometheus exporter**, bridges the **noVNC console**, and runs scripts on guests.
2. A **Vue 3 + Vuetify 3 (Material Design 3) SPA** that consumes the backend.

Both ship in **one Docker image**: Node serves `dist/`, `/api/**`, and `/metrics`.

There is no database and no user authentication in the panel. Persistent state is stored as JSON
files in `/data`.

Read [README.md](README.md) for the architecture and [INSTALLATION.md](INSTALLATION.md) for setup
and environment variables.

---

## 2. Non-negotiable technical rules

### Stack

| Rule | Detail |
| --- | --- |
| **Vue 3 with `<script setup>`** | Composition API. Do not use the Options API in components. |
| **JavaScript, not TypeScript** | Use JSDoc in `server/src/**` and `src/services/**`. Do not add `.ts` files without a decision in `DECISIONS.md`. |
| **Vuetify for UI** | Do not add another component library. Use Material Design 3 (`blueprint: md3`). |
| **Pinia option stores** | Use `state`, `getters`, and `actions`, consistently with existing stores. |
| **Chart.js for charts** | Do not replace it with ECharts or D3 without a decision in `DECISIONS.md`. |
| **Express 4 in the backend** | A single process serves static files, API, metrics, and WebSocket. |
| **ES modules throughout** | `"type": "module"`. Do not use `require`. |
| **Docker is the deployment target** | Changes must work with `docker compose up -d --build`; do not add local-only steps. |
| **No hard-coded user-facing text** | Use `t()` / `tn()` in the client and dictionary keys in the server. See [§ 3](#3-languages). |
| **Spanish comments, English identifiers** | Keep code identifiers in English and comments in Spanish. Comments explain *why*, not *what*. |

### Client/server boundary

| Rule | Reason |
| --- | --- |
| **Proxmox credentials never leave the backend** | The browser sees normalized data only. |
| **The frontend never calls `https://proxmox:8006` directly** | Avoid CORS, certificate, and secret exposure. |
| **The VNC ticket is never sent to the browser** | The backend creates a one-time session and bridges the connection. |
| **Public configuration is exposed through `/api/config`** | Do not use `VITE_*` variables for panel configuration. |

Do not use `VITE_*` variables to configure the panel. Configuration is read at runtime from
`/api/config`, so changing `.env` and restarting is enough; the frontend does not need rebuilding.

### Dependencies

- Keep dependencies to a minimum. Before adding a package, consider whether a small amount of
  project code can solve the problem. The `.env` reader, HTTP client, TTL cache, and metrics
  registry are implemented in-house for this reason.
- Every new dependency requires an entry in `README.md` under *Stack*, a note in
  `INSTALLATION.md` if it affects deployment, and a rationale in `DECISIONS.md`.
- Do not add dependencies that require a database, external service, or paid API key.

### Directory structure

Keep the layers separate. **Do not put business logic in components or routes.**

#### Backend (`server/src/`)

| Directory | Responsibility | Must not |
| --- | --- | --- |
| `lib/` | Domain-independent utilities: logger, errors, HTTP, cache, ranges | Know about Proxmox |
| `proxmox/` | API client, demo dataset, normalization | Know about Express |
| `services/` | Business logic: summary, metrics, scripts, execution | Access `req` / `res` |
| `routes/` | Input validation and serialization | Calculate business data or call Proxmox directly |
| `ws/` | WebSocket bridge | Contain business logic |

**All Proxmox calls go through `proxmox/provider.js`**, which chooses between the real cluster
and demo dataset. Routes and services should not import `client.js` or `demo.js` except for
specific existing cases.

#### Frontend (`src/`)

| Directory | Responsibility | Must not |
| --- | --- | --- |
| `services/` | HTTP client, endpoint map, formatting | Import components or Vuetify |
| `stores/` | Application state | Manipulate the DOM |
| `composables/` | Reusable reactive logic | Access specific stores |
| `components/` | Presentation | Call `fetch` directly or perform domain calculations |
| `views/` | Screen composition and orchestration | Contain domain logic |

### Code style

- No trailing semicolons; single quotes; two-space indentation; approximately 100 columns.
- Use descriptive English identifiers and Spanish for user-facing UI text.
- Comments should explain *why*, never *what*. Prefer one concise line.
- Prefer pure functions and `const`. Avoid mutating arguments.
- User-visible error messages are in Spanish and tell the user what to do, not only what failed.

---

## 3. Languages

The panel supports **Spanish** (the reference language) and **English**. These rules are mandatory:

### 🔴 Never hard-code user-facing text

| Layer | How |
| --- | --- |
| Components and views | Import `t` / `tn` from `@/services/i18n.js` and call `t('key')`. |
| Client catalogs | `src/locales/es.js` and `src/locales/en.js` |
| Server errors | `badRequest('key', { param })`; never pass a standalone sentence |
| Server text without a request | `td('key')` (exporter, logs, seeds) |
| Server text with a request | `t(req.locale, 'key', params)` |

Client and server share the `{name}` interpolation syntax. Client plural forms are separated with
`|`, for example `'{n} warning | {n} warnings'`, and requested through `tn('key', n)`.

### 🔴 Both language catalogs must always have matching keys

`es.js` is the reference catalog. A missing translation falls back to Spanish; this is a safety net,
not an excuse. Check parity before closing a task:

```bash
node -e "const u=require('url').pathToFileURL;
Promise.all([import(u('src/locales/es.js').href),import(u('src/locales/en.js').href)])
 .then(([a,b])=>{const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'?f(v,p+k+'.'):[p+k]);
 const A=new Set(f(a.default)),B=new Set(f(b.default));
 console.log('missing in EN:',[...A].filter(k=>!B.has(k)),'extra:',[...B].filter(k=>!A.has(k)))})"
```

Apply the same check to the dictionaries in `server/src/lib/i18n.js`.

### Commonly missed details

- Spanish text needs its accents and `ñ`, in both client catalogs and the server dictionary.
- **Do not translate proper names:** “Debian GNU/Linux 12,” “Proxmox VE,” and “Guest Agent.”
- Dates and numbers come from `services/format.js`, which uses `intlLocale`. Do not hard-code an
  `Intl` locale.
- Declare chart labels in `computed()` so they update when the language changes.
- The document title comes from each route's `meta.titleKey`.
- `DEFAULT_LOCALE` applies only to text that is not associated with a browser request.

---

## 4. Domain rules

These rules reflect Proxmox behavior and are easy to break accidentally.

| Rule | Reason |
| --- | --- |
| **The console WebSocket requires the `PVEAuthCookie` cookie** | Embedded console is impossible with an API token. Detect this and offer the native console instead. |
| **QEMU does not report disk usage without the Guest Agent** | Showing `0%` would be misleading. Show “no data” and try `get-fsinfo`. |
| **LXC does not have a Guest Agent** | Scripts on containers need SSH. |
| **Proxmox RRD has fixed windows** | `hour`, `day`, `week`, `month`, `year`. For custom ranges, choose the finest window that covers it and trim the points. |
| **Stopped guests do not generate usage warnings** | Their CPU and memory are zero by definition. |
| **`reset` is not available for LXC** | Validate before sending the request. |
| **PVE tickets expire after two hours** | Renew after 50 minutes and retry once on a 401. |
| **Lists in the Proxmox API use repeated keys** | Use `command=a&command=b`, not `command=a,b`. |
| **`/cluster/resources` does not provide `ostype` or reliable `agent` data** | Read OS and Guest Agent state from guest configuration, cached for 10 minutes. |
| **A batch does not stop when one target fails** | Each machine gets its own result; validation errors become per-machine failures. |

### Severity scale

```text
percentage < threshold                  → ok
threshold ≤ percentage < threshold + 10 → warning
percentage ≥ threshold + 10             → critical
```

Use the same scale in the UI and in `*_severity` metrics (`0` / `1` / `2`). If it changes, update
`normalize.js`, `README.md`, and the example alert rules.

---

## 5. Security

- **Never** put credentials in code, documentation, or examples. Use placeholders such as
  `<METRICS_TOKEN>` or `xxxxxxxx-…`.
- **Never** log passwords, tickets, tokens, or complete script output at `LOG_LEVEL=info`.
- Script execution is **remote code execution**. Any change that expands its reach (new transports,
  dynamic parameters, or commands constructed by the UI) requires a decision in `DECISIONS.md`
  and a warning in `README.md`.
- Do not add endpoints that accept arbitrary client commands. Scripts are defined in advance and
  addressed by `id`.
- Run the container as the `node` user, not as root.

---

## 6. UI review checklist

Every visual change must be checked in **both themes** and at **both sizes**:

- [ ] Light and dark themes (the switch is in the top bar).
- [ ] Mobile width (< 600 px) and desktop width. Bottom navigation appears only on mobile.
- [ ] Numeric values use `.numeric` to prevent shifting during refreshes.
- [ ] Icon-only action buttons have an `aria-label`.
- [ ] Color is never the only signal: warnings also have an icon and text.
- [ ] Charts update when the theme changes.

---

## 7. Verification

| Change | Minimum check |
| --- | --- |
| Backend | `npm start`, then `curl localhost:8080/api/health`, `/api/summary`, and `/metrics` |
| Frontend | `npm run build` without errors and a manual browser review |
| Metrics | `curl -s localhost:8080/metrics \| promtool check metrics`, if available |
| Docker | `docker compose up -d --build` and `docker compose ps` shows *healthy* |
| Demo mode | `DEMO_MODE=true npm start`: everything works without a real cluster |

**Demo mode is the project's safety net.** If a change cannot be tested in demo mode, it may be
coupled to a specific cluster.

---

## 8. Required close-out checklist

- [ ] Code works in **demo mode** and, if possible, against real Proxmox.
- [ ] **No new user-facing text is hard-coded**; use `t()` or a server dictionary key.
- [ ] **`es.js` and `en.js` have matching keys**, as do the dictionaries in `server/src/lib/i18n.js`.
- [ ] UI reviewed in **both languages**.
- [ ] `npm run build` completes without errors or new warnings.
- [ ] `docker compose up -d --build` starts a **healthy** container.
- [ ] **`README.md`** matches the actual endpoints, metrics, and screens.
- [ ] **`INSTALLATION.md`** documents every new or changed environment variable.
- [ ] **`.env.example`** includes each such variable, with a comment and default.
- [ ] **`AGENTS.md`** captures any new durable project rule or preference.
- [ ] **`docs/context/sessions/YYYY-MM-DD-<slug>.md`** created or updated.
- [ ] **`docs/context/DECISIONS.md`** updated if a structural decision was made.
- [ ] **`docs/context/README.md`** session index is current.
- [ ] No credentials or real infrastructure details have been included.

---

## 9. Recorded user preferences

These preferences were explicitly requested and must not be reversed without asking:

| Preference | Origin |
| --- | --- |
| Proxmox authentication: **token and password**, token by default | Session 2026-10-31 |
| Scripts: **Guest Agent and SSH**, selectable per script | Session 2026-10-31 |
| Console: **embedded and external link**, both | Session 2026-10-31 |
| **Demo mode enabled** so the UI can be explored without a cluster | Session 2026-10-31 |
| Published port: **8443** | Session 2026-10-31 |
| Default chart range: **last 7 days** | Initial request |
| Warning threshold: **80%** for CPU, memory, and disk | Initial request |
| Cluster view: **one square card per VM** | Initial request |
| Material Design, light/dark theme, installable web app, responsive layout | Initial request |
| Keep documentation up to date after every session | Initial request |
| **Spanish and English**, with a language selector | Session 2026-11-01 |
| Show the **operating system** on each machine card | Session 2026-11-01 |
| Show **Proxmox version** in the cluster summary | Session 2026-11-01 |
| **Bulk script execution** with explicit machine checkboxes | Session 2026-11-01 |
