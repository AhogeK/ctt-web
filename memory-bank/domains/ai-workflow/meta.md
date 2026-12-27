# ai-workflow — meta

## Boundary

How the agent behaves **inside this repository**: where knowledge lives, how it is kept honest,
how work is versioned and committed, how it is verified, and what it is allowed to touch.

This domain is about the *working process*, not the product. Product knowledge lives in the other
domains; this one governs how that knowledge gets written, trusted and delivered.

**In scope**: memory/knowledge upkeep, versioning, commit granularity, branch policy, verification
evidence, resource ownership, read-only boundaries.

**Out of scope**:

- What the dashboard should look like → [`dashboard-visualization`](../dashboard-visualization/meta.md)
- How to consume the backend → [`backend-contract`](../backend-contract/meta.md)
- The rules themselves (they live in `AGENTS.md`) — this domain holds the *practices and traps*
  behind them, and the reasoning that makes them stick

## Owned paths

| Path                        | Role                                                          |
| --------------------------- | ------------------------------------------------------------- |
| `AGENTS.md`                 | The binding rules (sections 0–9). Agent-maintained.           |
| `memory-bank/*.md`          | Timeline layer: status, progress, cross-cutting patterns      |
| `memory-bank/domains/`      | Domain layer: this knowledge graph                            |
| `memory-bank/archives/`            | Frozen history moved out of the timeline layer                |
| `.sisyphus/`                | Local dev helpers (token bootstrap, scratch verification)     |
| `~/.omp/packages/session-discipline/tools/` | Shared omp tooling: sweep, knowledge check (§7) |

## Terminology

| Term              | Meaning                                                                       |
| ----------------- | ----------------------------------------------------------------------------- |
| Timeline layer    | `activeContext.md` / `progress.md` — chronological, superseded by time         |
| Domain layer      | `memory-bank/domains/<domain>/` — durable judgement, never a changelog          |
| Cross-cutting     | Conventions that apply everywhere → `systemPatterns.md`                         |
| Atomic commit     | One change in one commit; code and its version bump are separate commits        |
| Task-level rule   | A user instruction governs one task; it is not standing authorization to commit |
| Evidence          | A measured value, a screenshot, a test run — not "it should work"              |

## Where to start

- About to change anything → `scenarios.md` (which flow applies)
- Deciding how to record knowledge → `principles.md` P5–P7
- Committing / versioning → `practices.md`, then `AGENTS.md` §2.1/§2.2
- Parallel delivery, subagent roles, worktrees, PR gates → `AGENTS.md` §0/§2/§3/§6
- Looking up a remembered detail → `references.md`

## Verification baseline

- Checked against source — This repo's own rules, scripts and tooling · last content change **2026-12-19**
  (`AGENTS.md` §5 fresh CI/PR/release status queries, post-merge master push run watcher, lane run-id
  handoff; `AGENTS.md` §4 gate list rewritten to the gates CI actually runs (`126b21f`) and the merge
  checklist count regex widened to allow leading whitespace (`6117d7c`); `docs/dev-handbook.md` §4.10;
  `ai-workflow` practices/principles P1; earlier 2026-12-16: PR hygiene workflow + fixed roles, Renovate
  release-age config, exact `minimumReleaseAgeExclude` allow-list, system-clock rule, owner sweep)
- Coverage — Commit/branch procedure against `AGENTS.md` §2.1/§2.2 and the actual git history; verification recipes
  run; the `.sisyphus/` helper scripts and test-account registry read directly
- Known drift — `scenarios.md` S11 still says "refresh line count" for `index.yaml`; current AGENTS §1.1 and
  the index header say paths only (no line counts). Fix on next scenarios edit.
- Resolved — the gate-list fix is complete: `AGENTS.md` states the gates CI actually runs (`126b21f`) and
  **PR #160 merged 2026-12-18T16:40:50Z** (`49473f6`) widened the CI format scope to the whole product
  tree, imported `AGENT_ONLY_PATHS` from `scripts/check-master-clean.mjs` as the single source for
  fmt/lint exclusions and reformatted the 11 product files — `vp fmt --check .` is green (611 files).
- 2026-12-18 additions — `AGENTS.md` `70feecb` adds CPU discipline for heavy gates (`nice -n 10`, one at a
  time, cheap evidence for Lighthouse-gate review); PR #161 (`5acf3fd`) deleted the dead `staged` policy so
  only `simple-git-hooks` → `pnpm lint-staged` remains (local clone: `core.hooksPath` unset,
  `.vite-hooks/` removed, `vp.hooks.disabled=true`). Renovate rewrites repeatedly restore the rebase box.
- 2026-12-27 additions — 本批 #191–#196 六笔依赖升级的评审取证与流程教训：`practices.md` 收
  同批多 PR 顺序处理、合并前重查 rebase 框、证据评论必备（fixed roles + 门禁输出 + head SHA）、
  #193 给出的「master 阶段交付 PR 绿跑才可合并、否则依赖不得进 develop」条件模板（由 CI
  `52123292111` 全量 e2e + Lighthouse 绿满足，PR #197 随后把 0.80.18 交付 master 并上线）；
  `references.md` 收 reka-ui 2.13.0/2.13.1 行为面与 0 命中组件、vue-router 5.7.7 移除的 8 个运行时
  依赖、vue-query 5.108.10 变更路径不可达；TS7 红线新证据（`@volar/typescript` 2.5.0-alpha.3 peer
  仍 `<7`）在 `techContext.md`。

This is the one domain whose "source" is not a product artifact but the working process itself, so
its baseline moves whenever the rules in `AGENTS.md` move.
