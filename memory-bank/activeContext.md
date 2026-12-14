- **生产发布 0.80.0 · PWA 上线（2026-12-16）**：`current` = `0.80.0-f8c72b5f9eb8`，entry
  `/assets/index-C_khcvCd.js`、`indexSha256 c2ba9d13…`；回滚目标 `0.79.3-4e2de7d00564` 在盘。内容：PWA（P7.9 ☑）、
  Sentry localhost 守卫（#60）、日额度 429 文案（#61）、Lighthouse 门稳定化（#65）、依赖五笔、master 同步（#69）。
  **PWA 边界**：`prompt` 更新、预缓存只含构建产物、无 runtime cache、denylist `/ctt-server` `/api` `/release.json`；
  已安装浏览器不会随回退降级（旧 release 无 `sw.js`），只能前滚或发 `VITE_PWA_SELF_DESTROY=1`（必须前缀
  `release.sh`、来自 current 未服务的 commit，发布后核对 `sw.js` ~608 B）；vhost 两个精确 location 各重复六头，
  宿主 `mime.types` 无 `webmanifest` ⇒ location 内 `default_type application/manifest+json`。
  **两条事故**：14 个 PR 带未勾项合并（AGENTS 已加合并前 `grep -c '^- \[ \]'` = 0）；Renovate 塞了发布 32 分钟的
  `eslint-plugin-playwright` 2.12.3，撞 pnpm 12 **内置** `minimumReleaseAge` ⇒ frozen install 红，回退 2.12.2（#68）。
  细节 → `domains/release/`、`domains/ai-workflow/`。
- **生产发布 0.79.3 + Sentry 端到端验收（2026-12-15）**：`0.79.3-4e2de7d00564`（commit `4e2de7d00564…`）
  落盘并翻链，entry `/assets/index-ClK0yU9j.js`、`indexSha256 1b9f9eb4…1969a845`、146 文件，**未 reload**；
  `0.79.2`/`0.79.1`/`0.79.0`/`0.78.3` 留作回滚。release 身份 `<version>+<shortsha>`（本次 `0.79.3+4e2de7d`）。
  生产页抛 `ctt-sentry-verify-0.79.3` → Sentry `javascript-vue` 记为 `JAVASCRIPT-VUE-2`，**P7.6 ☑、#8 关闭**。
  **CSP 教训**：首个带 DSN 的构建 SDK 捕获到错误却投递被拦——`connect-src` 缺 ingest origin；修复必须取
  **两处 CSP 的交集**（`index.html` meta + vhost 六个 location），只改 HTTP 头不够。vhost 备份
  `ctt-server.conf.bak-1797270556`；`VITE_SENTRY_DSN` 是仓库变量、`SENTRY_AUTH_TOKEN`（`org:ci`）是 secret；
  Developer 免费计划、无支付方式，超额丢弃事件不扣费。残差 `JAVASCRIPT-VUE-1` 已查明为本地 preview 事件，#60 修复。
