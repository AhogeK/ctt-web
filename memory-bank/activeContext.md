- **依赖合并 #72/#85 · 待办 #101（2026-12-16）**：PR #72（`d1da021`）`@lucide/vue` 1.91.0→1.92.0、
  PR #85（`cd8ff39`）`tw-animate-css` 1.4.0→1.5.0 均 squash 合入 develop（2026-12-16T10:26Z）；门禁绿，
  含 landing e2e 33 passed。develop head `cd8ff39`；master 同步 PR（#104，另一 lane）进行中。
  #101 vue ecosystem 组（`vue-i18n` 11.5.0→11.5.2、`vue-tsc` 3.4.1→3.4.2）仍开，被 pnpm
  `minimumReleaseAge` 24h 拦：vue-tsc 3.4.2 发布于 2026-12-16T01:24Z（2026-12-17T01:24Z 后可合），
  vue-i18n 11.5.2 发布于 2026-12-16T05:46Z（2026-12-17T05:46Z 后可合）。

- **外部 AGENTS.md 重构获独立审查通过（2026-12-16）**：多审阅者独立审查通过公开的 `AGENTS.md` 重构
  （仓库外 `~/.omp/agent/AGENTS.md`）；ctt-web 的 `AGENTS.md` 未因此改动。

- **vue-router 解钉 5.7.1 · issue #77 关闭（2026-12-16）**：PR #91（`d544fc8`）`5.4.0 exact → 5.7.1`，并移除
  `.github/renovate.json` 的 vue-router hold 规则（回 vue ecosystem 组）。根因：vue-router 5.5.0 scroll
  restoration 从内存 `Map` 改为 `sessionStorage`（`save scroll positions in sessionStorage instead of
  history.state`），同 URL reload 恢复滚动；landing reveal e2e 以 `page.goto('/')` 假设页顶。修法：
  `e2e/landing/composition.spec.ts` 加 `loadFreshPage`（reload 前 `scrollTo(0,0)`，断言未改）；已核实 reveal
  逻辑对恢复滚动渲染正确（屏内 band `opacity:1`/`in`）。PR head 门禁全绿：frozen install、peers、
  type-check、unit（156 文件/1932 测）、lint、i18n、build、e2e 205。pnpm 12.29.0 见 #87（`b7c3bd3`）。

- **依赖收口 PR #70/#83 · master 同步 #86/#84（2026-12-16）**：PR #83（`734160e`）`eslint-plugin-oxlint`
  `~1.97.0 → ~1.98.0`；PR #70（`af0d787`）`eslint-plugin-playwright 2.12.2 → 2.12.3`（等满 pnpm
  `minimumReleaseAge` 24h 门，18:47Z 通过）；两笔均 devDependency、本地门禁绿。PR #86（master `d2849dc`）
  只同步依赖清单（`package.json` + `pnpm-lock.yaml`）到 master，master 全量 CI 绿 13m19s、SonarCloud 检查通过、
  `check-master-clean` 通过、与 develop 字节一致。**未重新发布生产**（仅 devDeps，bundle 未变）。
  SonarCloud AutoScan 已在 PR/push 生效（P7.9 完成）；PR #84 合入 master `d7dedd8`（`docs/dev-handbook.md` AutoScan 行）。
  Renovate 队列：#72/#85 已合入 develop（见上）；#101 vue ecosystem 等 pnpm 24h 门（见上）；
  `vue-router` 已解钉 5.7.1（PR #91 / #77 关，见上）。

- **SonarQube Cloud 接入（2026-12-16 · P7.9 收口）**：org `ahogek`（Free 计划、无支付方式），GitHub App 仅授权
  `ctt-web` 仓库；项目 `AhogeK_ctt-web`（公开）走 AutoScan 零配置 ⇒ 无 `SONAR_TOKEN`、无 CI/工作流改动、
  无 `sonar-project.properties`。首轮分析：63k LOC、117 open issues、重复率 8.9%、覆盖率暂无数据、
  安全评级 C、1 条分析 warning、质量门禁未计算。推送即自动分析，PR 新推送同跑。
- **SonarCloud UI 分诊（2026-12-16）**：19 个 OPEN 全部处置——Accept 12（Web:S7039 ×2、S4036 ×9
  [javascript ×8 + typescript ×1]、S7767 ×1），False positive 7（S2068，zh-CN 文案）；登记见
  `docs/security.md`。**新代码重复率门禁待处理**：最新分析 3.74%（27/722 行），高于 3% 门。

- **生产切流 0.80.1-881ab6ce9afa · a11y/脚本/卫生（2026-12-16）**：`current` → `releases/0.80.1-881ab6ce9afa`
  （master `881ab6c`、PR #110 同步），entry `/assets/index-6lFLg-xR.js`、`indexSha256 de7d297b…accfdf`、
  createdAt 2026-12-16T11:20:38.339Z；九版在盘，回滚前驱 `0.80.0-51fa4cfeece9`。含 a11y 表单标签（#109）、
  脚本守卫与 Sonar 修复（#107）、仓库卫生（#108）、发布文档（#106），版本号 0.80.1。

