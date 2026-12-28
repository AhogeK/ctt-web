# 2026-12-28 release references trim

裁剪自 `memory-bank/domains/release/references.md`，为 2026-12-28 的 0.80.19 / 0.80.20 两条发布记录
腾出空间（AGENTS §1.1、R24：知识文件上限 200 行）。下面是逐字原文。

这些发布记录的真值仍在 `memory-bank/progress.md`（里程碑账本）与
`memory-bank/domains/release/meta.md`（发布进度段落），本归档只是保底副本。

## Publish log

- **`0.80.12-9fff17017e7f`** (2026-12-19T23:48:21.000Z) — stage-delivery PR #172 (`9fff170`,
  merged 2026-12-19T23:32:27Z) delivering #169 vue-query 5.108.9, #170 vite-plus 1.11.1 /
  vite-plus-core 8.4.4001 and docs updates; version 0.80.12; entry `/assets/index-DuHA4KIP.js`,
  `indexSha256 5bd6b2f3…5308c4`. Eighteen releases on disk; rollback predecessor
  `0.80.11-8bc6da566c7b`; production verification PASS. No manual intervention (egress IP unchanged,
  Jenkins container permissions/MTU clear); master push CI 50554221112 SUCCESS, tag publish run
  50555585606 SUCCESS, Jenkins build #14 SUCCESS. Annotated tag `v0.80.12` and GitHub Release
  `v0.80.12` (2026-12-19T23:49:05Z, not draft/prerelease).
- **`0.80.13-a83e863def9e`** (2026-12-20T08:01:46.641Z) — stage-delivery PR #176 (`a83e863`)
  delivering #173 `lighthouse` 13.9.1 (lockfile-only) and #175 VS Code extension copy (#174);
  entry `/assets/index-xRH_budv.js`, `indexSha256 08dd9252…86d032`. Nineteen releases on disk;
  rollback predecessor `0.80.12-9fff17017e7f`; production verification PASS; automatic pipeline:
  CI 50598183832 SUCCESS, tag publish run 50599328713 SUCCESS, Release `v0.80.13` 08:02:20Z.
- **`0.80.14-bbf14d403a7c`** (2026-12-20T09:11:22.214Z) — stage-delivery PR #179 (`bbf14d4`,
  merged 2026-12-20T08:24:44Z) delivering the terms 1.1.0 legal mirror from develop PR #178
  (`34983b8`, `ec4e4c8`); entry `/assets/index-Dy4gik2n.js`, `indexSha256 a411e49d…b054943d`.
  Twenty releases on disk; rollback predecessor `0.80.13-a83e863def9e`; production verification
  PASS; automatic pipeline: CI 50601614111 SUCCESS, tag publish run 50605857534 SUCCESS, Release
  `v0.80.14` 09:11:55Z. The backend had already flipped production `termsVersion` to 1.1.0, so the
  front-end terms mirror shipped with this release (issue #177 closable).
- **`0.80.15-daade341c471`** (2026-12-22T01:31:37.908Z) — stage-delivery PR #183 (`daade34`)
  delivering #181 `lint-staged` 17.7.0→17.7.1 and #182 `vue-tsc` 3.4.3→3.4.4 plus docs updates;
  entry `/assets/index-CInkCKlp.js`, `indexSha256 6f946d45…97d76d8b`. Twenty-one releases on disk;
  rollback predecessor `0.80.14-bbf14d403a7c`; production verification PASS; automatic pipeline after
  the second egress-IP change was fixed with CIDR `from=`: CI 50940409525 SUCCESS, tag publish run
  50944514594 SUCCESS, Release `v0.80.15` 2026-12-22T01:32:06Z (Latest).
- **`0.80.16-ad7bd801ec86`** (2026-12-23T11:32:54.585Z) — stage-delivery PR #187 (`ad7bd80`)
  delivering #184 `vue-i18n` 11.5.3, #185 `@sentry/*` 11.29.0, #186 `@lucide/vue` 1.95.0 plus docs;
  entry `/assets/index-BX3fnAnA.js`, `indexSha256 f08fdc90…8d06297`. Twenty-two releases on disk;
  rollback predecessor `0.80.15-daade341c471`; production verification PASS; automatic pipeline:
  CI 51319164373 SUCCESS, tag publish run 51321638418 SUCCESS, Release `v0.80.16` (Latest).
- **`0.80.17-29344fbe1bf1`** (2026-12-25T05:09:35.162Z) — stage-delivery PR #190 (`29344fb`)
  delivering #188 `@lucide/vue` 1.96.0 and #189 vite-plus 1.12.0 / oxfmt 0.84.0 formatting plus docs;
  entry `/assets/index-DheaAUsn.js`, `indexSha256 c84883e3…3a3e412`. Twenty-three releases on disk;
  rollback predecessor `0.80.16-ad7bd801ec86`; production verification PASS; automatic pipeline:
  CI 51727797591 SUCCESS, tag publish run 51729404520 SUCCESS, Release `v0.80.17` (Latest).

## Prior releases in "What production serves now"

- **Prior 0.80.17** — `0.80.17-29344fbe1bf1` (master `29344fb`, PR #190 delivering #188
  `@lucide/vue` 1.96.0, #189 vite-plus 1.12.0 / oxfmt 0.84.0 formatting), entry
  `/assets/index-DheaAUsn.js`, `indexSha256 c84883e3…3a3e412`; 2026-12-25T05:09:35.162Z; Release
  `v0.80.17` (CI 51727797591, publish run 51729404520); intact rollback predecessor on both hosts.
- **Prior 0.80.16** — `0.80.16-ad7bd801ec86` (master `ad7bd80`, PR #187 delivering #184
  `vue-i18n` 11.5.3, #185 `@sentry/*` 11.29.0, #186 `@lucide/vue` 1.95.0), entry
  `/assets/index-BX3fnAnA.js`, `indexSha256 f08fdc90…8d06297`; 2026-12-23T11:32:54.585Z; Release
  `v0.80.16` (CI 51319164373, publish run 51321638418).
- **Prior 0.80.15** — `0.80.15-daade341c471` (master `daade34`, PR #183 delivering #181
  `lint-staged` 17.7.0→17.7.1 and #182 `vue-tsc` 3.4.3→3.4.4), entry `/assets/index-CInkCKlp.js`,
  `indexSha256 6f946d45…97d76d8b`; 2026-12-22T01:31:37.908Z; Release `v0.80.15` 01:32:06Z after
  the egress CIDR fix (CI 50940409525, publish run 50944514594).
- **Prior 0.80.14** — `0.80.14-bbf14d403a7c` (master `bbf14d4`, PR #179, terms 1.1.0 mirror),
  entry `/assets/index-Dy4gik2n.js`, `indexSha256 a411e49d…b054943d`; 2026-12-20T09:11:22.214Z;
  automatic pipeline success (CI 50601614111, publish run 50605857534), Release `v0.80.14` 09:11:55Z.
- **Prior 0.80.13** — `0.80.13-a83e863def9e` (master `a83e863`, PR #176), entry
  `/assets/index-xRH_budv.js`, `indexSha256 08dd9252…86d032`; 2026-12-20T08:01:46.641Z; automatic
  pipeline success (CI 50598183832, publish run 50599328713), Release `v0.80.13` 08:02:20Z.