- **生产发布 0.79.1（2026-12-14）**：`0.79.1-27bab0f216ea`（commit `27bab0f216ea…`）16:26:45Z 落盘并翻链，
  entry `/assets/index-BUEKeF2U.js`、`indexSha256 52b7b02b…`、145 文件，**未 reload**；回滚目标
  `0.79.0-b44a0cba1bdd` / `0.78.3-725cb9696062`。首次走 build host 临时 clone + `tar` 两跳；staging root
  实为 `/srv/ctt-web`，两处 runbook 偏差已写进 `docs/release.md` §1/§2/§3.3 与 `domains/release/`。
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
- **全项目安全审查（2026-11-04 · v0.75.2）**：两条只读安全评审（攻击面 / 认证会话）+ 自查（`pnpm audit --prod` 干净、
  无 `v-html`/`eval`、CSRF 双提交、重定向只放行 `requiresAuth` 的内部路径）⇒ 六项当场收口：
  **OAuth 回调不再接受"这个标签页没发起过的"令牌**（会话固定：`?accessToken=<别人>` 会把读者静默登进发送者账号）
  ⇒ 发起时写 tab 作用域的 `ctt.oauth-flow` 标记、回调先清 URL 再验标记 ✓；
  **刷新不再复活已结束的会话**（会话代数 + `sub` 不一致即拒 + 刷新后更新过期时间 + base64url 解码）✓；
  服务端错误体只在开发环境打印 ✓；导出文件名的非法百分号编码不再中断导出 ✓；通行密钥响应改走 `LoginResponseSchema` 校验 ✓；
  删除凭据与添加读同一道新鲜度门 ✓。**CSP 真相**：`index.html` 的 meta 无法承载 `frame-ancestors` ⇒ 点击劫持
  要靠 **HTTP 头**（手册 §8 有 nginx 片段），前端另加**帧守卫**（被嵌时不渲染，只给一句提示）✓。
  **第二轮（同日 · v0.75.3）发现即修**：`vue` 从 beta 通道换回稳定 **3.5.44** · API Key 默认 **90 天**过期 ·
  重发验证邮件对 `USER_007` 答成与真实发送**同一句话**（去掉账号枚举）· 通行密钥 `authenticatorSelection`
  **原样透传**服务端 · 「重新登录」会**注销服务端当前会话**（原来只清本地）。
  **刷新令牌已只剩 Cookie 一份（v0.76.0，后端 0.91.2 落地后当天接入）**：`/auth/refresh` 后端已允许
  `@RequestBody(required = false)` + 优先读 httpOnly `ctt_refresh_token`（HttpOnly · Secure · SameSite=Strict ·
  路径只到刷新端点）⇒ 前端不再存刷新令牌（登录/续期/OAuth/2FA 都不写），启动时删除历史键 `ctt_refresh_token`；
  续期请求**不带 body**，靠 `credentials: 'include'`。跨标签必须串行：`navigator.locks('ctt-refresh')`，
  否则同一枚单次令牌被两个标签各花一次 ⇒ 服务端判重放（`AUTH_009`）并撤销该账号全部会话；
  `429` 只按 `Retry-After` 重排重试、不登出，`AUTH_003/007/009` 与 `COMMON_003` 才结束会话 ✓。
  OAuth 回调因此只读 `accessToken`（刷新令牌由同一响应的 Cookie 落地），URI 不再携带任何刷新令牌 ✓。
  **代码评审后补**：回调的 fragment（第二步挑战）必须**先读再抹** URL（先抹就会把挑战一起清掉 ⇒ OAuth+TOTP 永远"已过期"）·
  启动遇 `429` 不再清会话 · 静默定时器不再取消限流重试 · 重试成功后重排静默刷新 · 会话列表拿不到时「重新登录」回退到 `logoutAll()` ·
  新增非凭据的会话提示键 `ctt_session`（仅 Cookie 的访问也能抬起会话）· API Key 对话框复位与 90 天默认一致 · 删掉两条死词条。
- **隐私与 Cookie 说明（2026-11-05 · v0.77.0）**：先研究再决定（CNIL 一手页面 + hCaptcha 自身 GDPR/DPA 页 + 仓库自查）⇒
  **不做同意横幅**：当前只写"严格必要"存储（认证与 CSRF、认证流程状态、用户自选的主题/语言/动效），CNIL 的豁免清单明确含
  "为保障认证机制安全、例如限制机器人访问尝试"与"界面个性化"；**hCaptcha 保留但限认证页**，说明页写明它是处理者、
  依据标准数据处理条款与 EU/UK 传输保障，未配 sitekey 则完全不加载。新增公开页 `/privacy`（存储表逐键列出 + 七节说明），
  三条入口（认证外壳页脚、安全页、条款对话框），法务内容迁到 `features/legal/content/`，中英条目与必需键由测试守住。
  **未闭合的缺口**：EDPB 2/2023、PECR reg 6、EUR-Lex 原文、德国 reCAPTCHA 判例状态均被 WAF/检索质量挡住，已记入交付报告。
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
- **两步验证（TOTP）登录（2026-11-01 · v0.73.0 · 未提交）**：契约取自 `ctt-server` 源码 —— 密码步骤 `202` +
  `LoginChallengeResponse(twoFactorRequired, challengeToken, expiresIn)`，第二步 `POST /auth/login/2fa`；
  OAuth 带 TOTP 时重定向 `/oauth/callback?twoFactorRequired=true#challengeToken=…&expiresIn=…`。
  `login()` 改**判别联合** `LoginResult`（`authenticated | two-factor`）⇒ "2xx 即已登录"这个假设交给编译器拦 ✓；
  store 遇 202 **不写 token、不拉 profile**，challenge 只存内存（单次有效五分钟，落盘只会给旧标签页一个可重放凭证）。
  新页 `/auth/login/2fa`：码与恢复码同一输入框、倒计时到点禁用；`AUTH_027` 就地报错**保留挑战**，
  `AUTH_026`/`429` 清挑战回登录，无挑战直访回登录，成功沿用 `resolvePostAuthTarget` ✓。
  **真正的坑（E2E 才暴露）**：`AUTH_026/027` 原被当成会话级 401 ⇒ 清令牌 + `UNAUTHORIZED_EVENT` ⇒ 第二步被踢回登录 ✗；
  与 `AUTH_010`/`USER_014` 同类，已归入 `RESOURCE_LEVEL_401_CODES` ✓。文档 → `docs/architecture.md`「Two-Step Login (TOTP)」✓。
