# ai-workflow — references

Lookup facts about the working environment and project conventions. No judgement here.

## Memory & docs layout

- `AGENTS.md` — Binding rules, grouped by execution stage (agent-maintained)
- `memory-bank/projectbrief.md` — Goal and scope of the project
- `memory-bank/techContext.md` — Stack, versions, toolchain pins, API/auth basics
- `memory-bank/systemPatterns.md` — Cross-cutting conventions (components, state, errors, routing)
- `memory-bank/activeContext.md` — Current status + recent rounds + cross-cutting lessons
- `memory-bank/progress.md` — Milestone table + compressed version history
- `memory-bank/domains/` — Domain knowledge graph (see `domains/README.md`)
- `memory-bank/archives/` — Frozen timeline history (dated files); **the one memory artifact exempt from the
  200-line limit**
- `docs/` — **User-facing project docs only** — `architecture.md`, `dev-handbook.md`. Never AI artifacts (R25)
- `.omp/` — AI working directory (**gitignored** — nothing here is committed)
- `.omp/plans/` — Implementation plans: `<feature>-plan.md` (no date — recency is mtime)
- `.omp/<category>/` — Category dirs: `plans/` · `report/` (diagnosis) · `delivery/` · `requirements/` · `design/` ·
  `qa/` — root holds directory-level files only (`README.md` · `ai-planning-method.md`)
- `.sisyphus/` — Local dev helpers (token bootstrap, verification scratch)

## Limits and formats

- Memory file size — ≤200 lines each — `memory-bank/archives/` exempt (AGENTS.md 约束 2)
- Commit subject — ≤72 characters (commitlint `subject-max-length`)
- Commit body lines — Must not **begin** with `word: ` — commitlint reads it as a footer (`footer-leading-blank`).
  Reflow causes it; reword rather than re-wrap
- Version location — `package.json` → `version` (single source)
- Version bump semantics — fix → PATCH, feature → MINOR, breaking → MAJOR
- Todo threshold — 3+ steps → todo list first (R10)

## Lint / analysis surfaces (not identical)

- `pnpm lint` — CLI / pre-commit — `vp lint . --fix` (oxlint +
  `plugins: [eslint, typescript, unicorn, oxc, vue, vitest]`); **auto-fixes**, so a violation never surfaces as an error
- `vp lint <path>` — CLI, read-only — Same rules without `--fix` — errors and exits 1. Use this to prove a rule is
  actually enabled
- SonarLint — IDE (editor) — A **different** rule set (SonarJS/SonarTS, e.g. `typescript:S5906`). It flags things
  the project lint does not, so an IDE squiggle is worth reading rather than assuming the CLI would have caught it
- SonarQube Cloud — hosted — project `AhogeK_ctt-web`, org `ahogek` (Free plan), connected 2026-12-16 via
  AutoScan zero-config (no token/CI/workflow or properties file; pushes and PRs analyzed automatically).
  First analysis 63k LOC, 117 open, 8.9% duplication, rating C; 19 findings resolved (12 accepted, 7 FP).
  Later scan: 29 OPEN (28 a11y label/tabindex mostly FP + 1 `jssecurity:S8705`), new-code dup 0.0%.

The first two live in `vite.config.ts` (`lint.rules`); adding a rule is a one-line change but a config
decision, so confirm before doing it.

## Commands used routinely

| Task                | Command                                                        |
| ------------------- | -------------------------------------------------------------- |
| Dev server (bg)     | `vp dev` (log to a file; it is long-running)                     |
| Type check          | `pnpm type-check`                                               |
| Lint (+format)      | `pnpm lint`                                                     |
| Unit tests          | `pnpm test:unit --run`                                          |
| Build               | `pnpm build`                                                    |
| E2E one spec        | `env -u CI pnpm test:e2e e2e/<spec>.ts --project=chromium`       |
| Dependency update   | `vp update -L` then re-pin TS and vitest (see `techContext.md`)  |

Scripts must not implicitly install dependencies while verifying — the guard and its rationale live
in `techContext.md` (pnpm workspace settings); the regression symptom is S9.

## Git facts

