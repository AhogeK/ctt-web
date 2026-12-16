# progress trim — 2026-12-16（五）

`progress.md` 为容纳依赖合并 #72/#85 与待办 #101 条目而移出的两节原文。

## 生产 0.80.0-c2e1c7a7308b · 依赖刷新 #75 · issue #77（2026-12-15）
- **线上 0.80.0-c2e1c7a7308b**：master `c2e1c7a`（PR #78 过滤式同步），entry `/assets/index-BPBPxx6E.js`、
  `indexSha256 33af9562…`、createdAt 15:31:02Z；七版在盘，回滚前驱 `0.80.0-f8c72b5f9eb8`。
- **PR #75（`bbebdb4`）**：vue 3.5.47 · vue-i18n 11.5.0 · vue-echarts 8.4.0 · vue-sonner 2.1.0 ·
  vite-plus 1.10.0 集群 · vitest 5.1.2 · jest-dom 8.0.0 · jsdom 31.3.0；`vue-router` 精确钉 5.4.0。
- **issue #77**：vue-router 5.5.0+ 同 URL reload 恢复滚动 ⇒ 落地页 reveal e2e 两测失败；曾钉 5.4.0，PR #91 解钉 5.7.1（见下）。
- **pnpm `minimumReleaseAge`**：12.11.2 内置 24h，过新包在 frozen install 被拦；#70 等满 24h 门后合并（见下），#72 待清。

## 文档同步 #73 与审计（2026-12-15/16）
- **PR #73（`eb0e837`）**：README / `docs/operations.md` / `docs/release.md` / `docs/security.md` 与开发计划同步到
  线上 `0.80.0-f8c72b5f9eb8`：六版在盘、回滚前驱 `0.79.3-4e2de7d00564`、切流后五笔发布；历史演练记录未改。
- **计划漂移审计**：7 处过期陈述由 #73 修正（Renovate 历史改为 #62/#63/#66/#67/#68；0.80.0 日期统一 2026-12-15）。
- **0.80.0 生产健康审计通过**：`release.json` 与 served `index.html` hash 一致；六安全头覆盖 `/`、`/assets/*`、
  404、SPA fallback 以及 `/sw.js`、`/manifest.webmanifest`（后两者 `Cache-Control: no-cache`、MIME 正确）。