- **两轴审查后的收口（同日）**：两个审查各一份上下文，独立跑 —— 都指向同一处 OAuth 守卫缺陷：片段缺 `expiresIn`
  时 `Number(null)` 得 0、`isFinite(0)` 为真 ⇒ 挑战被塞进 schema 后抛错、回调页转圈不跳 ✓。另修：`oauth_redirect`
  既没转发也没清理（受保护页的目的地丢失 + 残留会误导下一次登录）· 一步登录与登出不清残留挑战（直访第二步会看到死表单）·
  `redirectQuery` 去重成 `redirectQueryOf()` · 错误码改用 `extractErrorCode` · 删 6 处冗余内联 `font-feature-settings`
  （`.auth-root` 已继承同值，改后截图像素一致 ✓）。文档同轮：`dev-handbook` 的 `login` 返回类型、`architecture` 片段、
  mocks 的第二步骤契约常量 ✓。
- **真机联调通过（2026-11-01）**：后端在 `localhost:8080` 开着，我按自己的口径建了一个一次性账号（浏览器过 hCaptcha 注册 →
  mailpit 取验证链接 → 校验），再用密钥本地算 TOTP 打开 2FA（**该账号随后已删**：`DELETE /users/me` 200，旧 token → 404）⇒ 实测：
  密码登录 **202** + `challengeToken` → 前端落 `/auth/login/2fa` → 正确码 **200** 进看板、错码**就地报错不跳页**、**恢复码**同样能进 ✓。
  **新踩到的契约事实**：`/users/me/2fa/totp/start` 的 `currentPassword` 要 **base64**（明文得 `USER_014`），带口令账号缺它得 `USER_013`；
  注册/登录都强制 hCaptcha（`SECURITY_006`）。**未验**：OAuth 回跳带着 2FA 的那一段（需要你的 GitHub 账号，我不动）。
- **两步验证开启侧（v0.74.0）**：安全页多了 2FA 卡与三步向导 —— 密码 → 密钥 → 确认码 → 十串恢复码（勾选「已保存」才可关），
  关闭与重新生成共用一个字段（6 位判为动态码，其余当恢复码）；密钥那步给**二维码**（`qrcode.vue`，白底黑模块 + 4 模块静区）
  并保留复制退路 ✓。视觉上刻意与同页两张卡同表面，否则一眼就看出是后加的 ✓。
- **依赖边界重写（2026-11-01，用户指令）**：不再走授权制 ⇒ **多维度判断**（周下载 · 维护状态 · 传递依赖 · 安全 · 与项目架构贴近 ·
  选中即装最新版），并区分「做完就不动的基础件」与「没人维护的过时包」✓。
