# activeContext trim — 2026-12-19

原文移出 `memory-bank/activeContext.md`（为 0.80.10 上线与出口 IP 事故记录腾出 200 行上限）。

## 0.80.1-881ab6ce9afa 生产切流（2026-12-16）

- **生产切流 0.80.1-881ab6ce9afa · a11y/脚本/卫生（2026-12-16）**：`current` → `releases/0.80.1-881ab6ce9afa`
  （master `881ab6c`、PR #110 同步），entry `/assets/index-6lFLg-xR.js`、`indexSha256 de7d297b…accfdf`、
  createdAt 2026-12-16T11:20:38.339Z；九版在盘，回滚前驱 `0.80.0-51fa4cfeece9`。含 a11y 表单标签（#109）、
  脚本守卫与 Sonar 修复（#107）、仓库卫生（#108）、发布文档（#106），版本号 0.80.1。

## 0.80.0-51fa4cfeece9 生产切流（2026-12-16）

- **生产切流 0.80.0-51fa4cfeece9 · 依赖升级 #72/#85（2026-12-16）**：`current` → `releases/0.80.0-51fa4cfeece9`
  （master `51fa4cf`、PR #104 同步），entry `/assets/index-B0lu7E9I.js`、`indexSha256 77c10ac1…`、
  createdAt 2026-12-16T10:47:05.273Z；八版在盘，回滚前驱 `0.80.0-c2e1c7a7308b`。仅依赖升级
  （#72 `@lucide/vue` 1.92.0、#85 `tw-animate-css` 1.5.0），版本号仍 0.80.0。细节 → `domains/release/`。

## 0.80.10 阶段交付前状态（2026-12-18T17:12Z 回源）

- **0.80.10 阶段交付在准备 · 未合并（2026-12-18T17:12Z 回源）**：develop `25fd2b9` bump 0.80.10，
  master 阶段交付 PR #165（head `8b55fe7`，17:08Z 开）仍 **OPEN/BLOCKED**、CI in progress；
  含 #156/#157/#158/#159/#160/#161。master 仍 `197cb04`、生产仍 `0.80.9-197cb0430310`。
