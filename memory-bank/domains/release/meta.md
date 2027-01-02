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

Release identity re-read **2027-01-02T08:39Z** from `https://ctt.ahogek.com/release.json`: it reads
`0.80.24-0065e71dacc1` (commit `0065e71dacc1e93133fe19e59864a7d0da7181ca`, entry
`/assets/index-Co9Qhg_h.js`, indexSha256
`8da969d918207caebc52528c31c49e932b2a2c6227e39f9350d22045001fde9b`, createdAt
2027-01-02T08:37:21.802Z; thirty releases on disk, rollback predecessor
`0.80.23-af6ac3377aeb` intact on access and build hosts; staging `/srv/ctt-web` retains five newest).
Acceptance on 2027-01-02T08:39Z: served `/` sha equals `indexSha256`, entry 200, six security
headers present (§验收口径); GitHub Release `v0.80.24` is not draft and not prerelease. The previous
2027-01-01T14:13Z acceptance (GitHub Release `v0.80.23` notes) checked the same three facts. The fuller
2026-12-29T12:08Z acceptance (`v0.80.21` notes) also checked `/sw.js` and
`/manifest.webmanifest` 200 no-cache, SPA 200, unknown asset 404, API 200, HTTP→HTTPS 301.
The 2026-12-19 check below remains the last recorded observation: the six headers are
live on `/`, both the header and meta `connect-src` carry the Sentry ingest origin, and `/sw.js` plus
`/manifest.webmanifest` answer 200 with `Cache-Control: no-cache` and the manifest type
`application/manifest+json`. The served `index.html` hash matches `release.json`, the entry returns
200, SPA fallback returns 200 and unknown assets 404. Service-worker controller state is a browser
observation (last seen `active` with a controller on 0.80.9; not re-probed in this check). Backups
`ctt-server.conf.bak-1797175775` (pre-cutover) and
`ctt-server.conf.bak-1797270556` (before the Sentry CSP edit) remain on the host; the PWA locations
were added in the 2026-12-15 vhost edit. The vhost lives on the host, not in this repo — re-read it
there (R24) before trusting a config claim after an ops change.

0.80.18 阶段交付 **已完成并上线（2026-12-27）**：master `d18f980` 合并 PR #197（带入 #191–#196），
annotated tag `v0.80.18`（`d2eb8dc5`）→ `d18f980`，GitHub Release `v0.80.18` 非草稿/非预发布
（2026-12-27T15:14:20Z）；master push CI `52125499753` SUCCESS（首次验证 Sentry sourcemap 上传成功），
publish run `52127260119` SUCCESS（Jenkins #21）；#193 评审的绿跑条件由 CI `52123292111` 满足。

0.80.19 阶段交付 **已完成并上线（2026-12-28）**：master `539da57` 合并 PR #200（带入 #198
`vue-i18n` 11.7.0），annotated tag `v0.80.19`（tag object `4e5677a7`）→ `539da57`，GitHub Release
`v0.80.19`（Latest，2026-12-28T11:53:40Z）；master push CI `52286806546` SUCCESS（13m19s），publish
run `52288967572` SUCCESS（2m54s，Jenkins build #22）。**#193 评审的绿跑前置条件由 CI
`52286806546` 满足** —— master 阶段交付 PR 在含 reka-ui 2.13.1 的树上跑绿了全量 e2e + Lighthouse，
依赖才进 master。

0.80.20 阶段交付 **已完成并上线（2026-12-28 · 历史发布）**：master `a1aad4b` 合并 PR #201
（带入 #199 `@tanstack/vue-query` 5.108.11 与 0.80.19 的发布记录 `4faecd2`），annotated tag
`v0.80.20`（tag object `934ea71c`）→ `a1aad4b`，GitHub Release `v0.80.20` 非草稿/非预发布
（2026-12-28T12:32:17Z）；master push CI `52292753211` SUCCESS（12m46s），publish run `52294941063`
SUCCESS（12:28:02Z→12:32:19Z，Jenkins build #23）；当时访问主机 **26** 个 release 目录，回滚目标
`0.80.19-539da5728111` 完好。

