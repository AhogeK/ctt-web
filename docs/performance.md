# Performance

Two gates guard the front end: a hard budget on the JavaScript the browser must fetch before the
app mounts, and a Lighthouse recipe for the user-facing timings and accessibility. Both run in the
`gate` job of `.github/workflows/ci.yml`; run them locally with the commands below.

## Initial JavaScript budget

`pnpm check:bundle` reads `dist/index.html`, gzips the module entry plus every `modulepreload`
script, the pre-paint `theme.js` and the non-default locale catalogue `main.ts` awaits (`zh-CN`),
prints the per-file table, and exits non-zero when the total is above **200 kB gzip**. The locale
catalogue is a dynamic import that no preload link names, but a visitor whose preference resolves to
Chinese waits for it before mount, so it is counted and printed as its own row. The stem comes from
the loader map in `src/i18n/index.ts`, so renaming the catalogue keeps it counted. The check fails
closed: if that map no longer shows a dynamic catalogue, or the built chunk is missing, it exits
non-zero and names the file to update instead of quietly dropping the bytes. Lazy route chunks are
not counted: they are what splitting bought, not a cost paid on the first paint.

```bash
pnpm check:bundle        # after a build
pnpm build               # type-check + build + budget, the same pair CI runs
```

CI runs the check in the `Build` step (`pnpm build-only && pnpm check:bundle`): the budget reads
`dist/`, and exceeding it fails the build rather than printing a warning. The numbers answer one
question — "how much JavaScript does every visitor download before the app mounts?" — so a
regression shows up as a failed job with the offending chunk named.

On the build that introduced the budget the entry preloaded 508.1 kB gzip. The current build is
189.3 kB on the gate — 172.7 kB for a visitor whose catalogue is already bundled, plus the 16.6 kB
Chinese catalogue. Two causes accounted for the difference:

- `src/App.vue` imported `TermsDialog` statically, and the chunk group for `features/auth` put the
  whole auth feature in front of the first render. The dialog is now a `defineAsyncComponent`; it
  only loads after the API reports expired terms. Its loader retries once and then reloads the page
  (or surfaces the manual-retry toast if the tab already reloaded), so a deploy that removes the
  hashed chunk cannot leave queued requests waiting forever.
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

`pnpm test:lighthouse` runs the production build through Lighthouse CI on four pages — `/`,
`/auth/login`, `/dashboard`, `/settings/profile` — under four profiles: 1440×900 and 390×844, each
in light and dark mode. It exits non-zero when any page misses a threshold.

```bash
pnpm build-only
pnpm test:lighthouse
```

The recipe starts `scripts/lighthouse-server.mjs`, which is Vite's preview server for `dist/` plus a
deterministic fixture API under `/ctt-server/api`. A CI runner has no backend, and the guarded pages
need a session: `scripts/lighthouse-auth.cjs` seeds the same storage keys a signed-in browser has
before each audit, and clears them for the public pages. Every asset, the SPA fallback and gzip
compression still come from the production build.

The profiles live in `lighthouserc.cjs`. Both viewports run Lighthouse's fast-4G lab model (40 ms
RTT, 10 Mbps, no CPU slowdown). That model is deliberate: the gate is about layout, theming and
script-weight regressions, and the 4× CPU slowdown of the mobile field model is the noisiest input a
shared runner has. Slow-device numbers belong to field data (CrUX, PageSpeed Insights), not to this
gate. The 390×844 profile keeps `formFactor: mobile`, so mobile-only audits still apply.

Each page is audited **three times per profile** (48 audits in total). A hosted runner is shared
hardware: one cold run of a commit that otherwise passed measured **350 ms** TBT on `/`, and a
single audit per profile turned that contention into a red gate with no code change behind it.
Three runs make every assertion decide on a sample instead of one noisy audit, at roughly three
times the collection time.

Run a single profile while iterating:

```bash
LH_PROFILE=mobile-dark pnpm exec lhci collect --config=lighthouserc.cjs
pnpm exec lhci assert --config=lighthouserc.cjs
```

