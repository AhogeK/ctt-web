# ai-workflow — practices

## Commit shapes (R6.5)

```
feat(dashboard): <what changed>          # code — one coherent change
chore: bump version to X.Y.Z             # version — separate, and always AFTER the code
chore(memory): <what was recorded>       # AI memory — never mixed with code
```

- Subject ≤72 chars (commitlint rejects longer; shorten rather than abbreviate unnaturally).
- Body states *why*, plus any measured values that justify the change.
- No AI attribution of any kind, no co-author trailers.
- `develop` first. `master` receives only individually cherry-picked non-AI commits:

```bash
git checkout master && git cherry-pick <feat-hash> <version-hash>
git diff develop master --stat -- src/ e2e/ package.json README.md   # must be empty
```

Before publishing or syncing `master`, run `node scripts/check-master-clean.mjs <ref>` — the guard, not the
diff, is the check that the agent-path filter held; a leak prints each offending root path (see `references.md`).

## Verification recipes

| Purpose             | Command / method                                                   |
| ------------------- | ------------------------------------------------------------------ |
| Types               | `vp run type-check`                                                 |
| Lint                | `vp lint`                                                           |
| Format              | `vp fmt --check <path>`                                             |
| Unit tests          | `vp test run [path]`                                                |
| Build               | `vp build`                                                          |
| E2E (one spec)      | `env -u CI vp test:e2e e2e/<path>.spec.ts --project=chromium`        |
| Dark-mode rendering | CDP `page.emulateMediaFeatures([{name:'prefers-color-scheme',value:'dark'}])`, then sample |
| Endpoint payload    | Direct `curl` with the panel's exact params (see `backend-contract`) |

`env -u CI` matters: with `CI` set, Playwright switches to a preview build instead of the dev server.

**The suite is headless, including locally — `--headed` is the opt-in** (the default is
`chromium_headless_shell`, which cannot open a window; the old default opened one per spec).

**Check whose server is on 5173 before believing a failed run.** `reuseExistingServer: !CI` drives
whatever holds the port, so another project's dev server there makes **every** spec fail at the first
`page.goto` with `ERR_HTTP_RESPONSE_CODE_FAILURE` — which reads like a regression in our code. Check
the listener's `cwd` (`lsof -a -p <pid> -d cwd -Fn`). **Never stop a server you did not start**:
start your own elsewhere, or use `CI=1` for the preview server on 4173.

**Run verification at the branch tip, never at a detached historical commit.** `node_modules` is
shared while `pnpm-workspace.yaml` is per-commit, so a script run at an old commit meets a config
that does not describe the installed tree — and pnpm answers by mutating that config (see S9).
Per-commit checking needs a worktree **with its own install**; one that borrows the main
`node_modules` cannot resolve `vite-plus` and reports phantom TS errors.

## Reading a rendered value instead of guessing it

```js
await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="x"]')).backgroundColor)
```

Declared CSS is not evidence of what a user sees — gradients, masks, opacity and stacking all change
the result. Sample the render in the same `tab.run` cell that triggered a transient state.

> **编辑工具损坏文件的排查步骤** → `archives/2026-12-18-ai-workflow-practices-trim-2.md` ✓

> **浏览器会话语料**（会话启动方式、CDP 用法、profile 清理等 39 行）已归档 →
  [`../../archives/2026-09-30-ai-workflow-browser-sessions.md`](../../archives/2026-09-30-ai-workflow-browser-sessio
  ns.md) ✓（R24 的 200 行上限；要点仍散见于本文件与 `.omp/README.md` ✓）

## Test accounts: reuse a prefix, never invent one

`.sisyphus/.test-account-<prefix>` is the account registry. **Pick an existing prefix** — a new one
registers a real server account that needs seeding, and there is no delete-account endpoint.

- `langtail` — canonical: 33 languages (a sub-0.1% tail), 13 projects. `lang` — 10 languages.
- `repro` — error/edge repro seeding; `tdd` — local unit-test work.
- `proj` — stray, created in error, empty (key purged): safe to reuse, do not add more.

Seeding writes need a SYNC-scoped API key on that account (`POST /v1/auth/api-keys`, body
`{"scopes":["READ","SYNC"],"expiresAt":null}` → `data.rawKey`); devices need a UUID `deviceId`
(`COMMON_001` otherwise). Purge when done: `DELETE /auth/api-keys/{id}` then `.../{id}/delete`.

