- **生产 0.80.24-0065e71dacc1（2027-01-02T08:37:21.802Z 上线 · 当前线上版本）**：master `0065e71d`
  合并阶段交付 PR #215（`release/stage-delivery-0824`），带入 #214 vue 3.5.48→3.5.49（`724e5a00`
  bump、`87371c98` 把传递 `@vue/*` 重指 3.5.49）、`heatmap-layout.spec.ts` 冻结时钟 `3a5a48d0` 与
  0.80.23 发布记录；版本 0.80.24（`0d878ad9`）；entry `/assets/index-Co9Qhg_h.js`、indexSha256
  `8da969d9…de9b`；annotated tag `v0.80.24`（tag object `53257fcf`）→ `0065e71d`；PR #215 CI
  `53269140123` SUCCESS（17m56s），PR hygiene `53269140104`/`53271052924` SUCCESS；master push CI
  `53271306738` SUCCESS；tag publish run `53272972458` SUCCESS；GitHub Release `v0.80.24` 非草稿非预发布
  （2027-01-02T08:37:51Z）；访问主机现存 **30** 个 release 目录；回滚目标 `0.80.23-af6ac3377aeb`
  完好；生产 `/` sha == indexSha256、entry 200、六个安全头齐全。
- **0.80.24 批次教训（2027-01-02）**：a) e2e 把「今年」/当前年写死会在跨年后必挂 ——
  `heatmap-layout.spec.ts` 模拟 2026 日历却用 `new Date()` 取 today，2027 起 2026 成过去年、年份
  选择改为要整年 Jan–Dec 帧而三次重试都失败；改用 `page.clock.setFixedTime(new Date('2026-12-13T12:00:00'))`
  冻结浏览器时钟并从冻结时间推导 `todayIso`（`3a5a48d0`）。b) 已推送 develop 的 bump 提交不得用
  force-push 重写历史 —— 改走线性：revert bump（`e848e9b1`）→ 修代码（`3a5a48d0`）→ 重新 bump
  （`0d878ad9`），bump 仍是最后提交。c) vue 3.5.49（`724e5a00`）后 pnpm 仍把 `@vue/language-core`
  的 `^3.5.0` 解析到 3.5.48 的 `@vue/compiler-dom`/`@vue/shared` —— 两者都接受 3.5.49，重指快照并
  删无引用解析，lockfile 不再含 3.5.48（`87371c98`）。
- **生产 0.80.23-af6ac3377aeb（2027-01-01T14:10:18.367Z 上线 · 回滚目标）**：master `af6ac337`
  合并阶段交付 PR #213（`release/stage-delivery-0823`），带入 #209 `reka-ui` 2.13.0→2.13.2、
  #210 `@lucide/vue` 1.97.0→1.98.0、#212 / issue #211 dashboard preset 推断修复与 0.80.22 发布记录；
  版本 0.80.23（`387eaa3f`）、docs(security) 表对齐 `6ffee564`；entry `/assets/index-BfmYEMox.js`、
  indexSha256 `817dcc59…8957`；annotated tag `v0.80.23`（tag object `673a2d0f`）→ `af6ac337`；
  PR #213 CI `53146064052` SUCCESS，PR hygiene `53146063940`/`53147789980` SUCCESS；master push CI
  `53147967547` SUCCESS（13:54:17Z→14:06:01Z，11m44s）；tag publish run `53149328190` SUCCESS
  （14:06:26Z→14:10:49Z，Jenkins build #26）；GitHub Release `v0.80.23` 非草稿非预发布
  （2027-01-01T14:10:46Z）；访问主机现存 **29** 个 release 目录；回滚目标 `0.80.22-9ec52ce37e4e`
  完好；生产 `/` sha == indexSha256、entry 200、六个安全头齐全。
- **0.80.23 批次教训（2026-12-31/2027-01-01）**：a) `inferPreset` 碰撞 —— 1 月全月 `month==year`、
  3 月底 `90d==year` → 改 widest-first（`all > year > 90d > month`，`b56ef8d1`）；b) 单元测试夹具时间用
  本地午夜在 DST 时区会漂移 → 用正午或固定 TZ（Mar 31 夹具午夜改正午，`72bfdbd6`）；
  c) Renovate 升级 PR 可能 force-push/重置 body，且可能带 rebase-check 未勾项 → 评审看最终 head；
  d) `@lucide/vue` 1.98.0 与 `reka-ui` 2.13.2 已随 0.80.23 升级上线（原 1.97.0 / 2.13.0）。
- **生产 0.80.22-9ec52ce37e4e（2026-12-31T14:18:59.793Z 上线 · 回滚目标）**：master `9ec52ce3`
  合并阶段交付 PR #208（master 提交 `0fd7c41f`），带入 #205 `vue-i18n` 11.7.3、#207
  `@lucide/vue` 1.97.0、#206 `@sentry/vue`+`@sentry/vite-plugin` 11.30.0 与 0.80.21 发布记录
  （`9d85ec61`）；版本 0.80.22；entry `/assets/index-DfpxYHHP.js`、indexSha256
  `3ba7175f…4275`；annotated tag `v0.80.22`（tag object `e2877821`）→ `9ec52ce3`；
  PR #208 CI `52975309428` SUCCESS；master push CI `52978178200` SUCCESS
  （14:03:44Z→14:16:11Z）；tag publish run `52980064159` SUCCESS（14:16:28Z→14:19:34Z）；
  GitHub Release `v0.80.22` 非草稿非预发布（2026-12-31T14:19:32Z）；访问主机现存 **28**
  个 release 目录；回滚目标 `0.80.21-c01cff094114` 完好；生产 `/` sha == indexSha256、entry 200。
- #202/#203 依赖核实与 vue-i18n 11.7.0 判定原文 → `archives/2027-01-01-activeContext-trim.md`
  （真值见 `progress.md` 与 `domains/release/references.md`）。

- **生产 0.80.20-a1aad4b3c524（2026-12-28T12:31:45.676Z 上线 · 历史发布）**：master `a1aad4b`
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
  0.80.21 / 0.80.22 / 0.80.23 / 0.80.24 行与计数由各自 docs-memory lane 的两笔独立提交补齐（不属发布 lane）。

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
- **生产与发布现状（2027-01-02T08:39Z 复核）**：生产 `0.80.24-0065e71dacc1`
  （2027-01-02T08:37:21.802Z 发布，自动流水线 tag → Jenkins → 部署 → 验证 → GitHub Release 全程成功）；
  回滚目标 `0.80.23-af6ac3377aeb` 完好；访问主机 **30** 个 release 目录在盘（staging `--keep 5`）。
  验收：线上 `release.json` = version 0.80.24 / commit `0065e71dacc1` / entry
  `/assets/index-Co9Qhg_h.js` / indexSha256 `8da969d9…de9b`（首页 sha 一致）；
  GitHub Release `v0.80.24` 非草稿非预发布（publishedAt 2027-01-02T08:37:51Z）。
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
