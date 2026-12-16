# progress trim 7 — 2026-12-13/15 工程化与发布原文

`progress.md` 为容纳 0.80.1-4cc1008d71f8 阶段交付与 2026-12-16 收口条目而移出的原文。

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
