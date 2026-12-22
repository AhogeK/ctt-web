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
| Production Deploy                 | 🚧 Partial (0.80.14-bbf14d403a7c live 2026-12-20) | 1.0.0          |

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

## 依赖收口 #70/#83 · master 同步 #86/#84（2026-12-16）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## vue-router 解钉 5.7.1 · issue #77 关闭（2026-12-16）
- 原文 → `archives/2026-12-18-progress-trim.md`。

## 依赖合并 #72/#85 · 依赖更新 #101–#103（2026-12-16）
- **PR #72（`d1da021`）**：`@lucide/vue` 1.91.0 → 1.92.0；**PR #85（`cd8ff39`）**：`tw-animate-css` 1.4.0 → 1.5.0；
  均 squash 合入 develop（10:26Z），门禁绿。
- **PR #101（`094cb6f`）**：`vue-i18n` 11.5.0 → 11.5.2、`vue-tsc` 3.4.1 → 3.4.2。
- **PR #102（`9a15171`）**：`vite-plus` 1.10.0 → 1.11.0（`vite-plus-core` 8.4.4000、`tsrs` 7.1.0-rc.5）。
- **PR #103（`c16d086`）**：`@lucide/vue` 1.92.0 → 1.93.0。三者 12:05–12:10Z 合入 develop。
- **外部 AGENTS.md 重构获多审阅者独立审查通过**（仓库外 `~/.omp/agent/AGENTS.md`）；
  ctt-web 的 `AGENTS.md` 未因此改动。

- 0.80.0/0.80.1 早期切流原文 → `archives/2026-12-19-progress-trim.md`。

## 生产切流 0.80.1-4cc1008d71f8（2026-12-16）
- **0.80.1-4cc1008d71f8**：master `4cc1008` 合并 PR #117（阶段交付：依赖升级、Renovate release-age
  防护、PR hygiene guard）；entry `/assets/index-BoqE8YfM.js`、`indexSha256 00a93138…7acec9`、createdAt
  2026-12-16T12:28:25.069Z；十版在盘，回滚前驱 `0.80.1-881ab6ce9afa` 保留；生产验证 PASS。
- **文档**：`b8a26fe` 对齐阶段交付流程；`bb77de6` 记录 live release `0.80.1-4cc1008d71f8`。
- **PR hygiene guard / Renovate（#114–#116）**：#114 描述性 PR 标题 + assignee AhogeK +
  `minimumReleaseAge: "1 day"` + `internalChecksFilter: "strict"`；#115 `.github/workflows/pr-hygiene.yml`
  仅 master 阶段交付 PR + dispatch，`scripts/check-pr-hygiene.mjs` 校验标题/四段正文/无未勾项/assignee/
  fixed roles，并落 AGENTS/dev-handbook 规则（固定 implementer/reviewer、worker 身份不跨角色、不开
  docs/memory-only PR、develop 增量 vs master 阶段交付 PR、release-age 精确 allow-list、系统时钟、
  owner sweep）；#116 加精确 `minimumReleaseAgeExclude` allow-list。
- **SonarCloud 剩余**：29 OPEN（28 a11y label/tabindex 主要 false positive + 1 `jssecurity:S8705`）；
  新代码重复率 0.0%。

- 0.80.3 切流原文 → `archives/2026-12-20-progress-trim.md`。

- 0.80.9/0.80.10 切流原文 → `archives/2026-12-20-progress-trim-2.md`。

- 0.80.11 切流与事故原文 → `archives/2026-12-20-progress-trim-3.md`。

## 生产切流 0.80.12-9fff17017e7f（2026-12-19 UTC）
- **0.80.12-9fff17017e7f**：master `9fff170` 合并阶段交付 PR #172（`release/stage-delivery-0812`，
  2026-12-19T23:32:27Z 合并）；交付 #169 `@tanstack/vue-query` 5.108.9（`745fd0c`，运行时依赖，
  query-core 同版）、#170 vite-plus 1.11.1 / vite-plus-core 8.4.4001（`4a4ccd9`）及文档更新（0.80.11
  发布、Jenkins 启动脚本加固、pnpm pending-approval 说明）；版本 0.80.12；entry
  `/assets/index-DuHA4KIP.js`、indexSha256 `5bd6b2f3…5308c4`、createdAt 2026-12-19T23:48:21.000Z；
  访问主机十八版在盘、staging `--keep 5`；回滚目标 `0.80.11-8bc6da566c7b`；annotated tag `v0.80.12`
  → `9fff170`；GitHub Release `v0.80.12`（23:49:05Z，非草稿/非预发布）；生产验证 PASS。
