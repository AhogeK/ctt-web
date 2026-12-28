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

> **渲染取值原文**（声明式 CSS 不是证据、编辑工具损坏文件的排查步骤）→
> `archives/2026-12-28-ai-workflow-practices-trim.md` ✓（探针与坑见 `references.md:130`）；**浏览器会话
> 语料**（会话启动方式、CDP 用法、profile 清理等 39 行）→
> `archives/2026-09-30-ai-workflow-browser-sessions.md` ✓（R24 的 200 行上限）

- **测试账号只复用前缀**：注册表 `.sisyphus/.test-account-<prefix>`，**只复用已有前缀**（`langtail`/
  `lang`/`repro`/`tdd`/`proj`）—— 新前缀会注册没有删除端点的真实账号；原文 →
  `archives/2026-12-27-ai-workflow-practices-trim.md`。

## Proving a CSS change is broken: the SFC style sub-request
`<style src>` 的样式表有两个 URL，**PostCSS 只跑第二个**；探针见 `archives/2026-12-18-ai-workflow-practices-trim.md`。

**汇报必须以总结块收尾**（2026-09-21 用户反馈 ✗ "最后你的输出没啥总结就一句 git 未动"）：长汇报**结尾**不许只剩一行状态 ✗ —— 要用能独立读懂的总结块（做了什么 ✓ 证据 ✓ 还欠什么 ✓ 等谁决定
✓）；用户常常只看到最后一段 ✓。
- 长操作不静默阻塞与嵌套探针原文 → `archives/2026-12-16-ai-workflow-practices-trim.md`。
## Memory upkeep mechanics

- 改完**同轮**更新记忆（R2）—— 延后更新就是时间线掉队的原因。
- 写之前先读目标文件，**扩展既有条目**而不是追加第二份（P6）；别处只留链接。
- 归档到 `memory-bank/archives/YYYY-MM-DD-<name>-archive.md`（不是 `docs/` —— R25）并留一行指针；归档是
  唯一豁免 200 行上限的产物。

## Independent judgement (R31)

- **Research first, then decide whether to obey.** The user's proposal is an input, not the default. Read the
  code, run the probe, do the arithmetic — then either execute or push back with a reason and an alternative.
- **Match the standard to the claim**: facts and numbers must hold up; taste and trade-offs may be stated
  straight from trained judgement. A rule that demands evidence for every opinion turns judgement into
  paperwork (the first draft of R31 did exactly that and was corrected the same day).
- Instances worth remembering: the header "chrome band" (executed, then rejected — the pushback belonged
  *before* the edit) and the card-depth saga (five cues tried before anyone asked what "depth" meant).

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

## CI 状态、合并后 watcher 与发布 lane 的轮询交接（2026-12-17 ✗✓ · 2026-12-28 规则化）

- **状态必须当场回源** ✗：把上一轮工具输出里「CI pending」复述给用户，而 run 早已绿 ✓——用户截图
  指出后才更正 ✓。CI/PR/release/队列状态说话前重查（`gh run view <id> --json status,conclusion`、
  `gh pr view`、`gh pr checks`、`curl release.json`），引用查询时间戳与 run/PR id ✓。
- **合并后盯 master push run** ✗：合完 stage-delivery PR 还在等已合并 PR 的 PR-run checks ✓ ⇒ 立即
  `gh run list --branch master --limit 1 --json databaseId,headSha,status,conclusion`，对该 run id 起
  后台 `gh run watch <id> --exit-status` 再交发布 lane ✓。
- **lane 给 run id/事件，不给「等 CI 绿」轮询** ✓；watcher 报完成后回源复查一次并立即推进 ✓。
- 用户报告状态（如「CI 已通过」）→ 立即回源核实并更正记录，不用缓存输出争辩 ✓。
- **发布类 lane 不得在后台轮询仍挂起时结束回合** ✗（2026-12-28 复发后规则化）。**触发条件**：master push CI
  还在 `in_progress`、轮询任务已挂起而 lane 准备收尾。**正确做法**：要么留在任务里直到发布完成（tag →
  publish workflow → 生产验证 → GitHub Release），要么在被迫让出时报告确切状态 + 轮询任务 id + 下一步
  动作，由主 agent 交还。**为什么**：挂起的后台轮询不会自己把发布推进下去 —— 2026-12-28 的 0.80.19
  发布 lane 正是这样丢掉了后半段发布链。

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
> **门禁清单必须与 CI 实际执行一致（2026-12-18）原文**（清单说谎、改为 CI 事实七项、PR #160/#161）与
> **提交钩子只有一条生效链路（2026-12-18）原文** → `archives/2026-12-28-ai-workflow-practices-trim.md` ✓
> （现行清单见 `AGENTS.md` §4.1）

## CPU 纪律：重型本地门禁（2026-12-18 · `70feecb`）
- `pnpm test:lighthouse`（4 profile×3 次含 puppeteer Chrome）、`unit`、`e2e`、`build`、`type-check`
  属重型：本地用 `nice -n 10` 起步，同一时刻只跑一个、不并行重型 lane，残留进程立即停。
