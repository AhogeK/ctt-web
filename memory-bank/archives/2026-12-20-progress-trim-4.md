# Progress trim — 第二批依赖合并、提交钩子与 CPU 纪律

> 2026-12-20 从 `memory-bank/progress.md` 移出（为 0.80.14 切流与条款 1.1.0 上线记录腾出 200 行上限）。

## 第二批合并、钩子与 CPU 纪律（2026-12-18 UTC）
- **#158/#159 已合入 develop**：`@tanstack/vue-query` 5.108.7→5.108.8（`7635c3e`，`query-core` 同版，
  上游 `build/` 逐字节相同、只有 package.json 版本不同、无新传递依赖）；`vue-tsc` 3.4.2→3.4.3
  （`d910b86`，`@volar/*` 2.4.34）。**TS7 前置仍未满足**：两包 peer 仍 `typescript: <7`，TS 精确 6.0.3。
- **#160 已合入**（`49473f6`，16:40Z）：CI format 改成 `vp fmt --check .`（611 文件），`vite.config.ts`
  从 `scripts/check-master-clean.mjs` 导入 `AGENT_ONLY_PATHS` 供 fmt/lint 共用，11 个产品文件纯格式修正；
  `vp check` 首次 exit 0，lint 覆盖 584→585 未削弱。
- **#161 已合入**（`5acf3fd`，16:57Z）：删除死 `staged` 配置；生效链路只剩 `simple-git-hooks` →
  `pnpm lint-staged`（`src/**` 仍拦、AI 目录放行）。本 clone `core.hooksPath` 清为未设置、删
  `.vite-hooks/`、设 `vp.hooks.disabled=true`。
- **#162 已完成**：2026-12-19 22:04:47Z 合并（`e322c60`），门禁真跑 lighthouse 13.9.0（见「生产切流
  0.80.11」）。
- **Renovate body 反复恢复 rebase 框**（#158 出现，Main 改回陈述句后未再变）：合并前当场跑
  `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'` 重查。
- **CPU 纪律（AGENTS.md `70feecb`）**：重型门禁（`test:lighthouse` 4 profile×3 含 puppeteer、unit/e2e/
  build/type-check）用 `nice -n 10` 起步，同一时刻只跑一个、不并行；评审 Lighthouse 变更优先便宜证据
  （require.resolve 版本、tarball 对比、diff、peers check），缺口才本地重跑。事件：用户投诉 CPU 100%，
  长期 84% 是用户 Chrome tab renderer（非我们），但我们的 Lighthouse 重跑也在吃多核，随后停掉。
- **0.80.10 阶段交付已完成**：PR #165 已合并并由 tag `v0.80.10` 发布（见「生产切流 0.80.10」）。
- **0.80.11 阶段交付已完成**：PR #171 已合并并由 tag `v0.80.11` 发布（见「生产切流 0.80.11」）。
- **0.80.12 阶段交付已完成**：PR #172 已合并并由 tag `v0.80.12` 发布（见「生产切流 0.80.12」）。
