# Tech Context: ctt-web

## Core Stack

| Layer         | Technology                             | Version      |
| ------------- | -------------------------------------- | ------------ |
| Build         | Vite+ (unified toolchain via `vp` CLI) | latest       |
| Framework     | Vue 3 + TypeScript Strict              | 3.5.48       |
| TypeScript    | TypeScript 6.0.3                       | 6.0.3 (exact)|
| Routing       | Vue Router                             | 5.7.6 (exact)|
| Server State  | TanStack Query                         | ^5           |
| Global State  | Pinia                                  | ^3           |
| UI            | Radix Vue (reka-ui) + shadcn-vue       | latest       |
| Styles        | Tailwind CSS + @tailwindcss/vite       | ^4           |
| Charts        | Apache ECharts + vue-echarts           | ^6 / ^8      |
| HTTP          | ofetch                                 | ^1           |
| Validation    | Vee-Validate + Zod                     | ^4 / ^4.3.6  |
| Icons         | @iconify/vue (migrated from lucide-vue-next v0.10.5) | ^5 |
| i18n          | Vue I18n                               | 11.5.2       |
| Captcha       | @hcaptcha/vue3-hcaptcha (`hl` follows UI) | ^1        |
| QR codes      | qrcode.vue (canvas, white plate, 4-module quiet zone); jsqr decodes it in E2E | ^3.11 / ^1.4 |
| Package Mgr   | pnpm (standalone `~/Library/pnpm`)     | 12.31.0      |
| Design System | DESIGN.md                              | Linear-style |

## Dev Toolchain (Vite+ Unified)

- `vp` CLI (dev/build/test/lint/fmt), Playwright (E2E), vue-tsc (type check), simple-git-hooks + lint-staged
  (pre-commit)

**Package commands go through `vp`, not `pnpm`** — Vite+ wraps package management too:

| Task | Command |
| --- | --- |
| Add | `vp add <pkg>` |
| Remove | `vp remove <pkg>` |
| Install everything | `vp install` (or `vp i`) |
| Why is this dependency here | `vp why <pkg>` |
- **PR hygiene** — `node scripts/check-pr-hygiene.mjs --pr <N>` / `--sweep` (`--stale-days <n>`), enforced on
  master stage-delivery PRs by `.github/workflows/pr-hygiene.yml`; four body sections + fixed roles + assignee.
- **The Lighthouse gate runs LHCI's pinned lighthouse, not the direct dependency.** `@lhci/cli@0.18.0`
  pins `lighthouse: 13.9.0` and resolves it from its own pnpm-isolated tree, so `pnpm test:lighthouse`
  now runs **13.9.0** (PR #162 merged 2026-12-19T22:04:47Z, `e322c60`; CI LHR: TBT max 79ms, LCP 1.48s,
  CLS 0.006, a11y 92). The direct `lighthouse` devDependency (`^13.8.0`) resolves to 13.9.1 since #173
  (lockfile-only, 2026-12-20) and is still not what the gate runs.
- **`pnpm check:i18n`** — scans app source for Chinese literals, compares the en/zh catalogue key sets and
  rejects hard-coded `en-US` date formatting (`scripts/check-i18n.mjs`); run it after every migration batch.
> **Resolved 2026-09/10 lockfile drift and pnpm-version wording** moved →
> [`../../archives/2026-12-18-techContext-trim-3.md`](../../archives/2026-12-18-techContext-trim-3.md) ✓

- **`pnpm-workspace.yaml` is the settings file** — not `.npmrc`; `allowBuilds` holds build-script decisions
  (`msw`, `simple-git-hooks`, `vue-demi`). `verifyDepsBeforeRun: warn` stops implicit installs (the only path that
  could write a non-boolean placeholder) while reporting drift; `error` fails every script after a lone version
  bump, so it cannot survive a release step. Runtime state: `node_modules/.modules.yaml`.
  **Verified 2026-09-20**: any `package.json` change flips the workspace-state hash, so the next `pnpm run`/`exec`
  prints `Your node_modules are out of sync with your lockfile…` — drift reporting, not a broken install;
  `vp install` re-records state (`Lockfile is up to date · Already up to date`) and leaves the tree clean.