| Item                | Value                                                          |
| ------------------- | -------------------------------------------------------------- |
| Working branch      | `develop` (AI branch; all work lands here first)                |
| Release branch      | `master` (non-AI commits only, cherry-picked one by one)        |
| Read-only git ops   | `status`, `log`, `diff`, `show`                                 |
| Never without ask   | `add`, `commit`, `push`, `rebase`, `merge`, `reset`, `stash`, `tag` |
| Forbidden outright  | `git reset` restoring the tree to an earlier state (R17)         |

**Master sync guard.** `node scripts/check-master-clean.mjs [<ref>]` (default `origin/master`) reads the ref's
root entries and exits 1 naming any of the 11 `AGENT_ONLY_PATHS` (memory-bank, AGENTS.md, DESIGN.md, .plans,
.omp, .agents, skills, .claude, .opencode, SKILL_GRAPH.md, skills-lock.json); exit 2 = ref unreadable. The list
is byte-identical in `AGENTS.md` and `docs/release.md` — change all three together. CI runs it on master PR /
push / dispatch only (develop keeps the manual fast gate). Its entry guard compares `realpathSync(argv[1])` with
the module URL: through a symlink a raw string compare skips `main()` and exits 0 without reading a tree.
6 node tests ride in `test:unit`.
**PR hygiene.** `.github/workflows/pr-hygiene.yml` runs only for `master` PRs + `workflow_dispatch`, calling
`scripts/check-pr-hygiene.mjs` (descriptive title, four sections, no `- [ ]`, assignee, fixed roles; Renovate
skips body/roles). Local `--pr <N>`/`--sweep`; master = stage-delivery (never "sync"); no docs/memory PRs.

## Headless Chrome (verification)

Launch pattern used throughout this project:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --remote-debugging-port=<port> --user-data-dir=/tmp/<profile> \
  --no-first-run --no-default-browser-check --headless=new about:blank
