# techContext trim — 2026-12-19

原文移出 `memory-bank/techContext.md`（为 0.80.10 上线、出口 IP 事故与依赖合并记录腾出行数）。

- **`vite-plus` / `vite` left its prerelease** (`1.0.0-rc.0` → **`1.1.0`**, 2026-10-09): `-L` takes this
  package's latest even across prerelease boundaries. Readiness probes miss it when the server binds
  `[::1]` only — probe `localhost`, not `127.0.0.1`. Evidence history → `archives/2026-12-18-techContext-trim-2.md`.
- **@vueuse/core 15 removed `useNow`'s `interval` option** — replaced by `scheduler?: (cb: Fn) => Pausable`. The
  countdown in `AchievementsView.vue` now passes `scheduler: (cb) => useIntervalFn(cb, 60_000)`. Grep for
  `interval:` on the next VueUse bump; type-check is what surfaced it, tests could not (the view's spec mocks
  `useNow` wholesale, so a dead clock would still pass).