- 评审 Lighthouse 门禁变更优先用便宜证据：`require.resolve`（从 `@lhci/cli` 的 package.json 解析
  lighthouse 版本）、npm tarball 对比、配置 diff、`pnpm peers check`；证据有缺口才本地重跑完整门禁。
- 事件：用户投诉 CPU 长时间 100% —— 长期约 84% 来自用户自己 Chrome 的 renderer（非我们），但我们的
  Lighthouse 重跑也在吃多核；随后让评审停掉本地重跑。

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
- **Renovate PR 的固定流程（2026-12-28 规则化；此前 2026-12-18/20/22/27/28 反复复发）** — 触发条件：任何
  `renovate/*` 分支的依赖 PR 进入评审或合并流程。
  ① **body 的 `<!-- rebase-check -->` 复选框必须改写为陈述句** ✗ 勾成 `[x]` 会被 Renovate 读成 **rebase
  请求**并重写分支，**把已经合入 develop 的内容丢掉** ⇒ 把该行改写成陈述句（说明为何无需 rebase），并让
  `<!-- rebase-check -->` 标记本身不出现在 body 里。
  ② **评审必须针对最终 head 复核** ✗ Renovate 会自己 force-push 重写分支 ⇒ 评审结论只在**最终 head** 上
  有效，force-push 之后必须重新核对（head SHA 会变），旧结论作废。
  ③ **实现者的证据评论可能被 Renovate 重置 body 冲掉** ⇒ 证据（fixed roles 行 + 门禁实测输出 + head SHA）
  写在**评论**里而不是只写在 body；body 被重置后要重新改写 rebase 框。
  **合并前最后一件事**：当场重跑 `grep -cE '^[[:space:]]*[-*+][[:space:]]+\[[[:space:]]\]'`（= 0）——
  Renovate 每次重写 body 都会把 rebase 框加回来（#158、#194/#195/#196、#198 各出现过）。

## 上游次版本升级的风险判定（2026-12-28 · vue-i18n 11.7.0 练成）

- **读 CHANGELOG 的 breaking / "Behavior change" 段**，不按版本号大小猜：11.7.0 = 1 feature + 12 bug
  fixes、**零 breaking**，唯一行为变化是 `escapeParameter` 清洗器（上游 #3072）。
- **把行为变化映射到本仓库**：该选项默认关闭 ⇒ 用**运行时探针取实际默认值**
  （`composer.escapeParameter = false`），别只读源码；再 grep 量触及面（`src/` 0 命中）。
- **模式前置**：`legacy: false` ⇒ 只修 legacy 组件的上游改动（#3041）不适用。
- **发布年龄**：过 pnpm 12 的 `minimumReleaseAge` 24h 门（本例 30.26h）才允许进依赖 PR。

## 副作用是否真的发生：找第三方旁证（2026-12-28 · Sentry sourcemap）

- **流水线可以「成功地什么都不做」**：sourcemap 上传缺 `SENTRY_ORG`/`SENTRY_PROJECT` 时静默跳过（CI 绿、
  无报错）⇒ 只看流水线结论会误判「已完成」。
- **旁证**：Sentry token 的 "Last access: never used" ⇒ 上传从未发生；补齐三项 secret 后 master push run
  `52125499753` 打印 `Successfully uploaded source maps to Sentry` 才算真的上传。
- **规则**：任何「在外部系统产生副作用」的动作（上传、注册、发布、通知）都要找一个**第三方后台可见的
  旁证**（访问记录、时间戳、条目数）与流水线日志互相印证；只有日志 ⇒ 结论不可信。

## 文档里的版本号引用（2026-12-28）

- **只改「当前版本」的引用**：pnpm 12.30.1→12.31.0 改了 README.md:68、CONTRIBUTING.md:20、
  deploy/jenkins/Dockerfile:7、docs/release.md:86,214（提交 `5f0e789`）—— 改的是活引用。
- **历史发布记录里的旧版本号保留**：`docs/release.md:503` 的 0.80.10 条目仍写 `pnpm 12.30.1 (#163)` ——
  那是事实记录，回改它就是把历史改假（与 `release/practices.md` §12 同源）。

## 同批多 PR 与 master 交付条件（2026-12-27 ✗✓）

- **同批 Renovate PR 会互相冲突** ✗：它们都改 `pnpm-lock.yaml` ⇒ 必须**顺序**处理，每个都先合入最新
  develop；合并后 develop 又前进，后续 PR 还要再合一次 develop 并**重跑门禁**（本批 #193/#195/#196 各一次）。
- **依赖进 develop 之前就要有 master 侧的绿跑条件**（#193 评审模板）：**master 阶段交付 PR 必须在含该
  依赖的树上跑出绿的 `ci.yml`（含全量 e2e + Lighthouse）才可合并进 master，否则该依赖不得进入 develop。**
  本批由 CI `52123292111` 全绿满足，PR #197 交付 0.80.18 上线（CI 52125499753 / publish 52127260119）。