- **全程无手工干预**：出口 IP 未变，Jenkins 容器 `docker.sock` 权限与 eth0 MTU 均未触发问题（启动
  脚本加固已就位）；master push CI `50554221112` SUCCESS；tag publish run `50555585606` SUCCESS；
  Jenkins build #14 SUCCESS。
- **#169/#170 已上 master 并随 0.80.12 发布**：此前仅合 develop（22:49Z），PR #172 带入 master 并上线；
  Vue Query 5.108.9 运行时依赖从此生效。
- **文档**：记录 live release `0.80.12-9fff17017e7f`（README、operations、release、security）。

## 生产切流 0.80.13-a83e863def9e（2026-12-20 UTC）
- **0.80.13-a83e863def9e**：master `a83e863` 合并阶段交付 PR #176（`release/vscode-copy-stage`）；
  交付 #173 `lighthouse` 13.9.1（lockfile-only，`91ec05e`）与 #175 VS Code 扩展文案（#174 关闭）；
  版本 0.80.13；entry `/assets/index-xRH_budv.js`、indexSha256 `08dd9252…86d032`、createdAt
  2026-12-20T08:01:46.641Z；访问主机十九版在盘、staging `--keep 5`；回滚目标 `0.80.12-9fff17017e7f`；
  tag `v0.80.13` → `a83e863`；GitHub Release `v0.80.13`（08:02:20Z，非草稿/非预发布）；master push
  CI `50598183832` SUCCESS、tag publish run `50599328713` SUCCESS；自动流水线全程无手工干预；生产验证 PASS。
- **VS Code 扩展文案（#174/#175）**：Marketplace 列表名 "Code Time Tracker for VS Code"，pre-release
  0.15.7，未上 Open VSX，依赖 JetBrains 插件共享 SQLite，需 VS Code ^1.137.0，macOS arm64 已验证，未签名。
- **条款 1.1.0 镜像（#178，`34983b8`）**：ctt-server `0014abe0` 升 1.1.0（Editor Plugin 覆盖 JetBrains +
  VS Code，第三方条款按提供方区分，AUTH_019 流程）；前端文案已合 develop，但生产后端仍 1.0.0 ⇒ 不得
  随前端发布，issue #177 开启到后端生产 1.1.0；watcher 每 2 分钟轮询生产 `termsVersion`（后端翻转后才
  发布前端文案，顺序见「生产切流 0.80.14」）。
- **文档**：记录 live release `0.80.13-a83e863def9e`（README、operations、release、security）。
- **依赖**：本轮仅 #173（#162/#163/#164/#166/#167/#169/#170 已在前次记录）；#173 只改 lockfile 把直接
  devDependency `lighthouse` 解析到 13.9.1，Lighthouse 门禁仍跑 `@lhci/cli@0.18.0` 钉的 13.9.0。
- **生产现状（当时）**：`config/public` 的 `termsVersion` 仍 `1.0.0`；条款 1.1.0 于 0.80.14 上线（见下节）。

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

## 发布 tag/Release 与 release 分支策略（2026-12-17）
- **规则**：生产验收通过后在产出已部署产物的确切 master commit 上打 annotated tag
  `v<package.json version>` 并推送，再建同名 GitHub Release（含 release notes）；tag/Release 不可变；
  tag 不得指向后续仅 CI/文档的 master commit。
- **分支**：`master` 是稳定发布线；单活跃线不建长期 `release/<major>.<minor>`；仅并行维护旧版本线
  （hotfix/backport）时建发布分支并在该分支打 tag。落点：`docs/release.md` §2 item 7 / §3.7、AGENTS §6、
  `domains/release/`；首个 tag 为 `v0.80.3`（`1bc191a`）。