> **lint 规则启用两步探针** → `archives/2026-12-18-ai-workflow-practices-trim-2.md` ✓

## Proving a CSS change is broken: the SFC style sub-request

`<style src>` 的样式表有两个 URL，**PostCSS 只跑第二个**；探针见
[`../../archives/2026-12-18-ai-workflow-practices-trim.md`](../../archives/2026-12-18-ai-workflow-practices-trim.md)。

**汇报必须以总结块收尾**（2026-09-21 用户反馈 ✗ "最后你的输出没啥总结就一句 git 未动"）：长汇报**结尾**不许只剩一行状态 ✗ —— 要用能独立读懂的总结块（做了什么 ✓ 证据 ✓ 还欠什么 ✓ 等谁决定
✓）；用户常常只看到最后一段 ✓。
- 长操作不静默阻塞与嵌套探针原文 → `archives/2026-12-16-ai-workflow-practices-trim.md`。
## Memory upkeep mechanics

- Update **immediately** in the same round as the change (R2) — deferred updates are how the timeline
  falls behind reality.
- Before adding an entry, read the target file; extend the matching topic instead of appending — one
  canonical location per fact (P6); elsewhere, link.
- Archive to `memory-bank/archives/YYYY-MM-DD-<name>-archive.md` and leave a pointer line behind — under
  `memory-bank/` (not `docs/` — R25); archives are the one artifact exempt from the 200-line limit.

## Independent judgement (R31)

- **Research first, then decide whether to obey.** The user's proposal is an input, not the default. Read the
  code, run the probe, do the arithmetic — then either execute or push back with a reason and an alternative.
- **Match the standard to the claim**: facts and numbers must hold up; taste and trade-offs may be stated
  straight from trained judgement. A rule that demands evidence for every opinion turns judgement into
  paperwork (the first draft of R31 did exactly that and was corrected the same day).
- Instances worth remembering: the header "chrome band" (executed, then rejected — the pushback belonged
  *before* the edit) and the card-depth saga (five static cues tried before anyone asked whether "depth" here
  meant surface shading at all).

## Resource hygiene

- Long-running process → background it with its own log file; **record the PID the launcher printed**.
- **Only kill a PID you started and recorded.** All three of these read as "cleanup" while killing someone
  else's process: `lsof -t -iTCP:<port> | xargs kill` · `pkill -f <name>` · `killall`. Ownership unclear ⇒
  leave it and report it; a "cleaned up" claim must list the killed PIDs (2026-09-26: the user's own dev
  server died to the port form above, after the report claimed only my PIDs were touched).
- Browsers: contract in `skill://user-chrome-tabs`; **`browser.open` (eval) defaults to the relay = the
  user's real Chrome** ✗ ⇒ local checks use the test runner or chrome-devtools MCP, never eval `browser`
  without an explicit `app`. Relay tabs are invisible to `sweep.sh` (S14); an ambiguous tab → leave and
  report. The bridge (`browser-relay --port 9224`) is this session's: prove via `ppid`, kill both PIDs.

> **2026-10-02 测试/截图坑与 2026-09-30 提交三坑原文**已归档 →
> [`../../archives/2026-12-17-ai-workflow-practices-trim.md`](../../archives/2026-12-17-ai-workflow-practices-trim.md) ✓

## CI 状态与合并后 watcher（2026-12-17 ✗✓）

- **状态必须当场回源** ✗：把上一轮工具输出里「CI pending」复述给用户，而 run 早已绿 ✓——用户截图
  指出后才更正 ✓。CI/PR/release/队列状态说话前重查（`gh run view <id> --json status,conclusion`、
  `gh pr view`、`gh pr checks`、`curl release.json`），引用查询时间戳与 run/PR id ✓。
- **合并后盯 master push run** ✗：合完 stage-delivery PR 还在等已合并 PR 的 PR-run checks ✓ ⇒ 立即
  `gh run list --branch master --limit 1 --json databaseId,headSha,status,conclusion`，对该 run id 起
  后台 `gh run watch <id> --exit-status` 再交发布 lane ✓。
- **lane 给 run id/事件，不给「等 CI 绿」轮询** ✓；watcher 报完成后回源复查一次并立即推进 ✓。
- 用户报告状态（如「CI 已通过」）→ 立即回源核实并更正记录，不用缓存输出争辩 ✓。

