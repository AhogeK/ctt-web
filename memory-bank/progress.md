# Progress: ctt-web
## Milestone Overview

| Milestone                         | Status      | Target Version |
| --------------------------------- | ----------- | -------------- |
| Project Scaffold                  | ✅ Complete | 0.1.0          |
| Router Architecture               | ✅ Complete | 0.2.0-beta.2   |
| Layout System                     | ✅ Complete | 0.2.0-beta.3   |
| Auth Module                       | ✅ Complete | 0.3.0-beta.1   |
| Lazy Loading + Chunk Optimization | ✅ Complete | 0.4.0-beta.2   |
| GitHub OAuth                      | ✅ Complete | 0.8.3          |
| hCaptcha Integration              | ✅ Complete | 0.7.6          |
| Terms Acceptance                  | ✅ Complete | 0.7.0          |
| Set Password                      | ✅ Complete | 0.10.0         |
| CSRF Protection                   | ✅ Complete | 0.10.2         |
| API Key Management                | ✅ Complete | 0.16.0         |
| Device Management                 | ✅ Complete | 0.18.3         |
| Dashboard (框架 + 面板迭代)       | ✅ Complete | 0.58.0         |
| Achievements (奖杯系统)           | ✅ Complete | 0.42.0         |
| Leaderboard                       | ✅ Complete | 0.41.0         |
| Landing Page (P1–P4 交付：基元 / hero / 演示 / 收口三区) | ✅ Complete (P1–P4) · P5–P6 待做 | 0.54.0 |
| README / docs refresh | ✅ Complete (2026-10-27 · `5a19822`) | 0.67.0 |
| AuthLayout 展示面板 (指针光/3D)   | ✅ Complete | 0.51.0         |
| Settings                          | ✅ Complete (profile/security/devices/preferences/api-keys) | 1.0.0 |
| Interface Language (zh/en)        | ✅ Complete (2026-10-27 · v0.67.1) | 1.0.0 |
| E2E Test Coverage                 | 🚧 Partial  | 1.0.0          |
| Production Deploy                 | 🚧 Partial (0.80.22 live 2026-12-31) | 1.0.0          |

## E2E Coverage

- [x] **v0.42.2 (2026-09-14)** 成就页与排行榜页补 E2E（此前零覆盖）：真实路由/query/DOM，每条**注入缺陷验证可证伪**；
  几何用 `getBoundingClientRect` 反算（jsdom `getBBox()` 全 0）。chromium 75/75。

## 第六阶段 S4b：账号与安全的界面（2026-10-28 · 随 v0.71.0 发布）
- 原文 → `archives/2026-12-16-progress-trim-4.md`。

## 认证与登录演进（2026-11-01–2026-11-05 · v0.73.0–v0.78.0）
- 原文 → `archives/2026-12-16-progress-trim-6.md`。

## P7 工程化（2026-12-13 起）与 0.78.3–0.80.0 发布
- 原文 → `archives/2026-12-16-progress-trim-7.md`。

## 生产 0.80.0 切流与文档同步（2026-12-15/16）
- 原文 → `archives/2026-12-16-progress-trim-5.md`。

## SonarQube Cloud 接入（2026-12-16 · P7.9 收口）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## 2026-12-16 收口（依赖 #70/#83、master #86/#84、vue-router #77）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## 依赖合并 #72/#85 · 依赖更新 #101–#103（2026-12-16）
- 原文 → `archives/2026-12-27-progress-trim.md`。

- 0.80.0/0.80.1 早期切流原文 → `archives/2026-12-19-progress-trim.md`。

- 0.80.1-4cc1008d71f8 切流、PR hygiene guard / Renovate #114–#116 原文 →
  `archives/2026-12-27-progress-trim-2.md`。

- 0.80.3 切流原文 → `archives/2026-12-20-progress-trim.md`。

- 0.80.9/0.80.10 切流原文 → `archives/2026-12-20-progress-trim-2.md`。

- 0.80.11 切流与事故原文 → `archives/2026-12-20-progress-trim-3.md`。

## 生产切流 0.80.12-9fff17017e7f（2026-12-19 UTC）
- 原文 → `archives/2026-12-28-progress-trim.md`（真值见 `domains/release/references.md` §Publish log）。

- 0.80.13 切流原文 → `archives/2026-12-23-progress-trim.md`。

