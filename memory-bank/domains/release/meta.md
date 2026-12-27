# release — meta

## Boundary

**How the built SPA reaches users**: which host serves it, where the release tree lives, how a release
is switched and rolled back, and who owns the security headers on the document path.

Owned facts: access-host topology, release-tree layout (`releases/<version>-<short-sha>` + `current`),
where production repeats the security header set, the cutover drill record, the browser-side
observability path (Sentry ingest allowance in the document CSP, release identity and source-map upload),
the service worker's release semantics — what an installed browser keeps, why a rollback does not
reach it, and how the self-destruct kill switch is published — and the immutable release tag/GitHub
Release rule plus the release-branch policy (`master` is the stable line). Header values and the
`add_header` inheritance rule live in `docs/security.md` §2–§3.

Not this domain: the backend API (`backend-contract`), the build and bundle budget (CI gates), local
`pnpm dev`, and the release procedure itself — that is `docs/release.md`, this domain only points at it.

## Terminology

- **Access host** — `dogyun-hk` (VM81171). The machine DNS resolves to; runs nginx and holds the tree.
- **Home edge** — `local-home-ubuntu`. Caddy in front of the home network, `/ctt-server/*` only.
- **Release tree** — `<root>/releases/<version>-<short-sha>/`, immutable, written once.
- **Flip** — one atomic rename of `current` to a release directory; the whole rollback mechanism.
- **Vhost** — `/etc/nginx/conf.d/ctt-server.conf` on the access host.

## Where to start

1. `references.md` — hosts, paths, what production serves now, drill log.
2. `practices.md` — vhost shape, where the header set repeats, publish/rollback commands, traps.
3. `principles.md` / `scenarios.md` — which rule decides when two options look valid.

## Verification baseline

Release identity re-read **2026-12-25** from `https://ctt.ahogek.com/release.json`: it reads
`0.80.17-29344fbe1bf1` (commit `29344fb…`, entry `/assets/index-DheaAUsn.js`, indexSha256
`c84883e3…3a3e412`, createdAt 2026-12-25T05:09:35.162Z; twenty-three releases on disk, rollback
predecessor `0.80.16-ad7bd801ec86`; staging `/srv/ctt-web` retains five newest). The 2026-12-19
check below remains the last recorded observation: the six headers are
live on `/`, both the header and meta `connect-src` carry the Sentry ingest origin, and `/sw.js` plus
`/manifest.webmanifest` answer 200 with `Cache-Control: no-cache` and the manifest type
`application/manifest+json`. The served `index.html` hash matches `release.json`, the entry returns
200, SPA fallback returns 200 and unknown assets 404. Service-worker controller state is a browser
observation (last seen `active` with a controller on 0.80.9; not re-probed in this check). Backups
`ctt-server.conf.bak-1797175775` (pre-cutover) and
`ctt-server.conf.bak-1797270556` (before the Sentry CSP edit) remain on the host; the PWA locations
were added in the 2026-12-15 vhost edit. The vhost lives on the host, not in this repo — re-read it
there (R24) before trusting a config claim after an ops change.

0.80.18 阶段交付在 **2026-12-27 处于进行中/未完成**状态：develop 版本已升到 0.80.18（`bb4c68f`），master
阶段交付 PR 未开（PR 号未定）、`v0.80.18` tag 未打、Jenkins 自动部署未跑、生产验证未做 ⇒ 上面的 live 值
仍是当前生产真值。

## Doc currency

