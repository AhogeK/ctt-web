# activeContext trim — 2026-12-16（三）

`activeContext.md` 为容纳依赖合并 #72/#85、待办 #101 与外部 AGENTS.md 审查条目而移出的两节原文。

- **生产切流 0.80.0-c2e1c7a7308b · 依赖刷新 #75（2026-12-15）**：线上 `release.json` 实读 `0.80.0-c2e1c7a7308b`
  （master `c2e1c7a`、PR #78 过滤式同步；entry `/assets/index-BPBPxx6E.js`、`indexSha256 33af9562…`、createdAt
  15:31:02Z；七版在盘、回滚前驱 `0.80.0-f8c72b5f9eb8`）。PR #75（`bbebdb4`）：vue 3.5.47 · vue-i18n 11.5.0 ·
  vue-echarts 8.4.0 · vue-sonner 2.1.0 · vite-plus 1.10.0 集群 · vitest 5.1.2 · jest-dom 8.0.0 · jsdom 31.3.0；
  `vue-router` 当时精确钉 5.4.0 规避 #77（已于 2026-12-16 解钉，见上）；pnpm 12.11.2 内置
  `minimumReleaseAge` 24h ⇒ 过新包 frozen install 被拦。#73 文档同步 / #74 记忆同步已合。

- **文档同步 #73 + 生产健康与计划漂移审计（2026-12-15/16）**：PR #73（`eb0e837`）把 README /
  `docs/operations.md` / `docs/release.md` / `docs/security.md` / 开发计划的现状声明同步到线上
  `0.80.0-f8c72b5f9eb8`（六版在盘、回滚前驱 `0.79.3-4e2de7d00564`、切流后五笔发布；历史演练记录未改）。
  计划漂移审计查出 **7 处过期陈述**，同 #73 修掉（Renovate 历史纠正 #62/#63/#66/#67/#68；0.80.0 相关日期
  统一为 **2026-12-15**）。0.80.0 生产健康审计通过：`release.json` 与 `index.html` hash 一致；六安全头覆盖
  `/`、`/assets/*`、404、SPA fallback 及 `/sw.js`、`/manifest.webmanifest`（后两者 `no-cache`、MIME 正确）。
