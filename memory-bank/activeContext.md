- **生产 0.80.21-c01cff094114（2026-12-29T12:07:58.756Z 上线 · 当前线上版本）**：master `c01cff0`
  合并阶段交付 PR #204，带入 #202 `vue-i18n` 11.7.2、#203 `@tanstack/vue-query` 5.109.0 与 0.80.20
  发布记录（`f907877`）；版本 0.80.21；entry `/assets/index-ytIo-epy.js`、indexSha256
  `f25e2751…d84d30`；annotated tag `v0.80.21`（tag object `17d3f68e`）→ `c01cff0`；
  master push CI `52513830060` SUCCESS（11:46:39Z→12:02:26Z，15m47s）；tag publish run
  `52516759668` SUCCESS（12:05:17Z→12:08:46Z，Jenkins build #24）；GitHub Release `v0.80.21`
  非草稿非预发布（2026-12-29T12:08:44Z）；访问主机现存 **27** 个 release 目录；
  回滚目标 `0.80.20-a1aad4b3c524` 完好；生产验证全通过（`/` sha == indexSha256、entry 200
  immutable、六个安全头、`sw.js`/manifest 200 no-cache、SPA 200、未知 asset 404、API 200、
  HTTP→HTTPS 301）。
- **#202/#203 依赖核实（2026-12-28/29，随 0.80.21 上线）**：#202 `vue-i18n` 11.7.0→11.7.2
  （merge `db662d0`）上游三条行为变化均不触及本仓库 —— v11.7.1 生产错误文案带文档链接（#3082，
  `error.code` 不变、无 `SyntaxError: <code>` 过滤规则）、v11.7.2 `petite-vue-i18n` 类型收窄
  （#3087，本仓不用 petite、`i18n.global.locale.value` 已合规）、`pluralDefault` 小数计数返回整数索引
  （#3084，词目无小数复数调用）；#203 `@tanstack/vue-query` 5.108.11→5.109.0
  （merge `c1396b4`，运行时依赖）仅重排 `isMutating` 两个类型重载（#12849，
  `exactOptionalPropertyTypes` 与 `isMutating` 在 `src/` 均 0 命中）、query-core 5.109.0
  “No changes”，**无运行时变化**。

- **vue-i18n 11.7.0 升级判定（PR #198，merge `bd9e245`，2026-12-28）**：上游 CHANGELOG（tag `v11.7.0`，
  2026-12-27T04:41:06Z；tag commit `a66e48d`）= **1 feature（#3076 BigInt 支持 `n`/`$n`/`i18n-n`）
  + 12 bug fixes、零 breaking**；唯一行为变化是 `escapeParameter` 清洗器（上游 #3072：消息里的 `<form>`
  变文本、去掉 `<html>`/`<body>` 属性），本仓库不适用 ——
  `src/i18n/index.ts:45-62` 的 `createI18n` 未开启该选项（运行时探针实测
  `composer.escapeParameter = false`）、`escapeParameter` 在 `src/` 0 命中、`v-html` 在 `src/` 0 命中、
  `legacy: false`（`src/i18n/index.ts:46`）故 legacy 组件修复（上游 #3041）不适用。
  发布年龄 30.26h（> 24h `minimumReleaseAge` 门）；独立评审 APPROVE 后合并。

- **生产 0.80.20-a1aad4b3c524（2026-12-28T12:31:45.676Z 上线 · 当前回滚目标）**：master `a1aad4b`
  合并阶段交付 PR #201（`a1aad4b3c524a40e05b7f773fc2e85a992f27605`），带入 #199 `@tanstack/vue-query`
  5.108.11 与 0.80.19 的发布记录（`4faecd2`）；版本 0.80.20；entry `/assets/index-CL1AzTo_.js`、
  indexSha256 `b9cc0585…e58f9`；annotated tag `v0.80.20`（tag object `934ea71c`）→ `a1aad4b`；
  master push CI `52292753211` SUCCESS（12m46s）；tag publish run `52294941063` SUCCESS
  （12:28:02Z→12:32:19Z，Jenkins build #23）；GitHub Release `v0.80.20` 非草稿非预发布
  （2026-12-28T12:32:17Z，notes 写明 deployed commit / release id / indexSha256 / 六头结论）；
  访问主机现存 **26** 个 release 目录；回滚目标 `0.80.19-539da5728111` 完好；线上 `release.json`
  复核 = version 0.80.20 / commit `a1aad4b3c524`。