0.80.21 阶段交付 **已完成并上线（2026-12-29 · 历史发布）**：master `c01cff0` 合并 PR #204
（带入 #202 `vue-i18n` 11.7.2、#203 `@tanstack/vue-query` 5.109.0 与 0.80.20 的发布记录 `f907877`），
annotated tag `v0.80.21`（tag object `17d3f68e`）→ `c01cff0`，GitHub Release `v0.80.21` 非草稿/非预发布
（2026-12-29T12:08:44Z）；master push CI `52513830060` SUCCESS（15m47s），publish run `52516759668`
SUCCESS（12:05:17Z→12:08:46Z，Jenkins build #24）；访问主机现存 **27** 个 release 目录，回滚目标
`0.80.20-a1aad4b3c524` 完好。

0.80.22 阶段交付 **已完成并上线（2026-12-31 · 回滚目标）**：master `9ec52ce3` 合并 PR #208
（master 提交 `0fd7c41f`，带入 #205 `vue-i18n` 11.7.3、#207 `@lucide/vue` 1.97.0、#206
`@sentry/vue`+`@sentry/vite-plugin` 11.30.0 与 0.80.21 的发布记录 `9d85ec61`），annotated tag
`v0.80.22`（tag object `e2877821`）→ `9ec52ce3`，GitHub Release `v0.80.22` 非草稿/非预发布
（2026-12-31T14:19:32Z）；PR #208 CI `52975309428` SUCCESS，master push CI `52978178200` SUCCESS
（14:03:44Z→14:16:11Z），publish run `52980064159` SUCCESS（14:16:28Z→14:19:34Z）；访问主机现存
**28** 个 release 目录，回滚目标 `0.80.21-c01cff094114` 完好。

0.80.23 阶段交付 **已完成并上线（2027-01-01 · 回滚目标）**：master `af6ac337` 合并 PR #213
（`release/stage-delivery-0823`，带入 #209 `reka-ui` 2.13.0→2.13.2、#210 `@lucide/vue` 1.97.0→1.98.0、
#212 / issue #211 dashboard preset 推断修复与 0.80.22 发布记录；develop 版本提交 `387eaa3f`、
docs(security) 表对齐 `6ffee564`），annotated tag `v0.80.23`（tag object `673a2d0f`）→ `af6ac337`，
GitHub Release `v0.80.23` 非草稿/非预发布（2027-01-01T14:10:46Z）；PR #213 CI `53146064052` SUCCESS、
PR hygiene `53146063940`/`53147789980` SUCCESS，master push CI `53147967547` SUCCESS
（13:54:17Z→14:06:01Z，11m44s），publish run `53149328190` SUCCESS（14:06:26Z→14:10:49Z，Jenkins build
#26）；访问主机现存 **29** 个 release 目录，回滚目标 `0.80.22-9ec52ce37e4e` 完好。

0.80.24 阶段交付 **已完成并上线（2027-01-02 · 当前线上版本）**：master `0065e71d` 合并 PR #215
（`release/stage-delivery-0824`，带入 #214 vue 3.5.48→3.5.49（`724e5a00` bump、`87371c98` 把传递
`@vue/*` 重指 3.5.49）、`heatmap-layout.spec.ts` 冻结时钟 `3a5a48d0` 与 0.80.23 发布记录；develop
线性链 `b8c215ba` bump → `e848e9b1` revert → `3a5a48d0` fix → `0d878ad9` 重新 bump），annotated tag
`v0.80.24`（tag object `53257fcf`）→ `0065e71d`，GitHub Release `v0.80.24` 非草稿/非预发布
（2027-01-02T08:37:51Z）；PR #215 CI `53269140123` SUCCESS（17m56s）、PR hygiene
`53269140104`/`53271052924` SUCCESS，master push CI `53271306738` SUCCESS，publish run `53272972458`
SUCCESS；访问主机现存 **30** 个 release 目录，回滚目标 `0.80.23-af6ac3377aeb` 完好。

