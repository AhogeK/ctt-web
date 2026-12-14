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
| Production Deploy                 | 🚧 Partial (cutover 2026-12-13 · 0.79.3 live 2026-12-15) | 1.0.0 |

## E2E Coverage

- [x] **v0.42.2 (2026-09-14)** 成就页与排行榜页补 E2E（此前零覆盖）：真实路由/query/DOM，每条**注入缺陷验证可证伪**；
  几何用 `getBoundingClientRect` 反算（jsdom `getBBox()` 全 0）。chromium 75/75。

## 第六阶段 S4b：账号与安全的界面（2026-10-28 · 随 v0.71.0 发布）
- **新页 `/settings/security`**（侧栏「安全」· 路由名 `settings-security`）：登录会话卡 + 数据导出卡 —— 账号范围内的资源，
  与外观页分开 ✓。
- **两条撤销路径**：顶栏登出走 `logoutAll`（吊销**全部**）；安全页只吊销**点的那一条**，再走共用收尾 `signOutLocally()`
  （清令牌/资料/缓存 → 提示 → 跳登录）✓ —— 原计划写「删除当前会话 = 走登出流程」，实做更精确，已记账 ✓。
- **列表首版被当场退回（同日）**：14 条会话全是同一客户端 ⇒ 三行一条 + 每行一个「撤销」占满整页 ✗。回源：服务端只返回未撤销
  且未过期的会话（上限 100、最近使用倒序）⇒ 14 条 = 14 次仍有效的登录（登出再登入算新的一次；清 Cookie 未登出则列到到期）。
  改法：当前会话单独一行 + 其余按客户端归组，组内才逐条撤销；实测 14 条折叠 = **2 行 / 97px**（旧版约 810px），窄屏 390 溢出 0 ✓。
- **行内信息**：WEB 标题由 UA **经词条**派生（原文只作 tooltip）；PLUGIN 用 `deviceName`，IDE 名接在种类行（同机多 IDE 是不同会话）·
  顺序与 `current` 标记原样渲染（不重排）· 导出 blob 原样落盘、文件名取 `Content-Disposition`、429 用导出自己的额度文案 ✓。
- **条款版本**：`GET /users/me` 优先，**只在为空时**才取 `publicConfig.termsVersion` 兜底 ✓。
- **顺带修**：`UpdateProfileRequestSchema` 硬编码英文文案 ⇒ 词条包惰性求值 + 复用注册文案；`AUTH_020` / `AUTH_022` 补映射 ✓。
- **测试**：单测 **1654** · `mountWithQuery` 辅助（真 QueryClient、关重试、每例新实例）· 关键断言已证能红 ·
  E2E **175**（含「九条会话 < 260px」高度护栏 + navigation 覆盖新节）· type-check / build / lint 零输出 / `check:i18n` 991 键 ✓。
- **两轴审查 14 条全部成立并已修**：最重的是 **blob 请求读不到错误码** ⇒ 导出 429 文案从未生效 ✗（改按 `statusCode` 分支，
  401 交拦截器）；另有未识别 UA 合并成一组、`AUTH_020` 文案过窄、凭证互斥说明缺失、按钮样式三处重复、`architecture.md` 清单陈旧；
  自查出撤销失败后列表不重算 ⇒ `onSettled` ✓。
- **批量撤销（2026-10-30 · 随 v0.72.0）**：后端 0.88.0 的 `POST /users/me/sessions/revoke`（去重后 ≤100 · 部分成功
  `{revoked, skipped}` · skipped 不区分原因 · 锁按 UUID 升序 · 10 次/时按账号）已接：折叠行「全部撤销」→ 确认 → 只报计数；
  429 按服务端 `Retry-After` 禁用（固定窗口 ⇒ 头即剩余秒数），并记住截止时间 ✓。
- **工具链陷阱（复发一次）**：`playwright.config` 的 `webServer` 只跑 `preview`、**不重建** ⇒ 直接 `playwright test` 拿旧 `dist` ✗
  ⇒ 一律走 `pnpm test:e2e`（内含 build-only）✓。

## 门禁：Sonar 等价规则进门禁（2026-10-28 · v0.70.1）
- IDE 的 SonarLint 报 `typescript:S7760` ⇒ 查得 `S7760` 属**闭源** SonarTypeScript，开源工具链没有实现 ✗，
  但 oxlint 有**行为等价**的 `unicorn/prefer-default-parameters` ✓ ⇒ 量误伤（既有代码**零命中**）+ 探针复现被拦 ⇒ 启用
  （`vite.config.ts` 的 `lint.rules`）；**不启用** `unicorn/no-null`（API 层刻意用 `null`）。否决 `eslint-plugin-sonarjs`
  （13 个传递依赖含重复 `typescript` · peer 风险 · **且不含 `S7760`**）；完整规则集只能走 SonarQube Cloud（记入第七阶段）。
  顺带把 `pnpm lint` 从 4 条 warning 清到**零输出** ✓。规则化为 **R39** · 事实入 `techContext` · 贡献者向 `dev-handbook` §4.5 ✓。