- **生产 0.80.19-539da5728111（2026-12-28T11:53:02Z 上线）**：master `539da57` 合并阶段交付 PR #200
  （`539da572811136ade30a157bbb35fbfbc6d8ac86`），带入 #198 `vue-i18n` 11.7.0 与文档跟进；版本 0.80.19；
  entry `/assets/index-DMbh7yGg.js`、indexSha256 `79b99739…4cff`；annotated tag `v0.80.19`
  （tag object `4e5677a7`）→ `539da57`；master push CI `52286806546` SUCCESS（13m19s）；tag publish run
  `52288967572` SUCCESS（2m54s，Jenkins build #22）；GitHub Release `v0.80.19`（Latest，
  2026-12-28T11:53:40Z）。**#193 评审的前置条件由 CI `52286806546` 满足** —— master 阶段交付 PR 在含
  reka-ui 2.13.1 的树上绿跑了全量 e2e + Lighthouse，依赖才进 master。

- **发布 lane 的轮询交接（规则）**：发布类 lane 不得在后台轮询仍挂起时结束回合；要么留在任务里直到发布
  完成（tag → publish workflow → 生产验证 → Release），要么在被迫让出时报告确切状态 + 轮询任务 id +
  下一步动作，由主 agent 交还。规则全文 → `domains/ai-workflow/practices.md` §发布 lane 的轮询交接。

- **发布记录表的补齐节奏（规则）**：`docs/release.md` §3.6 的发布表按惯例由**下一次阶段交付 PR** 补上一版
  的记录行（0.80.20 这次交付补的就是 0.80.19 那行），并同步 §4 回滚链与 §5「盘上 release 数」；
  **发布 lane 不得改这份文档** —— 规则全文 → `domains/release/practices.md` §发布记录表的补齐节奏。
  0.80.21 那行与计数由本次 docs-memory lane 的两笔独立提交补齐（不属发布 lane）。

- **依赖批次 #191–#199 九笔全合 develop（2026-12-27/28 UTC）**：每笔都先经独立评审 APPROVE 再合并。
  #191 `vue-i18n` 11.5.3→11.6.0 与 `vue-router` 5.7.6→5.7.7（merge `10b854b`）；#192 `pnpm`
  12.30.1→12.31.0（merge `f65f962`，提交 `b3e5098`，`package.json` 的 `packageManager`）；#193 `reka-ui`
  2.12.0→2.13.0（merge `85fd018`）；#194 `@tanstack/vue-query` 5.108.9→5.108.10（merge `7afbc22`，
  运行时依赖）；#195 `vue-tsc` 3.4.4→3.4.5（merge `35b7225`）；#196 `reka-ui` 2.13.0→2.13.1（merge
  `fdb41ec`）；#198 `vue-i18n` 11.6.0→11.7.0（merge `bd9e245`）；**#199 `@tanstack/vue-query`
  5.108.10→5.108.11（merge `9887fb4`，运行时依赖）** —— query-core 的三个 patch 修复经 `rg` 证明本仓库
  不可达（无 `useQueries` / `setQueries` / `combine` 调用）。同轮文档跟进 `5f0e789`（pnpm 版本引用
  12.30.1→12.31.0：README.md:68、CONTRIBUTING.md:20、deploy/jenkins/Dockerfile:7、docs/release.md:86,214
  —— **历史发布记录里的旧版本号保留**：`docs/release.md:503` 的 0.80.10 条目仍写 `pnpm 12.30.1 (#163)`，
  那是该次发布实际用的版本，属事实记录）与记忆提交 `a86ac3e`。
- Sentry sourcemap 缺口、TS7 红线、reka-ui / vue-router / vue-query 取证、0.80.18 发布记录原文 →
  `archives/2026-12-28-activeContext-trim-2.md`（真值见 `domains/release/references.md`、
  `domains/ai-workflow/references.md`、`techContext.md` 与 `progress.md`）。