`docs/release.md`, `docs/operations.md`, `docs/security.md` and `README.md` were corrected for the
post-cutover state by #36 (2026-12-13), then for the `0.79.1` publish on 2026-12-14: the live
version, the real staging root (`/srv/ctt-web`) and the clone-and-`tar` transport. #73 (`eb0e837`)
synced README, docs and `.plans/` to the live `0.80.0` (six releases on disk, rollback predecessor
`0.79.3-4e2de7d00564`, five post-cutover publishes, corrected 2026-12-15 dates; historical drill logs
untouched) after a plan drift audit found 7 stale statements; #78 then synced master. The live
release has since moved to `0.80.0-c2e1c7a7308b`, then `0.80.0-51fa4cfeece9`, then
`0.80.1-881ab6ce9afa`, then `0.80.1-4cc1008d71f8`, then `0.80.3-1bc191a2a982` on 2026-12-16 (docs
updated with it; `b8a26fe` aligns process docs with stage-delivery PRs, `bb77de6` records the prior
live release, `5dd8956` records 0.80.3), then `0.80.4-6c9f1ccab679` (docs `0fd29a2`), then
`0.80.5-1de137848f84` (docs `99ac462`). On 2026-12-17 `docs/release.md` gained the post-verification
annotated-tag/GitHub-Release procedure (§3.7), the tag
immutability rule, and the release-branch policy (§2 item 7); first tag is `v0.80.3` at `1bc191a`,
followed by `v0.80.4` at `6c9f1cc`, `v0.80.5` at `1de1378`, `v0.80.7` at `1c20684`, and `v0.80.9`
at `197cb04`; `v0.80.6`/`v0.80.8` were tagged but never deployed. The tag pipeline then became the
normal deploy path: `0.80.7-1c20684eb8f5` deployed (Release created manually after #145) and
`0.80.9-197cb0430310` deployed with automatic Release creation (#148) after Jenkins host-network
MTU fix (#153/#154; transient container eth0 MTU command in `docs/release.md` §2 item 3), then
`0.80.10-c433f0b9d4a1` (docs commit recording 0.80.10) after the egress-IP recovery (§3.8,
`08062b4`), then `0.80.11-8bc6da566c7b` (docs commit records 0.80.11). `#162` merged
2026-12-19T22:04:47Z (`e322c60`, gate runs lighthouse 13.9.0), then #166 Playwright 1.66.1 and #167
vue 3.5.48/vue-router 5.7.6. `#169`/`#170` merged into develop after 0.80.11, then reached master
through stage-delivery PR #172 (`9fff170`, merged 2026-12-19T23:32:27Z) and shipped in
`0.80.12-9fff17017e7f` with docs updates; that publish needed no manual intervention (egress IP
unchanged, Jenkins container permissions and MTU did not need repair; run 50555585606, build #14).
Then `0.80.13-a83e863def9e` published on 2026-12-20 through the automatic pipeline (PR #176; docs
commit records 0.80.13; CI 50598183832, publish run 50599328713), then
`0.80.14-bbf14d403a7c` (PR #179, merged 2026-12-20T08:24:44Z, carrying the terms 1.1.0 mirror
from develop PR #178 `34983b8`; CI 50601614111, publish run 50605857534; GitHub Release `v0.80.14`
2026-12-20T09:11:55Z). The backend had already flipped production `termsVersion` to 1.1.0, so the
front-end terms mirror shipped with that release and issue #177 is closable.
`0.80.15-daade341c471` followed on 2026-12-22 (PR #183; CI 50940409525, publish run 50944514594;
GitHub Release `v0.80.15` 2026-12-22T01:32:06Z) after the second egress-IP change was fixed by
widening `from=` to `183.152.0.0/16,115.209.0.0/16`. `0.80.16-ad7bd801ec86` followed on 2026-12-23
(PR #187, delivering #184 `vue-i18n` 11.5.3, #185 `@sentry/*` 11.29.0, #186 `@lucide/vue` 1.95.0;
CI 51319164373, publish run 51321638418; GitHub Release `v0.80.16` Latest), then
`0.80.17-29344fbe1bf1` on 2026-12-25 (PR #190, delivering #188 `@lucide/vue` 1.95.0→1.96.0 and
#189 vite-plus 1.12.0 / oxfmt 0.84.0; CI 51727797591, publish run 51729404520; GitHub Release
`v0.80.17` Latest). `docs/operations.md`
§2.4 owns the service-worker procedure (install, rollback caveat, kill switch, the two new locations);
this domain points at it and records why. Re-read the doc on the host question (R24) before trusting
a config claim after an ops change. On 2026-12-22T01:27Z the build-host SSH egress IP changed again
`183.152.142.171` → `115.209.175.7` → `183.152.139.229`; `authorized_keys` `from=` was widened to
the two observed `/16` pools `183.152.0.0/16,115.209.0.0/16` (backup made, SSH and publish rerun
verified), and `docs/release.md` §3.8 now recommends CIDR ranges plus the sshd `not from a permitted
host ... host=` log line for diagnosis.
