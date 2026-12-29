# 2026-12-29 progress trim

裁剪自 `memory-bank/progress.md`，为 0.80.21 发布条目腾出空间
（AGENTS §1.1、R24：`progress.md` 上限 200 行）。下面是逐字原文。

这些条目的真值仍在 `domains/release/references.md` §Error reporting (Sentry)（含修复与试用到期结论），
本归档只是保底副本。

## Sentry sourcemap 上传缺口与试用到期（2026-12-27T14:39Z）
- **缺口**：`SENTRY_ORG`/`SENTRY_PROJECT` 从未设为 GitHub secrets，只有 `SENTRY_AUTH_TOKEN` 与变量
  `VITE_SENTRY_DSN`；`vite.config.ts:43-51,274-283` 三者齐备才上传 sourcemap，故每次 master push
  静默跳过（CI 打印 `[observability] Sentry source map upload is skipped (...)`），token
  "Last access: never used"。错误上报正常，但堆栈是压缩后的、无源码行号（P7.6 可观测性缺口）。
- **修复并已验证生效**：已补 `SENTRY_ORG=ahogek`、`SENTRY_PROJECT=javascript-vue`（Sentry 项目页核实）；
  0.80.18 master push CI run `52125499753` 的 Build 打印 `SENTRY_UPLOAD_SOURCE_MAPS: true` 与
  `[sentry-vite-plugin] Info: Successfully uploaded source maps to Sentry`（PR run 与非 Build 步骤仍 skip）。
- **试用到期**：Sentry 显示 "Trial Ends in 1 Day"，商业版试用自动转免费 Developer Plan
  （1 active user、事件保留 30 天），无绑卡、不扣费、超限只丢弃事件；不点升级按钮、不填付款信息。
- 完整依据与行号 → `domains/release/references.md` §Error reporting (Sentry)。

## 依赖批次 #191–#199 与 0.80.19 / 0.80.20 阶段交付（2026-12-28 UTC）
- **九笔依赖升级全部合入 develop**（每笔先经独立评审 APPROVE 再合并）：#191 `vue-i18n` 11.6.0 +
  `vue-router` 5.7.7（`10b854b`）；#192 `pnpm` 12.31.0（`f65f962`）；#193 `reka-ui` 2.13.0（`85fd018`）；
  #194 `@tanstack/vue-query` 5.108.10（`7afbc22`）；#195 `vue-tsc` 3.4.5（`35b7225`）；#196 `reka-ui`
  2.13.1（`fdb41ec`）；#198 `vue-i18n` 11.7.0（`bd9e245`）；**#199 `@tanstack/vue-query` 5.108.11
  （`9887fb4`）**。TypeScript 保持精确 6.0.3（TS7 红线未解除，见 `techContext.md`）；同轮文档跟进
  `5f0e789`（pnpm 版本引用同步 12.31.0，**历史发布记录里的旧版本号保留**）、记忆 `a86ac3e`。
- **#199 `@tanstack/vue-query` 5.108.11 判定**：query-core 的三个 patch 修复经 `rg` 证明本仓库不可达
  （本仓库无 `useQueries` / `setQueries` / `combine` 调用）；运行时依赖，随 0.80.20 上线。
- **#198 `vue-i18n` 11.7.0 判定**：上游 CHANGELOG（tag `v11.7.0`，2026-12-27T04:41:06Z）= 1 feature +
  12 bug fixes、**零 breaking**；唯一行为变化 `escapeParameter` 清洗器（上游 #3072）不适用 ——
  `src/i18n/index.ts:45-62` 的 `createI18n` 未开启该选项（运行时探针 `composer.escapeParameter = false`）、
  `escapeParameter` 在 `src/` 0 命中、`v-html` 0 命中、`legacy: false` 故 legacy 修复（#3041）不适用；
  发布年龄 30.26h（> 24h `minimumReleaseAge` 门）。
- **锁文件变短属正常**：`vue-router` 5.7.7 上游主动移除 8 个运行时依赖（mlly/scule/chokidar/local-pkg/
  magic-string/unplugin-utils/ast-walker-scope/@vue-macros/common）⇒ #191 锁文件少 259 行（删 258/增 30）。
- **0.80.19 / 0.80.20 阶段交付均已完成上线** — 见上节 `0.80.19-539da5728111 与
  0.80.20-a1aad4b3c524`（PR #200 / CI `52286806546` / publish run `52288967572` / Release `v0.80.19`；
  PR #201 / CI `52292753211` / publish run `52294941063` / Release `v0.80.20`）。
- **0.80.18 阶段交付已完成上线** — 见上节 `0.80.18-d18f9809307b`（PR #197 / CI 52125499753 /
  publish run 52127260119 / Release `v0.80.18`）。