- 0.80.15/0.80.16/0.80.17 阶段交付原文 → `archives/2026-12-28-activeContext-trim.md`（真值见
  `progress.md` 与 `domains/release/references.md`）。
- 第二次出口 IP 事故与 CIDR 放宽、Renovate #181/#182 合并原文 →
  `archives/2026-12-27-activeContext-trim-2.md`（当前真值见 `domains/release/references.md`）。
- 0.80.14 阶段交付 #179 与生产独立复核原文 → `archives/2026-12-28-activeContext-trim-2.md`
  （真值见 `progress.md` 与 `domains/release/references.md`）。
- **Renovate #173 lighthouse 13.9.1（2026-12-20）**：PR #173（`0172acb` 合并，提交 `91ec05e`）只改
  `pnpm-lock.yaml`，把直接 devDependency `lighthouse` 由 13.9.0 解析到 13.9.1（`^13.8.0` 未变）；
  Lighthouse 门禁仍跑 `@lhci/cli@0.18.0` 精确钉的 13.9.0。0.80.12 前已记录的依赖合并：#162
  `@lhci/cli` 0.18.0、#163 pnpm 12.30.1、#164 `@sentry/*` 11.28.0、#166 Playwright 1.66.1、#167
  vue 3.5.48/vue-router 5.7.6、#169 vue-query 5.108.9、#170 vite-plus 1.11.1；本轮无其它新依赖 PR。
- **VS Code 扩展文案更新 #174/#175（2026-12-20）**：PR #175（merge `111e26b`，实现 `1af86dc`/`1a97e5c`）
  把 VS Code 扩展作为第二个编辑器客户端呈现；事实：Marketplace 列表名 "Code Time Tracker for VS Code"，
  pre-release 0.15.7，未上 Open VSX，依赖 JetBrains 插件创建并共享的本地 SQLite 数据库，要求
  VS Code ^1.137.0，macOS arm64 已验证，未签名。
- **条款 1.1.0 与编辑器客户端（2026-12-20）**：ctt-server commit `0014abe0` 把条款版本升到 `1.1.0`
  （`ctt.terms.current-version: "1.1.0"`，`application.yaml:160`）；共享的 "Editor Plugin" 范围同时
  覆盖 JetBrains 插件与 VS Code 扩展，第三方条款按提供方区分（JetBrains 条款 / Microsoft Marketplace
  条款与 Microsoft 隐私政策）；未接受当前条款的 Web 会话走 403 `AUTH_019` → `/auth/terms/accept`
  流程（API key 豁免）；**无数据迁移**（版本只影响新接受与过期判定，既有账号不需处理）。前端镜像
  PR #178 已合入 develop（merge `34983b8`，提交 `ec4e4c8`，en/zh 文案 + 新测试
  `terms-editor-clients.test.ts`），由 PR #179（`bbf14d4`）带到 master 并随 0.80.14 上线。
  **生产后端已发布 1.1.0**（`config/public` `termsVersion=1.1.0`，2026-12-20 09:13Z 核对）⇒
  issue #177 可关闭。
- **条款上线的 watcher 工作流（2026-12-20）**：条款版本是跨端共享版本，以服务端为准（AGENTS §2.2），
  所以前端只能跟随后端：后台 watcher 每 2 分钟轮询生产 `config/public` 的 `termsVersion`，确认生产
  返回 `1.1.0` 之后才允许条款 1.1.0 文案随前端发布（PR #178 → PR #179 → 0.80.14）。顺序反了会出现
  「前端文案已是 1.1.0、后端仍认 1.0.0」的错配：注册被拒 `USER_008`、旧会话被 403 `AUTH_019`。
- 0.80.13/0.80.12/0.80.9 发布轮次、0.80.6–0.80.8 MTU 事故、#146–#155 结果原文 →
  `archives/2026-12-27-activeContext-trim.md`（当前真值见 `domains/release/references.md`）。
