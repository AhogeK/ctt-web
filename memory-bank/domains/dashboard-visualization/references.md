# dashboard-visualization — references

Lookup facts. No judgement here — decisions live in `principles.md` / `scenarios.md`.
Measured 2026-12-16 against dashboard code at `a63af6f` and the production preview build.

## Panels and their data sources

Render order in `DashboardHome.vue` (9 panels + overview row):

| Panel | Module | Endpoint(s) | Period | Panel window |
| --- | --- | --- | --- | --- |
| Language distribution | `LanguageDistributionPanel.vue` | `stats/distribution?type=LANGUAGES` | Yes | — |
| Project distribution | `ProjectDistributionPanel.vue` | `stats/distribution?type=PROJECTS` | Yes | — |
| Coding heatmap | `HeatmapChart.vue` | `stats/heatmap`, `heatmap-years`, `streaks` | No | year picker |
| Coding trend | `TrendChart.vue` | `stats/heatmap` (panel window) | No | month picker / 30d |
| Long-term trend | `LongTermTrendPanel.vue` | `stats/heatmap` (panel window) | No | year picker / 12m |
| Weekly coding activity by hour | `WeekHourPanel.vue` | `stats/week-hour` | Yes | — |
| Average hourly coding duration | `HourlyPanel.vue` | `stats/hourly`, `stats/hourly-days` | Yes | — |
| Time of day distribution | `TimeOfDayPanel.vue` | `stats/distribution?type=TIME_OF_DAY` | Yes | — |
| Recent sessions | `RecentSessionsPanel.vue` | `stats/recent?limit=20` | No* | — |
| Summary cards (6 fields) | `SummaryCards.vue` + `SummaryStatGrid.vue` | `stats/summary` | n/a | fixed windows |

`Period` = follows the filter bar's date range; origin device/IDE filters reach every panel.
`No` panels own their time axis; `No*` — the recent-sessions endpoint has no date window.

Panels not built but available server-side: `WEEKDAY`, `DEVICES`, `IDES`. The `achievements`
endpoint also has a contract layer (`useStatsAchievements`) with no panel yet.

Panel-scoped window controls (independent of the filter bar, and **not** URL params):
`YearSelect` (heatmap + long-term trend; extracted at the second consumer) and `TrendMonthSelect`
(trend). Both bind their options to what the backend reports as populated (`heatmap-years` /
`heatmap-months`). The long-term trend clamps the current year's end to today; the heatmap's year
view keeps future cells.

Both categorical panels render through one shared list (`RankedDistributionList.vue`) fed by
`../composables/useRankedDistribution.ts`, so ranking, the 0.1% folding floor, the gradient and the
percent precision have a single implementation. The scrollable *region* under every list panel is
`ScrollFadeList.vue`; `session-groups.ts` holds the recent-sessions grouping/ordering rules.

## Colour values in use

### Time of day capsule (4 buckets)

| Bucket  | Light     | Dark      | Clock range (local) |
| ------- | --------- | --------- | ------------------- |
| Night   | `#1e2260` | `#4149bd` | 00–06               |
| Morning | `#3f4ab0` | `#4d59c9` | 06–12               |
| Daytime | `#939ff0` | `#bcc5ff` | 12–18               |
| Evening | `#5e6ad2` | `#8b95ea` | 18–24               |

### Shared indigo ramps

| Role              | Ranked bars (light / dark) | Line charts (light / dark) |
| ----------------- | -------------------------- | -------------------------- |
| Deep end (bottom) | `#3d49ad` / `#4f58c0`      | `#3d49ad` / `#4a53b8`      |
| Mid (48%)         | `#8290f0` / `#8290f0`      | `#8290f0` / `#8290f0`      |
| Bright end (top)  | `#8a97f2` / `#b9c1ff`      | `#8a97f2` / `#b9c1ff`      |

Line-chart area stops (Trend / Hourly / Long-term):
light top `rgba(104,116,238,0.26)` → bottom `rgba(61,73,173,0.015)`;
dark top `rgba(130,142,255,0.36)` → bottom `rgba(74,83,184,0.015)`.

### Week-hour / heatmap ramps

| Element            | Light                              | Dark                              |
| ------------------ | ---------------------------------- | --------------------------------- |
| Heatmap buckets    | `#d9ddf2 → #2f3a9e` (6 steps)      | `#313a5c → #bcc2f4` (6 steps)     |
| Week-hour quiet    | `#e9ebf0`                          | `#26282b`                         |
| Week-hour ramp     | `#d9ddf2 → #5e6ad2 → #2f3a9e`      | `#313a5c → #5e6ad2 → #bcc2f4`     |

### Theme tokens and measured contrast (2026-12-16)

| Token / surface | Light | Dark | Contrast on card |
| --- | --- | --- | --- |
| `--card` | `#ffffff` | `#0b0c10` | — |
| `--popover` / foreground | `#ffffff` / `#08090a` | `#0b0c10` / `#f7f8f8` | 19.93 / 18.37 |
| `--muted-foreground` | `#62666d` | `#8a8f98` | 5.77 / 6.02 |
| `--success-ink` (up) | `#047857` | `#10b981` | 5.48 / 7.71 |

`--destructive` (down): light `oklch(0.577 0.245 27.325)` ≈ `#e7000b` (4.77 on card);
dark `oklch(0.704 0.191 22.216)` ≈ `#ff6467` (6.77 on card).

Rendered ECharts tooltip (hourly hover, computed styles): light bg `rgb(255,255,255)`,
border `rgba(208,214,224,0.6)`, text `rgb(8,9,10)`, contrast 19.93; dark bg `rgb(11,12,16)`,
border `rgba(255,255,255,0.055)`, text `rgb(247,248,248)`, contrast 18.37. Radius 8px,
padding 8×12, 12px/18px Inter; shadow-md. Hover-point halos stay per-panel palette values.