- 0.80.5/0.80.4 切流原文 → `archives/2026-12-19-progress-trim.md`、`2026-12-20-progress-trim.md`。

- 0.80.14 切流原文 → `archives/2026-12-28-progress-trim-2.md`（真值见 `domains/release/references.md`）。

- 0.80.15 切流与第二次出口 IP 事故原文 → `archives/2026-12-31-progress-trim.md`（真值见
  `domains/release/references.md` §Publish log 与 §Links）。

## 生产切流 0.80.18-d18f9809307b（2026-12-27 UTC）
- **0.80.18-d18f9809307b**：master `d18f980` 合并阶段交付 PR #197（`release/stage-delivery-0818`），
  带入 #191 `vue-i18n` 11.6.0 + `vue-router` 5.7.7、#192 `pnpm` 12.31.0、#193 `reka-ui` 2.13.0、
  #194 `@tanstack/vue-query` 5.108.10、#195 `vue-tsc` 3.4.5、#196 `reka-ui` 2.13.1 及文档；#193
  评审条件由 CI `52123292111`（全量 e2e + Lighthouse 绿）满足。版本 0.80.18；entry
  `/assets/index-B6rQjm9D.js`、indexSha256 `1f681b91…76cc7`、createdAt 2026-12-27T15:13:34.758Z；
  访问主机二十四版在盘、staging `--keep 5`；回滚目标 `0.80.17-29344fbe1bf1`（访问主机与构建主机均完好）；
  annotated tag `v0.80.18`（tag object `d2eb8dc5`）→ `d18f980`；GitHub Release `v0.80.18` 非草稿/非预发布
  （publishedAt 2026-12-27T15:14:20Z）；master push CI `52125499753` SUCCESS（首次验证 Sentry sourcemap
  上传成功）、publish run `52127260119` SUCCESS（Jenkins #21）；生产验证 PASS。
- **文档**：记录 live release `0.80.18-d18f9809307b`（README、operations、release、security）。

## 生产切流 0.80.19-539da5728111 与 0.80.20-a1aad4b3c524（2026-12-28 UTC）
- **0.80.19-539da5728111**：master `539da57` 合并阶段交付 PR #200
  （`539da572811136ade30a157bbb35fbfbc6d8ac86`），带入 #198 `vue-i18n` 11.7.0 与文档跟进；版本 0.80.19；
  entry `/assets/index-DMbh7yGg.js`、indexSha256 `79b99739…4cff`、createdAt 2026-12-28T11:53:02Z；
  annotated tag `v0.80.19`（tag object `4e5677a7`）→ `539da57`；master push CI `52286806546` SUCCESS
  （13m19s）；tag publish run `52288967572` SUCCESS（2m54s，Jenkins build #22）；GitHub Release
  `v0.80.19`（Latest，非草稿/非预发布，2026-12-28T11:53:40Z）。**#193 评审的绿跑前置条件由 CI
  `52286806546` 满足**（master 阶段交付 PR 在含 reka-ui 2.13.1 的树上跑绿全量 e2e + Lighthouse）。
- **0.80.20-a1aad4b3c524**：master `a1aad4b` 合并阶段交付 PR #201
  （`a1aad4b3c524a40e05b7f773fc2e85a992f27605`），带入 #199 `@tanstack/vue-query` 5.108.11 与 0.80.19 的
  发布记录（`4faecd2`）；版本 0.80.20；entry `/assets/index-CL1AzTo_.js`、indexSha256
  `b9cc0585…e58f9`、createdAt 2026-12-28T12:31:45.676Z；annotated tag `v0.80.20`（tag object
  `934ea71c`）→ `a1aad4b`；master push CI `52292753211` SUCCESS（12m46s）；tag publish run `52294941063`
  SUCCESS（12:28:02Z→12:32:19Z，Jenkins build #23）；GitHub Release `v0.80.20`（非草稿/非预发布，
  2026-12-28T12:32:17Z，notes 含 deployed commit / release id / indexSha256 / 六头结论）；访问主机现存
  **26** 个 release 目录；回滚目标 `0.80.19-539da5728111` 完好；线上 `release.json` 复核 = version
  0.80.20 / commit `a1aad4b3c524` / entry `/assets/index-CL1AzTo_.js`。