- 0.80.11/0.80.10/早期依赖与门禁加固原文 → `archives/2026-12-20-activeContext-trim-2.md`。
- **生产与发布现状（2026-12-29T12:08Z 复核）**：生产 `0.80.21-c01cff094114`
  （2026-12-29T12:07:58.756Z 发布，自动流水线 tag → Jenkins → 部署 → 验证 → GitHub Release 全程成功）；
  回滚目标 `0.80.20-a1aad4b3c524` 完好；访问主机 **27** 个 release 目录在盘（staging `--keep 5`）。
  验收：线上 `release.json` = version 0.80.21 / commit `c01cff094114` / entry
  `/assets/index-ytIo-epy.js` / indexSha256 `f25e2751…d84d30`；GitHub Release `v0.80.21` 的 notes 记
  首页 sha256 = indexSha256、entry 200、六个安全头齐全。
  验收按 `docs/security.md` 的六个安全头判（含 `Strict-Transport-Security`、不含
  `Cross-Origin-Opener-Policy`）—— 清单见 `domains/release/meta.md` §验收口径。
  Jenkins 启动脚本已固化 docker.sock 组权限与 eth0 MTU 1400（下次重建生效；当前运行容器仍需手动
  ACL/MTU，见 `docs/release.md` §2 item 3）；SSH `from=` 为 `183.152.0.0/16,115.209.0.0/16`。
- CI 状态回源与合并后 watcher 规则原文 → `archives/2026-12-27-activeContext-trim-2.md`
  （现行规则见 AGENTS §5 与 `domains/ai-workflow/`）。
- 0.80.5/0.80.4/0.80.3/0.80.1 发布、tag 规则、Leaderboard、PR hygiene、#101–#103 原文 →
  `archives/2026-12-20-activeContext-trim.md`。
- **SonarCloud 剩余分诊 · 文档漂移修复（2026-12-16）**：29 OPEN（28 a11y label/tabindex
  主要按 false positive 分诊 + 1 `jssecurity:S8705`）；新代码重复率 0.0%；docs drift fix `b8a26fe` +
  live release `bb77de6`；生产验证 PASS。
- 早期 2026-12-16 依赖/Sonar/vue-router 原文 → `archives/2026-12-16-activeContext-trim-5.md`。

- 早期 0.80.0/0.80.1 切流原文 → `archives/2026-12-19-activeContext-trim.md`。

- **生产切流 0.80.0-c2e1c7a7308b · 依赖刷新 #75 · 文档同步 #73 与审计（2026-12-15/16）**：
  原文 → `archives/2026-12-16-activeContext-trim-3.md`。
- **生产发布 0.80.0 · PWA 上线（2026-12-15）**：`current` = `0.80.0-f8c72b5f9eb8`，entry
  `/assets/index-C_khcvCd.js`、`indexSha256 c2ba9d13…`；回滚目标 `0.79.3-4e2de7d00564` 在盘。内容：PWA（P7.9 ☑）、
  Sentry localhost 守卫（#60）、日额度 429 文案（#61）、Lighthouse 门稳定化（#65）、依赖五笔、master 同步（#69）。
  **PWA 边界**：`prompt` 更新、预缓存只含构建产物、无 runtime cache、denylist `/ctt-server` `/api` `/release.json`；
  已安装浏览器不会随回退降级（旧 release 无 `sw.js`），只能前滚或发 `VITE_PWA_SELF_DESTROY=1`（必须前缀
  `release.sh`、来自 current 未服务的 commit，发布后核对 `sw.js` ~608 B）；vhost 两个精确 location 各重复六头，
  宿主 `mime.types` 无 `webmanifest` ⇒ location 内 `default_type application/manifest+json`。
  **两条事故**：14 个 PR 带未勾项合并（AGENTS 已加合并前 `grep -c '^- \[ \]'` = 0）；Renovate 塞了发布 32 分钟的
  `eslint-plugin-playwright` 2.12.3，撞 pnpm 12 **内置** `minimumReleaseAge` ⇒ frozen install 红，回退 2.12.2（#68）。
  细节 → `domains/release/`、`domains/ai-workflow/`。