- **登录步骤切换的「闪」（2026-11-02 · v0.74.2）**：用户报"跳双因素认证刷整页"。逐帧取证推翻了重载与回退层两种猜测（卡片元素、
  左侧视觉面板都跨导航存活，路由块在导航提交前就解析完）。真因是**卡片高度差**：密码步 676px、验证码步 564px，卡片居中 ⇒
  一帧内整体缩 112px、下移 55px。修法：在 `AuthLayout.vue` 里切换前量旧高度、切换后把高度过渡到新值（220ms），结束后清掉内联高度；
  减少动效时由既有文档规则瞬间完成 ✓。**过渡加在可见表面 `.auth-card__inner` 上**（背景、阴影、内容都在它身上，外框只是包边 ⇒
  只动外框会让表面一帧跳到位）；E2E 逐帧断言采样表面：有动效 13 个中间高度、减少动效恰好 2 个；去掉过渡会红 ✓。
  动画中途再跳一步（如到步后立刻点返回）实测逐帧最大位移 19px、不回弹到钉死高度 ✓。
- **同一条抱怨的另一半：GitHub 登录那条路（同日）** —— 用户实际点的是「使用 GitHub 登录」。`/oauth/callback` 与 `/oauth/error`
  原是**顶层路由、不在认证布局里**，回调页在空背景上渲染整屏转圈，交换完成后再把整张卡片挂上去 ⇒ 这才是他们说的"整页刷新"✗。
  改法：`/oauth` 作为父级挂 `AuthLayout`，两个子路由路径不变（`/oauth/callback`、`/oauth/error`，providers 的地址不能动）✓；
  回调/错误/改邮箱三页去掉 `min-h-screen`（它会撑成视口高），改邮箱那页同时去掉"卡片套卡片"✓。
  守卫：`router/__tests__/parent-redirect.test.ts` 增加"OAuth 步骤必须在认证壳里且路径不变"的表级断言（恢复扁平路由会红）✓。
  **教训**：用户说"整页刷新"时，先看那条路由**挂在哪一层壳里**，别只看壳内的尺寸变化 ✗。
- **通行密钥需求已出（2026-11-03，待后端评审）**：`.omp/requirements/2026-11-03/passkey-alongside-totp.md` ——
  结论是与 TOTP/恢复码并存（GitHub/Google 同此），选「作主认证」单步登录，按「将来也能作第二步」设计数据与接口；
  安全门槛按 NIST 800-63B-4：UV 必查、UP 必查、挑战一次一用、同步凭据计数恒 0 不得判失败、不做 attestation 准入 ✓。
- **通行密钥前端已接（2026-11-03 · v0.75.0）**：后端 v0.90.0 的七个端点已落在 `lib/api/passkey.ts`；
  登录页「按钮 + 邮箱框条件式自动填充」——**只在聚焦或点击时取挑战**（匿名端点按 IP 限流 30/5 分钟，页面加载就取会烧穿）；
  断言成功走 `completeSignIn` 直接进看板，不经过验证码。
  安全页新增凭据卡片（列表 / 添加 / 改名 / 删除，`AUTH_031` 就地给"重新登录"、`AUTH_018` 就地给"不能删除最后一把"）；
  `AUTH_018` 全局映射仍是 OAuth 文案，卡片内单独映射 ✓。
  **第二轮（后端 v0.91.0）**：挑战模型加 `passkeyCount`，第二步页可「改用通行密钥」——`allowCredentials` 原样透传
  （第二步已知账号，发现型反而错）；`AUTH_032` 自动重取 options 重试一次，`AUTH_033` 就地提示且验证码仍可输，
  `AUTH_026` 清挑战回登录 ✓。
  添加对话框**不预填名称**：只给灰色占位符，读者自己填（机器名浏览器拿不到，猜出来的标签反而误导）✓。
  **失败必须出现在对话框里**（2026-11-03 用户报「点保存没反应」）：请求被 403 `AUTH_031` 拒时，提示原先只画在卡片上、
  被对话框挡住 ⇒ 现分三路：取消=静默；`AUTH_031`=关对话框、由页面横幅解释；其它=对话框内就地说明、名称保留 ✓。
  **「会话过旧」提到页面一层**（同日）：2FA 状态里有 `recentAuthentication`，通行密钥接口没有 ⇒ 通行密钥卡原先只能
  在失败后才知道。现由 `useRecentAuthentication`（复用 2FA 状态查询）供页面与两张卡共用，横幅只出现一次；
  两卡各自那行与两套文案删除，卡片只保留自己的动作 ✓。**卡片不合并**：因子与登录凭据是两件事，合并会让一张卡管两种生命周期 ✓。
  **回访自动提供**（2026-11-03）：localStorage 标记 `ctt.passkey-used` 存在时，登录页**直接开系统选择器**，
  没标记的人不被打扰；实测带标记 + 有凭据时无需点击即走完 options→assert ✓。标记有三处来源：主认证成功、**注册成功**、
  **第二步成功**——凡是"真的绑了或真的用了"就置位，删掉最后一把清位。
  规则只有这一条：**在别处绑过、这台机器从没用过**的浏览器不会自动弹（跨设备同步的凭据也走不进去）。
  通行密钥两个端点都**不带验证码**（服务端只按 IP 限流）✓。
  E2E 用 CDP 虚拟认证器：**必须先按 rpId 种一把可发现凭据**，否则 `credentials.get()` 永远不回应（探针实证）✓。
