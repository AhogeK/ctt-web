# backend-contract — codebook

Error codes, statistic semantics, local test infrastructure, summary comparisons and recorded drift.
Evidence: ctt-server `dc55e8b5` (v0.125.10).

## Error codes seen in this project

| Code | HTTP | Meaning |
| --- | --- | --- |
| `COMMON_002` | 404 | Unknown/foreign resource (device, IDE name, session) |
| `COMMON_003` | 400 | Validation — exclusive origin filters, `end < start`, bad combos |
| `AUTH_010` | 401 | BOLA — another user's resource (never log out) |
| `AUTH_023` | 409 | Active key must be revoked before deletion |
| `AUTH_024` | 409 | Maximum active API keys reached |
| `AUTH_025` | 403 | Endpoint requires web session, not API key |
| `USER_013` | 403 | password verification required |
| `USER_014` | 401 | Wrong current password — no logout |
| `USER_015` | 409 | password already set |
| `RATE_LIMIT_001` | 429 | Rate limited; `Retry-After` delta-seconds header when retryAfter known |
| `RATE_LIMIT_002` | 429 | Daily mail/installation quota exceeded |

More codes (`ErrorCode.java`): `AUTH_014` 409 = **Token creation failed** (DB token-hash unique race;
NOT the API-key limit — that is `AUTH_024`). `AUTH_019` 403 terms expired; `AUTH_026/027` 401 2FA
challenge/code invalid; `AUTH_028/029` 409 2FA enabled/not enabled; `AUTH_030` 403 2FA verification
required; `AUTH_031` 403 recent authentication required; `AUTH_032` 401 passkey challenge invalid;
`AUTH_033` 401 passkey verification failed; `AUTH_034` 409 passkey registered; `AUTH_035` 404 passkey
not found; `PASSWORD_SAME_AS_OLD` 409; `USER_008` 400 terms mismatch; `USER_009` 409 email change
pending; `USER_010` 410 token expired; `USER_011` 400 token invalid; `DEVICE_001` 409;
`SECURITY_006` 400 captcha failed; `MAIL_004` 429 mail cooldown.

## Distribution semantics (backend ruling, ctt-server v0.66.0)

- **Time-axis** (`TIME_OF_DAY`): sessions merged/deduped; bucket sum **equals** `summary.total`.
- **Categorical** (`LANGUAGES`, `PROJECTS`, `DEVICES`, `IDES`): raw accumulation; bucket sum **≥**
  real activity because same-second concurrency counts once per category.
- Window params: inclusive `start`/`end`, omitted = full history, `end < start` → 400 `COMMON_003`
  (`StatsService.java:345-346,384-385,414-415`).
- **Option lists are timezone-resolved** (v0.67.0): `heatmap-years` and `heatmap-months` both take
  `timezoneOffset`, derive from ONE source, and define "has data" as ≥1 non-zero day after
  day-splitting — the same rule the heatmap renders with.
- `timezoneOffset` = minutes east of UTC; boundaries computed in that zone.

## Local test infrastructure

- API base `http://localhost:8080/ctt-server`; Swagger `/ctt-server/swagger-ui`; mailpit `:8025`.
- Token helper `.sisyphus/get-token.sh <prefix>` prints access token; `SESSION=1` also `REFRESH=`;
  `FRESH=1` re-registers; pick an existing prefix — see `ai-workflow`.
- Device registration requires UUID `deviceId`; plain string → `COMMON_001`.
- hCaptcha (dev) dummy `10000000-aaaa-bbbb-cccc-000000000001`; blank `site-key` skips verification
  (`CaptchaService.java`). CSRF: `XSRF-TOKEN` cookie → `X-XSRF-TOKEN` header (raw, no masking).

## Summary comparisons (ctt-server v0.78.0 · re-read v0.125.10)

- `GET /stats/summary` has always-present five-key `comparisons` (`today, dailyAverage, thisWeek,
  thisMonth, thisYear`): `previousSeconds` + `changePercent` (2 dp, null when baseline 0 or
  `dailyAverage` first day; `total` absent); client parses it as optional. No server-side cache on
  `/stats/*` — 60/min is a rate window, not freshness; staleTime is client-side.

## Open drift (recorded 2026-12-16, ctt-web not patched in this memory pass)

- **`POST /api/v1/auth/api-keys` request shape**: server `CreateApiKeyRequest` now has `code`
  (TOTP/recovery, required when 2FA enabled, max 64; `AUTH_030` otherwise;
  `ApiKeyController.java:261-262`). `CreateApiKeyRequestSchema` (`src/lib/schemas/api-key.schema.ts`)
  and `lib/api/api-keys.ts` do not send `code`, so with 2FA enabled creation fails 403 `AUTH_030`.
- **`POST /api/v1/auth/resend-verification`**: server verifies `captchaToken` when hCaptcha is
  configured (`EmailVerificationController.java:312-320`, `CaptchaService.java`), but
  `resendVerification(email)` (`src/lib/api/auth.ts`) sends `{ email }` only → 400 `SECURITY_006` with
  a configured site key.
- **`/stats/summary` query**: old memory listed `timeRange`; server and web both omit it — no code
  drift, memory corrected here.
- `LeaderboardController` Javadoc `:127-133` still says STREAK accepts ALL only / GROWTH
  WEEK/MONTH/YEAR, but `LeaderboardDimension.supports` (`:106-109`) accepts all six periods for every
  dimension except `GROWTH`+`ALL`; enum/service behavior is authoritative.
