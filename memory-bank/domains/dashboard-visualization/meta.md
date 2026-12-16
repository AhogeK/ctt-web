# dashboard-visualization — meta

## Boundary

Everything that renders statistics as a visual on `/dashboard`: which chart type a dataset
gets, how colour encodes (or refuses to encode) data, the layout thresholds that decide how
wide a panel may be, and the hover/scroll interaction inside a panel.

**In scope**: panel composition, chart-type selection, colour ramps for data, axis/scale
helpers, panel-scoped interaction, ECharts config and registration, panel-level empty/loading
states, and **panel a11y** (scroll-region reachability, tooltip reachability, the chart container's
`role="img"`).

**Out of scope** (belongs elsewhere):

- Fetching/parsing statistics → [`backend-contract`](../backend-contract/meta.md)
- Cross-cutting UI conventions (component structure, button variants, error boundaries) → `systemPatterns.md`
- The design tokens themselves → root `DESIGN.md` and `src/assets/main.css`

## Owned paths

- `src/features/dashboard/views/DashboardHome.vue` — Panel composition + which query window each
  panel receives; calls each panel's stats composable to drive `ChartSection` states
- `src/features/dashboard/composables/useDashboardFilters.ts` — URL filter state (period preset,
  device, IDE) + local panel windows (`heatmapYear`, `trendMonth`, `longTermYear`)
- `src/features/dashboard/composables/useRankedDistribution.ts` — Shared language/project rows
- `src/features/dashboard/components/*.vue` — One file per panel plus shared shells:
  `ChartSection`, `ScrollFadeList`, `SummaryStatGrid`, `RankedDistributionList`, `RecentSessionsList`
- `src/features/dashboard/components/*.ts` — Pure helpers: `axis-scale`, `chart-tooltip`,
  `heatmap-window`, `session-groups`, `summary-comparison`, `summary-stat-fields`,
  `trend-baseline`, `week-hour-matrix`
- `src/components/charts/echarts-setup.ts` — Tree-shaken ECharts registration (the only place to add one)
- `src/lib/utils/percent.ts` — Shared percent readout precision (P8)
- `e2e/dashboard/*.spec.ts` — Layout/chart contracts under test (20 tests as of 2026-12-16)

## Panel architecture (two shapes)

1. **Query owner** — runs a `useStats*` query and renders its own body. `SummaryCards` owns
   `stats/summary`; `LanguageDistributionPanel` / `ProjectDistributionPanel` own distribution
   queries; `HourlyPanel` owns `stats/hourly` + `stats/hourly-days`; `WeekHourPanel` owns
   `stats/week-hour`; `TimeOfDayPanel` owns `stats/distribution?type=TIME_OF_DAY`;
   `RecentSessionsPanel` owns `stats/recent`. `DashboardHome` also calls the same composables
   for these panels so `ChartSection` drives loading/error/empty; TanStack Query shares the cache
   by key. `HeatmapChart` takes daily points as props but fetches `stats/streaks` itself.
2. **Pure renderer** — receives data as props and only draws: `TrendChart`, `LongTermTrendPanel`.
   `DashboardHome` owns their queries (`stats/heatmap` with the panel's own window) and states.

A panel must never wrap itself in `ChartSection`: while its query pends the container ref stays
null, so the chart never initialises (learned the hard way, v0.25.0). One shape per panel,
declared in its JSDoc.

**Panel-scoped windows.** Three panels own their time axis rather than following the filter bar:
the heatmap (a calendar year, else rolling 12 months), the trend (a calendar month, else rolling
30 days), and the long-term trend (a calendar year, else rolling 12 months; the current year is
clamped to today). The filter-bar Period deliberately does not move them.

These selections are **local state, never URL params** — putting them in the query turns each
change into a route update, and vue-router replaces its route object wholesale, so `RouterView`
and the whole layout chain re-render (measured: picking a month re-rendered the sidebar). Page-level
state that every panel follows (the date range, the origin filter) belongs in the URL; a window one
card owns does not. A new panel joining this family follows the same shape: a local ref in
`useDashboardFilters`, an `#actions` control in the card header, and its own option list bounded by
what the backend reports as having data.

The two categorical panels share the row model (`composables/useRankedDistribution.ts`) and the
list view (`RankedDistributionList.vue`), differing only in their query and their copy — so a
change to ranking, folding, the gradient or the readout precision cannot land in one and miss the
other. Their scroll/fade/a11y shell is `ScrollFadeList.vue`, shared with the recent-sessions log.

## Terminology

| Term              | Meaning here                                                                       |
| ----------------- | ---------------------------------------------------------------------------------- |
| Panel             | One `<ChartSection>` card in the dashboard grid                                    |
| Capsule strip     | The time-of-day 100% stacked bar (the day drawn as one horizontal bar)             |
| Track             | A bar's background rail; also the container-query context for the shared gradient  |
| Global gradient   | One ramp spanning the whole track width; each bar reveals its own slice of it      |
| Aggregate row     | The `Others` row that absorbs sub-threshold entries                                |
| Ranked list       | The shared ranking view for categorical dimensions (sub-0.1% folding, scrolling, popover) |
| Time-axis panel   | A panel where x is real time (heatmap, trend, long-term trend) — sums conserved    |
| Categorical panel | A panel where each bucket is an independent category — sums may exceed real time   |

## Where to start

- Deciding a chart type or colour treatment → `principles.md`, then `scenarios.md`
- Composing a panel / laying it out / presenting its numbers → `practices.md`
- Drawing it (ECharts traps) or verifying it (placeholder height, theme, a11y) → `rendering.md`
- Looking up a panel, colour or data source → `references.md`

`practices.md` and `rendering.md` are the one domain whose reference material outgrew a single
file; they split by "what the panel is made of" vs "how it reaches the screen", and both stay
within the 200-line limit.

## Verification baseline

- Checked against source — `src/` and the rendered production preview build (`pnpm run build-only`
  + `vp preview`, isolated 4174) at dashboard code `a63af6f`, **measured 2026-12-16**
- Coverage — 9 panels in render order + 6 summary cards; viewport sweep at 390 / 1600 / 1684 /
  1920 / 2048 / 2100 / 2621; light/dark token and rendered-tooltip contrast; summary comparison
  geometry at 390; long-term trend + hourly day curves; reduce-motion resolution; `zh-CN` copy/aria
- Evidence — headless Chromium measurement script (Playwright) against mocked stats endpoints;
  `pnpm exec playwright test e2e/dashboard --reporter=line` → **20/20 passed** (2026-12-16);
  source audit of palettes, thresholds, helpers
- Known drift — none between docs and measured baseline. History since the 2026-09-13 baseline:
  29 commits touched `src/features/dashboard/` (summary comparisons, long-term trend, hourly day
  curves, phone-width fixes, tooltip theming, i18n, reduce-motion preference).
- Known caveats measured 2026-12-16 — ECharts canvas animation is gated by the motion store only in
  `TimeOfDayPanel.motion.isReduced`; the other ECharts panels keep default canvas animation under
  reduced motion (CSS transitions/animations are globally zeroed). Heatmap/trend/long-term tooltip
  HTML formatters interpolate backend `points[].date` strings as text (`z.string()`, not escaped).

Its facts are **rendered** facts, not declared ones: where this file and a stylesheet disagree, the
render wins (R24 回源). Re-measure rather than re-read.
