# release — references

## Hosts

- **Access host** — `dogyun-hk` (VM81171). Serves the real traffic; runs nginx and holds the tree.
  The only host where the static SPA config matters.
- **Home edge** — `local-home-ubuntu`. Caddy in front of the home network; only reverse-proxies
  `/ctt-server/*`. It does not serve the SPA and must not get a static `root`.
- **Origin** — `https://ctt.ahogek.com` (DNS resolves to the access host).

## Paths (build host)

- Staging root — `/srv/ctt-web/` (`releases/<name>/` + a local `current`). The stray
  `/srv/ctt-web-staging` in older notes and in `docs/release.md` before 2026-12-14 never existed.
- No standing checkout: automated releases clone the tag inside the helper container (temporary
  clone removed on exit); manual emergency releases use a throwaway clone on the build host.
- The helper connects explicitly to `ctt-deploy@206.237.13.41` with the dedicated key at
  `/run/deploy`; no `dogyun-hk` alias is required. Manual emergency transport uses one `tar` stream
  over two `ssh` connections; `rsync` between the two release hosts does not work.

## Paths (access host)

- Release tree — `/var/www/ctt.ahogek.com/`
- Served root — `/var/www/ctt.ahogek.com/current` → `releases/<version>-<short-sha>`
- nginx vhost — `/etc/nginx/conf.d/ctt-server.conf`
- Release backup — `/etc/nginx/conf.d/ctt-server.conf.bak-1797175775`
- Deployment lock — `<root>/.release.lock` (see `docs/release.md`)

## What production serves now

