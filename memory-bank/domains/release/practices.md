# release — practices

## 1. Topology — who serves what

| Host | Role | Serves |
| --- | --- | --- |
| `dogyun-hk` (VM81171) | access host — nginx | the SPA release tree + `/ctt-server/*` |
| `local-home-ubuntu` | home edge — Caddy | `/ctt-server/*` only, reverse-proxied |

The frontend publishes; the backend no longer writes the SPA tree. The release tree lives **outside**
the checkout: `RELEASE_ROOT=/srv/ctt-web` on the build host for `release.sh`, and
`/var/www/ctt.ahogek.com` on the access host for nginx. The build host has no standing checkout and
no `ssh` route to the access host, so a publish clones `origin/master` at the target commit, builds
and stages there, then a workstation streams the directory with `tar` over two `ssh` connections.

## 2. nginx vhost

- File — `/etc/nginx/conf.d/ctt-server.conf`; `root` points at `/var/www/ctt.ahogek.com/current`.
- `open_file_cache` is unset in the vhost, so nginx's default `off` applies. With `on`, nginx can keep
  a cached open handle to the old release directory after the symlink moves; the default is what makes
  rollback a flip (P4) — do not add the directive.
- Six security headers across **six locations**: `/`, `/assets/`, the SPA fallback and the error
  pages. Read §3 before touching one.
- Since `0.80.0` two exact locations — `= /sw.js` and `= /manifest.webmanifest` — carry
  `Cache-Control: no-cache` **and the same six headers**. The host's shared `mime.types` has no
  `webmanifest` entry; the manifest's type is fixed inside its location with
  `default_type application/manifest+json`, so the shared map stays untouched (§8).
- Pre-cutover backup — `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775`.

## 3. `add_header` inheritance — the trap

Values and the inheritance rule are `docs/security.md` §2–§3; do not restate them here. What this
domain owns is where production applies them:

- Six locations serve a response — `/`, `/assets/`, the SPA fallback, the error pages — and each
  repeats the full set. A `location` that declares any `add_header` starts from an empty set, so the
  other five silently disappear on that route.
- Verify per route, not only `/`: document, `/assets/`, a deep SPA fallback, an error page.
- A header that shows on `/` and not on `/assets/` is this defect, not a browser cache.

## 4. Publishing a release

```bash
# on the build host, inside the throwaway clone
RELEASE_ROOT=/srv/ctt-web scripts/release.sh <commit-ish>
```

Gates (`install`, `build`, `check:bundle`), staging and the atomic rename are `docs/release.md`
§2–§3; do not re-derive them here. Verify the artifact before declaring it published:

```bash
cat /var/www/ctt.ahogek.com/current/release.json
entry=$(curl -s https://ctt.ahogek.com/release.json | jq -r .entry)
curl -sI "https://ctt.ahogek.com$entry"     # 200; the entry release.json names
```

## 5. Rollback