## Merge and dependency gates（2026-12-15 ✗✓）

- **A checklist is a gate, not a note.** Fourteen PRs merged with unchecked `- [ ]` because nobody ran the
  list; AGENTS now requires the count to print `0` before a merge (the fourteen were back-filled).
- **The count command must match the script's own test（2026-12-18 修）**：`grep -c '^- \[ \]'` 会**假阴性**
  —— 只锚定行首，漏掉带行首空白的项（Renovate 生成的 ` - [ ] <!-- rebase-check -->`），于是返回 0 而实际
  未清零。AGENTS 已改为 `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'`，与
  `scripts/check-pr-hygiene.mjs` 的判定式 `/^\s*[-*+]\s+\[\s\]/` 一致 —— 两处必须同步改。
- **A green PR run is not the post-merge run.** #57's master run failed on Lighthouse TBT (350 ms) while its
  PR run passed: the merge environment measures differently. Evidence about a PR is not evidence about
  `master`, and the Lighthouse gate now takes the median of three runs for exactly this.
- **`minimumReleaseAge` is pnpm 12.11.2's built-in 24h policy, not a workspace number.** Renovate
  proposed `eslint-plugin-playwright` 2.12.3 thirty-two minutes after publish and `develop`'s frozen
  install failed; it went back to 2.12.2 (#68). Confirmed by #70/#72 held until 24h; a dependency PR is
  safe only once `--frozen-lockfile` passes at its commit.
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

## CPU 纪律：重型本地门禁（2026-12-18 · `70feecb`）
- `pnpm test:lighthouse`（4 profile×3 次含 puppeteer Chrome）、`unit`、`e2e`、`build`、`type-check`
  属重型：本地用 `nice -n 10` 起步，同一时刻只跑一个、不并行重型 lane，残留进程立即停。
- 评审 Lighthouse 门禁变更优先用便宜证据：`require.resolve`（从 `@lhci/cli` 的 package.json 解析
  lighthouse 版本）、npm tarball 对比、配置 diff、`pnpm peers check`；证据有缺口才本地重跑完整门禁。
- 事件：用户投诉 CPU 长时间 100% —— 长期约 84% 是用户自己 Chrome 某 tab 的 renderer（非我们），
  但我们的 Lighthouse 重跑也在吃多核；随后让评审停掉本地重跑。

## PR hygiene, stages and release age（2026-12-16 · 2026-12-18 补）
- Hygiene workflow runs only on master stage-delivery PRs + dispatch; develop PRs incremental/local gates;
  local `node scripts/check-pr-hygiene.mjs --pr <N>` or `--sweep` (stale 7d default).
- Non-draft PR needs one assignee, four sections, zero `- [ ]`, fixed roles implementer ≠ reviewer (same
  roles on rework/re-review); Renovate skips body/roles (owner comments roles) but keeps title/assignee.
- No docs/memory-only follow-up PRs; master titles name deliverable (never "sync"); workers have explicit
  role names, never cross roles or take another's PR/issue.
- Early adoption only owner-approved exact `package@version` allow-list (`minimumReleaseAgeExclude` +
  rationale); Renovate sets `minimumReleaseAge: "1 day"` + `internalChecksFilter: "strict"`. Time claims
  from system clock with UTC/local + remaining hours; sweeps dispatch unowned/stale work immediately.
- **缺 fixed roles 评论** ✗：Renovate 跳过 body/roles 校验，固定角色只能由 owner lane **在评论里**补
  （`Fixed roles (process record): implementer: X · reviewer: Y`）。
- **rebase 框不能勾** ✗：勾成 `[x] <!-- rebase-check -->` 会被 Renovate 读成 **rebase 请求**并重写分支；
  正确做法是把该行**改写为陈述句**（说明为何无需 rebase），并让 `<!-- rebase-check -->` 标记不出现。
- **合并前当场重查** ✓：Renovate 每次重写 body 都会把 rebase 框加回来（#158 出现过，被 Main 改回陈述句后
  未再变）⇒ 合并前那一刻重跑 `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'`。
- **Renovate 合并三件事（2026-12-18/20/22 三次复发）**：body 的 `- [ ] <!-- rebase-check -->` 改写为
  陈述句（勿勾）、fixed roles 行由实现 lane 评论补、evidence 评论必附。
