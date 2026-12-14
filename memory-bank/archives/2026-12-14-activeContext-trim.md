# activeContext trim — 2026-12-14

第六阶段 S4 系列与 2026-10-30 收口复核的原文，从 `activeContext.md` 移出。当前结论仍在
`progress.md`「第六阶段 S4b」与 `domains/backend-contract/`；此处只保留当时的逐字记录。

- **第六阶段 S4 的阻塞已解除（2026-10-28 核实）**：R1–R3 **不只是源码实现，线上也已部署** ——
  从线上 `/v3/api-docs` 直接核对到四个端点（`PATCH /users/me` · `GET /users/me/sessions` ·
  `DELETE /users/me/sessions/{id}` · `GET /users/me/export`），部署版本 **0.87.1** ✓
  ⇒ 计划里「等端点已可用通知」的前提**已过时** ✓ ⇒ 改为直接接线 ✓。
  **核对出的三处出入（以代码为准，改我们的记录）**：会话列表返回**裸数组**（非 `{sessions:[...]}`）·
  导出文件名 `ctt-export-<yyyy-MM-dd>.json`（带连字符）· **同名提交是 no-op**（不写库不审计，仍 200 + 资料）✓。
  核对报告 → `.omp/requirements/2026-10-28/account-security-r1-r3-report.md` ✓。
- **第六阶段 S4a 契约层（2026-10-28 · 随 v0.70.1 发布）**：账号与安全的后端接线已备好（端点线上可用 ✓）。
  新增 `LoginSessionSchema`（kind 枚举 · 可空字段保键）/ `UpdateProfileRequestSchema`（**复用注册正则** ⇒ 前后端同一条规则 ✓）·
  API 四函数（改显示名 / 会话列表 / 吊销 / **导出按 blob 不解析**）· store 补 `termsVersion` / `emailChangePending` + `applyProfile` +
  **两者进 `clearAuth` 重置**（否则登出后残留上一个账号的条款版本 ✗）· 纯函数 `parseUserAgent`（返回 key 而非句子 ⇒ 界面可翻译 ✓）。
  **裁决**：ofetch 的 `responseType` 对成功体与错误体一视同仁、每请求错误钩子会顶掉全局钩子 ⇒ 导出用 blob 就拿不到错误码 ⇒
  401 走「清令牌 + 登出」的安全兜底（不是刷新重试 ✗）。代价：导出遇过期 token 会登出而非静默续期 —— 主动续期使它罕见且无数据损失 ✓。
- **第六阶段 S4b 完成（2026-10-28 · 随 v0.71.0 发布）⇒ 第六阶段收口**：新页 `/settings/security`（登录会话 + 数据导出）。
  撤销两条路径：顶栏登出吊销**全部**，安全页只吊销**那一条**，共用 store 的 `signOutLocally()` ✓。
  WEB 行标题由 UA 经词条派生（原文只作 tooltip）、PLUGIN 行用 `deviceName` + IDE 名；顺序与 `current` 原样渲染 ✓。
  顺带修：`UpdateProfileRequestSchema` 的英文硬编码文案 ⇒ 词条包惰性求值；`AUTH_020`/`AUTH_022` 补进错误码表 ✓。
  测试：单测 1646 · E2E 174 · 组件自己调 `useMutation` 时用 `mountWithQuery` 挂载（preview 不重建的旧 `dist` 陷阱也记进 progress）✓。
- **会话列表首版被退回后重做（同日）**：14 条同类会话把整页占满 ⇒ 改为**当前会话单独一行 + 其余按客户端归组**（计数 + 展开，
  组内逐条撤销）· 不做组级批量撤销（`DELETE` 限速 10 次/小时）· 页内说明「清 Cookie 未登出会留旧记录」✓。
  实测折叠后 14 条 = **97px**（旧版约 810px）· 窄屏 390 溢出 0、标题不截断 ✓；E2E 加高度护栏 ✓。
- **两轴审查（同日）**：14 条（Standards 8 · Spec 6）全部成立并已修 —— 最关键的是 **blob 请求读不到错误码**
  （导出 429 文案从未生效 ✗）⇒ 改按 `statusCode` 分支 · 401 短路不再借重置链接文案 · 未识别 UA 不再折成一组 ✓。
- **批量撤销接线（2026-10-30 · 随 v0.72.0 发布）**：后端 0.88.0 的 `POST /users/me/sessions/revoke` 已接：
  折叠行「全部撤销」→ 确认 → 只报计数（`skipped` 不解释）；429 后按钮禁用一小时；重算列表走 `onSettled` ✓。
- **第六阶段收口复核（2026-10-30）**：计划自身五处失真已纠正（总览配色、章节标题、键数与部署版本、功能地图、依赖图）✓。
  **R4 通知偏好：否决（不做）** —— 用户指出周报会吃免费额度；评估后同意且理由更硬：后端只有三个身份类发信入口、
  **无全局配额保护** ⇒ 超额即「账号找不回」。连带关闭偏好域/时区/语言偏好与退订入口；重开前提 = 先做配额保护与分级。
  **R5 两步验证：契约已对齐（2026-10-30）** —— 对方接受方向、五项决策已定，并纠正我方 4 处（① 插件**只有 API key**，我方写成
  deviceId + refresh 是事实错误 ② 202 必须走统一信封 ③ `AUTH_026` = 挑战/setup 失效 ④ **`AUTH_025` 不会自动生效**：
  `getActiveUserRequired()` 接受 API key，全仓仅 `DELETE /users/me` 显式判 `authType`）。已回源逐条核实并改写文档；
  另提三条补充建议（`DELETE` 带 body → 改 POST disable · 启用/关闭时吊销其他会话 ·
  **启用时必须再验证身份**，否则攻击者用被劫会话绑自己的验证器后**重置密码也解不开**）⇒ 回函
  `.omp/requirements/2026-10-30/two-factor-auth-reply.md`，**未采纳则是一条挂着的安全缺口** ✓。
