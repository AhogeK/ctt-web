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
| Production Deploy                 | 🚧 Partial (0.80.18 live 2026-12-27 · 0.80.19 交付中) | 1.0.0          |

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

## 生产切流 0.80.14-bbf14d403a7c（2026-12-20 UTC）
- **0.80.14-bbf14d403a7c**：master `bbf14d4` 合并阶段交付 PR #179（`release/terms-110-stage`，
  2026-12-20T08:24:44Z 合并），交付 develop PR #178 的条款 1.1.0 法律镜像（merge `34983b8`，提交
  `ec4e4c8`）；版本 0.80.14；entry `/assets/index-Dy4gik2n.js`、indexSha256 `a411e49d…b054943d`、
  createdAt 2026-12-20T09:11:22.214Z；访问主机二十版在盘、staging `--keep 5`；回滚目标
  `0.80.13-a83e863def9e`；annotated tag `v0.80.14` → `bbf14d4`；GitHub Release `v0.80.14`
  （09:11:55Z，非草稿/非预发布）；master push CI `50601614111` SUCCESS、tag publish run
  `50605857534` SUCCESS；自动流水线全程无手工干预。
- **生产独立复核（09:13Z）**：`release.json` 与 commit `bbf14d4…` 一致；线上 `/` 的 sha256 =
  `a411e49d…b054943d`（等于 `indexSha256`）；entry `/assets/index-Dy4gik2n.js` 200
  `application/javascript`；`/` 200 且带六个安全头；`config/public` `termsVersion=1.1.0`。
- **条款 1.1.0 上线**：后端 ctt-server `0014abe0`（`ctt.terms.current-version: "1.1.0"`）先翻转生产，
  前端随后由 PR #178（develop `34983b8`）→ PR #179（master `bbf14d4`）→ 0.80.14 发布 1.1.0 文案；
  共享 "Editor Plugin" 覆盖 JetBrains 插件与 VS Code 扩展，第三方条款按提供方区分；旧会话走 403
  `AUTH_019` → `/auth/terms/accept`（API key 豁免）；**无数据迁移**；issue #177 可关闭。
- **发布顺序**：watcher 每 2 分钟轮询生产 `termsVersion`，确认后端翻转后才发布前端条款文案；反序会造成
  「前端 1.1.0 / 后端 1.0.0」错配（注册 `USER_008`、旧会话 `AUTH_019`）。
- **文档**：记录 live release `0.80.14-bbf14d403a7c`（README、operations、release、security），
  operations 的 public-config 样例改为 `termsVersion` 1.1.0（生产真值）。

## 生产切流 0.80.15-daade341c471（2026-12-22 UTC）
- **0.80.15-daade341c471**：master `daade34` 合并阶段交付 PR #183（`release/stage-0815`），交付
  #181 `lint-staged` 17.7.0→17.7.1（merge `869bbb5`）与 #182 `vue-tsc` 3.4.3→3.4.4（merge `f7bafc7`）
  及文档更新；版本 0.80.15；entry `/assets/index-CInkCKlp.js`、indexSha256
  `6f946d45…97d76d8b`、createdAt 2026-12-22T01:31:37.908Z；访问主机二十一版在盘、staging `--keep 5`；
  回滚目标 `0.80.14-bbf14d403a7c`；annotated tag `v0.80.15` → `daade34`；GitHub Release `v0.80.15`
  （01:32:06Z，非草稿/非预发布，Latest）；master push CI `50940409525` SUCCESS、tag publish run
  `50944514594` SUCCESS。
- **第二次出口 IP 事故与 CIDR 放宽（2026-12-22T01:27Z）**：build host SSH 出口 IP 由 `115.209.175.7`
  变为 `183.152.139.229`，`from=` 仍钉单 IP ⇒ 0.80.15 首发 `Permission denied (publickey)`；把
  `authorized_keys` `from=` 改为两个观测 `/16` 池 `183.152.0.0/16,115.209.0.0/16`（先备份、SSH 验证）
  后重跑 publish 成功，Release 自动创建。已知脆弱点：若出口移到第三池仍会被拒。
- **文档**：记录 live release `0.80.15-daade341c471`（README、operations、release、security）。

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

## 生产切流 0.80.17-29344fbe1bf1（2026-12-25 UTC）
- **0.80.17-29344fbe1bf1**：master `29344fb` 合并阶段交付 PR #190（`release/stage-0817`），交付
  #188 `@lucide/vue` 1.95.0→1.96.0、#189 vite-plus 1.11.1→1.12.0 / vite-plus-core 8.4.4001→8.4.5000
  与 oxfmt 0.84.0 格式化，及文档更新；版本 0.80.17；entry `/assets/index-DheaAUsn.js`、
  indexSha256 `c84883e3…3a3e412`、createdAt 2026-12-25T05:09:35.162Z；访问主机二十三版在盘、
  staging `--keep 5`；回滚目标 `0.80.16-ad7bd801ec86`；annotated tag `v0.80.17` → `29344fb`；
  GitHub Release `v0.80.17`（Latest，非草稿/非预发布，05:10:15Z）；master push CI `51727797591`
  SUCCESS、tag publish run `51729404520` SUCCESS；自动流水线全程成功。
- **文档**：记录 live release `0.80.17-29344fbe1bf1`（README、operations、release、security）。