- `GET https://ctt.ahogek.com/release.json` — `0.80.23-af6ac3377aeb` (master `af6ac337`,
  stage-delivery PR #213 `release/stage-delivery-0823` delivering #209 `reka-ui` 2.13.0→2.13.2, #210
  `@lucide/vue` 1.97.0→1.98.0, #212 / issue #211 dashboard preset inference fix and the 0.80.22
  publish record; plus develop version bump `387eaa3f` and docs(security) `6ffee564`), commit
  `af6ac3377aeb11754ec51455b42addf65e547414`, entry `/assets/index-BfmYEMox.js`, `indexSha256
  817dcc59a2d5f8bce515602b9dc7745a8ca5d45581ae4319692e5dc5b03b8957`; createdAt
  2027-01-01T14:10:18.367Z; re-read 2027-01-01T14:13Z. Annotated tag `v0.80.23` (tag object
  `673a2d0f`) → `af6ac337`; GitHub Release `v0.80.23` (not draft, not prerelease, published
  2027-01-01T14:10:46Z); PR #213 CI 53146064052 SUCCESS, PR hygiene 53146063940/53147789980 SUCCESS,
  master push CI 53147967547 SUCCESS (11m44s), tag publish run 53149328190 SUCCESS (Jenkins build #26);
  production `/` sha equals `indexSha256`, entry 200, six security headers present (§Publish log).
- **Prior 0.80.22 (current rollback target)** — `0.80.22-9ec52ce37e4e` (master `9ec52ce3`, PR #208
  delivering #205 `vue-i18n` 11.7.3, #207 `@lucide/vue` 1.97.0, #206 `@sentry/vue`+`@sentry/vite-plugin`
  11.30.0 and the 0.80.21 publish record `9d85ec61`), commit
  `9ec52ce37e4e5633d708cd8eeacc9e2a2786fe73`, entry `/assets/index-DfpxYHHP.js`, `indexSha256
  3ba7175f6eca60ad6dfaea6bb64e452b1c04be30a08c3498007f694fa7524275`; createdAt
  2026-12-31T14:18:59.793Z; annotated tag `v0.80.22` (`e2877821`); GitHub Release `v0.80.22`
  (2026-12-31T14:19:32Z); CI 52975309428, master CI 52978178200, publish run 52980064159; intact on
  both hosts.
- **Prior 0.80.21** — `0.80.21-c01cff094114` (master `c01cff0`, PR #204
  delivering #202 `vue-i18n` 11.7.2 and #203 `@tanstack/vue-query` 5.109.0), commit
  `c01cff09411490008aad33ff74eb077393185c32`, entry `/assets/index-ytIo-epy.js`, `indexSha256
  f25e2751d811ff661db2253cc29e846a7de56dd48f9c624f7c74815603d84d30`; createdAt
  2026-12-29T12:07:58.756Z; annotated tag `v0.80.21` (`17d3f68e`); GitHub Release `v0.80.21`
  (2026-12-29T12:08:44Z); CI 52513830060, publish run 52516759668 (Jenkins build #24);
  intact on both hosts.
- **Prior 0.80.20** — `0.80.20-a1aad4b3c524` (master `a1aad4b`, PR #201 delivering #199
  `@tanstack/vue-query` 5.108.11 plus the 0.80.19 publish record `4faecd2`), commit
  `a1aad4b3c524a40e05b7f773fc2e85a992f27605`, entry `/assets/index-CL1AzTo_.js`, `indexSha256
  b9cc0585cde59ea3cf625f1448853f8a072e71a89743689208d642dba27e58f9`; createdAt
  2026-12-28T12:31:45.676Z; annotated tag `v0.80.20` (tag object `934ea71c`) → `a1aad4b`;
  GitHub Release `v0.80.20` (2026-12-28T12:32:17Z); CI 52292753211, publish run 52294941063
  (Jenkins build #23); intact rollback predecessor on both hosts.
- **Prior 0.80.19** — `0.80.19-539da5728111` (master `539da57`, PR #200 delivering #198 `vue-i18n`
  11.7.0), commit `539da572811136ade30a157bbb35fbfbc6d8ac86`, entry `/assets/index-DMbh7yGg.js`,
  `indexSha256 79b99739…4cff`; 2026-12-28T11:53:02Z; annotated tag `v0.80.19` (tag object `4e5677a7`)
  → `539da57`; GitHub Release `v0.80.19` (Latest, 11:53:40Z); master push CI run 52286806546
  SUCCESS, tag publish run 52288967572 SUCCESS (Jenkins build #22); intact rollback predecessor on
  both hosts.
- **Prior 0.80.13–0.80.18** — each release's master commit, entry, `indexSha256`, createdAt, CI run,
  publish run and GitHub Release are recorded in §Publish log below (and in `archives/`).
- **#162 merged** 2026-12-19T22:04:47Z (`e322c60`): gate runs lighthouse 13.9.0 (CI LHR: TBT max
  79ms, LCP 1.48s, CLS 0.006, a11y 92). **#166/#167 merged** 22:25Z: Playwright 1.66.1 (Chromium rev
  1259→1260, full e2e 224 passed), vue 3.5.48/vue-router 5.7.6 (landing e2e 40 passed). **#169/#170**
  merged develop 22:49Z: vue-query 5.108.9 (`745fd0c`), vite-plus 1.11.1/core 8.4.4001 (`4a4ccd9`);
  reached master via PR #172 (`9fff170`) and shipped in `0.80.12-9fff17017e7f`.
- **pnpm pending-approval prompt:** vue-router 5.7.6 ships `skills/`, so pnpm 12.11+ lists it with
  `qrcode.vue`; harmless (exit 0, lockfile unchanged) — keep, do not `pnpm approve` (edits tracked file + symlinks).
- Twenty-nine directories are real: `releases/0.80.23-af6ac3377aeb` (served),
  `0.80.22-9ec52ce37e4e` (rollback predecessor), `0.80.21-c01cff094114`, `0.80.20-a1aad4b3c524`,
  `0.80.19-539da5728111`,
  `0.80.18-d18f9809307b`, `0.80.17-29344fbe1bf1`,
  `0.80.16-ad7bd801ec86`, `0.80.15-daade341c471`, `0.80.14-bbf14d403a7c`,
  `0.80.13-a83e863def9e`, `0.80.12-9fff17017e7f`, `0.80.11-8bc6da566c7b`, `0.80.10-c433f0b9d4a1`,
  `0.80.9-197cb0430310`, `0.80.7-1c20684eb8f5`, `0.80.5-1de137848f84`, `0.80.4-6c9f1ccab679`,
  `0.80.3-1bc191a2a982`, `0.80.1-4cc1008d71f8`, `0.80.1-881ab6ce9afa`, `0.80.0-51fa4cfeece9`,
  `0.80.0-c2e1c7a7308b`, `0.80.0-f8c72b5f9eb8`, `0.79.3-4e2de7d00564`, `0.79.2`,
  `0.79.1-27bab0f216ea`, `0.79.0-b44a0cba1bdd` and `0.78.3-725cb9696062` (rollback targets, newest
  first); `0.80.6` and `0.80.8` were never deployed.
  The staging root `/srv/ctt-web` retains the five newest (`--keep 5`); the access host keeps every
  transported one.
- Since `0.80.0` the origin also serves `/sw.js` (Workbox worker, `Cache-Control: no-cache`) and
  `/manifest.webmanifest` (`application/manifest+json`); a live check is `curl -sI` on both.
- The same six-header set is repeated in each of the six locations that serve a response — `/`,
  `/assets/*`, the SPA fallback, the error pages. Values and the rule: `docs/security.md` §2–§3.
- `open_file_cache` unset (nginx default `off`) — a symlink flip is served on the next request, no reload.

## Publish log

- **0.79.x–0.80.5 publishes** (0.79.0 → 0.80.5) — original entries →
  `archives/2026-12-22-release-references-trim.md`.
- **`0.80.7`–`0.80.11` publishes** (`0.80.7-1c20684eb8f5`, `0.80.9-197cb0430310`,
  `0.80.10-c433f0b9d4a1`, `0.80.11-8bc6da566c7b`) — original entries →
  `archives/2026-12-27-release-references-trim.md`.
- **`0.80.12`–`0.80.17` publishes** (`0.80.12-9fff17017e7f`, `0.80.13-a83e863def9e`,
  `0.80.14-bbf14d403a7c`, `0.80.15-daade341c471`, `0.80.16-ad7bd801ec86`, `0.80.17-29344fbe1bf1`) —
  original entries → `archives/2026-12-28-release-references-trim.md`.
- **`0.80.18`–`0.80.19` publishes** — original entries → `archives/2026-12-31-release-references-trim.md`.
- **`0.80.20`–`0.80.21` publishes** — original entries → `archives/2027-01-01-release-references-trim.md`.
- **`0.80.22-9ec52ce37e4e`** (2026-12-31T14:18:59.793Z) — stage-delivery PR #208 (`9ec52ce3`,
  master commit `0fd7c41f`) delivering #205 `vue-i18n` 11.7.3, #207 `@lucide/vue` 1.97.0, #206
  `@sentry/vue`+`@sentry/vite-plugin` 11.30.0 and the 0.80.21 publish record (`9d85ec61`);
  version 0.80.22; entry `/assets/index-DfpxYHHP.js`, `indexSha256
  3ba7175f6eca60ad6dfaea6bb64e452b1c04be30a08c3498007f694fa7524275`. Twenty-eight releases on
  disk; rollback predecessor `0.80.21-c01cff094114` (intact on both hosts); production `/` sha
  equals `indexSha256`, entry 200, six security headers present; automatic pipeline: annotated tag
  `v0.80.22` (tag object `e2877821`) → `9ec52ce3`, PR #208 CI 52975309428 SUCCESS, master push CI
  52978178200 SUCCESS (14:03:44Z→14:16:11Z), tag publish run 52980064159 SUCCESS
  (14:16:28Z→14:19:34Z), Release `v0.80.22` (not draft/prerelease, 2026-12-31T14:19:32Z).
- **`0.80.23-af6ac3377aeb`** (2027-01-01T14:10:18.367Z) — stage-delivery PR #213 (`af6ac337`)
  delivering #209 `reka-ui` 2.13.0→2.13.2, #210 `@lucide/vue` 1.97.0→1.98.0, #212 / issue #211
  dashboard preset inference fix (widest-first `all > year > 90d > month`) and the 0.80.22 publish
  record; version 0.80.23 (`387eaa3f`), docs(security) `6ffee564`; entry `/assets/index-BfmYEMox.js`,
  `indexSha256 817dcc59a2d5f8bce515602b9dc7745a8ca5d45581ae4319692e5dc5b03b8957`. Twenty-nine releases
  on disk; rollback predecessor `0.80.22-9ec52ce37e4e` (intact on both hosts); production `/` sha
  equals `indexSha256`, entry 200, six security headers present; annotated tag `v0.80.23` (tag object
  `673a2d0f`) → `af6ac337`, PR #213 CI 53146064052 SUCCESS, PR hygiene 53146063940/53147789980
  SUCCESS, master push CI 53147967547 SUCCESS (11m44s), tag publish run 53149328190 SUCCESS
  (Jenkins build #26), Release `v0.80.23` (not draft/prerelease, 2027-01-01T14:10:46Z).

- **Tagged but never deployed** — `v0.80.6` (`3efa456`) and `v0.80.8` (`c21e78b`) remain
  immutable tags with no release directory or GitHub Release.
- **First tagged release** — annotated tag `v0.80.3` on `1bc191a` (the deployed
  `0.80.3-1bc191a2a982` commit) and GitHub Release titled `v0.80.3`; tagging and release-branch rules
  added to `docs/release.md` §2 item 7 and §3.7 on 2026-12-17.

## Drill log (P7.7 · 2026-12-13)

- Four `current` flips between **15:52Z and 15:53Z**; each verified with `/release.json` + entry `200`.
- **15:54Z** — one transient `TLS unexpected eof` on a client handshake; the immediate retries were clean.
- Rollback ran no `nginx -s reload`: the symlink flip alone changed what was served.
- **First real rollback target** — publishing `0.79.0` left two directories instead of one, so a
  rollback now names a directory that exists. `--keep` still means "this many newest", not "this
  many plus the one you rolled back to".

## Links (evidence)

- Release procedure and rollback commands — `docs/release.md`
- GitHub Releases and tags model —
  <https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases>
- Git Flow release-branch role — <https://nvie.com/posts/a-successful-git-branching-model/>
- Header values and the inheritance rule — `docs/security.md` §2–§3
- Operations, health checks and failure triage — `docs/operations.md`
- Release tooling — `scripts/release.sh`, `scripts/rollback.sh`
- Ownership — issue #7 · tooling PR — #28 · header evidence gap (pre-cutover) — issue #33
- Live header capture — `curl -sI https://ctt.ahogek.com/`, 2026-12-15 (CSP includes the Sentry ingest origin);
  the 0.80.0 health audit checked `/`, `/assets/*`, 404, SPA fallback, `/sw.js` and `/manifest.webmanifest`
- Doc sync — PR #73 (`eb0e837`), 2026-12-15: README, docs and plan aligned to `0.80.0-f8c72b5f9eb8`;
  memory sync #74 (`5f1455a`); live release since moved to `0.80.0-c2e1c7a7308b`, then
  `0.80.0-51fa4cfeece9`, then `0.80.1-881ab6ce9afa`, then `0.80.1-4cc1008d71f8`, then
  `0.80.3-1bc191a2a982`, then `0.80.4-6c9f1ccab679`, then `0.80.5-1de137848f84`, then
  `0.80.7-1c20684eb8f5`, then `0.80.9-197cb0430310`, then `0.80.10-c433f0b9d4a1`, then
  `0.80.11-8bc6da566c7b`, then `0.80.12-9fff17017e7f`, then `0.80.13-a83e863def9e`, then
  `0.80.14-bbf14d403a7c`, then `0.80.15-daade341c471`, then `0.80.16-ad7bd801ec86`, then
  `0.80.17-29344fbe1bf1`, then `0.80.18-d18f9809307b`, then `0.80.19-539da5728111`, then
  `0.80.20-a1aad4b3c524`, then `0.80.21-c01cff094114`, then `0.80.22-9ec52ce37e4e`, then
  `0.80.23-af6ac3377aeb`
  (docs `99ac462` records 0.80.5; `0fd29a2` records 0.80.4; `5dd8956` records 0.80.3;
  `bb77de6` records 0.80.1; `b8a26fe` aligns process docs with stage-delivery PRs;
  `4faecd2` added 0.80.19 via PR #201; `f907877` added 0.80.20 via PR #204;
  `9d85ec61` added 0.80.21 via PR #208; `08062b4` added the egress-IP recovery runbook §3.8;
  current docs record 0.80.22 and 0.80.23 via separate develop commits)

## Error reporting (Sentry)

- Project — org `ahogek`, slug `javascript-vue` (verified 2026-12-27 at
  <https://ahogek.sentry.io/settings/projects/>); ingest origin —
  `https://o4512601085640704.ingest.us.sentry.io`
- Build switch — repo variable `VITE_SENTRY_DSN`; upload credentials — secrets `SENTRY_AUTH_TOKEN`,
  `SENTRY_ORG`, `SENTRY_PROJECT` (job `org:ci`, `.github/workflows/ci.yml:38,97-99`).
- Upload gate — `vite.config.ts:37-51,274-283` constructs `sentryVitePlugin` only on a master `push`
  with all three present; otherwise CI logs `[observability] Sentry source map upload is skipped
  (...)` and builds with `sourcemap: false` — silent skip, no upload failure, no red CI.
- Release identity — `<version>+<shortsha>` (e.g. `0.79.3+4e2de7d`)
- Verified — 2026-12-15: production threw `ctt-sentry-verify-0.79.3`, recorded as `JAVASCRIPT-VUE-2`, issue #8 closed
- **Gap found 2026-12-27T14:39Z (P7.6):** the repo had only `SENTRY_AUTH_TOKEN` and variable
  `VITE_SENTRY_DSN`; `SENTRY_ORG` / `SENTRY_PROJECT` were **never set**, so every master push
  silently skipped source map upload. Sentry Organization Tokens showed `ctt-web source maps`
  "Created 13 days ago / Last access: never used". The DSN was valid, so error events arrived, but
  stack traces were minified with no source line mapping.
- **Fix verified on 0.80.18 master push (CI run 52125499753):** added GitHub secrets
  `SENTRY_ORG=ahogek`, `SENTRY_PROJECT=javascript-vue`. The Build step printed
  `SENTRY_UPLOAD_SOURCE_MAPS: true` and `[sentry-vite-plugin] Info: Successfully uploaded source
  maps to Sentry`, with no skip line in that step; PR runs and the Lint/Format/Unit steps still skip
  (expected — they do not load the upload secrets). P7.6 gap closed.
- **Trial status (2026-12-27):** Sentry showed "Trial Ends in 1 Day". The Business trial auto-switches
  to **Developer Plan** (free, 1 active user, 30-day event retention): no card, no charge, overage
  drops events. Do **not** click "Upgrade Now" / "Keep your Business Plan" or enter payment info
  (AGENTS.md §3.3.1).