`lhci assert` without `--lhr` reads `.lighthouseci/` itself, which is what a single-profile collect
fills. After a full gate run the LHRs live in `.lighthouseci/<profile>/`; assert one of them with
`--lhr=.lighthouseci/<profile>`.

Profiles: `mobile-light`, `mobile-dark`, `desktop-light`, `desktop-dark`. The colour scheme is
seeded as the app's stored preference (`vueuse-color-scheme`), not as a browser flag, so the result
does not depend on the machine's own theme.

### Thresholds (P7.4)

| Metric               | Threshold | What it answers                                                         |
| -------------------- | --------- | ----------------------------------------------------------------------- |
| LCP                  | < 2.5 s   | When the largest above-the-fold element becomes visible                 |
| CLS                  | < 0.1     | How much content moves after it has been painted                        |
| INP (product target) | < 200 ms  | Real interaction responsiveness, confirmed with field data (CrUX)       |
| TBT (gate proxy)     | < 300 ms  | Lab main-thread blocking during the load, with a runner-noise allowance |
| Accessibility        | ≥ 90      | Lighthouse's accessibility category score for the page                  |

Lighthouse never receives real user input, so it cannot measure INP. It reports **Total Blocking
Time**, the lab proxy for the long tasks that hurt INP. A cold hosted runner measured **255 ms on
`/`** and 0 ms on the other three profiles (local runs: 0–1 ms everywhere), so the CI assertion
allows TBT up to **300 ms**. That allowance absorbs runner contention; it applies only to the proxy
and does **not** change the product target, which remains field INP < 200 ms. Confirm that target
with field data (CrUX / PageSpeed Insights) or the Performance panel while interacting with the
throttled page. LCP and CLS are lab-measured directly.

Aggregation is chosen per audit:

| Assertion               | Aggregation                        | Why                                                                                                     |
| ----------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| TBT                     | `median` of the three runs         | Long tasks are whatever the host scheduled next to the browser; the median absorbs one contention spike |
| LCP, CLS, accessibility | `pessimistic` (worst of the three) | These numbers are stable on this build, so every run must pass and a lucky run cannot hide a regression |

A real regression moves all three runs, so the median still fails it. And because `lhci assert`
aggregates runs by final URL only, `scripts/check-lighthouse.mjs` gives each profile its own
`.lighthouseci/<profile>/` directory and asserts it separately: four profiles' runs of `/` in one
directory would share one median, and the desktop profiles (TBT 0 ms) would outvote the mobile ones,
turning a mobile regression into a green gate.

### Reading the report

Each run writes its LHR JSON and HTML report to `.lighthouseci/<profile>/`, which CI uploads as the
`lighthouse-report` artifact even when the assertion step fails. `pnpm test:lighthouse` prints one
line per run plus a `gate` line per page and profile showing exactly the numbers the assertions
decide on (median TBT, maximum LCP and CLS, minimum accessibility score). To read a report locally,
open one of the `lhr-*.html` files in that directory, or read its JSON. `pnpm exec lhci open` reads
only the top level of `.lighthouseci/`, which holds no report after the split.

- **LCP** names the element that painted last. A slow LCP on this app usually means a font or the
  largest landing section, not the JS entry (the budget check covers that).
- **CLS** lists every shifting node and its cause. Layout shifts here are typically data arriving
  after a skeleton, or a lazily loaded font swapping metrics. The dashboard's summary cards reserve
  the height of the value and delta lines they will show — skeleton-sized placeholders used to cost
  the phone layout ~0.15 CLS.
- **TBT** points at the long tasks; open the Performance panel with the same throttling to see which
  handler produces them.
- **Accessibility** lists rule failures with the offending selector; fix those before looking at the
  score, since the score is only a summary of the list.
- **Opportunities / diagnostics** are suggestions, not gates. Check that a suggestion still applies
  to the production build before acting on it.

`.lighthouseci/` and the one-off `lighthouse-report.html` recipe are ignored by `.gitignore`; the
reports are local artifacts.
