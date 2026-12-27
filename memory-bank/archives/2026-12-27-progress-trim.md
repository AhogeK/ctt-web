# 2026-12-27 progress trim

Trimmed from `memory-bank/progress.md` to make room for the Sentry sourcemap secret-gap record.

## 依赖合并 #72/#85 · 依赖更新 #101–#103（2026-12-16）
- **PR #72（`d1da021`）**：`@lucide/vue` 1.91.0 → 1.92.0；**PR #85（`cd8ff39`）**：`tw-animate-css` 1.4.0 → 1.5.0；
  均 squash 合入 develop（10:26Z），门禁绿。
- **PR #101（`094cb6f`）**：`vue-i18n` 11.5.0 → 11.5.2、`vue-tsc` 3.4.1 → 3.4.2。
- **PR #102（`9a15171`）**：`vite-plus` 1.10.0 → 1.11.0（`vite-plus-core` 8.4.4000、`tsrs` 7.1.0-rc.5）。
- **PR #103（`c16d086`）**：`@lucide/vue` 1.92.0 → 1.93.0。三者 12:05–12:10Z 合入 develop。
- **外部 AGENTS.md 重构获多审阅者独立审查通过**（仓库外 `~/.omp/agent/AGENTS.md`）；
  ctt-web 的 `AGENTS.md` 未因此改动。

## 工具链
- [x] **依赖更新（三轮）** `vp update -L`：TS7 每轮回退 6.0.3；vite-plus 1.3.0→1.4.0（vitest pin 仍 5.0.5）·
  新 peers 警告 = `@opentelemetry/api`（上游声明滞后）⇒ workspace 有界规则 · 未改版本号 · 详见 techContext · `53fd376`。
- [x] **依赖更新 #101–#103**：vue-i18n 11.5.2、vue-tsc 3.4.2、vite-plus 1.11.0（vitest 5.1.2）、
  @lucide/vue 1.93.0；均已合入 develop 并随 0.80.1-4cc1008d71f8 发布。