## Layout thresholds (measured 2026-12-16)

The thresholds query the **page column** (`@container/page`) and summary row (`@container/sc`),
not the viewport; sidebar/layout changes move the viewport at which they trigger.

| Viewport | Page column | Panel card width | Panel cols | Summary row width | Summary cols |
| -------- | ----------- | ---------------- | ---------- | ----------------- | ------------ |
| 390 (phone) | 310 | 310 | 1 | 310 | 2 |
| 1600 | 1296 | 1296 | 1 | 1296 | 3 |
| 1684 | 1380 | 1380 | 1 | 1380 | 3 |
| 1920 | 1616 | 1616 | 1 | 1616 | 6 |
| 2048 | 1744 | 860 | 2 | 1744 | 6 |
| 2100 | 1796 | 886 | 2 | 1796 | 6 |
| 2621 | 2317 | 1147 | 2 | 2317 | 6 |

Floors: panel card ≥830px (page column ≥1684px = 2×830 + 24 gap); summary row ≥1430px (6-across;
otherwise base 2, `md` 3). Long-term trend spans both columns when the grid is 2-up.

Phone (390px) measurements: page scroll overflow 0; filter bar height 36px with three comboboxes
on one row (widths 85.5 / 106.9 / 85.5px); heatmap strip `scrollWidth 688`, `clientWidth 276`,
`scrollLeft 412` (newest end, at max); summary comparison lines width 113px, height 16px,
`scrollWidth == width`, delta icon 12×12; long-term card width 310, right edge 350; hourly footer
drops the day-curve note, long-term caption drops the `daily` layer.

## Interaction parameters

- Scroll viewport max-h — `228px` (`max-h-57`; card lands at ~320px; chrome = 92px)
- Scrollbar — `scrollbar-width: thin`, WebKit thumb 6px, gutter stable, hidden at rest; idle-hide ~900ms
- Edge fade depth — 18px top / 26px bottom (`mask-image`, only on edges hiding content)
- Row entrance — `IntersectionObserver` threshold .25; bar width transition 700ms ease-out;
  per-row delay `(i % 12) * 45ms` (45ms stagger, 12-row cycle)
- Reduced motion — `html[data-motion='reduce']` zeroes CSS animation/transition durations to
  0.01ms and iteration-count to 1; `TimeOfDayPanel` also sets ECharts `animation: false`
- Segment seam width — 1.5–2px, card-surface colour
- Distribution row grid — `7rem` label / `1fr` track / `4.5rem` percent / `6rem` duration (each lane
  sized for its widest possible value; phone-narrow restacks to label+values over full-width track)
- Percent readout decimals — `2` (`0` for the TOD legend), floored by
  `min(6, ceil(-log10(v)) + 1)` below `0.01`; below the floor it reads `<0.000001` (P8)
- Distribution list files — `RankedDistributionList.vue`, `useRankedDistribution.ts`,
  `@/lib/utils` `formatPercent` (`lib/utils/percent.ts`)

## Summary delta lines (v0.56.0; re-measured 2026-12-16)

- Change caption under each summary-card value: `↗ +12.4% vs yesterday` — lucide
  TrendingUp/Down (12px) + one-decimal percent (half away from zero; round to hundredths first)
  + muted named baseline; hidden without a baseline (`dailyAverage` when null / older server);
  `Total` never grows a line; flat 0% has no icon and uses muted ink. Logic + single colour
  mapping: `components/summary-comparison.ts` (`deltaClass`).
- Must stay on ONE line at phone widths: measured 113×16px lines, no horizontal overflow, 12×12
  square icons at 390px (e2e pins height ≤20px and square icon). Long-term trend reuses the same
  helpers for its DOM delta badge and `title` baseline summary (`vs 12-month average`).
- Shipped in the landing hero preview too (`composition-snapshot.ts`; `settleHero` waits for the
  entrance clocks before measuring). A `max-block-size` cap on `.beat-hero` keeps the hero from
  climbing under the header on short screens.

## Files worth knowing

- `src/components/charts/echarts-setup.ts` — Sole ECharts registration point (tree-shaken)
- `src/features/dashboard/components/axis-scale.ts` — Shared Y-scale helper (trend, long-term, hourly)
- `src/features/dashboard/components/chart-tooltip.ts` — Theme-following tooltip surface
- `src/features/dashboard/components/trend-baseline.ts` — Weekly average, window/recent means,
  change percent, average-duration formatting
- `src/features/dashboard/components/summary-comparison.ts` — Delta direction/text/colour/tooltip
- `src/features/dashboard/components/summary-stat-fields.ts` — Six summary fields + baselines
- `src/features/dashboard/components/heatmap-window.ts` — 366-point leap handling, 53/54 columns
- `src/features/dashboard/components/session-groups.ts` — Local-day grouping/order for sessions
- `src/features/dashboard/components/ScrollFadeList.vue` — Bounded scroll region, masks, a11y
- `e2e/dashboard/heatmap-layout.spec.ts` — 18 layout/chart contract tests
- `e2e/dashboard/summary-comparison.spec.ts` — 2 summary-delta contract tests
- `DESIGN.md` (repo root) — Authoritative visual spec

## Local verification addresses

- Dev server `http://localhost:5173/` (dashboard at `/dashboard`)
- Backend `http://localhost:8080/ctt-server` (swagger at `/swagger-ui`)
- Mail capture `http://localhost:8025` (mailpit)
- E2E preview (config): `http://localhost:4173/`; isolation measurements used port 4174