## docs/ 语种归位：开发手册改成英文（2026-10-28 · 纯文档轮 · 不升版本）
- 触发：`docs/` 是面向开源读者、项目约定写英文，但 `dev-handbook.md` 漂成中英混排（994 行里 313 行含中日韩字符，连标题都是）。
  做法：逐行译、**代码块只译注释**；校验用我自己的脚本（不采信子代理自述）：CJK 313 → **0**、全角标点 200 → **0**、
  行 976 → 994（+18 = 新增 §4.5）、表格只增不减、代码块 **代码层改动 0**、无死链 ✓。
  一处判断：§7.x 讲「怎么写中文文案」⇒ 中文例句改**英文释义**，精确原话以 `src/i18n/locales/zh-CN.ts` 为准 ✓。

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

## 表单校验文案（2026-11-02 · v0.74.1）
- 登录第二步空提交露出 `Invalid input: expected string, received undefined`：`z.string()` 基类型先于 `.min()` 跑，
  未触碰的字段是 `undefined` ⇒ 基类型失败、消息是 Zod 英文原文（与界面语言无关）✓。
- 修法：基类型与最小长度各写一次惰性消息；覆盖密码、2FA 码、确认密码、显示名、作用域、同意条款、API Key 名称、删除账号 ✓。
- 类级测试 `src/lib/schemas/__tests__/form-messages.test.ts` 守住"表单 schema 不得回退到 Zod 原文"（已证明会红）✓；
  同时把 `SetPasswordDialog.form.test` 里"断言出现 Invalid input"的错误预期改成词条句子 ✓。
- 审查补齐：`LoginForm` 邮箱文案改为惰性（切语言后消息跟随，单测比对两次提交 + 登录页 E2E 覆盖）；删除账号确认邮箱补基类型消息；
  `docs/dev-handbook.md` 与 `domains/i18n/practices.md` 的示例纠正为"基类型 + 规则各写一次" ✓。
- 邮箱文案顺序：格式检查不再替空值回答（注册 / 找回密码 / 登录 / 改邮箱四个字段改 `.pipe` 写法），两条旧断言改真；
  删除账号对话框补空提交单测（密码 / 确认邮箱两支）✓。
- 全量：单测 **1735** · E2E **185**（含 2FA 中英空提交、登录页跨语言空提交）✓。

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

## 全项目安全审查（2026-11-04 · v0.75.2）
- 攻击面干净；已修 OAuth 会话固定、刷新回写已结束会话、过期时间不更新、base64url 解码。
- 二/三轮：vue 3.5.44 · Key 默认 90 天 · 409 中性文案 · 选择透传 · 帧守卫 · 刷新令牌只留 Cookie。

## 请求失败兜底（2026-11-05 · v0.78.0）
- 31 个 mutation 定义 / 80 处调用；全局层此前只 console.error ⇒ 无处理器即静默。
- 统一入口 `reportOperationFailure` + `MutationCache` 兜底 + `unhandledrejection` 末级；会说话的处理器标“已报”，
  取消与 `AUTH_001` 静默，同一文案 4 秒内一条；E2E 证明“处理过的一条、未处理的一条”。

## 隐私与 Cookie 说明（2026-11-05 · v0.77.0）
- CNIL 豁免 + hCaptcha DPA ⇒ 不做横幅，限认证页并披露；补三处漏项、滑动续期与 30 天保留、图标改本地、收紧 CSP。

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
- **待观察**：`JAVASCRIPT-VUE-1`（对象当异常，含 `statusCode`/`statusMessage`）为真实事件，未排查。

## 工具链
- [x] **依赖更新（三轮）** `vp update -L`：TS7 每轮回退 6.0.3；vite-plus 1.3.0→1.4.0（vitest pin 仍 5.0.5）·
  新 peers 警告 = `@opentelemetry/api`（上游声明滞后）⇒ workspace 有界规则 · 未改版本号 · 详见 techContext · `53fd376`。

## Backlog
- [ ] **统计页手机端（10-11 · v0.55.29 · 待评估）**：列表/过滤栏/时长✓；热力图 ⇒ 条带（锚今天/整年）；周时段/柱/时段 ⇒ 减负（条/线/2×2）；悬停片/点选 ⇒ 不出/可恢复；桌面零变化；验证 ✓。
