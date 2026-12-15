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
| Production Deploy                 | 🚧 Partial (cutover 2026-12-13 · 0.80.0 live 2026-12-15) | 1.0.0          |

## E2E Coverage

- [x] **v0.42.2 (2026-09-14)** 成就页与排行榜页补 E2E（此前零覆盖）：真实路由/query/DOM，每条**注入缺陷验证可证伪**；
  几何用 `getBoundingClientRect` 反算（jsdom `getBBox()` 全 0）。chromium 75/75。

## 第六阶段 S4b：账号与安全的界面（2026-10-28 · 随 v0.71.0 发布）
- 原文 → `archives/2026-12-16-progress-trim-4.md`。

## 两步验证登录（2026-11-01 · v0.73.0）
- **契约回源**（源码 ✓）：密码步骤 `202` + 挑战对象；第二步 `POST /auth/login/2fa`；OAuth 回跳用 query 标记 + 片段带挑战 ✓。
- **`login()` 改判别联合** `LoginResult = authenticated | two-factor`（`202` 信封里没有 token ⇒ 交给编译器拦）· store 遇 202
  **不写 token、不拉 profile** · challenge 只存内存（单次五分钟，重载无法兑现 ⇒ `AUTH_026`）✓。
- **新页 `/auth/login/2fa`**（码与恢复码同框 · 倒计时到点禁用）：`AUTH_027` 就地报错**保留挑战**；`AUTH_026`/`429` 清挑战回登录；
  无挑战直访回登录；成功后沿用 `resolvePostAuthTarget`；OAuth 入口在回调页读到片段后先清 hash 再转**同一张页** ✓。
- **拦截器补一条（本轮真坑）**：`AUTH_026/027` 原落进通用 401 分支 ⇒ 清令牌 + 广播会话失效 ⇒ 第二步被踢回登录 ✗；与
  `AUTH_010`/`USER_014` 同为**资源级** 401 ⇒ 归入 `RESOURCE_LEVEL_401_CODES` ✓（E2E 先暴露，补 2 条单测守住）。
- **两轴审查（2026-11-01）**：两轴都抓到同一处 OAuth 守卫缺陷（缺 `expiresIn` ⇒ `Number(null)=0` 绕过 ⇒ 转圈）；另修
  `oauth_redirect` 不转发不清理 · 登录/登出不清残留挑战 · 2 处注释 · 2 处去重、6 处冗余内联样式 ✓。
- **真机联调（`localhost:8080` 实测）**：一次性账号开 TOTP（密钥本地算码）⇒ 真实 `202` + `challengeToken` 落第二步；正确码 200 进
  看板、错码就地报错、恢复码也能进 ✓（账号随后已删）。坑：`2fa/totp/start` 的 `currentPassword` 也要 base64，注册/登录强制 hCaptcha。
- 全量：单测 **1677** · E2E **178** · type-check / build / lint 零输出 / `check:i18n` 1004 键 ✓。

## 两步验证开启侧（2026-11-01 · v0.74.0）
- 安全页新增 2FA 卡 + 三步向导（密码 → 密钥 → 确认码 → 恢复码）+ 关闭/重生成/重设共用「码或恢复码」字段；恢复码只出现一次，
  勾选「已保存」才允许关闭 ✓。**二维码**用 `qrcode.vue@3.11.0`：canvas + 白底黑模块 + 4 模块静区（选型数字见 techContext）✓。
- **状态用信号不用标签**：`On/Off` 由徽标改成「圆点 + 词」（文档里 Success Pill 本就是圆点）——开=实心点，关=空心环；
  图标底色改用文档的**安全紫** `#7a7fad`（新增 token `--color-security`），免得安全控件借品牌色被读成行动号召 ✓。
- 全量：单测 **1717** · E2E **181** · type-check / build / lint 零输出 / `check:i18n` 1068 键 ✓。

## 登录步骤切换不再跳（2026-11-02 · v0.74.2）
- 密码路径：实测排除整页重载与 Suspense 回退，真因是**卡片高度差**（676 → 564）+ 垂直居中 ⇒ 一帧内缩 112px、下移 55px ✓；
  `AuthLayout.vue` 改为切换前量高度、220ms 过渡到新高度，减少动效由全局规则瞬间完成；E2E 逐帧断言，去掉过渡会红 ✓。
