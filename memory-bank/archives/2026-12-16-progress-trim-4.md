# progress trim — 2026-12-16（四）

`progress.md` 为容纳依赖收口与 master 同步条目而移出的一节原文。

## 第六阶段 S4b：账号与安全的界面（2026-10-28 · 随 v0.71.0 发布）
- **新页 `/settings/security`**（路由名 `settings-security`）：登录会话卡 + 数据导出卡。两条撤销路径：顶栏登出走
  `logoutAll`（吊销全部），安全页只吊销点的那一条再走共用收尾 `signOutLocally()` ✓。
- **会话列表**：服务端只返回未撤销且未过期的会话（上限 100、最近倒序）⇒ 首版 14 条三行一条被当场退回，改为当前会话
  单列 + 其余按客户端归组；折叠后 **2 行 / 97px**（旧版约 810px）。导出 blob 按 `statusCode` 分支（429 用额度文案）。
- **批量撤销（2026-10-30 · v0.72.0）**：后端 0.88.0 `POST /users/me/sessions/revoke`（≤100、部分成功、锁按 UUID
  升序、10 次/时），折叠行「全部撤销」只报计数；429 按 `Retry-After` 禁用并记住截止时间 ✓。
- **测试**：单测 1654 · E2E 175 · 两轴审查 14 条全部成立并已修（最重：blob 请求读不到错误码 ⇒ 429 文案从未生效）。
- **工具链陷阱**：`playwright.config` 的 `webServer` 只跑 `preview`、不重建 ⇒ 一律走 `pnpm test:e2e` ✓。
- 原文 → `archives/2026-12-14-activeContext-trim.md`。
