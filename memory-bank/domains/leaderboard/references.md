# leaderboard — references

Lookup facts. No judgement here — see `principles.md` / `scenarios.md`.

## Endpoints (verified against ctt-server v0.125.10, 2026-12-16)

Both require authentication (JWT bearer; API-key callers need READ scope) and are rate limited to
**60 requests/minute per user** (`@RateLimit(type = USER, limit = 60, windowSeconds = 60)`).
Responses are wrapped in the standard `RestApiResponse` envelope.

### `GET /api/v1/leaderboard`

Query parameters:

- `dimension` (required) — one of the seven `LeaderboardDimension` enum values.
- `period` (optional) — one of `ALL`, `WEEK`, `MONTH`, `QUARTER`, `HALF_YEAR`, `YEAR`. If omitted,
  the server default is `ALL` for every dimension except `GROWTH`, whose default is `WEEK`.
- `language` (optional) — required when `dimension=LANGUAGE`, rejected for every other dimension;
  unknown/`OTHER` language also rejected. All three cases are HTTP 400 `COMMON_003`.
- `limit` (default 20, `@Min(1) @Max(100)`) and `offset` (default 0, `@Min(0)`). The client always
  sends `limit = LEADERBOARD_PAGE_SIZE = 20`.
- Illegal dimension/period pair → HTTP 400 `COMMON_003` (e.g.
  `Dimension GROWTH does not support period ALL`).

Response `data`:

- `entries: [{ userId: uuid, displayName?: string, score: long, rank: long }]` — score
  descending; `displayName` key absent for a deleted account; `rank` is 1-based standard
  competition ranking (ties share a rank, e.g. 1, 2, 2, 4).
- `currentUserRank?: long` — 1-based competition rank or key absent when the caller is not ranked.
- `totalParticipants: long` — always present (primitive); whole board size.

### `GET /api/v1/leaderboard/languages`

- `includeEmpty` (default `false`) — default returns only boards with at least one ranked member;
  `includeEmpty=true` returns the whole canonical vocabulary with `hasMembers` once again
  distinguishing the two (measured 842 entries / 813 without members at the time of the earlier
  probe).
- Response `data`: `{ languages: [{ name: string, type: 'PROGRAMMING'|'MARKUP'|'DATA'|'PROSE'|'OTHER',
  hasMembers: boolean }] }`, name-sorted; `type` is GitHub Linguist's category. `OTHER` stays in
  the schema enum but canonical vocabulary entries never carry it.

## Dimension × period matrix

Server `supports(period)` (v0.125.10):

| Dimension | Server-legal periods | Page offers | Page default |
| --- | --- | --- | --- |
| `TOTAL` | all 6 | all 6 | `ALL` |
| `STREAK` | all 6 | `ALL`, `MONTH`, `QUARTER`, `HALF_YEAR`, `YEAR` | `ALL` |
| `NIGHT_OWL` | all 6 | all 6 | `ALL` |
| `EARLY_BIRD` | all 6 | all 6 | `ALL` |
| `GROWTH` | all except `ALL` | not offered | — |
| `ACTIVE_DAYS` | all 6 | `ALL`, `MONTH`, `QUARTER`, `HALF_YEAR`, `YEAR` | `MONTH` |
| `LANGUAGE` | all 6 | all 6 | `ALL` |

All periods are UTC calendar windows: `WEEK` ISO Monday, `MONTH` 1st, `QUARTER` Jan/Apr/Jul/Oct,
`HALF_YEAR` Jan/Jul, `YEAR` Jan 1; `ALL` is lifetime. `LANGUAGE` is partitioned by board and
`requiresLanguage()` is true only for it.

## Score semantics and units (backend `LeaderboardService.computeScore`)

