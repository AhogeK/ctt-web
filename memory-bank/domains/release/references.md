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

- `GET https://ctt.ahogek.com/release.json` — `0.80.9-197cb0430310` (master `197cb04`, stage-delivery
  PR #155 delivering PR #154 and the 0.80.8 product tree), entry `/assets/index-DLvfceph.js`,
  `indexSha256 96ab4858…438407`, createdAt 2026-12-17T19:08:59.338Z; served `index.html` hash
  matches `release.json`; production verification PASS (publish run 50134254185). Re-read 2026-12-19:
  still `0.80.9-197cb0430310`, unchanged.
- **Pending stage delivery（未完成，2026-12-18T17:12Z 回源）**：develop `25fd2b9` bumps version to
  0.80.10; master PR #165 (head `8b55fe7`, opened 17:08Z) is OPEN/BLOCKED with CI in progress,
  delivering #156–#161. Master is still `197cb04` and production `0.80.9-197cb0430310`; nothing for
  0.80.10 has been published.
- Fifteen directories are real: `releases/0.80.9-197cb0430310` (served), `0.80.7-1c20684eb8f5`
  (rollback predecessor), `0.80.5-1de137848f84`, `0.80.4-6c9f1ccab679`, `0.80.3-1bc191a2a982`,
  `0.80.1-4cc1008d71f8`, `0.80.1-881ab6ce9afa`, `0.80.0-c2e1c7a7308b`, `0.80.0-f8c72b5f9eb8`,
  `0.79.3-4e2de7d00564`, `0.79.2`, `0.79.1-27bab0f216ea`, `0.79.0-b44a0cba1bdd` and
  `0.78.3-725cb9696062` (rollback targets, newest first); `0.80.6` and `0.80.8` were never
  deployed. The staging root `/srv/ctt-web` retains the five newest (`--keep 5`); the access host
  keeps every transported one.
- Since `0.80.0` the origin also serves `/sw.js` (Workbox worker, `Cache-Control: no-cache`) and
  `/manifest.webmanifest` (`application/manifest+json`); a live check is `curl -sI` on both.
- The same six-header set is repeated in each of the six locations that serve a response — `/`,
  `/assets/*`, the SPA fallback, the error pages. Values and the rule: `docs/security.md` §2–§3.
- `open_file_cache` unset (nginx default `off`) — a symlink flip is served on the next request, no reload.

## Publish log

- **`0.79.0-b44a0cba1bdd`** (2026-12-13 17:35:35Z) — opt-in error reporting, landing-page count
  fix, `rollback.sh` usage. First second release on disk.
- **`0.79.1-27bab0f216ea`** (2026-12-14 16:26:45Z) — hCaptcha language, full product name, Renovate,
  dependency security updates. First publish through clone → build → `tar`; 145 files on both hosts,
  `index.html` hash agreed at all three points (`release.json`, access disk, live `curl`).
- **`0.79.2`** — version bump only; published between the 0.79.1 and 0.79.3 builds.
- **`0.79.3-4e2de7d00564`** (2026-12-15) — Sentry ingest origin added to `connect-src` in the meta tag and
  all six vhost locations (`3d79d66`), plus the version bump. First build missed `VITE_SENTRY_DSN`; the
  artifact was rebuilt with the repo variable before publish. 146 files; entry hash agreed live.

- **`0.80.0-f8c72b5f9eb8`** (2026-12-15) — PWA release; entry `/assets/index-C_khcvCd.js`,
  `indexSha256 c2ba9d13…`; rollback target `0.79.3-4e2de7d00564`.
- **`0.80.0-c2e1c7a7308b`** (2026-12-15T15:31:02Z) — docs/deps refresh sync from master PR #78
  (`c2e1c7a`); entry `/assets/index-BPBPxx6E.js`, `indexSha256 33af9562…`. Seven releases on disk;
  rollback predecessor `0.80.0-f8c72b5f9eb8`.
- **`0.80.0-51fa4cfeece9`** (2026-12-16T10:47:05Z) — dependency upgrades only (#72 `@lucide/vue`
  1.92.0, #85 `tw-animate-css` 1.5.0), master sync PR #104 (`51fa4cf`); entry
  `/assets/index-B0lu7E9I.js`, `indexSha256 77c10ac1…`. Eight releases on disk; rollback
  predecessor `0.80.0-c2e1c7a7308b`.
- **`0.80.1-881ab6ce9afa`** (2026-12-16T11:20:38Z) — version bump to 0.80.1; a11y form labels
  (#109), script guard and Sonar hardening (#107), repo hygiene (#108), release docs (#106), master
  sync PR #110 (`881ab6c`); entry `/assets/index-6lFLg-xR.js`, `indexSha256 de7d297b…`. Nine
  releases on disk; rollback predecessor `0.80.0-51fa4cfeece9`.
- **`0.80.1-4cc1008d71f8`** (2026-12-16T12:28:25.069Z) — first publish from a master stage-delivery
  PR (#117, `4cc1008`): dependency upgrades (#101–#103), Renovate release-age safeguards (#114/#116),
  PR hygiene guard and workflow rules (#115); entry `/assets/index-BoqE8YfM.js`, `indexSha256
  00a93138…7acec9`. Ten releases on disk; rollback predecessor `0.80.1-881ab6ce9afa` retained;
  production verification PASS.
- **`0.80.3-1bc191a2a982`** (2026-12-16T15:19:00.979Z) — stage-delivery PR #132 (`1bc191a`):
  product changes through 0.80.3 (SonarCloud master-only workflow, resend-verification hCaptcha token,
  API-key 2FA code, dashboard reduced motion and tooltip escaping, accessible password toggles,
  docs refresh); entry `/assets/index-sCrT7EV5.js`, `indexSha256 5fd59875…7526a9`. Eleven releases on
  disk; rollback predecessor `0.80.1-4cc1008d71f8`; production verification PASS.
- **`0.80.4-6c9f1ccab679`** (2026-12-16T20:12:16.147Z) — stage-delivery PRs #134 and #137 (`6c9f1cc`):
  external SonarCloud integration removed from the delivery pipeline; API-key RawKeyDialog icon
  rendering and spacing fix with component tests; release runbook updates; version 0.80.4; entry
  `/assets/index-9efPTTK6.js`, `indexSha256 4edeb518…57a478`. Twelve releases on disk; rollback
  predecessor `0.80.3-1bc191a2a982`; production verification PASS. Annotated tag `v0.80.4` and GitHub
  Release titled `v0.80.4` on the deployed commit `6c9f1cc`.
- **`0.80.5-1de137848f84`** (2026-12-16T20:48:59.167Z) — stage-delivery PR #140 (`1de1378`)
  delivering develop PR #139: DashboardFilters custom-range labels render with the shared `Label`
  component and component tests; version 0.80.5; entry `/assets/index-DEQoIrak.js`, `indexSha256
  c14e821d…61a6ea`. Thirteen releases on disk; rollback predecessor `0.80.4-6c9f1ccab679`; production
  verification PASS. Annotated tag `v0.80.5` and GitHub Release titled `v0.80.5` on deployed commit
  `1de1378`.
- **`0.80.7-1c20684eb8f5`** (2026-12-17) — stage-delivery PR #144 (`1c20684`): retry-safe
  tag-triggered release pipeline; version 0.80.7; entry `/assets/index-CMEX0dZw.js`, `indexSha256
  cfb22be9…029013`. Fourteen releases on disk; rollback predecessor `0.80.5-1de137848f84`; first
  tag-triggered production deploy; production verification PASS. The release job failed to create
  the GitHub Release without repo context (#145), so `v0.80.7` Release was created manually.
- **`0.80.9-197cb0430310`** (2026-12-17T19:08:59.338Z) — stage-delivery PR #155 (`197cb04`)
  delivering PR #154 and the 0.80.8 product tree (#146/#151 localized date picker, #145/#148
  publish Release fix, #147/#149 first-visit locale tests, #150 vue ecosystem updates): Jenkins
  `docker build`/helper on `--network host` for the MTU 1400/1500 mismatch (#153); version 0.80.9;
  entry `/assets/index-DLvfceph.js`, `indexSha256 96ab4858…438407`. Fifteen releases on disk;
  rollback predecessor `0.80.7-1c20684eb8f5`; production verification PASS. First tag-triggered
  deploy whose GitHub Release was created automatically (`v0.80.9`).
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
  `0.80.7-1c20684eb8f5`, then `0.80.9-197cb0430310` (docs `99ac462` records 0.80.5; `0fd29a2`
  records 0.80.4; `5dd8956` records 0.80.3; `bb77de6` records 0.80.1; `b8a26fe` aligns process docs
  with stage-delivery PRs; current docs record 0.80.9)

## Error reporting (Sentry)

- Project — `javascript-vue`; ingest origin — `https://o4512601085640704.ingest.us.sentry.io`
- Build switch — repo variable `VITE_SENTRY_DSN`; upload credential — secret `SENTRY_AUTH_TOKEN` (job `org:ci`)
- Release identity — `<version>+<shortsha>` (e.g. `0.79.3+4e2de7d`)
- Verified — 2026-12-15: production threw `ctt-sentry-verify-0.79.3`, recorded as `JAVASCRIPT-VUE-2`, issue #8 closed
- Billing — Developer plan (free), no payment method; overage drops events
