# leaderboard — practices

## Build the request from the schema, never by hand

`useLeaderboard(dimension, period, language, offset)` computes `effectivePeriod` as the requested
period if `DIMENSION_PERIODS[dimension]` allows it, else `uiDefaultPeriodFor(dimension)`. The
request is a discriminated union:

- non-`LANGUAGE`: `{ dimension, period, limit: 20, offset }` (no `language` key);
- `LANGUAGE`: same plus `language: string`; while `language` is `null` the computed request is
  `null` and the query is disabled (`enabled`) so nothing is sent.

`queryKey` uses `leaderboardKeys.page(dimension, effectivePeriod, requiresLanguage ? language :
null, offset)` — the language appears in the key only for the partitioned dimension, otherwise one
ranking would fragment across every previously visited board. `staleTime` is 30 s for rankings and
60 s for the catalogue. Forward the TanStack `signal` to `getLeaderboard(...)`/`apiFetch` for
cancellation.

## UI policy tables and labels

Keep policy in `useLeaderboard.ts`, not the view:

- `UI_DIMENSIONS` — `TOTAL`, `STREAK`, `NIGHT_OWL`, `EARLY_BIRD`, `ACTIVE_DAYS`, `LANGUAGE`
  (`GROWTH` deliberately absent).
- `UI_PERIODS` — starts from `DIMENSION_PERIODS`, overrides `ACTIVE_DAYS` to drop `WEEK`
  (`ALL`, `MONTH`, `QUARTER`, `HALF_YEAR`, `YEAR`) and `STREAK` to drop `WEEK`.
- `UI_DEFAULT_PERIODS` — only `ACTIVE_DAYS: 'MONTH'`; all others use the first chip (`ALL`).
- `uiPeriodsFor` / `uiDefaultPeriodFor` are the single source for the view's chips and the
  view/composable fallback so they cannot disagree.
- `DIMENSION_LABELS`, `PERIOD_LABELS`, `LANGUAGE_TYPE_LABELS` hold i18n keys (not translated
  strings) so the view calls `t(...)`.
- `LANGUAGE_TYPE_ORDER = ['PROGRAMMING', 'MARKUP', 'DATA', 'PROSE', 'OTHER']`;
  `LANGUAGE_TYPE_LABELS` is total over the enum, including `OTHER` which the server does not emit
  today.

## View state machine and watchers

`LeaderboardView.vue`:

- refs: `dimension = 'TOTAL'`, `period = 'ALL'`, `offset = 0`, `language = null`; watches reset
  period on dimension change (`uiDefaultPeriodFor`), reset offset on `period` and `language`
  changes.
- `dimensions` filters out `LANGUAGE` while `languageBoards.length === 0`.
- a `[dimension, languageGroups]` immediate watcher selects the first board in display order
  (`grouped.flatMap(g => [...withMembers, ...withoutMembers])`) when the old selection is absent.
- template branches in order: `isError` → retry panel; `isPending` → 5 skeleton rows; `isEmpty`
  → empty/end-of-ranking panel (with `prev-page-empty` when not first page); otherwise list +
  pager.
- list: `<ol role="list">`; `transition-opacity`, class `opacity-50` and `aria-busy` while
  `isPlaceholderData`; row highlight by `entry.userId === ownUserId`; jump flash animation uses
  `--primary` box-shadow and is disabled by `html[data-motion='reduce']`.
- paging: `mayHaveNextPage = offset + entries.length < totalParticipants`; `prevPage` clamps at 0;
  `nextPage` adds 20; page range shows `offset + 1`–`offset + entries.length` with sr-only text.
- own rank panel: `currentUserRank === null` → `notRanked`; else `rankOf` with `rank` and
  `totalParticipants`; jump button only when rank exists and disabled while placeholder; jump
  computes `offsetForOwnRank`, sets `pendingJump`, watches `entries` then `nextTick(scrollToOwnRow)`
  using `[data-user-id]` with `CSS.escape`, clears highlight after 1600 ms only if still same id.
- `rankDecoration` returns medals for 1–3 else numeral; it is `aria-hidden`, the badge shows
  `#${rank}`.

## Language picker

`LanguageSelect.vue` uses the project `Select` (`reka-ui`) for keyboard/typeahead/listbox
semantics; never hand-roll a popover list. Props: `language: string | null`, `groups:
LanguageBoardGroup[]`; emits `update:language`. Its computed `model` maps `null` ↔ `undefined`
because reka-ui's model is controlled. Render groups in order, `SelectLabel` per category,
`withMembers` options then `SelectSeparator` + `withoutMembers` options when non-empty. Empty
boards are still selectable when present in the response; an empty board for the current period
is valid and renders the page's empty state.

Unit tests cannot open the teleported `SelectContent`; assert the props handed to `LanguageSelect`
there and cover the real menu/groups/ordering in E2E.

## Formatting

`formatScore(score, dimension)` in `src/lib/utils/score.ts` is shared (type-only import of the
dimension). Exhaustive switch, no default:

- `STREAK` / `ACTIVE_DAYS`: `leaderboard.score.day` (singular, score 1) or `.days`.
- `GROWTH`: magnitude via `formatDuration` (en) or `formatZhDuration` (zh-CN); prefix `+` for > 0,
  `−` (U+2212) for < 0, no sign for 0.
- `TOTAL` / `NIGHT_OWL` / `EARLY_BIRD` / `LANGUAGE`: `formatDuration` or `formatZhDuration`.

## i18n, a11y and route

- All page copy is under `leaderboard.*` in both locale files; dimension/period labels map to
  `leaderboard.dimensions.*` / `leaderboard.periods.*`; dimension group and period group have
  `aria-label`; `score.*` holds units used by `formatScore` via `i18n.global.t`.
- Dimension and period selectors are `role="group"` button rows with `aria-pressed`; do not turn
  them into `tablist` without implementing the tab keyboard model. Keep `data-testid` hooks
  (`dimension-*`, `period-*`, `period-fixed`, `leaderboard-entry`, `own-rank*`, `jump-to-my-rank`,
  `prev-page`, `next-page`, `page-range`, `prev-page-empty`, `language-select`, `language-option-*`)
  in sync with tests.
- Route: parent `/leaderboard` under `AppLayout`, `redirect: { name: RouteNames.LEADERBOARD_GLOBAL }`,
  child `path: ''`, `requiresAuth: true`; `RouteNames` has `LEADERBOARD` / `LEADERBOARD_GLOBAL`.
  Sidebar link is in `src/components/app/AppSidebar.vue`.

## Tests and E2E harness traps

- Fixtures (`e2e/leaderboard/fixtures.ts`) are wire shapes: omit `displayName`/`currentUserRank`
  keys for absent cases, always include `totalParticipants`; `fullLeaderboardPage(60)` is the
  exact-multiple case.
- `setupLeaderboardPage` registers the `/languages` route and the `/leaderboard?*` route (more
  specific last; Playwright matches reverse registration), logs in only when localStorage has no
  token, and records request URLs for `lastQuery`.
- Unit mock for `useLeaderboard` returns a `computed` over `ref` data so late changes re-render;
  `groupLanguageBoards` stays real (`importOriginal`) so ordering is not mocked away.
- Tests that assert placeholder/abort behavior must hold the response open; otherwise a fast
  response hides the behavior. Assert `aria-busy` / visible rows (not skeletons) and
  `requestfailed` `ERR_ABORTED` respectively.
- Route/bootstrap E2E uses real `/leaderboard`; `mockAuthApis` registers a fallback `/api/v1/**`
  first so incidental requests do not hit the real server and clear auth.
