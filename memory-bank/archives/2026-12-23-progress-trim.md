# Progress trim — 2026-12-23

> 2026-12-23 从 `memory-bank/progress.md` 移出（为 0.80.16 切流记录腾出 200 行上限）。

## 生产切流 0.80.13-a83e863def9e（2026-12-20 UTC）
- **0.80.13-a83e863def9e**：master `a83e863` 合并阶段交付 PR #176（`release/vscode-copy-stage`）；
  交付 #173 `lighthouse` 13.9.1（lockfile-only，`91ec05e`）与 #175 VS Code 扩展文案（#174 关闭）；
  版本 0.80.13；entry `/assets/index-xRH_budv.js`、indexSha256 `08dd9252…86d032`、createdAt
  2026-12-20T08:01:46.641Z；访问主机十九版在盘、staging `--keep 5`；回滚目标 `0.80.12-9fff17017e7f`；
  tag `v0.80.13` → `a83e863`；GitHub Release `v0.80.13`（08:02:20Z，非草稿/非预发布）；master push
  CI `50598183832` SUCCESS、tag publish run `50599328713` SUCCESS；自动流水线全程无手工干预；生产验证 PASS。
- **VS Code 扩展文案（#174/#175）**：Marketplace 列表名 "Code Time Tracker for VS Code"，pre-release
  0.15.7，未上 Open VSX，依赖 JetBrains 插件共享 SQLite，需 VS Code ^1.137.0，macOS arm64 已验证，未签名。
- **条款 1.1.0 镜像（#178，`34983b8`）**：ctt-server `0014abe0` 升 1.1.0（Editor Plugin 覆盖 JetBrains +
  VS Code，第三方条款按提供方区分，AUTH_019 流程）；前端文案已合 develop，但生产后端仍 1.0.0 ⇒ 不得
  随前端发布，issue #177 开启到后端生产 1.1.0；watcher 每 2 分钟轮询生产 `termsVersion`（后端翻转后才
  发布前端文案，顺序见「生产切流 0.80.14」）。
- **文档**：记录 live release `0.80.13-a83e863def9e`（README、operations、release、security）。
- **依赖**：本轮仅 #173（#162/#163/#164/#166/#167/#169/#170 已在前次记录）；#173 只改 lockfile 把直接
  devDependency `lighthouse` 解析到 13.9.1，Lighthouse 门禁仍跑 `@lhci/cli@0.18.0` 钉的 13.9.0。
- **生产现状（当时）**：`config/public` 的 `termsVersion` 仍 `1.0.0`；条款 1.1.0 于 0.80.14 上线（见下节）。
