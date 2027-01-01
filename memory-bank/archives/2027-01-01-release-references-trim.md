# 2027-01-01 release references trim (0.80.20 / 0.80.21 publish log original)

- **`0.80.20-a1aad4b3c524`** (2026-12-28T12:31:45.676Z) — stage-delivery PR #201 (`a1aad4b`)
  delivering #199 `@tanstack/vue-query` 5.108.11 plus the 0.80.19 publish record (`4faecd2`);
  version 0.80.20; entry `/assets/index-CL1AzTo_.js`, `indexSha256 b9cc0585…e58f9`. Twenty-six
  releases on disk; rollback predecessor `0.80.19-539da5728111` (intact on both hosts);
  production verification PASS; automatic pipeline: annotated tag `v0.80.20` (tag object
  `934ea71c`) → `a1aad4b`, master push CI 52292753211 SUCCESS, tag publish run 52294941063
  SUCCESS (Jenkins build #23), Release `v0.80.20` (not draft/prerelease, 2026-12-28T12:32:17Z;
  its notes carry the deployed commit, the release id, the `indexSha256` and the six-header result).
- **`0.80.21-c01cff094114`** (2026-12-29T12:07:58.756Z) — stage-delivery PR #204 (`c01cff0`)
  delivering #202 `vue-i18n` 11.7.2, #203 `@tanstack/vue-query` 5.109.0 and the 0.80.20 publish
  record (`f907877`); version 0.80.21; entry `/assets/index-ytIo-epy.js`, `indexSha256
  f25e2751…d84d30`. Twenty-seven releases on disk; rollback predecessor `0.80.20-a1aad4b3c524`
  (intact on both hosts); production verification PASS (`/` sha == `indexSha256`, entry 200
  immutable, six security headers, `sw.js`/manifest 200 no-cache, SPA 200, unknown asset 404,
  API 200, HTTP→HTTPS 301); automatic pipeline: annotated tag `v0.80.21` (tag object `17d3f68e`)
  → `c01cff0`, master push CI 52513830060 SUCCESS (11:46:39Z→12:02:26Z, 15m47s), tag publish
  run 52516759668 SUCCESS (12:05:17Z→12:08:46Z, Jenkins build #24), Release `v0.80.21` (not
  draft/prerelease, 2026-12-29T12:08:44Z). Dependency assessment: #202 upstream's three behavior
  changes (#3082/#3087/#3084) do not reach this repo; #203 only reorders two `isMutating` type
  overloads (#12849) with no runtime change.
