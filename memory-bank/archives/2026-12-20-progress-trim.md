# progress archive — 2026-12-20 trim

原 `memory-bank/progress.md` 中 0.80.3 与 0.80.5 切流条目原文（裁剪前逐字）。

## 生产切流 0.80.3-1bc191a2a982（2026-12-16）
- **0.80.3-1bc191a2a982**：master `1bc191a` 合并 PR #132（阶段交付：SonarCloud 仅 master 工作流、
  重发验证 hCaptcha token、API key 2FA code、仪表盘降动效与 tooltip 转义、可访问密码显隐切换、
  文档刷新）；entry `/assets/index-sCrT7EV5.js`、`indexSha256 5fd59875…7526a9`、createdAt
  2026-12-16T15:19:00.979Z；访问主机 11 版在盘，staging `/srv/ctt-web` 按 `--keep 5` 保留最新
  5 版；回滚前驱 `0.80.1-4cc1008d71f8`；生产验证 PASS。
- **文档**：`5dd8956` 记录 live release `0.80.3-1bc191a2a982`（README、operations、release、security）。

## 生产切流 0.80.5-1de137848f84（2026-12-17）
- **0.80.5-1de137848f84**：master `1de1378` 合并阶段交付 PR #140（交付 develop PR #139
  DashboardFilters 自定义范围标签改用共享 `Label` 组件 + 组件测试）；版本 0.80.5；entry
  `/assets/index-DEQoIrak.js`、`indexSha256 c14e821d…61a6ea`、createdAt
  2026-12-16T20:48:59.167Z；访问主机 13 版在盘，staging `/srv/ctt-web` 按 `--keep 5` 保留最新 5 版；
  回滚目标 `0.80.4-6c9f1ccab679`；生产验证 PASS。
- **tag/Release**：annotated tag `v0.80.5` 打在部署 commit `1de1378`，GitHub Release 同名。
- **文档**：`99ac462` 记录 live release `0.80.5-1de137848f84`（README、operations、release、security）。