## 生产切流 0.80.16-ad7bd801ec86（2026-12-23 UTC）
- **0.80.16-ad7bd801ec86**：master `ad7bd80` 合并阶段交付 PR #187（`release/stage-0816`），交付
  #184 `vue-i18n` 11.5.2→11.5.3、#185 `@sentry/vue`/`@sentry/vite-plugin` 11.28.0→11.29.0、
  #186 `@lucide/vue` 1.94.0→1.95.0 及文档更新；版本 0.80.16；entry `/assets/index-BX3fnAnA.js`、
  indexSha256 `f08fdc90…8d06297`、createdAt 2026-12-23T11:32:54.585Z；访问主机二十二版在盘、
  staging `--keep 5`；回滚目标 `0.80.15-daade341c471`；annotated tag `v0.80.16` → `ad7bd80`；
  GitHub Release `v0.80.16`（Latest，非草稿/非预发布）；master push CI `51319164373` SUCCESS、
  tag publish run `51321638418` SUCCESS；自动流水线全程成功。
- **文档**：记录 live release `0.80.16-ad7bd801ec86`（README、operations、release、security）。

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

## 依赖批次 #191–#198 与 0.80.19 阶段交付（2026-12-28 UTC）
- **八笔依赖升级全部合入 develop**（每笔先经独立评审 APPROVE 再合并）：#191 `vue-i18n` 11.6.0 +
  `vue-router` 5.7.7（`10b854b`）；#192 `pnpm` 12.31.0（`f65f962`）；#193 `reka-ui` 2.13.0（`85fd018`）；
  #194 `@tanstack/vue-query` 5.108.10（`7afbc22`）；#195 `vue-tsc` 3.4.5（`35b7225`）；#196 `reka-ui`
  2.13.1（`fdb41ec`）；#198 `vue-i18n` 11.7.0（`bd9e245`）。TypeScript 保持精确 6.0.3（TS7 红线未解除，
  见 `techContext.md`）；同轮文档跟进 `5f0e789`（pnpm 版本引用同步 12.31.0，**历史发布记录里的旧版本号
  保留**）、记忆 `a86ac3e`。
- **#198 `vue-i18n` 11.7.0 判定**：上游 CHANGELOG（tag `v11.7.0`，2026-12-27T04:41:06Z）= 1 feature +
  12 bug fixes、**零 breaking**；唯一行为变化 `escapeParameter` 清洗器（上游 #3072）不适用 ——
  `src/i18n/index.ts:45-62` 的 `createI18n` 未开启该选项（运行时探针 `composer.escapeParameter = false`）、
  `escapeParameter` 在 `src/` 0 命中、`v-html` 0 命中、`legacy: false` 故 legacy 修复（#3041）不适用；
  发布年龄 30.26h（> 24h `minimumReleaseAge` 门）。
- **锁文件变短属正常**：`vue-router` 5.7.7 上游主动移除 8 个运行时依赖（mlly/scule/chokidar/local-pkg/
  magic-string/unplugin-utils/ast-walker-scope/@vue-macros/common）⇒ #191 锁文件少 259 行（删 258/增 30）。
- **0.80.19 阶段交付进行中（PR 待开）**：develop = `bd9e245`（#198）+ 版本 bump `52408d0`
  （`chore(release): bump version to 0.80.19`）。**前置条件（#193 评审附）**：master 阶段交付 PR 的 CI 必须
  在含 reka-ui 2.13.1 的树上绿（全量 e2e + Lighthouse）才可合并进 master。
- **0.80.18 阶段交付已完成上线** — 见上节 `0.80.18-d18f9809307b`（PR #197 / CI 52125499753 /
  publish run 52127260119 / Release `v0.80.18`）。

## 工具链
- 早期 `vp update -L` 三轮与 #101–#103 原文 → `archives/2026-12-27-progress-trim.md`。

## Sentry sourcemap 上传缺口与试用到期（2026-12-27T14:39Z）
- **缺口**：`SENTRY_ORG`/`SENTRY_PROJECT` 从未设为 GitHub secrets，只有 `SENTRY_AUTH_TOKEN` 与变量
  `VITE_SENTRY_DSN`；`vite.config.ts:43-51,274-283` 三者齐备才上传 sourcemap，故每次 master push
  静默跳过（CI 打印 `[observability] Sentry source map upload is skipped (...)`），token
  "Last access: never used"。错误上报正常，但堆栈是压缩后的、无源码行号（P7.6 可观测性缺口）。
- **修复并已验证生效**：已补 `SENTRY_ORG=ahogek`、`SENTRY_PROJECT=javascript-vue`（Sentry 项目页核实）；
  0.80.18 master push CI run `52125499753` 的 Build 打印 `SENTRY_UPLOAD_SOURCE_MAPS: true` 与
  `[sentry-vite-plugin] Info: Successfully uploaded source maps to Sentry`（PR run 与非 Build 步骤仍 skip）。
- **试用到期**：Sentry 显示 "Trial Ends in 1 Day"，商业版试用自动转免费 Developer Plan
  （1 active user、事件保留 30 天），无绑卡、不扣费、超限只丢弃事件；不点升级按钮、不填付款信息。
- 完整依据与行号 → `domains/release/references.md` §Error reporting (Sentry)。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