## Leaderboard 领域沉淀（issue #119 · 2026-12-16）
- **决定**：创建 `memory-bank/domains/leaderboard/` 独立领域，承接排行榜页面策略、单位/格式化、GROWTH 语义、
  零分排除、占位加载、语言榜、分页/跳转、路由与 E2E 夹具知识；`backend-contract` 只保留端点指针。
- **基线**：前端 `ctt-web` v0.80.1（vue-router 5.7.1）、后端 `ctt-server` v0.125.10（2026-12-16 回源）。
- **已更新**：`memory-bank/index.yaml`、`domains/README.md`、`backend-contract/{meta,references}.md`、
  `activeContext.md`、`progress.md`；未改源码/文档。

## CI 状态回源与合并后 watcher 规则（2026-12-17）
- **事故**：CI 已通过，主 agent 仍据旧工具输出反复报告「CI still pending / waiting」；用户截图后才更正。
- **根因**：状态陈述复述旧输出未当场回源；合并后等 PR-run 而非 master push run；lane 收到「等 CI 绿」
  轮询而非 run id；用户报告状态时用缓存输出争辩。
- **落点**：`AGENTS.md` §5、`docs/dev-handbook.md` §4.10、`domains/ai-workflow/{practices,principles,meta}.md`、
  公共 `~/.omp/agent/AGENTS.md` §6；等待只引用具体 run id（`gh run list --branch master --limit 1 ...`）。

## 依赖合并 #156/#157 与门禁清单修正（2026-12-18 UTC）
- **#156 `@lucide/vue` 1.93.0→1.94.0**（merge `774fe10`，2026-12-18T16:25Z）：图标面不变（62 个标识 =
  61 运行时组件 + 1 纯类型导出，0 缺失）、无新传递依赖、发布清单与 1.93.0 仅差 `version`；本地门禁全绿
  （frozen install / peers / type-check / build / unit 2006 / lint / check:i18n / format:check）。
- **#157 `lighthouse` 13.8.0→13.9.0**（merge `b959785`，同上）：上游 13.9.0 无破坏性变更条目，依赖差异
  全为传递依赖；但 **`@lhci/cli@0.17.0` 精确钉 `lighthouse: 13.8.0`**，CI 门禁仍跑 13.8.0 ⇒ 直接升级
  对门禁**惰性**。真正生效需 `@lhci/cli` → `0.18.0`（钉 13.9.0）—— 当时未完成；#162 已于
  2026-12-19 合并（见「生产切流 0.80.11」）。
- **门禁清单说谎已修**：AGENTS.md `126b21f` 列 CI 七项（`vp check` CI 不跑）；#160 前实测 145 命中 =
  134 AI 目录 + 11 产品文件；PR #160（`49473f6`）已修配置，见下节。
- **checklist 核对命令假阴性已修**：AGENTS.md `6117d7c` 用允许行首空白的正则对齐 hygiene 脚本
  （原 `grep -c '^- \[ \]'` 漏 Renovate 的 ` - [ ] <!-- rebase-check -->`）。Renovate PR：fixed roles 补评论、
  rebase 框改写陈述句，合并前当场重查。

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
  已连犯三次（2026-12-18、12-20、12-22），落 `domains/ai-workflow/practices.md`。

## 工具链
- [x] **依赖更新（三轮）** `vp update -L`：TS7 每轮回退 6.0.3；vite-plus 1.3.0→1.4.0（vitest pin 仍 5.0.5）·
  新 peers 警告 = `@opentelemetry/api`（上游声明滞后）⇒ workspace 有界规则 · 未改版本号 · 详见 techContext · `53fd376`。
- [x] **依赖更新 #101–#103**：vue-i18n 11.5.2、vue-tsc 3.4.2、vite-plus 1.11.0（vitest 5.1.2）、
  @lucide/vue 1.93.0；均已合入 develop 并随 0.80.1-4cc1008d71f8 发布。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
