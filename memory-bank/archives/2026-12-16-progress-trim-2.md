# progress trim — 2026-12-16（二）

`progress.md` 为容纳 0.80.0-c2e1c7a7308b 与依赖刷新 #75 条目而移出的两节原文。

## 门禁：Sonar 等价规则进门禁（2026-10-28 · v0.70.1）
- IDE 的 SonarLint 报 `typescript:S7760` ⇒ 查得 `S7760` 属**闭源** SonarTypeScript，开源工具链没有实现 ✗，
  但 oxlint 有**行为等价**的 `unicorn/prefer-default-parameters` ✓ ⇒ 量误伤（既有代码**零命中**）+ 探针复现被拦 ⇒ 启用
  （`vite.config.ts` 的 `lint.rules`）；**不启用** `unicorn/no-null`（API 层刻意用 `null`）。否决 `eslint-plugin-sonarjs`
  （13 个传递依赖含重复 `typescript` · peer 风险 · **且不含 `S7760`**）；完整规则集只能走 SonarQube Cloud（记入第七阶段）。
  顺带把 `pnpm lint` 从 4 条 warning 清到**零输出** ✓。规则化为 **R39** · 事实入 `techContext` · 贡献者向 `dev-handbook` §4.5 ✓。

## docs/ 语种归位：开发手册改成英文（2026-10-28 · 纯文档轮 · 不升版本）
- 触发：`docs/` 是面向开源读者、项目约定写英文，但 `dev-handbook.md` 漂成中英混排（994 行里 313 行含中日韩字符，连标题都是）。
  做法：逐行译、**代码块只译注释**；校验用我自己的脚本（不采信子代理自述）：CJK 313 → **0**、全角标点 200 → **0**、
  行 976 → 994（+18 = 新增 §4.5）、表格只增不减、代码块 **代码层改动 0**、无死链 ✓。
  一处判断：§7.x 讲「怎么写中文文案」⇒ 中文例句改**英文释义**，精确原话以 `src/i18n/locales/zh-CN.ts` 为准 ✓。
