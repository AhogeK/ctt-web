# ai-workflow practices trim — 长操作与产物原文（2026-09-21/10-02）

`memory-bank/domains/ai-workflow/practices.md` 为容纳 2026-12-16 PR hygiene / release-age 规则而移出的原文。

## 长操作不许静默阻塞（2026-09-21 用户反馈 ✗ "以为你会话卡了，差点停掉"）

**超过 ~30 秒又无法自证进度的步骤：先挂后台 + 一句话告知**（"我挂后台 ✓ 好了贴结果 ✓"）✗ 否则他看到的就是"没动静" ✗ · `bash` 用 `async: true` ✓ · 服务用 `hub start`
✓ · `eval` 必设 `timeout` 且**自带上限** ✓。
**嵌套 omp 探针能做通 ✓（实测 34s 跑完 ✓）：四件套缺一不可** —— scratch cwd ✓ · 项目级 `.omp/mcp.json` 把 MCP 全 `enabled:false` ✓（真凶是启动时
`npm exec chrome-devtools-mcp@latest` ✓ 拉 MCP 卡住 ✓）· **`timeout -k 5`（必须 `-k` ✗ 嵌套 omp 忽略 SIGTERM ✓ 只写 timeout 会永久挂
✓）** · `stdin=/dev/null` ✓ · **`--no-session`（必须 ✗ 否则它会按 cwd 续上最近会话 ✓ 与本会话同时写同一个 jsonl ✓ → "Session file changed
before rewrite" ✓）** ✓。 **验证前先确认「你测的就是新产物」** ✗✓（2026-09-21 两次假失败）：`pnpm preview` **不构建** ✗（吃旧 `dist/` ✓）→ 先
`vp build` ✓；长跑的 dev server 模块图会漂移 ✓ → `curl localhost:5173/src/…` 看它吐新码还是旧码 ✓。旧产物曾让我把已修好的东西判成「还坏着」✗。
