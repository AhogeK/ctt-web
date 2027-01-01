# 2027-01-01 activeContext trim (0.80.21 dependency checks / vue-i18n 11.7.0 original)

- **#202/#203 依赖核实（2026-12-28/29，随 0.80.21 上线）**：#202 `vue-i18n` 11.7.0→11.7.2
  （merge `db662d0`）上游三条行为变化均不触及本仓库 —— v11.7.1 生产错误文案带文档链接（#3082，
  `error.code` 不变、无 `SyntaxError: <code>` 过滤规则）、v11.7.2 `petite-vue-i18n` 类型收窄
  （#3087，本仓不用 petite、`i18n.global.locale.value` 已合规）、`pluralDefault` 小数计数返回整数索引
  （#3084，词目无小数复数调用）；#203 `@tanstack/vue-query` 5.108.11→5.109.0
  （merge `c1396b4`，运行时依赖）仅重排 `isMutating` 两个类型重载（#12849，
  `exactOptionalPropertyTypes` 与 `isMutating` 在 `src/` 均 0 命中）、query-core 5.109.0
  “No changes”，**无运行时变化**。

- **vue-i18n 11.7.0 升级判定（PR #198，merge `bd9e245`，2026-12-28）**：上游 CHANGELOG（tag `v11.7.0`，
  2026-12-27T04:41:06Z；tag commit `a66e48d`）= **1 feature（#3076 BigInt 支持 `n`/`$n`/`i18n-n`）
  + 12 bug fixes、零 breaking**；唯一行为变化是 `escapeParameter` 清洗器（上游 #3072：消息里的 `<form>`
  变文本、去掉 `<html>`/`<body>` 属性），本仓库不适用 ——
  `src/i18n/index.ts:45-62` 的 `createI18n` 未开启该选项（运行时探针实测
  `composer.escapeParameter = false`）、`escapeParameter` 在 `src/` 0 命中、`v-html` 在 `src/` 0 命中、
  `legacy: false`（`src/i18n/index.ts:46`）故 legacy 组件修复（上游 #3041）不适用。
  发布年龄 30.26h（> 24h `minimumReleaseAge` 门）；独立评审 APPROVE 后合并。