## 验收口径

- **本仓的「六个安全头」= `Content-Security-Policy` / `X-Frame-Options` / `X-Content-Type-Options` /
  `Referrer-Policy` / `Strict-Transport-Security` / `Permissions-Policy`** —— 值与继承规则以
  `docs/security.md` §2–§3 为准。
- **不含 `Cross-Origin-Opener-Policy`（COOP）**：COOP 不是本仓的门禁项。发布验收按上面这六头判，
  不要按 COOP 判；GitHub Release `v0.80.21`/`v0.80.22` notes 里的 “all six security headers” 指的就是这六项。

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
`v0.80.17` Latest), then `0.80.18-d18f9809307b` on 2026-12-27 (PR #197, delivering #191–#196;
CI 52125499753 with the first verified Sentry source map upload, publish run 52127260119 / Jenkins #21;
GitHub Release `v0.80.18`, #193 condition met by CI 52123292111), then `0.80.19-539da5728111` on
2026-12-28 (PR #200, delivering #198 `vue-i18n` 11.7.0; CI 52286806546, publish run 52288967572 /
Jenkins build #22; GitHub Release `v0.80.19` Latest), then `0.80.20-a1aad4b3c524` on 2026-12-28
(PR #201, delivering #199 `@tanstack/vue-query` 5.108.11 plus the 0.80.19 publish record `4faecd2`;
CI 52292753211, publish run 52294941063 / Jenkins build #23; GitHub Release `v0.80.20`), then
`0.80.21-c01cff094114` on 2026-12-29 (PR #204, delivering #202 `vue-i18n` 11.7.2 and #203
`@tanstack/vue-query` 5.109.0 plus the 0.80.20 publish record `f907877`; CI 52513830060, publish
run 52516759668 / Jenkins build #24; GitHub Release `v0.80.21`), then `0.80.22-9ec52ce37e4e` on
2026-12-31 (PR #208, delivering #205 `vue-i18n` 11.7.3, #207 `@lucide/vue` 1.97.0 and #206
`@sentry/*` 11.30.0 plus the 0.80.21 publish record `9d85ec61`; PR CI 52975309428, master CI
52978178200, publish run 52980064159; GitHub Release `v0.80.22`; 0.80.22 release record and
live-release docs synced onto develop by a separate docs-memory commit), then `0.80.23-af6ac3377aeb` on
2027-01-01 (PR #213, delivering #209 `reka-ui` 2.13.2, #210 `@lucide/vue` 1.98.0 and #212 / issue #211
preset fix plus the 0.80.22 publish record; PR CI 53146064052, master CI 53147967547, publish run
53149328190 / Jenkins build #26; GitHub Release `v0.80.23`; its release record and live-release docs
synced onto develop by a separate docs-memory commit), then `0.80.24-0065e71dacc1` on 2027-01-02
(PR #215, delivering #214 vue 3.5.49, the clock-freeze e2e fix `3a5a48d0` and the 0.80.23 publish
record; PR CI 53269140123, master CI 53271306738, publish run 53272972458; GitHub Release `v0.80.24`;
its release record synced onto develop by a separate docs-memory commit).
`docs/operations.md`
§2.4 owns the service-worker procedure (install, rollback caveat, kill switch, the two new locations);
this domain points at it and records why. Re-read the doc on the host question (R24) before trusting
a config claim after an ops change. On 2026-12-22T01:27Z the build-host SSH egress IP changed again
`183.152.142.171` → `115.209.175.7` → `183.152.139.229`; `authorized_keys` `from=` was widened to
the two observed `/16` pools `183.152.0.0/16,115.209.0.0/16` (backup made, SSH and publish rerun
verified), and `docs/release.md` §3.8 now recommends CIDR ranges plus the sshd `not from a permitted
host ... host=` log line for diagnosis.
