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

- `GET https://ctt.ahogek.com/release.json` — `0.80.18-d18f9809307b` (master `d18f980`,
  stage-delivery PR #197 delivering #191 `vue-i18n` 11.6.0 + `vue-router` 5.7.7, #192 `pnpm` 12.31.0,
  #193 `reka-ui` 2.13.0, #194 `@tanstack/vue-query` 5.108.10, #195 `vue-tsc` 3.4.5,
  #196 `reka-ui` 2.13.1, plus docs updates), commit
  `d18f9809307b5ce6fbd4e8c09c80a0964245ec49`, entry `/assets/index-B6rQjm9D.js`, `indexSha256
  1f681b91f8acca9f88e0f8c783c5ae43da878aed9b41c54f2fd327fc5c476cc7`; createdAt
  2026-12-27T15:13:34.758Z; re-read 2026-12-27T15:18:53Z. Annotated tag `v0.80.18` (tag object
  `d2eb8dc5`) → `d18f980`; GitHub Release `v0.80.18` (not draft, not prerelease, published
  2026-12-27T15:14:20Z); master push CI run 52125499753 SUCCESS (first verified Sentry source map
  upload), tag publish run 52127260119 SUCCESS (Jenkins #21); production verified. #193 review
  condition (green master full e2e + Lighthouse) met by CI 52123292111.
- **Prior 0.80.17** — `0.80.17-29344fbe1bf1` (master `29344fb`, PR #190 delivering #188
  `@lucide/vue` 1.96.0, #189 vite-plus 1.12.0 / oxfmt 0.84.0 formatting), entry
  `/assets/index-DheaAUsn.js`, `indexSha256 c84883e3…3a3e412`; 2026-12-25T05:09:35.162Z; Release
  `v0.80.17` (CI 51727797591, publish run 51729404520); intact rollback predecessor on both hosts.
- **Prior 0.80.16** — `0.80.16-ad7bd801ec86` (master `ad7bd80`, PR #187 delivering #184
  `vue-i18n` 11.5.3, #185 `@sentry/*` 11.29.0, #186 `@lucide/vue` 1.95.0), entry
  `/assets/index-BX3fnAnA.js`, `indexSha256 f08fdc90…8d06297`; 2026-12-23T11:32:54.585Z; Release
  `v0.80.16` (CI 51319164373, publish run 51321638418).
- **Prior 0.80.15** — `0.80.15-daade341c471` (master `daade34`, PR #183 delivering #181
  `lint-staged` 17.7.0→17.7.1 and #182 `vue-tsc` 3.4.3→3.4.4), entry `/assets/index-CInkCKlp.js`,
  `indexSha256 6f946d45…97d76d8b`; 2026-12-22T01:31:37.908Z; Release `v0.80.15` 01:32:06Z after
  the egress CIDR fix (CI 50940409525, publish run 50944514594).
- **Prior 0.80.14** — `0.80.14-bbf14d403a7c` (master `bbf14d4`, PR #179, terms 1.1.0 mirror),
  entry `/assets/index-Dy4gik2n.js`, `indexSha256 a411e49d…b054943d`; 2026-12-20T09:11:22.214Z;
  automatic pipeline success (CI 50601614111, publish run 50605857534), Release `v0.80.14` 09:11:55Z.
- **Prior 0.80.13** — `0.80.13-a83e863def9e` (master `a83e863`, PR #176), entry
  `/assets/index-xRH_budv.js`, `indexSha256 08dd9252…86d032`; 2026-12-20T08:01:46.641Z; automatic
  pipeline success (CI 50598183832, publish run 50599328713), Release `v0.80.13` 08:02:20Z.
- **#162 merged** 2026-12-19T22:04:47Z (`e322c60`): gate runs lighthouse 13.9.0 (CI LHR: TBT max
  79ms, LCP 1.48s, CLS 0.006, a11y 92). **#166/#167 merged** 22:25Z: Playwright 1.66.1 (Chromium rev
  1259→1260, full e2e 224 passed), vue 3.5.48/vue-router 5.7.6 (landing e2e 40 passed). **#169/#170**
  merged develop 22:49Z: vue-query 5.108.9 (`745fd0c`), vite-plus 1.11.1/core 8.4.4001 (`4a4ccd9`);
  reached master via PR #172 (`9fff170`) and shipped in `0.80.12-9fff17017e7f`.
- **pnpm pending-approval prompt:** vue-router 5.7.6 ships `skills/`, so pnpm 12.11+ lists it with
  `qrcode.vue`; harmless (exit 0, lockfile unchanged) — keep, do not `pnpm approve` (edits tracked file + symlinks).
- Twenty-four directories are real: `releases/0.80.18-d18f9809307b` (served),
  `0.80.17-29344fbe1bf1` (rollback predecessor), `0.80.16-ad7bd801ec86`, `0.80.15-daade341c471`, `0.80.14-bbf14d403a7c`,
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
- **`0.80.12-9fff17017e7f`** (2026-12-19T23:48:21.000Z) — stage-delivery PR #172 (`9fff170`,
  merged 2026-12-19T23:32:27Z) delivering #169 vue-query 5.108.9, #170 vite-plus 1.11.1 /
  vite-plus-core 8.4.4001 and docs updates; version 0.80.12; entry `/assets/index-DuHA4KIP.js`,
  `indexSha256 5bd6b2f3…5308c4`. Eighteen releases on disk; rollback predecessor
  `0.80.11-8bc6da566c7b`; production verification PASS. No manual intervention (egress IP unchanged,
  Jenkins container permissions/MTU clear); master push CI 50554221112 SUCCESS, tag publish run
  50555585606 SUCCESS, Jenkins build #14 SUCCESS. Annotated tag `v0.80.12` and GitHub Release
  `v0.80.12` (2026-12-19T23:49:05Z, not draft/prerelease).
- **`0.80.13-a83e863def9e`** (2026-12-20T08:01:46.641Z) — stage-delivery PR #176 (`a83e863`)
  delivering #173 `lighthouse` 13.9.1 (lockfile-only) and #175 VS Code extension copy (#174);
  entry `/assets/index-xRH_budv.js`, `indexSha256 08dd9252…86d032`. Nineteen releases on disk;
  rollback predecessor `0.80.12-9fff17017e7f`; production verification PASS; automatic pipeline:
  CI 50598183832 SUCCESS, tag publish run 50599328713 SUCCESS, Release `v0.80.13` 08:02:20Z.
- **`0.80.14-bbf14d403a7c`** (2026-12-20T09:11:22.214Z) — stage-delivery PR #179 (`bbf14d4`,
  merged 2026-12-20T08:24:44Z) delivering the terms 1.1.0 legal mirror from develop PR #178
  (`34983b8`, `ec4e4c8`); entry `/assets/index-Dy4gik2n.js`, `indexSha256 a411e49d…b054943d`.
  Twenty releases on disk; rollback predecessor `0.80.13-a83e863def9e`; production verification
  PASS; automatic pipeline: CI 50601614111 SUCCESS, tag publish run 50605857534 SUCCESS, Release
  `v0.80.14` 09:11:55Z. The backend had already flipped production `termsVersion` to 1.1.0, so the
  front-end terms mirror shipped with this release (issue #177 closable).
- **`0.80.15-daade341c471`** (2026-12-22T01:31:37.908Z) — stage-delivery PR #183 (`daade34`)
  delivering #181 `lint-staged` 17.7.0→17.7.1 and #182 `vue-tsc` 3.4.3→3.4.4 plus docs updates;
  entry `/assets/index-CInkCKlp.js`, `indexSha256 6f946d45…97d76d8b`. Twenty-one releases on disk;
  rollback predecessor `0.80.14-bbf14d403a7c`; production verification PASS; automatic pipeline after
  the second egress-IP change was fixed with CIDR `from=`: CI 50940409525 SUCCESS, tag publish run
  50944514594 SUCCESS, Release `v0.80.15` 2026-12-22T01:32:06Z (Latest).
- **`0.80.16-ad7bd801ec86`** (2026-12-23T11:32:54.585Z) — stage-delivery PR #187 (`ad7bd80`)
  delivering #184 `vue-i18n` 11.5.3, #185 `@sentry/*` 11.29.0, #186 `@lucide/vue` 1.95.0 plus docs;
  entry `/assets/index-BX3fnAnA.js`, `indexSha256 f08fdc90…8d06297`. Twenty-two releases on disk;
  rollback predecessor `0.80.15-daade341c471`; production verification PASS; automatic pipeline:
  CI 51319164373 SUCCESS, tag publish run 51321638418 SUCCESS, Release `v0.80.16` (Latest).
- **`0.80.17-29344fbe1bf1`** (2026-12-25T05:09:35.162Z) — stage-delivery PR #190 (`29344fb`)
  delivering #188 `@lucide/vue` 1.96.0 and #189 vite-plus 1.12.0 / oxfmt 0.84.0 formatting plus docs;
  entry `/assets/index-DheaAUsn.js`, `indexSha256 c84883e3…3a3e412`. Twenty-three releases on disk;
  rollback predecessor `0.80.16-ad7bd801ec86`; production verification PASS; automatic pipeline:
  CI 51727797591 SUCCESS, tag publish run 51729404520 SUCCESS, Release `v0.80.17` (Latest).
- **`0.80.18-d18f9809307b`** (2026-12-27T15:13:34.758Z) — stage-delivery PR #197 (`d18f980`)
  delivering #191 `vue-i18n` 11.6.0 + `vue-router` 5.7.7, #192 `pnpm` 12.31.0, #193 `reka-ui`
  2.13.0, #194 `@tanstack/vue-query` 5.108.10, #195 `vue-tsc` 3.4.5, #196 `reka-ui` 2.13.1 plus
  docs; entry `/assets/index-B6rQjm9D.js`, `indexSha256 1f681b91…76cc7`. Twenty-four releases on
  disk; rollback predecessor `0.80.17-29344fbe1bf1` (intact on both hosts); production verification
  PASS; annotated tag `v0.80.18` (`d2eb8dc5`) → `d18f980`; automatic pipeline: CI 52125499753
  SUCCESS (first verified Sentry source map upload), tag publish run 52127260119 SUCCESS
  (Jenkins #21), Release `v0.80.18` (not draft/prerelease, 2026-12-27T15:14:20Z).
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
  `0.80.17-29344fbe1bf1`, then `0.80.18-d18f9809307b` (docs `99ac462`
  records 0.80.5; `0fd29a2` records 0.80.4; `5dd8956` records 0.80.3; `bb77de6` records 0.80.1;
  `b8a26fe` aligns process docs with stage-delivery PRs; current docs record 0.80.18; `08062b4`
  added the egress-IP recovery runbook §3.8)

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
