# 2026-12-31 ai-workflow practices trim (2026-12-27/28 rules original)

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
