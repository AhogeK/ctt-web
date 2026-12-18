# techContext trim — 2026-12-18 (second)

Verbatim text removed from `memory-bank/techContext.md` on 2026-12-18 to keep it within the 200-line
limit while the 2026-12-18 dependency facts (PR #156 `@lucide/vue` 1.94.0, PR #157 `lighthouse` 13.9.0,
the `@lhci/cli` 13.8.0 pin) were added. The rules stay in `techContext.md`; only the detail moved here.

## `vite-plus` / `vite` left its prerelease — evidence history

- **`vite-plus` / `vite` left its prerelease** (`1.0.0-rc.0` → **`1.1.0`**, 2026-10-09): `-L` takes this
  package's latest even across prerelease boundaries, so once the RC period ended the stable line is what
  installs. Evidence at 1.1.0: `peers check` clean · `type-check` · `build` · **1481/1481** unit · `lint` all
  exit 0, plus landing e2e **26/26** (Playwright 1.64 + its chromium 1248). `pnpm dev`/`vp dev` readiness probes
  miss it when the server binds `[::1]` only — probe `localhost`, not `127.0.0.1`.

## `vitest` + `@vitest/coverage-v8` follow `vite-plus`'s hard pin — version history

- **vitest + @vitest/coverage-v8 follow vite-plus's hard pin** — the number changes with the
  toolchain, the rule does not. `0.3.x`→4.1.11 (and `-L`'s 5.0.1 caused a dual-instance peer
  conflict); `1.0.0-rc.0`→5.0.1; `1.1.0`→5.0.3; **`1.3.0` and `1.4.0`→5.0.5** (verified 2026-10-27
  from `node_modules/vite-plus/package.json`), so 5.0.5 is the *matching* pairing — `-L` alone
  gets it right. Re-check this pin from that file after every toolchain bump; `peers check`
  catches a mismatch.

## `peers check` upstream-declaration-lag — precedents

- **a `peers check` warning can be upstream declaration lag, not a real conflict** — when the
  only consumer is dev tooling, app source never imports it, and the full gate suite runs green
  at the "unmet" version, add a **bounded** entry to `pnpm-workspace.yaml`
  `peerDependencyRules.allowedVersions` instead of downgrading or reverting the toolchain. Two
  precedents so far: `zod` (see the file's own comment) and `@opentelemetry/api: '>=1.0.0 <1.11.0'`
  (2026-10-27 — `@opentelemetry/api@1.10.0` is the latest, reaching the tree only through
  `lighthouse→@sentry/node`, whose own `^1.9.1` pulls it up while the `@opentelemetry/core@2.x`
  Sentry pins still cap it at `<1.10.0`; the first core accepting 1.10.0 is 3.x, outside Sentry's
  `^2.9.0`. Dev-only, api stays at latest, drop the rule once Sentry moves to core 3.x). Never
  delete or rewrite an existing rule to dodge a new one.