- Snapshot (2026-12-22/27, PR #101–#103/#117/#156–#170/#181–#182): vue 3.5.48, vue-router **5.7.6 exact** (5.5.0+ reload
  restores scroll; landing reveal e2e uses `loadFreshPage`), vue-i18n 11.5.2, vue-echarts 8.4.0,
  vue-sonner 2.1.0, vite-plus 1.11.1 (core 8.4.4001, vitest 5.1.2), @lucide/vue **1.94.0**, jest-dom 8.0.0,
  jsdom 31.3.0, typescript 6.0.3 exact, vue-tsc 3.4.4 (@volar/* 2.4.34),
  @tanstack/vue-query 5.108.9 (package range ^5.108.7; query-core same), eslint-plugin-oxlint ~1.98.0,
  playwright 1.66.1 (Chromium rev 1260; eslint-plugin-playwright 2.12.3), pnpm 12.31.0 (#192),
  `@lhci/cli` 0.18.0 (gate lighthouse 13.9.0), `@sentry/vue` + `@sentry/vite-plugin` 11.28.0,
  `minimumReleaseAge` 24h (Renovate #114 `1 day`+`strict`, #116 exact allow-list for #101–#103).
  **shipped in 0.80.12**: #169 vue-query 5.108.9 (`745fd0c`) and #170 vite-plus 1.11.1 (`4a4ccd9`)
  merged develop after 0.80.11, then reached master via stage-delivery PR #172 (`9fff170`).
  **pnpm pending approval (2026-12-19)**: `vue-router` 5.7.6's tarball ships `skills/`, so pnpm 12.11+
  lists it with `qrcode.vue` under "Packages awaiting approval" — exit 0, lockfile unchanged, no CI
  impact; keep it, do **not** run `pnpm approve` (edits tracked `pnpm-workspace.yaml` + symlinks).
  Notes that survive every `vp update -L` (numbers move with the toolchain, the rules do not):
  - Vite-plus prerelease jump and `@vueuse` `useNow` option removal → `archives/2026-12-19-techContext-trim.md`.
  - **typescript 6.0.3 exact** — `-L` installs 7.x every run (re-confirmed 2026-09-25/10-09/10-18/10-27
    ⇒ re-pin `pnpm add -D typescript@6.0.3 --save-exact`). Empirically re-tested in an isolated
    worktree off `origin/develop` on **2026-12-16** with **typescript 7.0.2** and **vue-tsc 3.4.2**
    (then current latest; vue-tsc declares only `typescript >=5.0.0`, which is misleading):
    - `pnpm peers check`: `@volar/typescript@2.4.33` and `@volar/language-service@2.4.33` want
      `typescript <7` (unmet peer).
    - `pnpm type-check` (`vue-tsc --build`) and `pnpm build` hard-fail:
      `ERR_PACKAGE_PATH_NOT_EXPORTED: Package subpath './lib/tsc' is not defined by "exports" in
      .../typescript/package.json` at `vue-tsc/index.js` `resolveTscPath` (line 100); TS 7's
      `exports` only exposes `.`, `./package.json` and `./unstable/*`.
    - Re-evaluation trigger: wait for TS7-compatible `vue-tsc` / `@volar/typescript` releases,
      verified with `pnpm view @volar/typescript@latest peerDependencies` no longer capping `<7`
      (and vue-tsc resolving tsc), then re-run the full gate. Keep 6.0.3 until then.
    - 2026-12-18 复核：PR #159 合入 `vue-tsc` 3.4.3 / `@volar/*` 2.4.34，但 `@volar/typescript` 与
      `@volar/language-service` 的 peer 仍是 `typescript: <7` ⇒ **TS7 前置未满足**，TS 保持精确 6.0.3。
  - **vitest + @vitest/coverage-v8 follow vite-plus's hard pin** — the number changes with the
    toolchain, the rule does not: **5.0.5 is the matching pairing** (`-L` alone gets it right).
    Re-check this pin from `node_modules/vite-plus/package.json` after every toolchain bump;
    `peers check` catches a mismatch. Version history → `archives/2026-12-18-techContext-trim-2.md`.
  - **a `peers check` warning can be upstream declaration lag, not a real conflict** — when the only
    consumer is dev tooling and the full gate suite is green at the "unmet" version, add a **bounded**
    `pnpm-workspace.yaml` `peerDependencyRules.allowedVersions` entry; never rewrite an existing rule to
    dodge a new one. Precedents (zod, `@opentelemetry/api`) → `archives/2026-12-18-techContext-trim-2.md`.
  - **Four Renovate bumps merged 2026-12-18** — #156 `@lucide/vue` 1.94.0 (icon surface unchanged),
    #157 `lighthouse` 13.9.0 (gate now 13.9.0 via #162), #158 `@tanstack/vue-query` 5.108.8, #159
    `vue-tsc` 3.4.3 (`@volar/*` 2.4.34, TS7 peer still unmet); #163 pnpm 12.30.1, #164 `@sentry/*` 11.28.0.
  - **Deploy SSH egress pin (2026-12-18 incident)** — the build host's SSH egress IP to `dogyun-hk` changed
    `183.152.142.171` → `115.209.175.7`, so the first 0.80.10 publish failed until `from=` in
    `authorized_keys` was updated (key unchanged, backup `authorized_keys.bak-1797615632`; §3.8).
    On 2026-12-22 the egress IP changed again (`115.209.175.7` → `183.152.139.229`); `from=` was
    widened to the two observed `/16` pools `183.152.0.0/16,115.209.0.0/16` (§3.8).
    **Known fragility:** a third pool still rejects; no fixed IP/CIDR beyond those /16s or bastion yet.
  - Playwright bumps need `pnpm exec playwright install chromium`; 1.66.1 bumps Chromium rev 1259→1260
    (reinstall needed), full e2e 224 passed.

- **The lint gate is oxlint-first** (`vite.config.ts` → `lint`; `pnpm lint` runs `--fix` and must end with **zero
  output** — a warning is fixed or suppressed with a stated reason). The IDE's SonarLint half that is closed source
  (SonarTypeScript, `typescript:S…`) cannot be gated: oxlint's equivalent is enabled where one exists
  (`unicorn/prefer-default-parameters` ← `S7760`); there is no hosted analysis service (SonarCloud was
  removed on 2026-12-16), so local gates are the verification.
  See AGENTS.md §4.1.
- **Format/lint and commit hooks have one source of truth（2026-12-18）**: `vite.config.ts` imports
  `AGENT_ONLY_PATHS` from `scripts/check-master-clean.mjs` into both `fmt.ignorePatterns` and
  `lint.ignorePatterns`, so the published-branch guard and tool exclusions cannot diverge. PR #160
  (`49473f6`) reformatted 11 product files (pure formatting) and CI now runs `pnpm exec vp fmt --check .`
  (611 files); `vp check` first exited 0 (611 formatted, 585 linted — lint coverage 584→585, not weakened).
  PR #161 (`5acf3fd`) removed the dead `staged` block; only `simple-git-hooks` (`prepare`) →
  `pnpm lint-staged` remains. `lint-staged` still gates `src/**` (no-explicit-any probe stayed red)
  and lets agent-only commits pass; this clone has `core.hooksPath` unset, `.vite-hooks/` removed and
  `vp.hooks.disabled=true` in `.git/config`; `vp staged` now exits 1 with no config.
- **The E2E suite runs against the production build, locally and in CI** (2026-10-27 · v0.68.1).
  The dev server translates modules on demand, so a local run queued every spec behind the same
  bottleneck: a full run took **153s** and the heavy heatmap spec timed out under that load
  (165/166). Against a preview of the production build the same suite takes **52s** and passes
  outright, and the developer's own dev server stays free.
  **The build lives in the `test:e2e` script, not in the Playwright `webServer` command** — a reused
  server skips the command, so a build inside it would leave the suite testing a stale bundle
  without saying so.

- **Renovate — `.github/renovate.json`** — `config:recommended`, `baseBranchPatterns: [develop]`, 3 concurrent
  PRs, assignees `[AhogeK]`, descriptive `prTitle`, `commitMessageLowerCase: "never"` (commits stay
  `chore(deps)`), `minimumReleaseAge: "1 day"`, `internalChecksFilter: "strict"`. TS updates disabled; vite-plus
  cluster, tailwind pair and Actions majors grouped; zod PRs carry `allowedVersions.zod` reminder; 17
  `ignorePaths`. `minimumReleaseAgeExclude` exact `package@version` only (Renovate disabled for the file).
  Renovate reads only the default branch's config ⇒ sync to `master` first (owner App install).

## API Authentication

- Web users: JWT Bearer from `/api/v1/auth/login`; GitHub OAuth via ctt-server flow
- API keys (settings): `GET /api/v1/auth/api-keys` list, `POST /` create (rate 10/hr, limit 20 active), `GET /{id}`
  detail, `DELETE /{id}` revoke, `DELETE /{id}/delete` permanent (REVOKED/EXPIRED only). Errors: `AUTH_014` (limit),
  `AUTH_010` (BOLA), `AUTH_023` (active-key delete guard), `RATE_LIMIT_001`. Raw key shown once at creation
- Token persistence: localStorage `ctt_` prefix keys (`ctt_access_token`, `ctt_refresh_token`, `ctt_user_id`)

## API Layer Architecture

- ofetch instance in `lib/api/instance.ts`; Authorization Bearer injected on request; global `onResponseError`
  handles 401/403/500
- 401: CustomEvent `api:unauthorized` → `main.ts` auth cleanup + redirect (BOLA AUTH_010 excluded from logout)
- CSRF (v0.10.2): `XSRF-TOKEN` cookie read on each request → `X-XSRF-TOKEN` header on POST/PUT/PATCH/DELETE
  (GET/HEAD/OPTIONS + login/register excluded); 403 CSRF → toast "Security token expired. Refreshing…" + reload
- Zod runtime validation: `lib/schemas/` factories (RestApiResponse etc.); `.parse()` before returning to
  components; types derived from schemas

### TanStack Query

- `lib/query.ts`: staleTime 30s, gcTime 5min, refetchOnWindowFocus false, retry 1 (fail-fast)
- Query keys via constants (e.g. `API_KEYS_QUERY_KEY`); mutations invalidate on success; register in main.ts after
  Pinia/Router

### Pinia

- `auth.ts` (JWT tokens, userId, expiry, hasPassword) + `theme.ts` (dark/light/auto via `useStorage` + `useDark`)
- Cross-tab sync via storage events; derived computed (isAuthenticated)

OAuth provider enumeration and login/bind flow history: `memory-bank/archives/2026-12-18-techContext-trim.md`.

### Email Change API (v0.31.2) — `lib/api/email.ts`

| Method   | Path                                        | Description                       |
| -------- | ------------------------------------------- | --------------------------------- |
| `GET`    | `/api/v1/users/me/email/status`             | Current email + verification state |
| `POST`   | `/api/v1/users/me/email/change-request`     | Initiate change (newEmail+password)|
| `POST`   | `/api/v1/users/me/email/change-confirm`     | Confirm with token                 |
| `DELETE` | `/api/v1/users/me/email/change-request`     | Cancel pending change              |
| `POST`   | `/api/v1/users/me/email/resend-verification`| Resend verification               |

Errors: `USER_009` (same email), `USER_010` (in use), `USER_011` (no pending), `USER_013` (token), `USER_014`
(password). Password re-verified on every request; token single-use/time-limited; atomic (old email active until
confirm)

### Set Password API (v0.10.0) — `lib/api/user.ts`

- `POST /api/v1/users/me/password/set` `{ newPassword }` → EmptyResponse; errors `USER_015` (already set),
  `COMMON_003` (format 8-64 printable ASCII); OAuth users only; `hasPassword` from `GET /users/me` drives
  Set/Change label

### Sidebar UI (v0.8.42)

- AppSidebar header shows full "Code Time Tracker"; footer "© 2026 AhogeK"; logout moved to AppHeader avatar
  dropdown; mobile sheet auto-closes on nav, no header chrome on mobile (v0.16.5)

## Key Architectural Decisions

- Server state → TanStack Query only, never Pinia; URL state → router SearchParams; global state (auth/theme) → Pinia
- All API types = Zod schemas in `lib/schemas/`, aligned with ctt-server DTOs; `lib/api/` is the single HTTP boundary
- UI primitives from reka-ui wrappers in `src/components/ui/`; visual spec from root `DESIGN.md` (Linear-style,
  light/dark dual mode) — no colors/shadows/spacing outside it