- **GitHub 路径另有真因**：`/oauth/callback` 与 `/oauth/error` 是顶层路由、不在认证布局里 ⇒ 回调页在空背景上整屏转圈，
  之后整张卡片才出现。现挂进 `/oauth` 父级（路径不变），三页去掉 `min-h-screen`，改邮箱页去掉卡片套卡片；表级断言守之 ✓。

## 通行密钥前端接入（2026-11-03 · v0.75.0）
- 后端 v0.90.0 交付发现型通行密钥；前端补登录入口与安全页管理，密码/TOTP/恢复码/OAuth 一条未动 ✓。
- 匿名取挑战按 IP 限流（30/5 分钟）⇒ 不用通行密钥的访客不取；回访者（标记）加载即开；两端点都不带验证码 ✓。
- 修复「点保存没反应」：`AUTH_031` 关对话框、其它失败就地说明；「会话过旧」提为横幅。第二步页：提交时校验 ·
  中性失败提示 · 先自报再退回名单 · 在飞仪式统一中止 · 诊断只进控制台。
- 后端 v0.91.0 交付「通行密钥作第二步」（`passkeyCount` 两处来源、`allowCredentials` 透传）；修「不自动弹」三处置位 ✓。
- E2E：CDP 虚拟认证器 + 预种 resident 凭据；注册用例先走按钮 ✓。全量：单测 **1775** · E2E **190**。

## 请求失败兜底（2026-11-05 · v0.78.0）
- 31 个 mutation 定义 / 80 处调用；全局层此前只 console.error ⇒ 无处理器即静默。
- 统一入口 `reportOperationFailure` + `MutationCache` 兜底 + `unhandledrejection` 末级；会说话的处理器标“已报”，
  取消与 `AUTH_001` 静默，同一文案 4 秒内一条；E2E 证明“处理过的一条、未处理的一条”。

## P7 工程化（2026-12-13 起）
- 启动门生效：先矩阵后派活（`.omp/plans/p7/dispatch.md`），主 agent 只做拆解/验收/合并协调。
- 首屏 JS 实测 **508.0 kB gzip** vs 预算 200 kB；根因是两条静态 import 边（`App.vue` 的 `TermsDialog`、
  entry 里对 `feature-dashboard` 的单符号 import）把 auth/dashboard/echarts 拖进首屏。
- 建于 #3/#4/#5/#6/#7/#8 六个 issue；wave-1 四 lane 并行，wave-2 依赖 CI 与体积 lane 合并后再派。
- AGENTS 增加「启动门」与外部研究边界（用户当场指令：主 agent 不先写代码；Gemini 作为第二意见通道）。

- **0.78.2 / 0.78.3（2026-12-13）**：#23 条款弹窗一次化（token 代次门禁 + 同步落盘 + 启动恢复）、#24 资料页单一来源
  （`profileStatus` + `useEmailVerification`）；均双评审 PASS、全量单测 1831/1840、各自 E2E 可红。
- **master 与 develop 收口（#25 + #26）**：master 落后 1275 / 领先 863 / 748 文件 ⇒ 过滤式单次同步到 0.78.3，
  再删除遗漏的 `.plans/`；master 首跑完整 gate 通过，代价是同步点只能在落点定位缺陷，之后恢复逐笔 cherry-pick。
- **P7.7 生产切流（2026-12-13 · v0.78.3-725cb9696062）**：SPA 改由前端发布到接入主机 `dogyun-hk`（VM81171）
  `/var/www/ctt.ahogek.com/current`；vhost `ctt-server.conf`、`open_file_cache` 未设（默认 off）、六个安全头在六个 location
  各重复整组；家庭边缘 Caddy 只代理 `/ctt-server/*`（静态 root = 死配置）。回滚 = 翻符号链接、不 reload；
  演练 15:52–15:53Z 四翻均以 `release.json` + entry 200 验证，15:54Z 一次瞬时 `TLS unexpected eof` 重试即净。
  细节入 `domains/release/`（新建）。