- `TOTAL`, `NIGHT_OWL` (22:00–05:00 UTC), `EARLY_BIRD` (06:00–09:00 UTC), `LANGUAGE` — merged
  seconds (overlap collapsed; language score is that language's merged time, `ALL` = lifetime).
- `STREAK` — days. `ALL` = lifetime longest streak; windowed = longest run of consecutive coding
  days **fully inside** the window.
- `ACTIVE_DAYS` — count of distinct days with time inside the window (`secondsByDay` entries > 0);
  `ALL` = lifetime count.
- `GROWTH` — signed absolute delta in seconds: merged seconds in current period minus the
  immediately preceding period; can be zero or negative.
- **Zero exclusion**: `ranksOnlyPositiveScores()` is true for every dimension except `GROWTH`;
  scores `<= 0` are not written/ranked, so inactive users are absent and `currentUserRank` is
  absent. `GROWTH` keeps zero/negative measurements.
- Backfill/recompute marker (backend, v0.85.1): `leaderboard:recompute:g{generation}:cov{fingerprint}:vocab{version}`.

## Frontend display and formatter facts

`formatScore` (`src/lib/utils/score.ts`):

- `STREAK`/`ACTIVE_DAYS` → `leaderboard.score.day` (1) or `.days` (other).
- `GROWTH` → signed duration: `+` for positive, `−` (U+2212) for negative, unsigned zero; English
  compact `formatDuration`, Chinese word duration `formatZhDuration`.
- `TOTAL`/`NIGHT_OWL`/`EARLY_BIRD`/`LANGUAGE` → `formatDuration` (en) / `formatZhDuration`
  (zh-CN). `formatZhDuration` composes `leaderboard.score.hours{,Minutes{,Seconds}}` etc.

UI facts:

- Page size 20; range label `offset+1`–`offset+entries.length`; Next enabled iff
  `offset + entries.length < totalParticipants`; Previous disabled at offset 0.
- Header `subtitle` interpolates current dimension label; `ACTIVE_DAYS` adds
  `active-days-scope` (`defaults to this month; all time is your lifetime count`).
- Own rank panel shows `#rank of total` (even total 1) or `Not ranked`; `Find me`/`Back to me`
  button only when ranked; jump lands on page containing rank and scrolls/flags the row.
- Branch order: error panel with Retry → initial skeletons → empty (`No one is ranked yet` on first
  page; `Nothing more to show` + `Back to results` past end) → rows + pager.
- Placeholder switch: previous rows stay visible, `opacity-50`, `ol[aria-busy="true"]`, no
  skeletons, jump disabled.
- Empty language catalogue hides `LANGUAGE` tab; failed catalogue likewise; language picker shows
  category groups (`Programming languages`, `Markup & styling`, `Data & config`, `Prose & docs`,
  `Other` keys).

## i18n keys (`src/i18n/locales/{en,zh-CN}.ts` → `leaderboard`)

`title`, `subtitle`, `activeDaysScope`, `yourRank`, `findMe`, `backToMe`, `notRanked`, `rankOf`,
`dimensionGroup`, `periodGroup`, `period`, `failedTitle`, `failedBody`, `retry`, `noOne`,
`nothingMore`, `endOfRanking`, `backToResults`, `previous`, `next`, `shownSr`, `dimensions.*`
(total, streak, nightOwl, earlyBird, growth, activeDays, language), `periods.*` (all, week, month,
quarter, halfYear, year), `emptyRange`, `score.*` (day, days, hours, minutes, seconds,
hoursMinutes, hoursMinutesSeconds, minutesSeconds), `languageSelect.*`, `languageTypes.*`.
The old shared error-code keys `api.errors.leaderboard001/002` still exist in the error-code table
but the page's own error state uses `leaderboard.failedTitle`/`failedBody`.

## Source and test map

- Contract: `src/lib/schemas/leaderboard.schema.ts`, `src/lib/api/leaderboard.ts`
- Queries: `src/features/leaderboard/composables/useLeaderboard.ts`,
  `src/lib/query-keys.ts` (`leaderboardKeys`)
- View/picker: `src/features/leaderboard/views/LeaderboardView.vue`,
  `src/features/leaderboard/components/LanguageSelect.vue`
- Route/nav: `src/router/modules/leaderboard.ts`, `src/router/route-names.ts`,
  `src/components/app/AppSidebar.vue`
- Formatter: `src/lib/utils/score.ts`
- Unit/schema: 25 cases in `LeaderboardView.test.ts`, 5 in `useLeaderboard.test.ts`, schema cases
  in `src/lib/schemas/__tests__/leaderboard.schema.test.ts`
- E2E: 29 cases in `e2e/leaderboard/page.spec.ts`, fixtures in `fixtures.ts`, setup in `helpers.ts`
