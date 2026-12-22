# release references trim — 0.79.x–0.80.5 发布日志原文

> 2026-12-22 从 `memory-bank/domains/release/references.md` 移出（为 0.80.15 记录腾出 200 行上限）。

- **0.79.x publishes** (0.79.0 → 0.79.3) — original entries →
  `archives/2026-12-20-release-references-trim.md`.

- **`0.80.0-f8c72b5f9eb8`** (2026-12-15) — PWA release; entry `/assets/index-C_khcvCd.js`,
  `indexSha256 c2ba9d13…`; rollback target `0.79.3-4e2de7d00564`.
- **`0.80.0-c2e1c7a7308b`** (2026-12-15T15:31:02Z) — docs/deps refresh sync from master PR #78
  (`c2e1c7a`); entry `/assets/index-BPBPxx6E.js`, `indexSha256 33af9562…`. Seven releases on disk;
  rollback predecessor `0.80.0-f8c72b5f9eb8`.
- **`0.80.0-51fa4cfeece9`** (2026-12-16T10:47:05Z) — dependency upgrades only (#72 `@lucide/vue`
  1.92.0, #85 `tw-animate-css` 1.5.0), master sync PR #104 (`51fa4cf`); entry
  `/assets/index-B0lu7E9I.js`, `indexSha256 77c10ac1…`. Eight releases on disk; rollback
  predecessor `0.80.0-c2e1c7a7308b`.
- **`0.80.1-881ab6ce9afa`** (2026-12-16T11:20:38Z) — version bump to 0.80.1; a11y form labels
  (#109), script guard and Sonar hardening (#107), repo hygiene (#108), release docs (#106), master
  sync PR #110 (`881ab6c`); entry `/assets/index-6lFLg-xR.js`, `indexSha256 de7d297b…`. Nine
  releases on disk; rollback predecessor `0.80.0-51fa4cfeece9`.
- **`0.80.1-4cc1008d71f8`** (2026-12-16T12:28:25.069Z) — first publish from a master stage-delivery
  PR (#117, `4cc1008`): dependency upgrades (#101–#103), Renovate release-age safeguards (#114/#116),
  PR hygiene guard and workflow rules (#115); entry `/assets/index-BoqE8YfM.js`, `indexSha256
  00a93138…7acec9`. Ten releases on disk; rollback predecessor `0.80.1-881ab6ce9afa` retained;
  production verification PASS.
- **`0.80.3-1bc191a2a982`** (2026-12-16T15:19:00.979Z) — stage-delivery PR #132 (`1bc191a`):
  product changes through 0.80.3 (SonarCloud master-only workflow, resend-verification hCaptcha token,
  API-key 2FA code, dashboard reduced motion and tooltip escaping, accessible password toggles,
  docs refresh); entry `/assets/index-sCrT7EV5.js`, `indexSha256 5fd59875…7526a9`. Eleven releases on
  disk; rollback predecessor `0.80.1-4cc1008d71f8`; production verification PASS.
- **`0.80.4-6c9f1ccab679`** (2026-12-16T20:12:16.147Z) — stage-delivery PRs #134 and #137 (`6c9f1cc`):
  external SonarCloud integration removed from the delivery pipeline; API-key RawKeyDialog icon
  rendering and spacing fix with component tests; release runbook updates; version 0.80.4; entry
  `/assets/index-9efPTTK6.js`, `indexSha256 4edeb518…57a478`. Twelve releases on disk; rollback
  predecessor `0.80.3-1bc191a2a982`; production verification PASS. Annotated tag `v0.80.4` and GitHub
  Release titled `v0.80.4` on the deployed commit `6c9f1cc`.
- **`0.80.5-1de137848f84`** (2026-12-16T20:48:59.167Z) — stage-delivery PR #140 (`1de1378`)
  delivering develop PR #139: DashboardFilters custom-range labels render with the shared `Label`
  component and component tests; version 0.80.5; entry `/assets/index-DEQoIrak.js`, `indexSha256
  c14e821d…61a6ea`. Thirteen releases on disk; rollback predecessor `0.80.4-6c9f1ccab679`; production
  verification PASS. Annotated tag `v0.80.5` and GitHub Release titled `v0.80.5` on deployed commit
  `1de1378`.
