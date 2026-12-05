# LaoWang Nav

[English](README_EN.md) | [简体中文](README.md)

**A beautiful, easy-to-use, and powerful self-hosted navigation dashboard.**

[![License](https://img.shields.io/badge/License-MIT-blue)](https://github.com/tony-wang1990/laowang-nav/blob/master/LICENSE)
[![Version](https://img.shields.io/github/package-json/v/tony-wang1990/laowang-nav?label=version)](package.json)
[![Vue 2.7](https://img.shields.io/badge/Vue-2.7-4FC08D?logo=vue.js)](https://vuejs.org/)
[![Node](https://img.shields.io/badge/Node-%3E%3D18.12-339933?logo=node.js)](https://nodejs.org/)
[![Docker](https://img.shields.io/badge/GHCR-ready-2496ED?logo=docker)](https://github.com/tony-wang1990/laowang-nav/pkgs/container/laowang-nav)
[![GitHub stars](https://img.shields.io/github/stars/tony-wang1990/laowang-nav)](https://github.com/tony-wang1990/laowang-nav/stargazers)

[**Live Demo**](https://www.199060.xyz/) | [**Alternate Demo**](https://demo-nav.zeabur.app/) | [**Quick Start**](#-quick-start) | [**Features**](#-features) | [**Security**](#-security) | [**Configuration**](#-configuration)

---

##  Screenshots

<div align="center">

###  Live Demo

[![Demo Site](https://img.shields.io/badge/Demo-www.199060.xyz-00d4aa?style=for-the-badge)](https://www.199060.xyz/)

> The live demo is the author's own navigation site, running the same setup shown in the screenshots. Alternate demo: [demo-nav.zeabur.app](https://demo-nav.zeabur.app/).

> [!IMPORTANT]
> ###  First Visit Loading Time (Alternate Demo Only)
>
>  **[IMPORTANT]** Due to rich features and assets, the ***first visit to the Zeabur demo may take 30-60 seconds*** to load. Please be patient!
>
>  **Subsequent visits will be instant** - The browser caches static resources, making future loads extremely fast!
>
>  **Tip**: Keep the tab open during the first load and wait for it to complete before exploring.

---

###  Desktop Home - Single Column

[![Desktop Homepage](docs/screenshots/demo-desktop.png)](https://www.199060.xyz/)

* Click image to try the demo | Integrated search engine switch, real-time weather, theme controls*

---

###  Multi-Column Category Layout

![Category Layout](docs/screenshots/demo-categories.png)

*Supports multi-column display, organized categories like Home, AI-stuff, Cloud, Container at a glance*

---

###  Rich Settings Options

![Settings Panel](docs/screenshots/demo-themes.png)

*Download config, modify settings, change language, custom CSS, all in one place*

---

###  Visual Editor Mode

![Edit Mode](docs/screenshots/demo-editor.png)

*One-click edit mode to modify page info, app settings, and page layout with real-time saving*

</div>

---

##  Features

-  **Personal Navigation Home**: Manage pages, sections, links, sub-links, and open behavior in YAML; config persists to `user-data/conf.yml`
-  **Visual Editor**: Edit config in the page, export it, save locally or write it back to disk — no hand-written YAML required
-  **Smart Icon Fallback**: Explicit images, site favicons, Simple Icons, and local icons, with a multi-level favicon API fallback chain (domestic-first: Wuruihong / IQTech, then Google / DuckDuckGo / IconHorse / Unavatar / Clearbit / AllesEDV); a failed explicit icon falls back to the target site's favicon
-  **Icon Health Check**: Scans for risky icon URLs in the settings panel (e.g. `http://` mixed content, mistyped `?xxx/favicon.ico`, `.html/favicon.ico`, multi-language path favicons) and fixes them in one click to auto favicon or root favicon
-  **Link Health Panel**: Batch-checks nav links for HTTP status, response time, final redirect URL, and HTTPS certificate days remaining. Defaults: max 300 links, 8 concurrent, 8s timeout, up to 5 redirects
-  **Status Checks**: Per-link availability checks with a custom `statusCheckUrl` when the page to open differs from the page to probe
-  **Multi-Theme Support**: 43 built-in themes, plus Custom CSS support
-  **Smart Weather Widget**:
  - **Auto IP Location**: Accurately identifies domestic (CN) vs international users
  - **Multi-Source Failover**: VVHan / Oioweb / Open-Meteo with auto-failover and auto-language switching (CN/EN)
  - **Localized Display**: Chinese for CN users, English for international users
-  **Safe Deployment Sync**: Supports Watchtower auto-updates with Docker Volumes to ensure data safety. Code updates and user config coexist perfectly.
-  **Integrated Search**:
  - Desktop: Fast on-site filtering
  - **Mobile**: Supports switching between Baidu/Bing/Google search engines
-  **Responsive Design**: Perfectly adapted for mobile, tablet, and desktop
-  **Rich Widgets**: Weather, RSS, GitHub, system status, Uptime Kuma, Pi-hole, Proxmox, crypto prices, and more, from the Dashy ecosystem
-  **PWA Support**: Service Worker offline caching, installable to desktop or phone home screen
-  **Privacy First**: All data remains in your control
-  **Hardened by Default**: Six server-side API groups require auth (local-only when no auth is configured), the CORS proxy is disabled by default with an allowlist, and status / link checks reject private targets unless explicitly allowed — see [Security](#-security)

---

##  Changelog

### 2026-12-05

- Added **stage lighting & low-voltage ops cheat sheet** (single-page tool): DMX calculator, fault checklist, low-voltage reference, at `public/lighting-tool/` and served at `/lighting-tool/`.
- Robustness fixes: 10s timeout on status checks; malformed URL parameters now return a friendly error instead of hanging the request; malformed redirect `Location` headers no longer crash the server during link health checks; config save stops after a backup failure and renders at most one response; fixed the System Info widget always showing an error; programmatic rebuilds now have a 10-minute timeout and capture stderr.

### 2026-11-24

- Security hardening: unified auth for the six server-side API groups (`/status-check`, `/link-health-check`, `/config-manager/save`, `/config-manager/rebuild`, `/system-info`, `/cors-proxy`) — non-local requests return 403 when no auth is configured.
- CORS proxy disabled by default (`CORS_PROXY_ENABLED=1` to enable), allowlist required, http/https only, private targets rejected by default.
- Private-target validation for status checks and link health checks (DNS-resolved IPs checked, every redirect re-validated); set `NAV_ALLOW_PRIVATE_TARGETS=1` to check LAN services.

### 2026-07-09

- Added **Icon Health Check** and **Link Health Panel**.
- Improved the **icon fallback chain** with domestic-friendly favicon services and multi-level fallbacks.
- Webpack code-splitting (framework / vendor / editor / charts chunks) to reduce first-load pressure.
- Production dependencies audited down to `0 high / 0 critical`.

---

##  Security

> [!WARNING]
> Do not expose an instance without auth configured to the public internet.
>
> - **Six server-side API groups are authenticated**: `/status-check`, `/link-health-check`, `/config-manager/save`, `/config-manager/rebuild`, `/system-info`, `/cors-proxy`. Loopback access is unrestricted; non-local access requires HTTP auth (`ENABLE_HTTP_AUTH` + `appConfig.auth.users`, or `BASIC_AUTH_USERNAME` / `BASIC_AUTH_PASSWORD`) and returns 403 when no auth is configured. **Configure auth before any public deployment.**
> - **CORS proxy is disabled by default**: `/cors-proxy` only runs when `CORS_PROXY_ENABLED=1`, and the target host must be in `CORS_PROXY_ALLOWLIST` (comma-separated, e.g. `api.example.com,stats.example.com`); http/https only; private / loopback / link-local targets are rejected unless `CORS_PROXY_ALLOW_PRIVATE=1` is set.
> - **Status checks and link health checks reject private targets by default**: literal private IPs and hostnames resolving to private addresses are rejected (every redirect hop is re-validated). To check LAN services, set `NAV_ALLOW_PRIVATE_TARGETS=1` explicitly.
> - **No hard-coded Font Awesome key**: the key is read from the build-time env var `VUE_APP_FONTAWESOME_KEY` (or `conf.yml` `appConfig.fontAwesomeKey`); without it, no kit script loads and icons use the normal fallback chain. Note `VUE_APP_*` variables are baked into the frontend bundle, so only put a public kit key there.

---

##  Quick Start

### Method 1: One-Click Cloud Deployment

No server required, completely free:

| Platform | Deployment Link |
|------|----------|
| **Zeabur** (Recommended) | [![Deploy on Zeabur](https://zeabur.com/button.svg)](https://zeabur.com/templates/2Q624P) |
| **Vercel** | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/tony-wang1990/laowang-nav) |
| **Railway** | [![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https://github.com/tony-wang1990/laowang-nav) |
| **Render** | [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/tony-wang1990/laowang-nav) |

### Method 2: Docker Compose (Recommended)

>  **Safe Sync Mode**: Using this method, your local configuration (conf.yml) and icons are preserved, while the site features and code utilize automatic updates.

Use the `docker-compose.yml` from this repo:

```bash
curl -O https://raw.githubusercontent.com/tony-wang1990/laowang-nav/master/docker-compose.yml
docker compose up -d
```

On first start, if `./user-data` is empty, the image's built-in default config is auto-initialized (backed up as `user-data-example` at build time) — no manual `conf.yml` download needed. Your config then persists in `./user-data` across image updates.

>  **Multi-Arch Support**: The Docker image supports both **AMD64** (Intel/AMD) and **ARM64** (Raspberry Pi/Oracle ARM), automatically adapting to your server architecture!

Access at http://localhost:8080

### Method 3: Docker (Manual)

```bash
mkdir -p ~/laowang-nav/user-data ~/laowang-nav/public/item-icons
cd ~/laowang-nav

curl -o ./user-data/conf.yml \
  https://raw.githubusercontent.com/tony-wang1990/laowang-nav/master/user-data/conf.yml

docker pull ghcr.io/tony-wang1990/laowang-nav:latest

docker run -d \
  --name laowang-nav \
  -p 8080:8080 \
  -v $(pwd)/user-data:/app/user-data \
  -v $(pwd)/public/item-icons:/app/public/item-icons \
  -e NODE_ENV=production \
  --restart unless-stopped \
  ghcr.io/tony-wang1990/laowang-nav:latest
```

Access at http://localhost:8080

To update:

```bash
docker pull ghcr.io/tony-wang1990/laowang-nav:latest
docker stop laowang-nav
docker rm laowang-nav
# then re-run the docker run command above, or use the update script:
curl -fsSL https://raw.githubusercontent.com/tony-wang1990/laowang-nav/master/scripts/update.sh | bash
```

### Method 4: Local Development

```bash
# Clone repo
git clone https://github.com/tony-wang1990/laowang-nav.git
cd laowang-nav

# Install dependencies
npm install

# Dev mode
npm run dev
```

Access at http://localhost:8080 (or the address printed in the terminal).

Requirements: Node.js `>=18.12.0 <21.6.2`. Docker builds use Node 18, the production runtime uses Node 20.

Common commands:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vue CLI dev server |
| `npm run build -- --mode production` | Production build |
| `npm run start` | Start the Node/Express server |
| `npm run lint` | Run ESLint |
| `npm run validate-config` | Validate `user-data/conf.yml` |
| `npm run health-check` | Check whether the local service is reachable |
| `npm run dependency-audit` | Check production dependency risks |

### Environment Variables

| Variable | Description |
| --- | --- |
| `PORT` / `HOST` | Listen port / address (defaults inside Docker: `8080` / `0.0.0.0`) |
| `ENABLE_HTTP_AUTH` + `appConfig.auth.users` | Enable users from `conf.yml` for HTTP auth |
| `BASIC_AUTH_USERNAME` / `BASIC_AUTH_PASSWORD` | Enable env-var basic auth |
| `CORS_PROXY_ENABLED=1` | Enable the CORS proxy (disabled by default) |
| `CORS_PROXY_ALLOWLIST` | Comma-separated allowlist of proxy target hosts (e.g. `api.example.com,stats.example.com`) |
| `CORS_PROXY_ALLOW_PRIVATE=1` | Allow the CORS proxy to reach allowlisted private targets (rejected by default) |
| `NAV_ALLOW_PRIVATE_TARGETS=1` | Allow status checks and link health checks to probe private / LAN targets (rejected by default) |
| `VUE_APP_FONTAWESOME_KEY` | Font Awesome kit key (build-time env var, public keys only) |

> The Link Health Panel needs the backend `/link-health-check` endpoint. Docker, Railway, Render, and other Node/Express runtimes give the full experience; purely static hosts only support frontend navigation and basic config.

---

##  Configuration

### Basic Config

Configuration is located at `user-data/conf.yml`. When deploying with Docker, always mount `user-data`, otherwise your config is lost on container updates:

```yaml
pageInfo:
  title: LaoWang Nav
  description: Personal Dashboard

appConfig:
  theme: colorful
  faviconApi: iowen

sections:
  - name: Tools
    items:
      - title: GitHub
        description: Code Hosting
        icon: favicon
        url: https://github.com
      - title: Custom Health Check
        description: Opens the site, but probes its status page
        url: https://example.com
        statusCheckUrl: https://status.example.com
```

### Icon Tips

- Omit `icon` or set `icon: favicon`: auto-fetch the site's favicon through the multi-level fallback chain.
- Set a full image URL: used first, falling back to the target site's favicon on failure.
- Local icons: drop files into `public/item-icons` and reference them by filename.
- If icons keep breaking, open **Icon Health Check** in the settings panel to batch-fix them to auto favicon.

### Link Health Check Tips

- Normal links are probed at their `url`.
- If the page to open differs from the page to probe, add `statusCheckUrl` to the item.
- Intranet addresses, self-signed certificates, or login-gated pages may fail; use a public status page or health endpoint as `statusCheckUrl`. Private / LAN targets are rejected by default — set `NAV_ALLOW_PRIVATE_TARGETS=1` to allow them (see [Security](#-security)).

---

##  FAQ

### Configuration Load Error / 404

`user-data/conf.yml` is usually missing or not mounted. Re-download the default config:

```bash
mkdir -p ~/laowang-nav/user-data
curl -o ~/laowang-nav/user-data/conf.yml \
  https://raw.githubusercontent.com/tony-wang1990/laowang-nav/master/user-data/conf.yml
docker restart laowang-nav
```

### Config disappeared after an update

Make sure the container was started with the volume mounts:

```bash
-v $(pwd)/user-data:/app/user-data
-v $(pwd)/public/item-icons:/app/public/item-icons
```

### Icons fail to load or look unstable

Prefer `icon: favicon` or no `icon` at all, so auto favicon and the fallback chain take over. For already hard-coded broken icon URLs, use **Icon Health Check** in the settings panel to fix them in bulk.

### Link Health Panel checks fail

The panel is served by the backend. Confirm your deployment includes the Node/Express backend, and that the target site is reachable. Intranet, login-gated, bot-protected, or certificate-broken sites may need a dedicated `statusCheckUrl`. Private targets are rejected by default — set `NAV_ALLOW_PRIVATE_TARGETS=1` if you need to check LAN links.

---

##  Tech Stack

| Type | Tech |
|------|------|
| Frontend | Vue 2.7, Vue Router, Vuex, Vue I18n |
| UI & Styling | SCSS, CSS Variables, vue-material-tabs, vue-js-modal |
| Config | YAML, AJV Schema validation |
| Server | Node.js, Express |
| Build | Vue CLI 5, Webpack 5, Babel |
| Deploy | Docker, Docker Compose, GHCR, GitHub Actions |

---

##  Project Structure

```text
.
├── user-data/                 # Default config file
├── public/item-icons/          # Custom icon mount directory
├── src/components/             # Pages, config panel, widgets
├── services/                   # Config validation, health checks, link checks, server logic
├── scripts/                    # Install, update, and ops scripts
├── docs/screenshots/           # README screenshots
├── Dockerfile
└── docker-compose.yml
```

---

##  Credits

>  This project is based on [Dashy](https://github.com/Lissy93/dashy), adding Chinese localization and feature enhancements. Thanks to the original author for their open-source contribution!

---

##  License

<div align="center">

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge&logo=opensourceinitiative&logoColor=white)](https://github.com/tony-wang1990/laowang-nav/blob/master/LICENSE)

**Open Source**  Learning & Research  Personal Use  Use at Your Own Risk

</div>

>  This project is licensed under the **MIT License**, for **learning and personal use only**.
> 
>  **Disclaimer**:
> - This software is provided "as is", without warranty of any kind.
> - The author is not liable for any damages or issues arising from its use.
> - Use of this software implies acceptance of all risks.
> - Please evaluate commercial use carefully.

---

<div align="center">

**[ Back to Top](#laowang-nav)**

Made with  by [LaoWang](https://github.com/tony-wang1990)

 Star if you like it!

</div>