# 2026-12-28 ai-workflow/practices trim

裁剪自 `memory-bank/domains/ai-workflow/practices.md`，为 2026-12-28 新增的三条可执行规则
（Renovate PR 固定流程、上游次版本升级的风险判定、副作用的第三方旁证）腾出空间（AGENTS §1.1、R24：
单文件 ≤200 行）。下面是逐字原文。

要点没有丢失：CI 门禁清单的现行版本在 `AGENTS.md` §4.1；渲染取值的探针与坑在
`memory-bank/domains/ai-workflow/references.md:130`；浏览器会话语料在
`memory-bank/archives/2026-09-30-ai-workflow-browser-sessions.md`。

## Reading a rendered value instead of guessing it

```js
await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="x"]')).backgroundColor)
```

Declared CSS is not evidence of what a user sees — gradients, masks, opacity and stacking all change
the result. Sample the render in the same `tab.run` cell that triggered a transient state.

> **编辑工具损坏文件的排查步骤** → `archives/2026-12-18-ai-workflow-practices-trim-2.md` ✓

> **浏览器会话语料**（会话启动方式、CDP 用法、profile 清理等 39 行）已归档 →
> [`../../archives/2026-09-30-ai-workflow-browser-sessions.md`](../../archives/2026-09-30-ai-workflow-browser-sessio
> ns.md) ✓（R24 的 200 行上限；要点仍散见于本文件与 `.omp/README.md` ✓）

## 门禁清单必须与 CI 实际执行一致（2026-12-18 ✗✓）

- **清单说谎** ✗：AGENTS.md 原把 `vp check` 列为门禁，但它恒红 —— `vp check` 不带路径参数会扫全仓（含
  `skills/`、`memory-bank/` 等永不入 master 的 AI 目录），而 CI 的 format 步只查 `src/`。在 PR #160 合并
  前的 develop 树实测 2026-12-18（`pnpm exec vp fmt --check .`）：**145 个格式命中 = 134 个 AI 目录文件
  + 11 个会进 master 的产品文件**（`README.md`、`docs/*` 5 个、`e2e/auth/oauth-terms-consent.spec.ts`、
  `scripts/*` 3 个、`vitest.config.ts`）—— CI 的 format 步从来只查 `src/`，那 11 个产品文件无人管。
- **清单与配置都已改成 CI 事实** ✓：AGENTS.md `126b21f` 列 CI 实际执行的七项（`vp lint .`、
  `vp fmt --check <产品路径>`、`type-check`、`test:unit`、`build`、`test:e2e`、`check:i18n`）；`vp check`
  **CI 不跑**（扫全仓；type 步的 tsrs type-aware lint 替代不了 `vue-tsc --build` 的 SFC 模板检查）。
  PR #160（`49473f6`，16:40:50Z）把 CI format 扩到全产品树，`vite.config.ts` 从
  `scripts/check-master-clean.mjs` 导入 `AGENT_ONLY_PATHS`（单一事实源，fmt/lint 共用）、重排 11 个文件
  ⇒ `vp fmt --check .` 611 文件绿、`vp check` 首次 exit 0（lint 584→585 未削弱）。

## 提交钩子：只有一条生效链路（2026-12-18 ✗✓）
- 生效链只剩 `simple-git-hooks`（`prepare`）→ `.git/hooks/pre-commit` → `pnpm lint-staged`；
  `src/**` 走 `vp fmt` + `vp lint --fix`，e2e/单测 spec 同理，commit-msg 走 commitlint。
- 死配置 `vite.config.ts` 的 `staged: { '*': 'vp check --fix' }` 只被 `vp staged` 读取而无人调用；
  PR #161（`5acf3fd`，16:57:09Z）删除后 `vp staged` exit 1（`No "staged" config found`）。
- 本 clone 清理（非入库）：`core.hooksPath` 清为未设置、删 `.vite-hooks/`、`.git/config` 记
  `vp.hooks.disabled=true`；lint-staged 对 `src/**` 仍拦（no-explicit-any red），AI 目录提交放行。