## 发布 0.78.3 → 0.79.0（2026-12-13）

| Version | Carried |
| --- | --- |
| `0.78.3-725cb9696062` | 切流构建：SPA 改由前端发布到接入主机 `dogyun-hk`；回滚 = 翻符号链接、不 reload |
| `0.79.0-b44a0cba1bdd` | opt-in 错误上报 · 落地页能力数更正（24 → 34）· `rollback.sh` 用法与解析器一致 |

- **0.79.0 可观测性**：Sentry SDK 在 mount 后、且仅在配置 `VITE_SENTRY_DSN` 时加载（无 DSN 的构建不带 SDK chunk）；
  发送前洗凭据、Cookie、`ctt` 存储令牌、邮箱与 2FA 字段；事件名带包版本与构建 commit；source map 只在 master push 上传。
- **落地页更正**：能力条说 24 个盘面，实际是 **34**（六个界面排行 × 各自支持的周期；GROWTH 仅 API）✓。
- **rollback 用法**：`--help` 曾列出 `release.sh` 的 `--repo`，而 rollback 不接受它 ⇒ 改说根默认脚本所在 checkout；
  测试断言每个 advertised `--flag` 都被接受、`--repo` 失败且不碰 `current` ✓。
- **切流实测**：`0.79.0` 于 17:35:35Z 落盘、17:36:11Z 翻链，未 reload；`0.78.3` 作为上一目录保留。

## 2026-12-14：master 守卫 · captcha 语言 · 品牌全称 · Renovate

- **#47 `219b528` master 同步守卫**：`scripts/check-master-clean.mjs` 按 `AGENT_ONLY_PATHS`（11 条）逐条点名，
  6 条 node 测试进 `test:unit`，清单在脚本 / `AGENTS.md` / `docs/release.md` 三处逐字一致；入口用
  `realpathSync` 比较堵 symlink fail-open。master `fa7308f` 清 701 个 agent 文件（1300→599），守卫答 CONFIRM。
- **#48 `77219e3` hCaptcha 跟随界面语言**：`zh-CN`/`zh-TW` → `zh` 的映射只在 `src/lib/hcaptcha/` 一处；切语言时
  移除并重注入 api.js、清 `window.hcaptcha` 与旧 token；跨路由 mount 先核对已载语言；两次加载都失败时 widget 内
  给重试按钮与本地化 `role=alert`（i18n 1124 键两侧对齐）。**库的 load promise 只 settle 一次**是重挂载空白的真因
  （`VerifyCaptchaFailure` 独立复现）。
  残余：首屏脚本被永久阻断（rejected promise）只能整页刷新，已写进 PR body。
- **#49 `35350aa` 品牌全称**：用户可见处 CTT → Code Time Tracker（五个认证视图 + 两条 i18n）；Passkey 的
  `rp.name` 真实值来自 ctt-server `application.yaml:252`，前端只透传；ticket 示例 `CTT-42` 与内部记录保留。
- **#51 `dee2803` Renovate**：`config:recommended`；TypeScript 更新禁用（TS 7 断 vue-tsc）；vite-plus 集群、
  tailwind 成对、actions major 分组；统一 `chore(deps)`；zod 用 `prBodyNotes` 提示 `allowedVersions.zod`；
  `ignorePaths` 17 条。**边界**：Renovate 只读默认分支 master 的配置 ⇒ 先同步到 master 再安装 App（owner 操作）。
- **issue #2 生产验收已关闭**：GitHub OAuth / Passkey / TOTP / 恢复码四条 PASS；follow-up 两条 —— 关闭 2FA 后的
  单步登录待 #48 部署后复跑；真实 token 注册正向路径未独立复跑。

## 发布 0.79.1（2026-12-14）

- **0.79.1-27bab0f216ea**：16:26:45Z 落盘、翻链，entry `/assets/index-BUEKeF2U.js`、`indexSha256 52b7b02b…`、
  145 文件；三处同值、未 reload。内容：hCaptcha 跟随界面语言 · 认证视图全称 · Renovate · 依赖安全更新。
