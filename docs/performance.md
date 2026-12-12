# Performance

Two checks guard the front end: a hard budget on the JavaScript the browser must fetch before the
app mounts, and a Lighthouse recipe for the user-facing timings. The budget runs locally today; CI
wiring is a later lane.

## Initial JavaScript budget

`pnpm check:bundle` reads `dist/index.html`, gzips the module entry plus every `modulepreload`
script and the pre-paint `theme.js`, prints the per-file table, and exits non-zero when the total is
above **200 kB gzip**. Lazy route chunks are not counted: they are what splitting bought, not a cost
paid on the first paint.

```bash
pnpm build-only
pnpm check:bundle
```

On the build that introduced the budget the entry preloaded 508.1 kB gzip. The current build is
169.4 kB. Two causes accounted for the difference:

- `src/App.vue` imported `TermsDialog` statically, and the chunk group for `features/auth` put the
  whole auth feature in front of the first render. The dialog is now a `defineAsyncComponent`; it
  only loads after the API reports expired terms.
- Hand-written chunk groups for `node_modules` and each feature absorbed **shared** source modules
  into whichever feature chunk Rolldown saw first. `src/stores/motion.ts`, the router and the API
  client ended up inside `feature-auth` and `feature-dashboard`, so the entry imported — and
  preloaded — both features, plus the ECharts chunk the dashboard pulls in. Only the ECharts group
  remains in `vite.config.ts`; everything else uses Rolldown's own splitting.

A group that matches shared modules is therefore not a neutral cache hint: it decides what the entry
preloads. Measure with `pnpm check:bundle` before adding one.

### Inspecting the bundle

```bash
ANALYZE=1 pnpm build-only
```

writes an interactive `dist/stats.html` (treemap, gzip sizes). A normal build does not construct the
visualizer, so it costs neither time nor an extra file. Open the report from disk; it is not linked
from the app and `pnpm check:bundle` ignores it.

## Lighthouse

`lighthouse` is already a dev dependency. Run it against the production build, not the dev server:
the dev server ships unminified modules and an HMR client, so its numbers mean nothing.

```bash
pnpm build-only
pnpm preview --port 4173
# in a second terminal
pnpm exec lighthouse http://localhost:4173/ \
  --only-categories=performance,accessibility \
  --output=html --output-path=./lighthouse-report.html \
  --chrome-flags="--headless=new"
```

Add `--preset=desktop` for the desktop profile. Lighthouse runs mobile emulation with throttling by
default, which is the stricter profile and the one the thresholds below assume.

### Thresholds (P7.4)

| Metric        | Threshold | Where it comes from                                 |
| ------------- | --------- | --------------------------------------------------- |
| LCP           | < 2.5 s   | Lighthouse performance category                     |
| CLS           | < 0.1     | Lighthouse performance category                     |
| INP           | < 200 ms  | Field data; Lighthouse reports TBT as the lab proxy |
| Accessibility | ≥ 90      | Lighthouse accessibility category                   |

Lighthouse cannot measure INP: it never receives real user input. It reports **Total Blocking
Time**, which correlates with the long tasks that hurt INP, so treat TBT as a warning signal and
confirm INP with field data (CrUX/PageSpeed Insights) or the Performance panel while interacting
with the throttled page. LCP and CLS are lab-measured directly.

### Reading the report

- **LCP** names the element that painted last. A slow LCP on this app usually means a font or the
  largest landing section, not the JS entry (the budget check covers that).
- **CLS** lists every shifting node and its cause. Layout shifts here are typically data arriving
  after a skeleton, or a lazily loaded font swapping metrics.
- **TBT** points at the long tasks; open the Performance panel with the same throttling to see which
  handler produces them.
- **Accessibility** lists rule failures with the offending selector; fix those before looking at the
  score, since the score is only a summary of the list.
- **Opportunities / diagnostics** are suggestions, not gates. Check that a suggestion still applies
  to the production build before acting on it.

Keep the report out of version control (`lighthouse-report.html` is a local artifact).
