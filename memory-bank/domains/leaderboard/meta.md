# leaderboard — meta

## Boundary

Everything about the ranking page at `/leaderboard`: the dimension/period selectors, score
presentation, ranking rows, the caller's own rank and jump control, paging and loading states, the
language-board picker, the route/nav entry and the page's tests.

**In scope**: UI product policy over the server's dimension/period matrix (what the page offers and
defaults to), score unit formatting, list/empty/error/placeholder states, language catalogue
selection and grouping, pagination and own-rank jump, `/leaderboard` route and sidebar entry,
leaderboard-specific i18n keys and e2e fixtures.

**Out of scope** (owned elsewhere):

- The endpoint contract and server-side scoring implementation (sessions, timezone/UTC windows,
  Redis keys, recompute/backfill, error-code conventions) → [`backend-contract`](../backend-contract/meta.md)
- Session/streak/time-of-day maths and DTO fields used by other pages →
  [`backend-contract`](../backend-contract/meta.md)
- General i18n mechanics, locale persistence and checker → [`i18n`](../i18n/meta.md)
- Generic list/skeleton/a11y patterns and design tokens → `systemPatterns.md` / `DESIGN.md`

## Owned paths

- `src/features/leaderboard/views/LeaderboardView.vue` — page shell, selectors, states, paging, jump
- `src/features/leaderboard/composables/useLeaderboard.ts` — query hooks, UI policy tables, labels
- `src/features/leaderboard/components/LanguageSelect.vue` — grouped language board picker
- `src/lib/schemas/leaderboard.schema.ts` — Zod contract mirror and discriminated request type
- `src/lib/api/leaderboard.ts` — the two leaderboard API calls
- `src/lib/utils/score.ts` — `formatScore` (dimension-aware formatter)
- `src/lib/query-keys.ts` — `leaderboardKeys` (`all` / `languages` / `page`)
- `src/router/modules/leaderboard.ts` — `/leaderboard` route and redirect
- `src/i18n/locales/{en,zh-CN}.ts` → `leaderboard.*` keys
- `src/features/leaderboard/**/__tests__/*`, `src/lib/schemas/__tests__/leaderboard.schema.test.ts`
- `e2e/leaderboard/{fixtures,helpers,page.spec}.ts`

## Terminology

| Term | Meaning |
| --- | --- |
| **Dimension** | What is ranked. Server enum has seven (see `references.md`); the page offers six, hiding `GROWTH`. |
| **Period** | `ALL` / `WEEK` / `MONTH` / `QUARTER` / `HALF_YEAR` / `YEAR`; UTC calendar windows (`ALL` = lifetime). |
| **Board** | One ranking identified by `(dimension, period)` plus `language` when the dimension is `LANGUAGE`. |
| **Entry** | One ranked row: `userId`, `displayName`, `score`, `rank`. |
| **`currentUserRank`** | Caller's 1-based competition rank in the same response; `null`/absent when unranked. |
| **`totalParticipants`** | Whole board size (not page size); always present; drives exact `next` enablement. |
| **`GROWTH`** | Signed absolute period-over-period delta in seconds; served by the API, not offered by the page. |
| **UI policy** | The page's deliberate subset/defaults over the server's legal dimension/period matrix. |
| **Catalogue** | `GET /leaderboard/languages`: default member boards; `includeEmpty=true` = whole vocabulary. |

## Where to start

- Changing what the selectors offer or default to → `principles.md` P1, `practices.md`.
- Fixing a unit, sign or locale display bug → `principles.md` P4, `references.md` score table.
- Adding/changing a dimension, period or server contract → `scenarios.md` S1/S2, then re-read
  `../ctt-server`'s `leaderboard/` package (source of truth, read-only).
- Debugging flicker, empty pages, cancellation or jump behavior → `principles.md` P3/P5/P6 and
  `practices.md`.
- Checking endpoint/params/limits or test fixtures → `references.md`.

## Verification baseline

- Checked against source — **2026-12-16**:
  - frontend `ctt-web` v0.80.1 (`package.json`), vue-router `5.7.1` exact;
  - backend `../ctt-server` `appVersion = "0.125.10"` (`gradle/libs.versions.toml`), leaderboard
    package read directly: enums, controller, DTOs, `LeaderboardService`.
- Coverage — all seven dimensions, `supports()`, `defaultPeriod()`, `ranksOnlyPositiveScores()`,
  `requiresLanguage()`, score computation (`computeScore`) and language-board defaults; frontend
  schema, query hooks, UI policy tables, formatter, view, 25 unit tests + 5 composable tests + 29
  e2e tests.
- Known drift — **source comments only, behavior matches**: comments in `leaderboard.schema.ts`,
  `useLeaderboard.ts`, `LanguageSelect.vue` and a unit test still say the language catalogue is the
  whole vocabulary (~842) and an unranked board is still offered. Since backend v0.76.1 the default
  response contains only boards with members, and the client does not request `includeEmpty=true`;
  the selector groups and orders `hasMembers` for the `includeEmpty` shape e2e tests exercise.
  Do not rewrite those comments wholesale while fixing behavior; record the fact here and update
  comments when that code is touched.
- Historical drift — schema header still pins the contract re-check to v0.73.0; later backend
  moves (v0.75.0 `LANGUAGE`, v0.76.1 catalogue default, v0.85.0 windowed `STREAK`/`GROWTH`
  periods, v0.86.0 zero-score exclusion) are reflected in code and in this domain's references.
  Re-verify against `../ctt-server` whenever its `appVersion` changes.
- Cross-cut note — vue-router 5.5+ restored scroll from `sessionStorage` on same-URL reload; the
  landing E2E workaround (`loadFreshPage`) lives in `e2e/landing` and does not affect
  `/leaderboard`, whose E2E enters the page via `page.goto('/leaderboard')` after session setup.
