<h1 align="center">ctt-web</h1>

<p align="center">
  <strong>Know where your coding time actually goes.</strong><br>
  A self-hostable analytics dashboard for Code Time Tracker.
</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="https://github.com/AhogeK/ctt-server">Server</a> ·
  <a href="https://github.com/AhogeK/code-time-tracker">JetBrains plugin</a> ·
  <a href="https://github.com/AhogeK/code-time-tracker-vscode">VS Code extension</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Vue-3-42b883.svg" alt="Vue 3">
  <img src="https://img.shields.io/badge/TypeScript-6-3178c6.svg" alt="TypeScript 6">
  <img src="https://img.shields.io/badge/Vite-8-646cff.svg" alt="Vite 8">
  <img src="https://img.shields.io/badge/tested%20with-Playwright-2f855a.svg" alt="Tested with Playwright">
</p>

<p align="center">
  <a href="docs/assets/readme/dashboard.webp">
    <img src="docs/assets/readme/dashboard.webp" width="100%" alt="ctt-web dashboard with summary cards, language and project distributions, and a coding heatmap">
  </a>
</p>

<p align="center"><sub>Dashboard with sample data. Light and dark themes are available.</sub></p>

ctt-web is the frontend of the Code Time Tracker ecosystem. The
[JetBrains plugin](https://github.com/AhogeK/code-time-tracker) and the
[VS Code extension](https://github.com/AhogeK/code-time-tracker-vscode) capture your coding
sessions into one local history, [ctt-server](https://github.com/AhogeK/ctt-server) stores and
aggregates them, and this dashboard turns them into a view you can read in seconds. The VS Code
extension is a pre-release and reads the shared database the JetBrains plugin creates.

Everything is open source and free to self-host.

## What you get

| **The dashboard**                                                                                                                                    | **The workspace**                                                                                                                                                                                                                                                                            |
| :--------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **See your time** — summary cards, daily and long-term trends, heatmaps, language/project/IDE distributions, time-of-day views, and recent sessions. | **Filter with context** — inspect a date range, one device, or one IDE; the active view stays in the URL.                                                                                                                                                                                    |
| **Spot patterns** — compare periods, follow your streak, and see when and where your best work happens.                                              | **Manage devices and keys** — check last activity and last-used IDE, revoke devices, and create scoped API keys with optional expiry.                                                                                                                                                        |
| **Keep momentum** — browse achievement ladders and compare on the multi-dimension leaderboard.                                                       | **Sign in securely** — email/password or GitHub OAuth, two-factor verification with recovery codes, passkeys, password reset, email verification, and profile controls.                                                                                                                      |
| **Make it yours** — English and 简体中文, with light, dark, and system themes, and a reduced-motion option.                                          | **Own your data** — see every signed-in session and revoke one or a whole client at once, export everything as one JSON file, read exactly what is stored in your browser at [/privacy](docs/architecture.md#legal-pages), and run the whole stack yourself; no paid tiers or feature locks. |
| **Track in your editor** — the JetBrains plugin and the VS Code extension write to one local history; cloud sync is optional.                        | **Pick your editor** — install the JetBrains plugin first (it creates the shared database); the VS Code extension is a pre-release and reads that database.                                                                                                                                  |

## How it fits together

```mermaid
flowchart LR
  J["JetBrains plugin<br/>creates + captures sessions"] --> S["ctt-server<br/>sync + statistics"]
  V["VS Code extension<br/>captures sessions"] --> S
  J -. "shared SQLite schema" .-> V
  S --> W["ctt-web<br/>the dashboard"]
```

The server is the source of truth for sync and statistics. This repository contains the web UI only.

## Quick start

### Requirements

- **Node.js** `>=20.19.0 || >=22.12.0`
- **pnpm** `12.31.0` (pinned in `packageManager`)

### Run locally

```sh
git clone https://github.com/AhogeK/ctt-web.git
cd ctt-web
pnpm install
pnpm dev
```

The app expects a running ctt-server. The Vite dev server proxies `/api` to
`http://localhost:8080/ctt-server`; start the server first, or point the app at another API origin.

| Variable                | Default | Purpose                                                                                                            |
| ----------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| `VITE_API_BASE_URL`     | `/api`  | API base URL used by the browser client                                                                            |
| `VITE_OPERATOR_CONTACT` | unset   | Contact address shown in the privacy notice; whoever runs the deployment is the data controller and should set one |

```sh
# .env
VITE_API_BASE_URL=/api
```

### Production build

```sh
pnpm build
pnpm preview
```

`pnpm build` runs the type checker, the production build, and the initial-JavaScript bundle budget
(`check:bundle`). Deploy the generated `dist/` directory behind the same origin (or the configured
API base) as ctt-server.

The page also needs the security headers described in
[docs/dev-handbook.md](docs/dev-handbook.md#8-security-headers) — in particular a CSP with
`frame-ancestors 'none'`, which a `<meta>` tag cannot deliver.

## Production

The live deployment is <https://ctt.ahogek.com>, served by nginx on the access host `dogyun-hk`
from the release root `/var/www/ctt.ahogek.com`:

```text
/var/www/ctt.ahogek.com/current -> releases/0.80.24-0065e71dacc1
```

The served entry is `/assets/index-Co9Qhg_h.js` (`indexSha256` `8da969d9…de9b`). Thirty releases
are on disk — `0.80.24-0065e71dacc1` (served), `0.80.23-af6ac3377aeb`, `0.80.22-9ec52ce37e4e`,
`0.80.21-c01cff094114`, `0.80.20-a1aad4b3c524`, `0.80.19-539da5728111`, `0.80.18-d18f9809307b`,
`0.80.17-29344fbe1bf1`, `0.80.16-ad7bd801ec86`, `0.80.15-daade341c471`, `0.80.14-bbf14d403a7c`,
`0.80.13-a83e863def9e`, `0.80.12-9fff17017e7f`, `0.80.11-8bc6da566c7b`, `0.80.10-c433f0b9d4a1`,
`0.80.9-197cb0430310`, `0.80.7-1c20684eb8f5`, `0.80.5-1de137848f84`, `0.80.4-6c9f1ccab679`,
`0.80.3-1bc191a2a982`, `0.80.1-4cc1008d71f8`, `0.80.1-881ab6ce9afa`, `0.80.0-51fa4cfeece9`,
`0.80.0-c2e1c7a7308b`, `0.80.0-f8c72b5f9eb8`, `0.79.3-4e2de7d00564`, `0.79.2-0e33e4e042bf`,
`0.79.1-27bab0f216ea`, `0.79.0-b44a0cba1bdd` and `0.78.3-725cb9696062`; the build-host staging root
retains the five newest (`--keep 5`) — so a rollback has a real target. `current` is a symlink and
the only mutable state; `open_file_cache` is off, so the next request sees a flip. Only
`/ctt-server/*` goes anywhere else: that prefix is tunneled to the Caddy edge in front of
[ctt-server](https://github.com/AhogeK/ctt-server), which keeps the API on the same origin.
The production build sets `VITE_API_BASE_URL=/ctt-server` in `.env.production`.

Releases are built here, not by the backend: `pnpm build` produces `dist/`, and
[scripts/release.sh](scripts/release.sh) writes an immutable `releases/<version>-<sha>` directory to
a staging root (`/srv/ctt-web`) on the build host (`local-home-ubuntu`), which keeps no standing
checkout. That directory is streamed to the access host (`dogyun-hk`), where nginx serves it through
the `current` symlink; one atomic rename of that symlink publishes, rolls back or goes forward
without a rebuild. The access host has no checkout and no Node/pnpm, so the flip is an explicit
remote command rather than a local script call. The backend no longer publishes static artifacts.
Host-by-host commands live in [docs/release.md](docs/release.md), with the cutover and the publishes
since.

`/release.json` names the live build — version, commit, release, entry asset and `index.html` hash,
written when the release is published. Because the SPA fallback answers unknown paths with
`index.html`, identify a build by that file and the asset hashes, not by a status code. See
[docs/operations.md](docs/operations.md) for that, health checks and failure triage. Both runbooks
accept a `BASE` variable so a candidate can be checked before it goes live.

## Development

| Command              | What it does                                                         |
| -------------------- | -------------------------------------------------------------------- |
| `pnpm dev`           | Start the Vite development server                                    |
| `pnpm build`         | Type-check, create a production build, and check the bundle budget   |
| `pnpm preview`       | Preview the production build locally                                 |
| `pnpm test:unit`     | Run Vitest unit tests                                                |
| `pnpm test:coverage` | Run unit tests once and write `coverage/lcov.info`                   |
| `pnpm test:e2e`      | Run Playwright end-to-end tests (builds the production bundle first) |
| `pnpm type-check`    | Run `vue-tsc` only                                                   |
| `pnpm lint`          | Run the configured lint passes                                       |
| `pnpm format`        | Format source files                                                  |
| `pnpm check:i18n`    | Check locale coverage and hard-coded strings                         |

For Playwright on a fresh machine, install its Chromium engine once:

```sh
pnpm exec playwright install chromium
```

VS Code with the **Vue - Official** extension is recommended; disable Vetur if it is installed.

## Tech stack

| Layer           | Technology                            |
| --------------- | ------------------------------------- |
| Framework       | Vue 3 + TypeScript                    |
| Build           | Vite+ (Vite 8 toolchain)              |
| Routing         | Vue Router                            |
| Server state    | TanStack Query                        |
| App state       | Pinia                                 |
| UI              | Tailwind CSS 4 + Reka UI + shadcn-vue |
| Charts          | Apache ECharts                        |
| Forms           | Vee-Validate + Zod                    |
| i18n            | Vue I18n                              |
| Tests           | Vitest + Playwright                   |
| Package manager | pnpm 12                               |

## Project structure

```text
src/
├── features/     feature modules: dashboard, devices, settings, auth, landing, legal, leaderboard, achievements
├── layouts/      app, auth and marketing shells
├── components/   shared app components and UI primitives
├── lib/          API clients, schemas and utilities
├── stores/       Pinia stores
└── router/       route modules and guards
```

More detail is available in [docs/architecture.md](docs/architecture.md) and
[docs/dev-handbook.md](docs/dev-handbook.md).

## Testing

- Unit tests use Vitest and Testing Library.
- End-to-end tests use Playwright against the real router with mocked API routes; no live backend is
  required for the E2E suite.
- The suite runs against a production build, so a local run matches CI.
- The E2E suite runs on Chromium only. Install the browser with the command above before the first run.

## Related projects

- [ctt-server](https://github.com/AhogeK/ctt-server) — Spring Boot API, sync engine, and leaderboard
- [code-time-tracker](https://github.com/AhogeK/code-time-tracker) — JetBrains IDE plugin
- [code-time-tracker-vscode](https://github.com/AhogeK/code-time-tracker-vscode) — VS Code extension (MIT, pre-release)
- [ctt-web](https://github.com/AhogeK/ctt-web) — this dashboard

## Contributing

Issues and pull requests are welcome. Keep changes focused, explain the user-facing effect, and add
or update tests when behavior changes. For larger changes, open an issue first so the approach can
be discussed.

<div align="center">

<h2>💖 Support</h2>

<p><strong>Free and open source. No paid tiers.</strong></p>

<p>If ctt-web helps you see where your time goes, you can support its development:</p>

<p>
<a href="https://ko-fi.com/ahogek"><img src="https://img.shields.io/badge/Ko--fi-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white" alt="Ko-fi"></a>
&nbsp;
<a href="https://afdian.com/a/AhogeK"><img src="https://img.shields.io/badge/Afdian-946ce6?style=flat-square&logo=github-sponsors&logoColor=white" alt="Afdian"></a>
&nbsp;
<a href="https://solscan.io/account/55XnqvGKwH6LamJB7tSwUbrmJikEU2zwP3k1FjsdyEys"><img src="https://img.shields.io/badge/Solana-14F195?style=flat-square&logo=solana&logoColor=white" alt="Solana"></a>
</p>

<p><sub>Donations are optional and carry no rewards or privileges.</sub></p>

<p>Made with ❤️ for developers who care where their time goes.</p>

</div>

<div align="center">

<h2>License</h2>

<p><a href="LICENSE">MIT</a></p>

</div>
