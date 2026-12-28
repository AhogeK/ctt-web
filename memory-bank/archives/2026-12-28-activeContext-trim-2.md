# 2026-12-28 activeContext trim (2)

裁剪自 `memory-bank/activeContext.md`，为 2026-12-28 后半段的 0.80.19 / 0.80.20 发布条目腾出空间
（AGENTS §1.1、R24：`activeContext.md` 上限 200 行）。下面是逐字原文。

这些条目的真值仍在其余知识文件里：Sentry sourcemap 缺口 → `domains/release/references.md`
§Error reporting (Sentry) 与 `progress.md`；reka-ui / vue-router / vue-query 的取证 →
`domains/ai-workflow/references.md` §依赖升级取证；TS7 红线 → `techContext.md`；0.80.14 / 0.80.18
发布记录 → `progress.md` 与 `domains/release/references.md` §Publish log。本归档只是保底副本。

## Sentry sourcemap 上传静默跳过缺口与修复（2026-12-27T14:39Z）
- **Sentry sourcemap 上传静默跳过缺口与修复（2026-12-27T14:39Z）**：`ci.yml:38,97-99` 向 Vite 传
  `SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/`SENTRY_PROJECT`，`vite.config.ts:43-51,274-283` 要求三者齐备且
  为 master push 才构造 `sentryVitePlugin`；仓库此前只有 secret `SENTRY_AUTH_TOKEN` 与变量
  `VITE_SENTRY_DSN`，**`SENTRY_ORG`/`SENTRY_PROJECT` 从未设置** ⇒ 每次 master push 都打印
  `[observability] Sentry source map upload is skipped (...)` 并静默跳过上传；Sentry Organization
  Tokens 页 `ctt-web source maps` 显示 "Created 13 days ago / Last access: never used" 印证。
  DSN 有效故错误上报正常，但堆栈是压缩后的、无源码行号（P7.6 可观测性缺口）。**排查方法论**：token 的
  "Last access: never used" 是「上传是否真的发生」的旁证 —— 流水线可以「成功地什么都不做」而保持绿。
  已补设 GitHub secrets `SENTRY_ORG=ahogek`、`SENTRY_PROJECT=javascript-vue`（Sentry 项目页核实
  org `ahogek` / slug `javascript-vue`）；**已在 0.80.18 master push CI run 52125499753 验证生效**：
  Build 打印 `SENTRY_UPLOAD_SOURCE_MAPS: true` 与 `[sentry-vite-plugin] Info: Successfully uploaded
  source maps to Sentry`（PR run 与非 Build 步骤仍按预期 skip）。Sentry 后台 "Trial Ends in 1 Day" ⇒ 商业版试用到期自动转
  **Developer Plan（免费、1 active user、事件保留 30 天）**，无绑卡、不扣费、超限只丢事件；
  不点 "Upgrade Now"/"Keep your Business Plan"、不填付款信息。详见 `domains/release/references.md`
  §Error reporting (Sentry)。

## TS7 红线仍成立（2026-12-27 新证据）
- **TS7 红线仍成立（2026-12-27 新证据）**：`vue-tsc@3.4.5` 的 `peerDependencies.typescript` 仍是
  `>=5.0.0`（据此判断兼容是错的）；它依赖的 `@volar/typescript@2.5.0-alpha.3` peer 为
  `typescript: <7`，`@volar/typescript@latest`（2.4.36）也仍限制 `<7` ⇒ **TS7 继续禁用**，TypeScript
  保持精确 6.0.3。评审另确认 `@voidzero-dev/vite-plus-core` 的可选 peer `@volar/typescript ~2.4.0`
  脱落的 ERESOLVE 警告是**良性**的：pnpm 不为未满足的可选 peer 报错，且实测解析到
  2.5.0-alpha.3 + `@vue/language-core` 3.4.5，功能不丢。

## reka-ui 2.13.0 / 2.13.1 行为面（2026-12-27 评审实测）
- **reka-ui 2.13.0 / 2.13.1 行为面（2026-12-27 评审实测）**：2.13.0 相对 2.12.0 有 5 条
  "Behaviour changes to know about"：NumberField/Field 集成、Combobox 不再对 AT 隐藏页面、Escape 改为
  `preventDefault()`、DateField/DatePicker 保留不可能的日期、Menubar 的 `update:modelValue` 类型为
  `string`。本仓库只 import Dialog / Popover / Select / Tooltip / DropdownMenu / AlertDialog /
  Checkbox / Label / Primitive / Separator —— 前 4 条涉及的组件（NumberField、Combobox、
  DateField/DatePicker 家族、Menubar）在 `src/` 中 **0 命中**；Escape 那条经 `DismissableLayer` diff 与
  `src/features/settings/components/use-dismissal-guard.ts`（`@escape-key-down` 的 `preventDismissal`）
  比对后确认语义不变（`DismissableLayer.js` 2.13.0→2.13.1 字节相同）。2.13.1 是**纯 patch**
  （11 个 bug fix、无 Behaviour changes 段；2.13.0→2.13.1 共 12 commits），**未修复** 2.13.0 那 5 条
  行为变化 ⇒ #193 的风险面未降低。唯一触及本仓库的上游提交是 `06204bff6`（#3677 "return focus
  without scrolling the page on close"），只影响 popover 与 dropdown-menu（Dialog/AlertDialog/Select/
  Tooltip 构建产物字节相同；本仓库 sheet 基于 Dialog）。

## vue-router 5.7.7 移除 8 个运行时依赖（#191）
- **vue-router 5.7.7 移除 8 个运行时依赖（#191）**：mlly、scule、chokidar、local-pkg、magic-string、
  unplugin-utils、ast-walker-scope、@vue-macros/common 都不再被 vue-router 依赖 ⇒ 锁文件变短属正常，
  不是异常删依赖；本轮锁文件少 259 行（`git diff 10b854b^1 10b854b -- pnpm-lock.yaml | grep -c '^-'`
  = 259，含 diff 头一行；实际删除 258 行、新增 30 行），评审已逐条溯源并确认 0 悬空引用。

## @tanstack/vue-query 5.108.10 变更路径不可达（#194）
- **@tanstack/vue-query 5.108.10 变更路径不可达（#194）**：两个 patch changeset（`queriesObserver.ts` /
  `useQueries.ts`），`.d.ts` 零变化；本仓库无 `useQueries` / `setQueries` / `combine` 调用 ⇒ 变更路径
  不可达。

## 0.80.18 阶段交付 #197 · 生产 0.80.18-d18f9809307b（2026-12-27T15:18:53Z 复核）
- **0.80.18 阶段交付 #197 · 生产 0.80.18-d18f9809307b（2026-12-27T15:18:53Z 复核）**：master
  `d18f980` 合并阶段交付 PR #197（`release/stage-delivery-0818`），带入 #191 `vue-i18n` 11.6.0 +
  `vue-router` 5.7.7、#192 `pnpm` 12.31.0、#193 `reka-ui` 2.13.0、#194 `@tanstack/vue-query`
  5.108.10、#195 `vue-tsc` 3.4.5、#196 `reka-ui` 2.13.1 及文档；#193 评审的「master 阶段交付 PR
  全量 e2e + Lighthouse 绿才可合并」条件由 CI `52123292111` 满足。生产 `0.80.18-d18f9809307b`，
  commit `d18f9809307b5ce6fbd4e8c09c80a0964245ec49`，entry `/assets/index-B6rQjm9D.js`，indexSha256
  `1f681b91f8acca9f88e0f8c783c5ae43da878aed9b41c54f2fd327fc5c476cc7`，createdAt
  2026-12-27T15:13:34.758Z；访问主机二十四版在盘（staging `--keep 5`），回滚目标
  `0.80.17-29344fbe1bf1` 在访问主机与构建主机均完好；annotated tag `v0.80.18`（tag object `d2eb8dc5`）
  → `d18f980`；GitHub Release `v0.80.18` 非草稿/非预发布（publishedAt 2026-12-27T15:14:20Z）；
  master push CI `52125499753` SUCCESS（首次验证 Sentry sourcemap 上传成功）、publish run
  `52127260119` SUCCESS（Jenkins #21）；open PR/issue = 0，master 产品树 0 agent 路径。

## 0.80.14 阶段交付 #179 · 生产 0.80.14-bbf14d403a7c（2026-12-20 UTC）
- **0.80.14 阶段交付 #179 · 生产 0.80.14-bbf14d403a7c（2026-12-20 UTC）**：master `bbf14d4` 合并阶段
  交付 PR #179（`release/terms-110-stage`，2026-12-20T08:24:44Z 合并），交付 develop PR #178 的条款
  1.1.0 法律镜像（merge `34983b8`，提交 `ec4e4c8`）；版本 0.80.14；生产 `0.80.14-bbf14d403a7c`，
  commit `bbf14d403a7ccec4133fbabaa7af72f8953e6566`，entry `/assets/index-Dy4gik2n.js`，
  indexSha256 `a411e49ddca12b02103280f6c8761cca7aa12896219518c70c6076a3b054943d`，createdAt
  2026-12-20T09:11:22.214Z；访问主机二十版在盘（staging `--keep 5`），回滚目标 `0.80.13-a83e863def9e`；
  annotated tag `v0.80.14` → `bbf14d4`；GitHub Release `v0.80.14`（09:11:55Z，非草稿/非预发布）；自动
  流水线 tag → Jenkins → 部署 → 验证 → Release 全程成功：master push CI `50601614111` SUCCESS、
  tag publish run `50605857534` SUCCESS。
- **0.80.14 生产独立复核（2026-12-20 09:13Z）**：`release.json` 报 `0.80.14-bbf14d403a7c` 与 commit
  `bbf14d4…`；线上 `/` 的 sha256 = `a411e49d…b054943d`（等于 `release.json` 的 `indexSha256`）；
  `index.html` 的 module entry = `/assets/index-Dy4gik2n.js`，该资源 200 `application/javascript`；
  `/` 返回 200 且带全六个安全头（含 `frame-ancestors 'none'`）；`/ctt-server/api/v1/config/public`
  返回 `termsVersion=1.1.0` ⇒ 前后端条款版本已对齐。
