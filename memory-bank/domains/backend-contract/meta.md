# backend-contract — meta

## Boundary

How this frontend consumes, verifies and (when needed) negotiates the ctt-server HTTP contract.
Covers the path from "a backend endpoint exists" to "a panel renders its payload correctly".

**In scope**: endpoint contracts (params, payloads, error codes), Zod schemas, the `lib/api/`
boundary, TanStack Query wiring, distribution statistic semantics, raising a requirement against
the read-only backend repo.

**Out of scope**:

- How the data is drawn → [`dashboard-visualization`](../dashboard-visualization/meta.md)
- Leaderboard page policy, score formatting, loading/paging/language-picker behavior →
  [`leaderboard`](../leaderboard/meta.md)
- Auth/session mechanics inside the app (guards, token storage, OAuth UI) → `systemPatterns.md` + `techContext.md`
- The backend's own implementation choices — we read them, we never change them

## Owned paths

| Path                                    | Role                                                          |
| --------------------------------------- | ------------------------------------------------------------- |
| `src/lib/schemas/*.schema.ts`           | One Zod schema per DTO; types derived with `z.infer`          |
| `src/lib/api/*.ts`                      | The single HTTP boundary; every response parsed through Zod   |
| `src/lib/api/instance.ts`               | ofetch instance, bearer injection, global error handling      |
| `src/lib/query.ts`                      | TanStack Query defaults + query-key constants                 |
| `src/composables/useStats.ts`           | Stats query composables (`MaybeRefOrGetter` params)           |
| `src/lib/utils/api-error.ts`            | Error-code → user-facing message mapping                      |

## Read-only counterpart

`../ctt-server` (Spring Boot 4) is **read-only**: its controllers, DTOs and services are the
source of truth to be read, never edited. Capability gaps are raised as a requirement text
(see `scenarios.md` S3), not patched locally.

## Terminology

- Envelope — The `RestApiResponse<T>` wrapper every endpoint returns (`success/data/code/message`)
- Contract-first — Read the controller + DTO before writing any schema or call
- Time-axis distribution — Buckets are real time; overlapping sessions merge; sum must equal `summary.total`
- Categorical distribution — Buckets are independent categories; concurrency accumulates; sum ≥ activity
- Window — Inclusive `start`/`end` date range (`yyyy-MM-dd`); omitted = full history
- `timezoneOffset` — Minutes east of UTC, sent on stats requests so the server buckets in the user's local zone
- Origin filter — `deviceId` or `ideName`, mutually exclusive (both → 400 `COMMON_003`)
- BOLA — Broken-object-level-authorization case: another user's resource → `AUTH_010`

## Where to start

- Adding an endpoint or fixing a payload → `scenarios.md` S1/S2, then `practices.md`
- Deciding what a statistic *means* → `principles.md` P2
- Looking up a path, error code or test address → `references.md`

## Verification baseline

- Checked against source — Whole domain: `../ctt-server` **v0.125.10** (`dc55e8b5`) · last full read
  2026-12-16. Earlier baselines: v0.72–0.73 (2026-09-14), leaderboard v0.77 (2026-09-18).
- Coverage — Endpoint map, DTO shapes, error codes, rate limits, auth/session/export/2FA/passkey/
  OAuth/terms contracts re-read from controllers, DTOs, services and `application.yaml` at v0.125.10.
  No live instance call was made in this pass.
- Drift found in memory (fixed) — `/stats/summary` no longer takes `timeRange`; `/stats/streaks` and
  `/stats/ide-filters` were missing; `/stats/achievements` count was 15/7, now 67/8; `AUTH_014` was
  mislabelled (now "Token creation failed"; active-key limit is `AUTH_024`); sync pull body was wrong;
  `AUTH_025` is now used broadly by web-session-only endpoints, not just account deletion.
- Open ctt-web drift (recorded in `codebook.md`, not patched) — API-key create lacks `code` for
  2FA-enabled accounts; auth resend-verification lacks `captchaToken` when hCaptcha is configured.
- Stage-six endpoints — R1–R3 live at v0.87.1; batch revocation v0.88.0; contract re-verified at
  v0.125.10. Wiring rulings are in `progress.md` and `practices.md`.
- Leaderboard (2026-12-16) — Re-read against ctt-server **v0.125.10**: the endpoint/DTO contract matches
  the frontend schema; detailed page semantics and UI policy now live in
  [`leaderboard`](../leaderboard/meta.md), with the endpoint map pointer kept in `references.md`.

### v0.125.10 audit (2026-12-16)

`references.md` now cites ctt-server controllers, DTOs, services and `application.yaml` line numbers;
`codebook.md` holds error codes, statistic semantics, local test infrastructure, summary comparisons
and recorded drift. Decision: contract facts stay in this domain; leaderboard page policy stays in the
`leaderboard` domain. Open web drift is recorded, not silently encoded.

### Leaderboard re-checked at v0.77.0 (2026-09-18) — no drift

The backend's `leaderboard/` package showed a fresh mtime on every file, so the contract was
re-compared rather than assumed. The mtimes were the v0.75.0/v0.76.1 work this project had already
followed, not new movement: the seven `LeaderboardDimension` constants, the four periods,
`LeaderboardResponse`'s `totalParticipants` and `currentUserRank`, `LanguageBoardDto.hasMembers`
and `LanguageBoardsResponse.languages` all still match the schema in `src/lib/schemas/leaderboard.schema.ts`.

**Scope limit (historical):** that 2026-09-18 check covered the leaderboard only; the whole domain
was re-read on 2026-12-16 at v0.125.10.

### Leaderboard drift — found, then repaired (2026-09-15)

The first calibration run caught it: `LeaderboardDimension`/`LeaderboardResponse` moved at v0.73.0
(commit `0111900`, "widen dimension coverage") while our schema still encoded the previous matrix —
which we had recorded **correctly** at the time, so this was genuine drift rather than a transcription
error (`0111900^`'s `supports()` matches what we encoded, line for line).

All three items are now fixed in the page (v0.43.0): `ACTIVE_DAYS` added as a sixth dimension; the
period sets widened to what `supports()` allows; `totalParticipants` added to the schema and used for
the next-page decision, which removed the "a full page means maybe more" heuristic and the extra page
it offered on an exact-multiple board.

**Coverage blind spot worth knowing.** The E2E case "never sends a dimension/period pair the server
rejects" walks *our* dimension list, so it proves we send nothing illegal. It cannot detect a
dimension the server **added** — that failure mode is invisible to it by construction.
