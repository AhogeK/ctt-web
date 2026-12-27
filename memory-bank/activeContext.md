- **Sentry sourcemap 上传静默跳过缺口与修复（2026-12-27T14:39Z）**：`ci.yml:38,97-99` 向 Vite 传
  `SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/`SENTRY_PROJECT`，`vite.config.ts:43-51,274-283` 要求三者齐备且
  为 master push 才构造 `sentryVitePlugin`；仓库此前只有 secret `SENTRY_AUTH_TOKEN` 与变量
  `VITE_SENTRY_DSN`，**`SENTRY_ORG`/`SENTRY_PROJECT` 从未设置** ⇒ 每次 master push 都打印
  `[observability] Sentry source map upload is skipped (...)` 并静默跳过上传；Sentry Organization
  Tokens 页 `ctt-web source maps` 显示 "Created 13 days ago / Last access: never used" 印证。
  DSN 有效故错误上报正常，但堆栈是压缩后的、无源码行号（P7.6 可观测性缺口）。
  已补设 GitHub secrets `SENTRY_ORG=ahogek`、`SENTRY_PROJECT=javascript-vue`（Sentry 项目页核实
  org `ahogek` / slug `javascript-vue`）；**下次 master push 才生效**，验收看 CI 日志不再打印 skip
  行且 token 的 Last access 变为最近。Sentry 后台 "Trial Ends in 1 Day" ⇒ 商业版试用到期自动转
  **Developer Plan（免费、1 active user、事件保留 30 天）**，无绑卡、不扣费、超限只丢事件；
  不点 "Upgrade Now"/"Keep your Business Plan"、不填付款信息。详见 `domains/release/references.md`
  §Error reporting (Sentry)。

- **依赖批次 #191–#196 六笔全合 develop（2026-12-27 UTC）**：每笔都先经独立评审 APPROVE 再合并。
  #191 `vue-i18n` 11.5.3→11.6.0 与 `vue-router` 5.7.6→5.7.7（merge `10b854b`）；#192 `pnpm`
  12.30.1→12.31.0（merge `f65f962`，提交 `b3e5098`，`package.json` 的 `packageManager`）；#193 `reka-ui`
  2.12.0→2.13.0（merge `85fd018`）；#194 `@tanstack/vue-query` 5.108.9→5.108.10（merge `7afbc22`，
  运行时依赖）；#195 `vue-tsc` 3.4.4→3.4.5（merge `35b7225`）；#196 `reka-ui` 2.13.0→2.13.1（merge
  `fdb41ec`）。同轮文档跟进 `5f0e789`（pnpm 版本引用 12.30.1→12.31.0：README.md:68、
  CONTRIBUTING.md:20、deploy/jenkins/Dockerfile:7、docs/release.md:86,214）与记忆提交 `a86ac3e`。
- **TS7 红线仍成立（2026-12-27 新证据）**：`vue-tsc@3.4.5` 的 `peerDependencies.typescript` 仍是
  `>=5.0.0`（据此判断兼容是错的）；它依赖的 `@volar/typescript@2.5.0-alpha.3` peer 为
  `typescript: <7`，`@volar/typescript@latest`（2.4.36）也仍限制 `<7` ⇒ **TS7 继续禁用**，TypeScript
  保持精确 6.0.3。评审另确认 `@voidzero-dev/vite-plus-core` 的可选 peer `@volar/typescript ~2.4.0`
  脱落的 ERESOLVE 警告是**良性**的：pnpm 不为未满足的可选 peer 报错，且实测解析到
  2.5.0-alpha.3 + `@vue/language-core` 3.4.5，功能不丢。
- **reka-ui 2.13.0 / 2.13.1 行为面（2026-12-27 评审实测）**：2.13.0 相对 2.12.0 有 5 条
  "Behaviour changes to know about"：NumberField/Field 集成、Combobox 不再对 AT 隐藏页面、Escape 改为
  `preventDefault()`、DateField/DatePicker 保留不可能的日期、Menubar 的 `update:modelValue` 类型为
  `string`。本仓库只 import Dialog / Popover / Select / Tooltip / DropdownMenu / AlertDialog /
  Checkbox / Label / Primitive / Separator —— 前 4 条涉及的组件（NumberField、Combobox、
  DateField/DatePicker 家族、Menubar）在 `src/` 中 **0 命中**；Escape 那条经 `DismissableLayer` diff 与
  `src/features/settings/components/use-dismissal-guard.ts`（`@escape-key-down` 的 `preventDismissal`）
  比对后确认语义不变（`DismissableLayer.js` 2.13.0→2.13.1 字节相同）。2.13.1 是**纯 patch**
  （11 个 bug fix、无 Behaviour changes 段；2.13.0→2.13.1 共 12 commits），**未修复** 2.13.0 那 5 条
  行为变化 ⇒ #193 的风险面未降低。唯一触及本仓库的上游提交是 `06204bff6`（#3677 "return focus
  without scrolling the page on close"），只影响 popover 与 dropdown-menu（Dialog/AlertDialog/Select/
  Tooltip 构建产物字节相同；本仓库 sheet 基于 Dialog）。
- **vue-router 5.7.7 移除 8 个运行时依赖（#191）**：mlly、scule、chokidar、local-pkg、magic-string、
  unplugin-utils、ast-walker-scope、@vue-macros/common 都不再被 vue-router 依赖 ⇒ 锁文件变短属正常，
  不是异常删依赖；本轮锁文件少 259 行（`git diff 10b854b^1 10b854b -- pnpm-lock.yaml | grep -c '^-'`
  = 259，含 diff 头一行；实际删除 258 行、新增 30 行），评审已逐条溯源并确认 0 悬空引用。
- **@tanstack/vue-query 5.108.10 变更路径不可达（#194）**：两个 patch changeset（`queriesObserver.ts` /
  `useQueries.ts`），`.d.ts` 零变化；本仓库无 `useQueries` / `setQueries` / `combine` 调用 ⇒ 变更路径
  不可达。
- **0.80.18 阶段交付：进行中/未完成（2026-12-27）**：develop 已把版本升到 0.80.18（`bb4c68f`），但
  master 阶段交付 PR 尚未开出（PR 号未定）、`v0.80.18` tag 未打、Jenkins 自动部署未跑、生产验证未做；
  生产仍服务 `0.80.17-29344fbe1bf1`，master 仍在 `29344fb`。**按未完成记，不得当已发布。**
- **0.80.17 阶段交付 #190 · 生产 0.80.17-29344fbe1bf1（2026-12-25 UTC）**：master `29344fb` 合并阶段
  交付 PR #190（`release/stage-0817`），交付 #188 `@lucide/vue` 1.95.0→1.96.0、#189 vite-plus
  1.11.1→1.12.0 / vite-plus-core 8.4.4001→8.4.5000 及 oxfmt 0.84.0 格式化，加文档更新；版本 0.80.17；
  生产 `0.80.17-29344fbe1bf1`，commit `29344fbe1bf12affa5ce34d7d13bdb768d72883d`，entry
  `/assets/index-DheaAUsn.js`，indexSha256
  `c84883e33641ef7a3d0fd7619b57efa9c84e12ff9b2a21468af8877f13a3e412`，createdAt
  2026-12-25T05:09:35.162Z；访问主机二十三版在盘（staging `--keep 5`），回滚目标
  `0.80.16-ad7bd801ec86`；annotated tag `v0.80.17` → `29344fb`；GitHub Release `v0.80.17`
  （Latest，非草稿/非预发布，05:10:15Z）；master push CI `51727797591` SUCCESS、tag publish run
  `51729404520` SUCCESS。
- **0.80.16 阶段交付 #187 · 生产 0.80.16-ad7bd801ec86（2026-12-23 UTC）**：master `ad7bd80` 合并阶段
  交付 PR #187（`release/stage-0816`），交付 #184 `vue-i18n` 11.5.2→11.5.3、#185
  `@sentry/vue`/`@sentry/vite-plugin` 11.28.0→11.29.0、#186 `@lucide/vue` 1.94.0→1.95.0 及文档更新；
  版本 0.80.16；生产 `0.80.16-ad7bd801ec86`，commit
  `ad7bd801ec86bf4d518153eab6d5882810d166df`，entry `/assets/index-BX3fnAnA.js`，indexSha256
  `f08fdc9016fef869d631504162b09c25e9789e1d098e0fa04490ae2808d06297`，createdAt
  2026-12-23T11:32:54.585Z；访问主机二十二版在盘（staging `--keep 5`），回滚目标
  `0.80.15-daade341c471`；annotated tag `v0.80.16` → `ad7bd80`；GitHub Release `v0.80.16`
  （Latest，非草稿/非预发布）；master push CI `51319164373` SUCCESS、tag publish run `51321638418`
  SUCCESS。
- **0.80.15 阶段交付 #183 · 生产 0.80.15-daade341c471（2026-12-22 UTC）**：master `daade34` 合并阶段
  交付 PR #183（`release/stage-0815`），交付 #181 `lint-staged` 17.7.0→17.7.1 与 #182 `vue-tsc`
  3.4.3→3.4.4 及文档更新；版本 0.80.15；生产 `0.80.15-daade341c471`，commit
  `daade341c4715bf5c858cd6455e1071a1d6bab7a`，entry `/assets/index-CInkCKlp.js`，indexSha256
  `6f946d453b666e3d78c682d29b1626853ab2119078bb974e9d4f755497d76d8b`，createdAt
  2026-12-22T01:31:37.908Z；访问主机二十一版在盘（staging `--keep 5`），回滚目标 `0.80.14-bbf14d403a7c`；
  annotated tag `v0.80.15` → `daade34`；GitHub Release `v0.80.15`（01:32:06Z，Latest，非草稿/非预发布）；
  master push CI `50940409525` SUCCESS、tag publish run `50944514594` SUCCESS。
- **第二次出口 IP 事故 · CIDR 放宽（2026-12-22T01:27Z）**：build host SSH 出口 IP
  `115.209.175.7` → `183.152.139.229`，而 `authorized_keys` `from=` 仍钉单 IP，0.80.15 首次发布
  SSH `Permission denied (publickey)`；将 `from=` 放宽为两个观测 `/16` 池
  `183.152.0.0/16,115.209.0.0/16`（备份 `authorized_keys`、SSH 验证）后重跑 publish 成功并自动建
  Release。已知脆弱点：出口若移到第三个 `/16` 仍会被拒；尚无堡垒机。
- **Renovate #181/#182 合并（2026-12-22 UTC）**：develop 合入 #181 `lint-staged` 17.7.0→17.7.1
  （merge `869bbb5`，`package.json` + `pnpm-lock.yaml`）与 #182 `vue-tsc` 3.4.3→3.4.4
  （merge `f7bafc7`，仅 `pnpm-lock.yaml`）；两者均已过 24h `minimumReleaseAge`（2026-12-20 发布）。
  实现 lane 本地门禁全绿（frozen install / peers / type-check / lint / format:check / i18n / unit /
  build），评审通过；TypeScript 仍精确 6.0.3，`pnpm-workspace.yaml` 未动。合并前先把本地未推送的
  文档提交 `78d093e`（`docs/release.md` §3.6 计数修正）推到 `origin/develop`；develop head `f7bafc7`。
  Renovate PR 合并前须把 body 的 `- [ ] <!-- rebase-check -->` 改写为陈述句、由实现 lane 评论补
  fixed roles 行并附 evidence 评论（已连犯三次，见 `domains/ai-workflow/practices.md`）。
- **0.80.14 阶段交付 #179 · 生产 0.80.14-bbf14d403a7c（2026-12-20 UTC）**：master `bbf14d4` 合并阶段
  交付 PR #179（`release/terms-110-stage`，2026-12-20T08:24:44Z 合并），交付 develop PR #178 的条款
  1.1.0 法律镜像（merge `34983b8`，提交 `ec4e4c8`）；版本 0.80.14；生产 `0.80.14-bbf14d403a7c`，
  commit `bbf14d403a7ccec4133fbabaa7af72f8953e6566`，entry `/assets/index-Dy4gik2n.js`，
  indexSha256 `a411e49ddca12b02103280f6c8761cca7aa12896219518c70c6076a3b054943d`，createdAt
  2026-12-20T09:11:22.214Z；访问主机二十版在盘（staging `--keep 5`），回滚目标 `0.80.13-a83e863def9e`；
  annotated tag `v0.80.14` → `bbf14d4`；GitHub Release `v0.80.14`（09:11:55Z，非草稿/非预发布）；自动
  流水线 tag → Jenkins → 部署 → 验证 → Release 全程成功：master push CI `50601614111` SUCCESS、
  tag publish run `50605857534` SUCCESS。
- **0.80.14 生产独立复核（2026-12-20 09:13Z）**：`release.json` 报 `0.80.14-bbf14d403a7c` 与 commit
  `bbf14d4…`；线上 `/` 的 sha256 = `a411e49d…b054943d`（等于 `release.json` 的 `indexSha256`）；
  `index.html` 的 module entry = `/assets/index-Dy4gik2n.js`，该资源 200 `application/javascript`；
  `/` 返回 200 且带全六个安全头（含 `frame-ancestors 'none'`）；`/ctt-server/api/v1/config/public`
  返回 `termsVersion=1.1.0` ⇒ 前后端条款版本已对齐。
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
- **生产与发布现状（2026-12-25 复核）**：生产 `0.80.17-29344fbe1bf1`（2026-12-25T05:09:35Z 发布，
  自动流水线 tag → Jenkins → 部署 → 验证 → GitHub Release 全程成功）；回滚目标
  `0.80.16-ad7bd801ec86`；访问主机二十三版在盘（staging `--keep 5`）。
  Jenkins 启动脚本已固化 docker.sock 组权限与 eth0 MTU 1400（下次重建生效；当前运行容器仍需手动
  ACL/MTU，见 `docs/release.md` §2 item 3）；SSH `from=` 为 `183.152.0.0/16,115.209.0.0/16`。
  生产 `config/public` 的 `termsVersion` 已是 `1.1.0`（2026-12-20 09:13Z 核对），issue #177 可关闭。
- **CI 状态回源与合并后 watcher 规则（2026-12-17）**：主 agent 在 CI 已过后仍据旧工具输出反复报告
  「CI still pending / waiting」，用户截图指出后才更正。AGENTS §5 与 `docs/dev-handbook.md` §4.10 新增：
  CI/PR/release/队列状态必须说话前当场重查并引用 UTC 时间戳与 run/PR id；合并 master 阶段交付 PR 后
  立即取 master push run id 并起后台 watcher 再交发布 lane（不等已合并 PR 的 PR-run checks）；lane
  只接收 run id/事件，不接收「等 CI 绿」轮询；用户报告状态立即回源核实并更正记录。
  `domains/ai-workflow/practices.md`、`principles.md` P1、`meta.md` 同步；公共 `~/.omp/agent/AGENTS.md`
  §6 加通用规则。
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