- **阶段交付 PR #201 在 develop 侧的内容**：版本 bump `bb3f803`（仅 `package.json` 的 version 行）+
  `4faecd2`（0.80.19 发布记录，仅 `docs/release.md`）+ `pnpm-lock.yaml`（vue-query 5.108.11）；评审
  APPROVE（head `ec3d5a25`，638 文件与 develop 过滤后 blob 全等）。
- **发布记录表由下一次阶段交付补**：0.80.20 这次交付补的是 0.80.19 那行 —— §3.6 发布表 + §4 回滚链 +
  §5「盘上 release 数」（24→25）；**发布 lane 不得改 `docs/release.md`** —— 规则见
  `domains/release/practices.md` §发布记录表的补齐节奏。
- **流程复发史（发布 lane 的轮询交接）**：0.80.19 的发布 lane 在 master push CI 仍 `in_progress` 时起了
  后台轮询就结束回合，没人继续推进 tag 与部署；由此定出规则 → `domains/ai-workflow/practices.md`
  §CI 状态、合并后 watcher 与发布 lane 的轮询交接。

- 0.80.16 / 0.80.17 切流原文 → `archives/2026-12-28-progress-trim-2.md`（真值见
  `domains/release/references.md` §Publish log）。

## 生产切流 0.80.21-c01cff094114（2026-12-29 UTC）
- **0.80.21-c01cff094114（现为回滚目标）**：master `c01cff0` 合并阶段交付 PR #204，带入 #202
  `vue-i18n` 11.7.2、#203 `@tanstack/vue-query` 5.109.0 与 0.80.20 发布记录（`f907877`）；
  版本 0.80.21；entry `/assets/index-ytIo-epy.js`、indexSha256
  `f25e2751d811ff661db2253cc29e846a7de56dd48f9c624f7c74815603d84d30`、createdAt
  2026-12-29T12:07:58.756Z；访问主机现存 **27** 个 release 目录；回滚目标 `0.80.20-a1aad4b3c524`
  完好（staging `--keep 5` 保留最新五个）；annotated tag `v0.80.21`（tag object `17d3f68e`）→
  `c01cff0`；master push CI `52513830060` SUCCESS（11:46:39Z→12:02:26Z，15m47s）；tag publish run
  `52516759668` SUCCESS（12:05:17Z→12:08:46Z，Jenkins build #24）；GitHub Release `v0.80.21`
  非草稿非预发布（2026-12-29T12:08:44Z）；生产验证全通过（`/` sha == indexSha256、entry 200
  immutable、六个安全头、`sw.js`/manifest 200 no-cache、SPA 200、未知 asset 404、API 200、
  HTTP→HTTPS 301）。
- **#202 `vue-i18n` 11.7.2 判定（merge `db662d0`）**：上游三条行为变化均不触及本仓库 ——
  v11.7.1 生产错误文案加文档链接（#3082，`error.code` 不变、无 `SyntaxError: <code>` 过滤规则）、
  v11.7.2 `petite-vue-i18n` 类型收窄（#3087，本仓不用 petite、`i18n.global.locale.value` 合规）、
  `pluralDefault` 小数计数返回整数索引（#3084，词目无小数复数调用）；8 项门禁全绿。
- **#203 `@tanstack/vue-query` 5.109.0 判定（merge `c1396b4`，运行时依赖）**：仅 `isMutating`
  两个类型重载重排（#12849，`exactOptionalPropertyTypes` 与 `isMutating` 在 `src/` 均 0 命中），
  query-core 5.109.0 “No changes”，**无运行时变化**；8 项门禁全绿。
- **文档**：`docs/release.md` §3.6/§4/§5 与记忆由本次 docs-memory lane 两笔独立提交补齐
  （不属发布 lane）。