- **生产切流 0.80.0-51fa4cfeece9 · 依赖升级 #72/#85（2026-12-16）**：`current` → `releases/0.80.0-51fa4cfeece9`
  （master `51fa4cf`、PR #104 同步），entry `/assets/index-B0lu7E9I.js`、`indexSha256 77c10ac1…`、
  createdAt 2026-12-16T10:47:05.273Z；八版在盘，回滚前驱 `0.80.0-c2e1c7a7308b`。仅依赖升级
  （#72 `@lucide/vue` 1.92.0、#85 `tw-animate-css` 1.5.0），版本号仍 0.80.0。细节 → `domains/release/`。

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
- **生产发布 0.79.3 / 0.79.1（2026-12-15/14）**：Sentry 端到端验收、CSP 交集教训与 runbook 偏差已归入
  `archives/2026-12-16-activeContext-trim-2.md` 与 `progress.md`。
- **2026-12-14 的四笔合并与生产验收收口**：#47 `219b528` 给 master 加发布前守卫（`scripts/check-master-clean.mjs`
  + 6 条 node 测试进 `test:unit`；CI 只在 master 的 PR / push / dispatch 跑），11 条 agent-only 路径在脚本 /
  `AGENTS.md` / `docs/release.md` 三处逐字一致，入口用 realpath 比较堵 symlink fail-open；master `fa7308f`
  已清 701 个 agent 文件（tracked 1300→599），守卫答 CONFIRM ✓。#48 `77219e3` 让 hCaptcha 跟随界面语言
  （`zh-CN`/`zh-TW` → `zh`，切语言重注入 api.js、清 `window.hcaptcha` 与旧 token）；#49 `35350aa` 用户可见处
  CTT → Code Time Tracker；#51 `dee2803` 加 Renovate 配置（TS 禁用 · 集群分组 · `chore(deps)` · 17 条 ignorePaths）。
  issue #2 已关闭：OAuth / Passkey / TOTP / 恢复码四条生产验收 PASS，两条 follow-up 见 `progress.md` ✓。
  细节 → `domains/ai-workflow/`、`domains/i18n/`、`domains/backend-contract/`、`techContext.md`。
- **生产切流 0.79.0（2026-12-13）**：`current` → `releases/0.79.0-b44a0cba1bdd`，entry `/assets/index-ryJTK0AG.js`，
  `indexSha256 908385c1…`，`release.json` 17:35:35Z 落盘、17:36:11Z 翻链，**未 reload**，下一次请求即新；上一版
  `0.78.3-725cb9696062` 保留为回滚目标（首次有**两个真实目录**）。内容：opt-in 错误上报（无 `VITE_SENTRY_DSN`
  则无 SDK chunk，载荷先洗再发）+ 落地页能力数 24 → **34** 个测量组合（六个界面排行 × 各自周期，GROWTH 仅 API）
  + `rollback.sh --help` 改说它真正接受的选项（根默认脚本所在 checkout；`--repo` 属 `release.sh`）✓。细节 → `domains/release/`。
- **生产切流：前端自发布（2026-12-13 · P7.7 · v0.78.3）**：SPA 改由前端发布，根在**接入主机** `dogyun-hk`
  （VM81171）`/var/www/ctt.ahogek.com/current` → `releases/0.78.3-725cb9696062`，vhost
  `/etc/nginx/conf.d/ctt-server.conf`，`open_file_cache` 未设（默认 off）。**家庭边缘 Caddy 只代理 `/ctt-server/*`**，
  在那里配静态 `root` 是死配置（白跑一轮侦察的坑）；`add_header` 不与父块合并 ⇒ 六个安全头在**六个 location**
  各自重复整组。回滚 = 翻符号链接、不 reload。演练 15:52–15:53Z 连翻四次，每次以 `release.json` + entry 200
  验证；15:54Z 一次瞬时 `TLS unexpected eof`，重试即净。细节 → `domains/release/`（新建五件套），
  vhost 备份 `ctt-server.conf.bak-1797175775` ✓。
- **条款一次化与资料页单一来源（2026-12-13 · v0.78.2–0.78.3）**：生产上一次 GitHub 登录弹了两次条款窗、
  写了两次 `TERMS_ACCEPTED`。两处缺陷：`setAuthFromTermsAcceptance` 用 `useStorage` 写 token（watcher tick 才落盘），
  而接受后的重放在**同一 tick 同步**发出 ⇒ 重放带旧 token 再吃 `403 AUTH_019` ⇒ 弹窗重开；且任何 403 都被当成新需求。
  ⇒ `installAccessToken` 同 tick 写 ref + `localStorage`；所有弹窗入口收敛到 `requestTermsAcceptance()`，按 **token 代次**去重；
  旧代次 403 改为**用当前 token 重试一次**；启动期（`initializeAuth` 在 mount 之前）的需求由根组件在 `router.isReady()` 后读门禁恢复
  （评审抓到的真 blocker：否则门禁把它记成"已请求"，弹窗**永不出现**）。资料页：`displayName`/`createdAt` 在 `/users/me` 前渲染 `—`，
  且横幅读 store、徽标读 `/users/me/email/status` ⇒ 已认证账号在自己的 Verified 上方显示未认证。
  ⇒ 仓库加 `profileStatus`（idle/loading/ready/failed）+ 未加载显示加载态 + 资料页 mount 在 idle/failed 重试；
  新增 `useEmailVerification()`，横幅与徽标同一个值（status 优先、profile 兜底、都未答则 `null` 不下结论）✓。PR #23/#24 双评审 PASS。