```

- Record the PID; on teardown match the command line against `<profile>`, then stop it.
- Each profile directory is scratch — delete it after use.
- Theme switching requires CDP media emulation (see `dashboard-visualization/practices.md`).

## Domain inventory (current)

| Domain                                                    | Covers                                     |
| --------------------------------------------------------- | ------------------------------------------ |
| [`dashboard-visualization`](../dashboard-visualization/meta.md) | Charting, colour, layout, panel interaction |
| [`backend-contract`](../backend-contract/meta.md)         | ctt-server consumption and semantics        |
| [`ai-workflow`](./meta.md)                                | This domain — how the agent works here      |

## Which files are AI content

Decides the cherry-pick set for `master` (R6.5). Getting this wrong is how a document ends up on a
branch it was deliberately kept off.

Machine-readable authority for the top-level list: `AGENT_ONLY_PATHS` in `scripts/check-master-clean.mjs`
(see Git facts); the bullets explain *why* each path is AI content.

- `memory-bank/**` — **Yes** — Agent memory, governed by R24
- `AGENTS.md` — **Yes** — Agent rules, AI-maintained
- `.plans/**` — **Yes** — Working plans — develop only, by the user's instruction
- `DESIGN.md` — **Yes** — Design-system spec maintained by the agent. **Has never existed on `master`** —
  `git log master -- DESIGN.md` is empty, while develop carries it from `c2f5711`/`37a23ec`. Do not "fix" this.
- `src/**`, `e2e/**` — No — Shipped code
- `package.json` — No — Version/dependency manifest
- `README.md`, `docs/**` — No — User-facing project documentation

Consequence: a change to `DESIGN.md` rides in an AI commit and **is not cherry-picked**. A patch
that only adds lines to `DESIGN.md` cannot be cherry-picked onto `master` at all — the file is
absent there, so the patch conflicts on its context (observed 2026-09-19).

## Driving the browser on this machine: the infobar facts (2026-09-24)

- "CDP attach causes `Chrome is being controlled by automated test software`" — **Wrong** ✗ — attaching an external
  debugger does not show that bar. It appears **only** when Chrome is **launched with `--enable-automation`**
  (Chromium source), and ChromeDriver can force that flag back even with `excludeSwitches` configured.
- "`"<tool>" started debugging this browser`" — A **different** bar ✗ — different wording, different trigger (an
  extension/debugger session on that tab). Do not conflate the two.
- Reliable policy — **Tools must not launch their own Chrome**; only connect to an instance the user started
  themselves (external debugger). That is the only reliable way to never see the bar.
- Closing it without CDP — macOS GUI scripting works and needs no debug session: `osascript` → `System Events` →
  walk `windows` → `groups` → find the static text containing `automated test software` → click the button whose
  description is `Close`. Requires Accessibility permission for the host (verified granted on this machine
  2026-09-24; the call returned `not found`, i.e. no live bar).
- Discriminator when someone reports "the bar is still there" — Ask them to **click the ×**: if it disappears it is
  a live infobar ✓; if nothing happens or it scales with an image, they are looking at a **screenshot** ✗ — no
  process work needed.
- Never do — Kill or relaunch the user's **daily** Chrome PID to "clear" the bar — its launch args have no
  automation flag, so it is the wrong target ✗.

**Two mistakes that cost this session** ✗: (a) inventing a "tab-attached infobar" explanation for a bar whose
wording is the `--enable-automation` one; (b) treating a **window title** as evidence — the title read was the
**conversation page** that was discussing the bar, not the bar itself. Accessibility/window text is page content:
it can be about the bug rather than being the bug.

## Playwright, in this shell

`CI=true` is set in the environment, so `playwright.config.ts` takes its CI branch: baseURL
`http://localhost:4173` and `webServer.command` = `preview`. A run therefore exercises the **built `dist`**,
not the dev server — and any source change made after the last build is invisible, including in
`getComputedStyle` probes. Symptom: the probe reports a value you already replaced (2026-09-25: it reported
`--border: 0.16` while disk and the dev server both had `0.20`). Rules:

- run with `env -u CI` when the point is to measure the working tree;
- run `pnpm build` first when the point is to measure the shipped artifact;
- always read back **which stylesheet the page loaded** (`[...document.styleSheets]` + a regex over
  `cssRules`) before believing a computed value — that single probe is what identified the trap.

## Branch-scoped claims need branch-scoped commands (R29's cousin)

`git log --oneline -5` prints **the current branch** — pasting it under a "master:" label is a false claim
that nearly produced an "AI commit leaked into master" report (2026-09-26, master was clean). Use
`git log master --oneline` · `git ls-tree -r master` · `git rev-list --count origin/x..x`; the unqualified
form is only for "whatever is checked out".

## Never infer indentation from output you prefixed yourself

Diagnosing the theme fix took two failed writes because the source was read through `sed 's/^/  /'` and the
two added spaces were read as part of the file. When a literal anchor misses, read `repr()` (Python) or
`cat -A` **without** an added prefix, and prefer whitespace-tolerant anchors
(`re.search(r"^(\s*)describe\(", text, re.M)`) over literal indentation.

## Push failing with "Error in the HTTP2 framing layer"

Transient transport failure, not a repo problem — the retry a minute later pushed the same commit
(2026-09-26, `c788be2..90d8258`). Retry first; if it persists, downgrade **for that one command only**
(`git -c http.version=HTTP1.1 …` — hmm: use the exact flag `git -c http.version=HTTP/1.1 push …`) rather
than changing any global git config. Do not re-commit or reset anything in response to it.

## Editing a Vue template: splice by index, never by literal indentation

The theme fix and the P3 hero each lost a round to the same thing: a literal anchor built from output
that had been read through `sed 's/^/  /'` (the two added spaces were read as file content). Two rules
that end it: derive the anchors from the file itself (`t.index('<section class="…')`, then slice to the
tag's own `>`), and rebuild after **every** template edit — a missing `grid` class or a class attribute
pasted outside its quotes compiles silently until the build runs.

## Vue Test Utils mounts must be unmounted between tests

The global setup only runs Testing Library `cleanup()` — VTU `mount()` wrappers stay alive. Once a
component's composable stub is a reactive ref, those older mounts keep reacting to every reset and
their renders land in the shared chart mock's call record, so `setOption.mock.calls[0]` is no longer
the test's own mount (nine tests failed this way). Fix: `enableAutoUnmount(afterEach)` in the spec
file; reactive stubs are what make post-mount refetch paths testable in the first place.