- **runbook 偏差（已改文档）**：staging root 实为 `/srv/ctt-web`；build host 无 checkout、无到接入机的 `ssh`
  ⇒ 临时 clone `origin/master` 目标 commit（先 `check-master-clean`）+ `tar` 两跳传输。

## 发布 0.79.3 · P7.6 收口（2026-12-15）

- **0.79.3-4e2de7d00564**：entry `/assets/index-ClK0yU9j.js`、`indexSha256 1b9f9eb4…1969a845`、146 文件；翻链未 reload；
  `0.79.2`/`0.79.1`/`0.79.0`/`0.78.3` 留作回滚。master 同步 #58（`4e2de7d`）；首次构建漏注 DSN 已删坏产物重建。
- **Sentry 端到端**：生产抛 `ctt-sentry-verify-0.79.3` → `JAVASCRIPT-VUE-2`；release `<version>+<shortsha>`；
  source map 只在 master push 由 `SENTRY_AUTH_TOKEN`（`org:ci`）上传；#8 关闭，P7.6 ☑。
- **CSP 缺口**：`connect-src` 缺 ingest origin ⇒ SDK 捕获但投递被拦；修复取两处 CSP 交集（meta + vhost 六 location），
  只改头不够。备份 `ctt-server.conf.bak-1797270556`。**计费**：Developer 免费、无卡，超额丢弃不扣费。
- **已修复（0.80.0）**：`JAVASCRIPT-VUE-1` 是本地 preview 事件（`localhost:4173`），#60 已让 localhost 不加载 SDK。

## 发布 0.80.0 · PWA 与门禁稳定化（2026-12-15）

- **0.80.0-f8c72b5f9eb8**：entry `/assets/index-C_khcvCd.js`、`indexSha256 c2ba9d13…`；回滚目标
  `0.79.3-4e2de7d00564` 在盘。内容：PWA（P7.9 ☑）· #60 · #61 · #65 · 依赖五笔 · master 同步 #69（`f8c72b5`）。
- **PWA 边界**：预缓存只含构建产物、无 runtime cache、denylist `/ctt-server` `/api` `/release.json`；vhost 两个
  精确 location 各重复六头，manifest MIME 用 location 内 `default_type` 修（共享映射未动）。**回退 caveat**：
  已安装浏览器不回退到无 `sw.js` 的旧 release，只能前滚或 kill switch（`release.sh` 前缀 + 未服务的 commit，核对 stub）。
- **门**：#65 起 3 次取 TBT median、按 profile 分目录逐个 assert；master 门 ~9 → ~15–17 分钟。
- **教训**：14 个已合 PR 带 `- [ ]` 合并（AGENTS 加合并前 `grep -c '^- \[ \]'` 必须 0）· Renovate 推了发布 32 分钟的
  `eslint-plugin-playwright` 2.12.3，违反 pnpm 12 **内置** `minimumReleaseAge`（不是 workspace 规则）⇒
  develop frozen install 红，回退 2.12.2（#68）。

## 生产 0.80.0-c2e1c7a7308b · 依赖刷新 #75 · issue #77（2026-12-15）
- **线上 0.80.0-c2e1c7a7308b**：master `c2e1c7a`（PR #78 过滤式同步），entry `/assets/index-BPBPxx6E.js`、
  `indexSha256 33af9562…`、createdAt 15:31:02Z；七版在盘，回滚前驱 `0.80.0-f8c72b5f9eb8`。
- **PR #75（`bbebdb4`）**：vue 3.5.47 · vue-i18n 11.5.0 · vue-echarts 8.4.0 · vue-sonner 2.1.0 ·
  vite-plus 1.10.0 集群 · vitest 5.1.2 · jest-dom 8.0.0 · jsdom 31.3.0；`vue-router` 精确钉 5.4.0。
- **issue #77**：vue-router 5.5.0+ 同 URL reload 恢复滚动 ⇒ 落地页 reveal e2e 两测失败；曾钉 5.4.0，PR #91 解钉 5.7.1（见下）。
- **pnpm `minimumReleaseAge`**：12.11.2 内置 24h，过新包在 frozen install 被拦；#70 等满 24h 门后合并（见下），#72 待清。