- **master 结构性分叉已收口（2026-12-13 · `074106d` / #25）**：master 曾落后 develop **1275** 提交、又领先 **863**，
  两树差 **748** 文件 —— 逐笔 cherry-pick 不现实 ⇒ 改为**一次过滤式内容同步**（树 = develop@22c50d9 去掉 agent-only 路径），
  非合并、无历史重写；随后 #26 补删遗漏的 `.plans/`。此后 master 回到"每阶段一笔非 AI cherry-pick"。
  master 首跑 CI 暴露一个**可移植性缺陷**：落地页 `composition.spec.ts` 用 1px 等值比较 CTA 的 `right`/`width`，
  而 Linux runner 的回退字面让 180.92 → 173.19（同样的 CSS）⇒ 只给这两个文本派生值 10% 容差，其余仍 1px；
  验证 18/18（darwin），Linux gate 通过 ✓。
- **第六阶段 S6（本轮 · v0.69.0）**：设备与 API Keys **两页互链 + 关系说明**已补完 ✓。
  事实回源：插件把 **API Key 当 bearer 凭据**调同步接口（`SyncApiServiceImpl`）· **设备**是插件注册的同步主体（机器 + IDE + 插件版本）✓。
  做法：共享组件 `SettingsRelationNote.vue`（一句说明 + 指向对方页面的链接）· 路由用**路由名**定位（改名会响 ✓）·
  链接标签复用 `nav.*`（侧栏与说明同名 ✓）· 链接**独占一行**（句子在两种语言里都保持是句子 ✓）。
  顺带更正**计划**的 S1 记录（`SettingsShell` 早已并入侧栏、记录停在中间态 ✓）⇒ **计划与代码不一致时以代码为准** ✓（计划文件自己的约定 ✓）。
- **门禁补一条 Sonar 等价规则（2026-10-28 · v0.70.1）**：IDE 的 SonarLint 报 `typescript:S7760`（参数规整成中间变量）⇒
  查得 **oxlint 已内置** `unicorn/prefer-default-parameters`（同一行同一句建议 ✓）⇒ 既有代码**零命中**、探针复现被拦 ⇒ 启用 ✓。
  **不引入** `eslint-plugin-sonarjs`（13 个传递依赖含一份 `typescript`，且**不含** `S7760` —— 它属**闭源**的 SonarTypeScript ✓）；
  真·全量只能走 SonarQube Cloud（已记入第七阶段）✓。立为 lint 规则（AGENTS.md §4.1）✓。
  顺带：`pnpm lint` 现在**零输出** ✓（4 条既有 warning 已清：`expect-expect` 配 `assertFunctionNames` ·
  纯映射函数提到模块级 · 双分支断言的定向 disable ✓）。
- **两条新边界（AGENTS.md §5）**：**断言必须能红**（破坏实现看它是否变红；断言不得指向代码从不写出的东西）·
  **故障的时长决定断言的粒度**（采样粒度要细于故障范围 · 观察器回调在帧末跑 ⇒ 手势要细到故障留在单帧内 ·
  探测器的视口必须覆盖会改变事件先后顺序的那些）✓。
- **认证与登录演进（2026-11-01–2026-11-05 · v0.73.0–v0.78.0）**：2FA 登录/开启、登录步骤切换、
  通行密钥接入与第二步、请求失败兜底原文 → `archives/2026-12-16-activeContext-trim-4.md`。
- **P7 启动（2026-12-13）**：按并行矩阵派活，主 agent 不再先写代码。矩阵在 `.omp/plans/p7/dispatch.md`；
  四个 wave-1 lane：p71 CI(#3) · p74 体积/性能(#4) · p75 安全与隐私(#6) · p78 运维文档(#5)，
  worktree 在 `.worktrees/<lane>-impl`。wave-2：p72 发布(#7) 等 p71，p76 Sentry(#8) 等 p74。
- **实测量到的硬失败**：生产构建首屏 JS **508.0 kB gzip**（预算 200 kB）。构成：vendor-echarts 202.5 · vendor 194.0 ·
  feature-auth 83.2（`App.vue` 静态 import `TermsDialog`）· feature-dashboard 23.6（entry 里有一条
  `import{ T } from feature-dashboard` 的静态边）· 其余合计 ~5。p74 负责真正削减，不靠抬预算。
- **阻塞（用户侧）**：Project 看板（`gh` token 缺 `read:project`）·
  生产的 edge/sudo 切换（走 `ctt-sudo-ops:0.0`）。
- **P7.3 生产认证**：issue #2 已关闭（OAuth / Passkey / TOTP / 恢复码四条 PASS），两条 follow-up 见 `progress.md`。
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
- 归档惯例：维持 200 行上限，溢出即裁剪 ✓。