- 早期发布与流程原文（0.79.x、P7.7 切流、条款/资料页、Sonar 等价规则等）→
  `archives/2026-12-16-activeContext-trim-3.md` 与 `archives/2026-12-16-activeContext-trim-5.md`。
- **认证与登录演进（2026-11-01–2026-11-05 · v0.73.0–v0.78.0）**：2FA 登录/开启、登录步骤切换、
  通行密钥接入与第二步、请求失败兜底原文 → `archives/2026-12-16-activeContext-trim-4.md`。
- 验证（最近一次全量 **2026-12-16** PR #91；`check:i18n` 清 340 文件/1128 键 ✓）：单测 **1932**（156 文件）·
  E2E **205** · type-check / build / `pnpm lint` 零输出 ✓。

## Archived History

- `memory-bank/archives/2026-09-24-activeContext-trim.md` — 2026-09-19 → 2026-09-21 的逐轮细节（P1 · 账号删除 · Leaderboard ·
  知识库治理 · hero 动效 · 用户级技能）；耐久判断已回迁领域 ✓。
- `memory-bank/archives/2026-09-15-dashboard-era-archive.md` — v0.28 – v0.37 Dashboard 面板迭代。
- `memory-bank/archives/2026-09-10-activeContext-archive.md` — v0.16.14 → v0.34.0 完整时间线。
- `memory-bank/archives/2026-08-16-activeContext-archive.md` — v0.16.13 及更早（v0.8.x 起）。
- `memory-bank/archives/2026-09-29-activeContext-trim.md` — 2026-09-24 的两节（光标抖动 · 亮色 hover 对比度 ✓ 已结案）。
- `memory-bank/archives/2026-10-07-activeContext-trim.md` — 2026-09-26 的三节（暗色续改 3/4 · 按端口杀进程事故；规则已分别入 R31/R18 与领域 ✓）。
- `memory-bank/archives/2026-10-08-scroll-rounds-trim.md` — 滚动编排轮（v0.55.1–0.55.10）progress/activeContext
  两巨条原文（裁剪后条目已回链 ✓）。
- `memory-bank/archives/2026-10-28-activeContext-trim.md` — v0.67.1 → v0.69.0 的已定论条目（i18n 收口 · 依赖更新 · README 轮 ·
  落地页出场次序五轮与两个决定 · E2E 生产构建 · 减少动效 · 偏好页重设计 · 界面语言）逐字原文 ✓。
- `memory-bank/archives/2026-12-13-p7-dispatch-trim.md` — 2026-11-01/02 的 2FA 收尾与校验文案四轮（二维码、状态标识、
  设置页宽度、定义表、双重 Base32、Zod 原文、格式顺序）+ 十月收口，原文 ✓。
- `memory-bank/archives/2026-12-14-activeContext-trim.md` — 第六阶段 S4 / S4a / S4b、会话列表重做、两轴审查、
  批量撤销与收口复核原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim.md` — 全项目安全审查（v0.75.2–v0.76.0）与隐私/Cookie 说明原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-2.md` — 0.79.3 Sentry 验收与 0.79.1 发布原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-3.md` — 0.80.0 切流/依赖刷新 #75 与文档同步 #73 审计原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-4.md` — 2026-11 认证与登录演进（v0.73.0–v0.78.0）原文 ✓。
- `memory-bank/archives/2026-12-16-activeContext-trim-5.md` — 2026-12-16 早期依赖/Sonar/vue-router 与
  0.79.x 发布、P7.7 切流、条款/资料页、旧门禁等原文 ✓。
- `memory-bank/archives/2026-12-17-ai-workflow-practices-trim.md` — 2026-10-02 测试/截图坑与 2026-09-30
  提交三坑原文（为 2026-12-17 CI 状态规则腾出 practices 200 行上限）✓。
- `memory-bank/archives/2026-12-19-activeContext-trim.md` — 0.80.0/0.80.1 早期切流与 0.80.10 交付前状态原文 ✓。
- `memory-bank/archives/2026-12-20-activeContext-trim-2.md` — 0.80.11/0.80.10 切流、依赖与门禁加固原文 ✓。
- 归档惯例：维持 200 行上限，溢出即裁剪 ✓。
