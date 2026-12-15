# activeContext trim — 2026-12-16（二）

`activeContext.md` 为容纳依赖收口与 master 同步条目而移出的两节原文。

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