One symlink flip — no build, no gate, no `nginx -s reload` (P4). The access host has no checkout, so
the production rollback is the explicit `ssh` rename in `docs/release.md` §4; `rollback.sh` only
works where a checkout and the root are colocated (the build host's staging root, not production):

```bash
RELEASE_ROOT=/srv/ctt-web scripts/rollback.sh --previous
```

Confirm `release.json` and the entry `200` afterwards. The P7.7 drill flipped `current` four times
this way inside two minutes.

## 6. Traps paid for

- **Stage-delivery PRs are not "sync" PRs.** Master PRs are titled as the stage deliverable (never
  "sync"), run full CI + PR hygiene, and are the only path for non-AI content; develop PRs are
  incremental with local gates. The first release published from such a PR is `0.80.1-4cc1008d71f8`
  (#117); docs `b8a26fe`/`bb77de6` align the process and live-release records.

- **Copying the vhost to the home edge** — Caddy there only proxies `/ctt-server/*`; a static `root`
  is dead configuration that never serves the SPA. The cutover looked broken for one recon round
  because the config was read on the wrong host (P2).
- **Editing one location** — the six headers live in six locations (§3); the missing route reports it.
- **Chasing a lone `TLS unexpected eof`** — one handshake failed at 15:54Z during the drill and the
  immediate retries were clean. A single handshake error on a busy cutover is noise until it repeats.
- **Assuming a staging root from the runbook** — the real one is `/srv/ctt-web`;
  `/srv/ctt-web-staging` never existed on the build host. `docs/release.md` now names the real path
  in every command, and the memory baseline records it once.
- **Assuming a build-host checkout and an `ssh` route** — neither exists. `rsync`/`ssh` from the
  build host to `dogyun-hk` cannot work; clone `origin/master` at the target commit (run
  `check-master-clean.mjs` before building) and stream the release directory with `tar` from a
  workstation that reaches both hosts.

## 7. Error reporting (Sentry)

- The SDK is opt-in: `VITE_SENTRY_DSN` is read at build time; with no DSN there is no SDK chunk and no
  request. Release identity is `<package version>+<short sha>`; source maps upload only on a `push` to
  master when `SENTRY_AUTH_TOKEN` is present, so PR builds skip.
- **The document CSP has two owners.** The ingest origin must be in `connect-src` in **both** the
  `index.html` meta tag and every one of the six vhost locations. Fixing only the header leaves the meta
  tag blocking the request: the SDK captures the error and the browser drops the envelope silently.
  Verify both surfaces — `curl -s https://ctt.ahogek.com/ | grep -o 'connect-src[^;]*'` and `curl -sI`.
- A live event proves the whole chain, not just the capture. Capture without delivery looks identical in
  the browser console (no error), which is why the synthetic-error acceptance includes the CSP check.
- **Billing:** Developer plan (free), no payment method on file; overage drops events instead of billing.
  An event cap is not a spend risk.
- **A local or preview build must not load the SDK.** Since `0.80.0` (`#60`) initialization is skipped on
  `localhost`, `127.0.0.1`, `::1` and `0.0.0.0`. A preview build carrying the production DSN had been
  writing into the production project (`JAVASCRIPT-VUE-1`, `release=0.79.3+4b6ddef`, `localhost:4173`):
  a test event reads exactly like a user's, so the guard belongs in code, not in a habit.

## 8. Service worker and the PWA release

The build ships `/sw.js`, which precaches its own release and answers navigations from a cached
`index.html`. No runtime cache; `/ctt-server/**`, `/api/**` and `/release.json` are denied, so a
signed-in response is never replayed from disk. The policy is `src/lib/pwa/pwa-policy.ts` (the build
and the tests read the same module); the operator-facing contract is `docs/operations.md` §2.4.

- **An installed browser serves its precache, not `current`.** Update is `prompt` plus an hourly
  check: a deploy changes nothing in that browser until the person accepts the reload.
- **A rollback does not reach an installed browser.** The older release has no `sw.js`, so nginx
  answers the worker's update request with `index.html` as `text/html`; the browser rejects it on the
  MIME type, no worker installs, and the old one keeps serving the newer release from its cache. Only
  browsers that never installed a worker follow the flip.
- **Two ways out.** Publish forward (workers pick it up through the normal prompt path), or publish a
  kill-switch build: `VITE_PWA_SELF_DESTROY=1` emits a ~608 B `sw.js` whose `activate` handler calls
  `registration.unregister()` and deletes every cache.
- **The kill switch must prefix `scripts/release.sh`**, or be exported before it — that script runs
  its own `pnpm build` gate, so prefixing `pnpm build-only` only writes a stub into a directory the
  script then overwrites and the published worker stays the Workbox one. The release therefore has to
  come from a commit `current` does **not** already serve (a re-publish of the served commit is
  refused as `release ... already exists`). Verify the staged release before transporting it:
  `wc -c sw.js` (~608) and `grep -c 'registration.unregister()' sw.js` (= 1); a multi-kilobyte file
  containing `precacheAndRoute` means the flag did not apply.
- **`VITE_DISABLE_PWA=1` is not this switch.** It only stops the new build from registering; an
  installed worker is never visited again and keeps its caches.
- **The two new locations repeat the six headers** (§2, §3). Verify `sw.js` and the manifest with
  `curl -sI`: `cache-control: no-cache` on both, `content-type: application/manifest+json` on the
  manifest, and the six headers present on both routes.

## 9. Release tags, GitHub Releases, and release branches

- **After §3.4 production verification passes**, tag the commit `release.json` names (`commit`, equal
  to the build summary's `sha`), not current `origin/master`:
  `git tag -a "v<version>" <commit> -m "Release <version>"`, push the tag, then create a GitHub
  Release titled `v<version>` with release notes (`gh release create "v<version>" --verify-tag ...`).
  A later CI or docs-only master commit is not the deployed build.
- **Immutable:** never move, delete or reuse a published tag or GitHub Release; a wrong tag is fixed
  by publishing a new version with its own tag. Tag, Release and `release.json`'s `commit` agree.
- **Branches:** `master` is the stable release branch. Do not create a long-lived
  `release/<major>.<minor>` branch for the single active line; create one only when maintaining an
  older line in parallel (hotfix/backport), and tag releases on that branch too. Rationale: GitHub
  Releases are built around an immutable Git tag (GitHub Docs, "About releases"); Git Flow release
  branches are short-lived stabilisation branches merged back, not permanent parallel branches.
- Commands and evidence field: `docs/release.md` §3.7 and §6.