## 生产切流 0.80.22-9ec52ce37e4e（2026-12-31 UTC）
- **0.80.22-9ec52ce37e4e（当前线上版本）**：master `9ec52ce3` 合并阶段交付 PR #208（master 提交
  `0fd7c41f`），带入 #205 `vue-i18n` 11.7.3、#207 `@lucide/vue` 1.97.0、#206 `@sentry/vue` 与
  `@sentry/vite-plugin` 11.30.0 及 0.80.21 发布记录（`9d85ec61`）；版本 0.80.22；entry
  `/assets/index-DfpxYHHP.js`、indexSha256
  `3ba7175f6eca60ad6dfaea6bb64e452b1c04be30a08c3498007f694fa7524275`、createdAt
  2026-12-31T14:18:59.793Z；访问主机现存 **28** 个 release 目录；回滚目标 `0.80.21-c01cff094114`
  完好（staging `--keep 5` 保留最新五个）；annotated tag `v0.80.22`（tag object `e2877821`）→
  `9ec52ce3`；PR #208 CI `52975309428` SUCCESS；master push CI `52978178200` SUCCESS
  （14:03:44Z→14:16:11Z）；tag publish run `52980064159` SUCCESS（14:16:28Z→14:19:34Z）；
  GitHub Release `v0.80.22` 非草稿非预发布（2026-12-31T14:19:32Z）；生产 `/` sha == indexSha256、
  六个安全头齐全。
- **文档**：`docs/release.md` §3.6/§4/§5、README.md、operations、security 与记忆由本轮
  docs-memory lane 的两笔独立提交补齐（不属发布 lane）。
- **#207 发布年龄取证教训**：npm catalog `.modified` 是整包最新修改时间，不是目标版本发布时间；
  两条 lane 误把它当 1.97.0 发布时间导致错误 BLOCK。规则 →
  `domains/ai-workflow/practices.md` §registry `.modified` 与 `time[<version>]` 的区分。

## 发布 tag/Release、release 分支策略与 Leaderboard 领域（2026-12-16/17）
- tag/Release 规则（annotated tag 打在产出已部署产物的确切 master commit 上、不可变、不得指向仅 CI/文档的
  commit）与 release 分支策略 → `domains/release/practices.md` §9、`docs/release.md` §2 item 7 / §3.7；
  首个 tag 为 `v0.80.3`（`1bc191a`）。
- Leaderboard 独立领域（issue #119）的决定与基线（ctt-web v0.80.1 / ctt-server v0.125.10）→
  `domains/leaderboard/meta.md`；`backend-contract` 只保留端点指针。

- CI 状态回源 / watcher 与依赖合并 #156/#157 原文 → `archives/2026-12-22-progress-trim.md`。

## 第二批合并、钩子与 CPU 纪律（2026-12-18 UTC）
- 原文 → `archives/2026-12-20-progress-trim-4.md`（#158–#162 合并、#160 门禁清单修正、#161 钩子单一
  链路、Renovate body 陷阱、CPU 纪律、0.80.10–0.80.12 阶段交付完成）。

## Renovate #181/#182 合并（2026-12-22 UTC）
- **PR #181（merge `869bbb5`）**：`lint-staged` 17.7.0 → 17.7.1（`package.json` + `pnpm-lock.yaml`）。
- **PR #182（merge `f7bafc7`）**：`vue-tsc` 3.4.3 → 3.4.4（仅 `pnpm-lock.yaml`）；develop head `f7bafc7`。
- 两者均过 24h `minimumReleaseAge`（2026-12-20 发布）；实现 lane 门禁（frozen install / peers /
  type-check / lint / format:check / i18n / unit / build）全绿，评审通过；TypeScript 保持精确 6.0.3，
  `pnpm-workspace.yaml` 未改。
- 合并前已把本地未推的文档提交 `78d093e`（`docs/release.md` §3.6 计数修正）推到 `origin/develop`。
- Renovate PR 合并前三件事（body rebase 框改写陈述句 / fixed roles 由实现 lane 评论补 / evidence 评论）
  已多次复发（2026-12-18、12-20、12-22、12-27，2026-12-28 的 #198 又一次），落
  `domains/ai-workflow/practices.md` §PR hygiene, stages and release age 的规则块。

## 依赖批次 #191–#199 与 0.80.19 / 0.80.20 阶段交付（2026-12-28 UTC）
- 原文 → `archives/2026-12-29-progress-trim.md`（真值见 `activeContext.md` 的 #198/#199 判定、
  `domains/release/references.md` §Publish log 与 `techContext.md` 的 Snapshot）。

## 工具链
- 早期 `vp update -L` 三轮与 #101–#103 原文 → `archives/2026-12-27-progress-trim.md`。

## Sentry sourcemap 上传缺口与试用到期（2026-12-27T14:39Z）
- 原文 → `archives/2026-12-29-progress-trim.md`；真值见 `domains/release/references.md`
  §Error reporting (Sentry)（缺口、secrets 修复与 Developer Plan 试用到期结论）。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