- **通行密钥第二步修复 + 请求失败兜底（2026-11-05 · v0.77.4–v0.78.0）**：第二步端点写成了 `/auth/login/2fa/passkey/*`，
  服务端只有 `/auth/2fa/passkey/*` ⇒ 未知路径被安全层拦成 403 ⇒ 浏览器**从未被叫起**（界面只显示 `failed=FetchError`）。
  判定口径（`v3/api-docs` + curl：存在但未授权 = 401 + 业务码，不存在 = 403）已写进 R41 ✓。
  仪式顺序改为「先让认证器自报，被拒再按服务端名单重试」，归属由服务端在 assert 时判定 ⇒ 名单过期不再让浏览器空等 ✓；
  在飞仪式用集合跟踪，`cancel()`/卸载**全部** abort（条件式请求活过整页，页面切换不销毁它）✓；
  第二步页的诊断小字**从界面移除**，诊断只进控制台 ✓。
  **兜底层**：`reportOperationFailure`（唯一入口）+ `MutationCache` 兜底网 + `unhandledrejection` 末级 ⇒
  会说话的处理器用 `markFailureReported` 认领，避免"一句映射文案 + 一句通用文案"两条提示（调用点的 `onError` 对缓存层不可见，已实测）✓；
  未映射的错误码改为回通用句（原样打印码本身，属 R35 违反，中央修）✓。
  **两轴审查**：4 组硬问题已修（码泄露 / 漏认领 / 两处陈旧 JSDoc / 两处失效认领）；已知限制：缓存兜底**现无活路径**
  （每条 mutation 都已有处理器），"会说话"只在库层证明，浏览器层证明的是"不重复"与窗口级兜底 ✓。
- **P7 启动（2026-12-13）**：按并行矩阵派活，主 agent 不再先写代码。矩阵在 `.omp/plans/p7/dispatch.md`；
  四个 wave-1 lane：p71 CI(#3) · p74 体积/性能(#4) · p75 安全与隐私(#6) · p78 运维文档(#5)，
  worktree 在 `.worktrees/<lane>-impl`。wave-2：p72 发布(#7) 等 p71，p76 Sentry(#8) 等 p74。
- **实测量到的硬失败**：生产构建首屏 JS **508.0 kB gzip**（预算 200 kB）。构成：vendor-echarts 202.5 · vendor 194.0 ·
  feature-auth 83.2（`App.vue` 静态 import `TermsDialog`）· feature-dashboard 23.6（entry 里有一条
  `import{ T } from feature-dashboard` 的静态边）· 其余合计 ~5。p74 负责真正削减，不靠抬预算。
- **阻塞（用户侧）**：Project 看板（`gh` token 缺 `read:project`）·
  生产的 edge/sudo 切换（走 `ctt-sudo-ops:0.0`）。
- **P7.3 生产认证**：issue #2 已关闭（OAuth / Passkey / TOTP / 恢复码四条 PASS），两条 follow-up 见 `progress.md`。
- 验证（最近一次全量 **2026-12-13**；`check:i18n` 于 2026-12-14 复跑 **1124 键** ✓）：单测 **1803** ·
  E2E **194** · type-check / build / `pnpm lint` 零输出 ✓。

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
- 归档惯例：维持 200 行上限，溢出即裁剪 ✓。
