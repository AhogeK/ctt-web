# leaderboard — scenarios

## S1. Adding or changing a dimension or period

1. Read the server first (`../ctt-server/.../leaderboard/enums/` and `dto/`); the frontend schema
   is a transcription.
2. Update `leaderboard.schema.ts`: enum, `DIMENSION_PERIODS`, DTO/request types.
3. Update `useLeaderboard.ts`: `UI_DIMENSIONS`, `UI_PERIODS` (if the page offers it),
   `UI_DEFAULT_PERIODS`, `DIMENSION_LABELS`/`PERIOD_LABELS`, and whether `requiresLanguage`.
4. Update `formatScore` in `src/lib/utils/score.ts` — the exhaustive switch will fail to compile
   until the new dimension's unit is decided.
5. Add both locale entries (`en.ts`, `zh-CN.ts`).
6. Update unit/schema/e2e tests; add a fixture only for the new wire shape.

Do not add a dimension to the UI without checking `supports(period)` and the score unit.

## S2. Backend moves the contract

Examples: v0.73.0 added `ACTIVE_DAYS` + `totalParticipants`; v0.75.0 added `LANGUAGE`; v0.76.1
restored the default catalogue to member-only boards; v0.85.0 made `STREAK` windowed and opened
all non-`ALL` periods for `GROWTH`; v0.86.0 began excluding zero scores on activity boards.

Re-read the backend enums/DTOs/service, compare `DIMENSION_PERIODS`, `LeaderboardResponseSchema`,
`LanguageBoardSchema` and the score comments. Only then edit schema/tests. Do not infer the change
from a frontend comment or from an old memory entry.

## S3. Board is empty, past the end, or shrunk under the reader

- First page `entries: []` → "No one is ranked yet" empty state, not error. This is normal for a
  legal period with no activity, and for a language board that has members all-time but none in
  the current period.
- Offset past `totalParticipants` (board shrank) → "Nothing more to show" plus "Back to results"
  (`prev-page-empty`); never strand the reader.
- Shared rule: `isEmpty` is checked only after `isError`/`isPending`, and the empty branch must not
  hide the pager's way back.

## S4. Switching dimension, period or language flickers or shows the wrong board

Check `useLeaderboard` still has `placeholderData: keepPreviousData` and the view still renders
`isPlaceholderData` as dim opacity + `aria-busy="true"` with jump disabled. Check period resets to
`uiDefaultPeriodFor(dimension)` and every change resets `offset` to 0 (`dimension`, `period`,
`language` watchers). A stale offset carried across a switch requests rows from another ranking.

## S5. Language tab is missing or the picker looks wrong

- Empty catalogue is a real state (boards appear when someone is first scored) → `LANGUAGE` is not
  offered; do not show a broken tab.
- Catalogue request failed → same as empty; the rest of the page still works.
- Request shape: never send `dimension=LANGUAGE` without `language`, never send `language` with
  another dimension; both are `COMMON_003`.
- Picker order: groups by `PROGRAMMING → MARKUP → DATA → PROSE → OTHER`, drops empty categories,
  within a category `withMembers` first then `withoutMembers`; the default selection is the first
  option in that displayed order.
- Remember the current source comments are stale about the default catalogue being the whole
  vocabulary (see `meta.md` known drift); behavior and fixtures follow the server default
  (member-only), with `includeEmpty` coverage kept in E2E.

## S6. Unranked caller or deleted account renders wrong

- `currentUserRank` absent JSON key → schema defaults to `null`; UI shows "Not ranked", no jump
  button. Do not treat absence as a parse failure.
- `displayName` absent key → schema defaults to `null`; UI renders "Deleted account", not an empty
  cell. A required-but-nullable field would fail and send the whole page to error state.
- Own row is identified by `userId`; a tie shares `rank`, so rank-based matching would mark
  multiple rows.

## S7. A score displays with the wrong unit or sign

Check the dimension branch in `formatScore`: day count for `STREAK`/`ACTIVE_DAYS`, signed delta
for `GROWTH`, locale-specific duration for the rest. `GROWTH` is not on the page today, but the
formatter is shared and tested through schema/unit coverage — do not delete its branch. Chinese
duration wording lives in `leaderboard.score.*` keys; never call `toLocale*String` directly.

## S8. A request stays in flight after leaving the board (rate-limit budget)

The endpoint is limited to **60 requests/minute per user**. TanStack cancels a query when it has
no observers, but only if `getLeaderboard` receives and forwards `options.signal` to `apiFetch`.
Keep the signal wired; switching dimension/board must abort the abandoned request (E2E asserts
`ERR_ABORTED`).

## S9. Deciding where knowledge belongs

- Ranking page presentation, UI policy, score formatting, row/jump/paging/loading behavior,
  language picker, route/nav and leaderboard-specific tests → **here**.
- Raw endpoint contract, backend scoring maths, Redis keys, backfill/recompute, generic
  error-code conventions → `backend-contract` (leaderboard specifics are also mirrored in this
  domain's `references.md` for page work).
- Locale mechanism/checker → `i18n`; design tokens/a11y patterns → root memory/DESIGN.

## S10. Route renders with no sidebar or blank content

Confirm `src/router/modules/leaderboard.ts` wraps the view in `AppLayout` with a `redirect` to the
named child and the child at `path: ''`. Registering the view flat loses the shell; navigating by
the parent name without the redirect resolves the parent alone and renders blank with a correct
URL. Keep the sidebar `/leaderboard` link reachable once the page works.