## 文档同步 #73 与审计（2026-12-15/16）
- **PR #73（`eb0e837`）**：README / `docs/operations.md` / `docs/release.md` / `docs/security.md` 与开发计划同步到
  线上 `0.80.0-f8c72b5f9eb8`：六版在盘、回滚前驱 `0.79.3-4e2de7d00564`、切流后五笔发布；历史演练记录未改。
- **计划漂移审计**：7 处过期陈述由 #73 修正（Renovate 历史改为 #62/#63/#66/#67/#68；0.80.0 日期统一 2026-12-15）。
- **0.80.0 生产健康审计通过**：`release.json` 与 served `index.html` hash 一致；六安全头覆盖 `/`、`/assets/*`、
  404、SPA fallback 以及 `/sw.js`、`/manifest.webmanifest`（后两者 `Cache-Control: no-cache`、MIME 正确）。

## SonarQube Cloud 接入（2026-12-16 · P7.9 收口）
- **owner 侧完成**：org `ahogek`（Free 计划、无支付方式）；GitHub App 仅授权 `ctt-web` 仓库；项目
  `AhogeK_ctt-web`（公开）AutoScan 零配置 ⇒ 无 `SONAR_TOKEN`、无 CI/工作流改动、无 `sonar-project.properties`。
- **首轮分析**：63k LOC · 117 open issues（Overall code）· 重复率 8.9% · 覆盖率暂无数据 · 安全评级 C ·
  1 条分析 warning · 质量门禁未计算；推送自动分析，PR 新推送同跑。详见开发计划 P7.9。

## 依赖收口 #70/#83 · master 同步 #86/#84（2026-12-16）
- **PR #83（`734160e`）**：`eslint-plugin-oxlint` `~1.97.0 → ~1.98.0`（devDependency，本地门禁绿，24h 门满足）。
- **PR #70（`af0d787`）**：`eslint-plugin-playwright` `2.12.2 → 2.12.3`（devDependency；等满 pnpm 内置
  `minimumReleaseAge` 24h 门，18:47Z 通过；本地门禁绿）。
- **PR #86（master `d2849dc`）**：master 只同步 develop 依赖清单（`package.json` + `pnpm-lock.yaml`）；
  master 全量 CI 绿 13m19s、SonarCloud 检查通过、`check-master-clean` 通过、与 develop 字节一致。
- **PR #84（master `d7dedd8`）**：`docs/dev-handbook.md` 补 SonarCloud AutoScan 说明；AutoScan 已在 PR/push 生效。
- **无生产重发布**：仅 devDependencies，bundle 未变。
- **Renovate 队列**：#72 `@lucide/vue` 1.92.0 清于 2026-12-16T06:10Z；#85 `tw-animate-css` 1.5.0 清于
  2026-12-16T08:07Z；`vue-router` 已解钉 5.7.1（PR #91 / #77 关，见下）。

## vue-router 解钉 5.7.1 · issue #77 关闭（2026-12-16）
- **PR #91（`d544fc8`）**：`vue-router` `5.4.0` → `5.7.1`；移除 Renovate hold 规则（回 vue ecosystem 组）；pnpm 12.29.0 见 #87。
- **根因/修法**：vue-router 5.5.0 将 scroll restoration 由内存 Map 改为 sessionStorage（同 URL reload 恢复滚动）；
  `e2e/landing/composition.spec.ts` 加 `loadFreshPage`（reload 前 `scrollTo(0,0)`，断言未改），已核实 reveal 渲染正确。
- **验证（PR head）**：frozen install · peers · type-check · unit 156 文件/1932 · lint · i18n · build · e2e 205 ✓。

## 工具链
- [x] **依赖更新（三轮）** `vp update -L`：TS7 每轮回退 6.0.3；vite-plus 1.3.0→1.4.0（vitest pin 仍 5.0.5）·
  新 peers 警告 = `@opentelemetry/api`（上游声明滞后）⇒ workspace 有界规则 · 未改版本号 · 详见 techContext · `53fd376`。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
