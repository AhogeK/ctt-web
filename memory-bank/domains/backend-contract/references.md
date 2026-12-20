# backend-contract — references

Lookup facts. No judgement here. Evidence: ctt-server `dc55e8b5` (v0.125.10) unless noted.

## Endpoint map (paths relative to `/api/v1`)

### Stats — `lib/api/stats.ts`, `composables/useStats.ts`

All `/stats/*` and `/leaderboard*`: scope `READ`, 60/60s per user (`StatsController` per-method
`@RateLimit`; `LeaderboardController:192-193,255-256`). Origin filter = `deviceId` XOR `ideName`
(both → 400 `COMMON_003`; unknown/foreign → 404 `COMMON_002`); `ideName` matches per session.

- `GET /stats/summary` — `timezoneOffset` ±720, origin filter — fixed today/dailyAverage/thisWeek/
  thisMonth/thisYear/total + always-present 5-key `comparisons`; **no `timeRange`/`start`/`end`**
  (`StatsController:196-215`, `StatsSummaryResponse.java:18`).
- `GET /stats/heatmap` — `start`, `end`, `timezoneOffset`, origin filter — dense incl. zeros (`:286`).
- `GET /stats/heatmap-years` (`Integer[]` desc; `:987`) and `/stats/heatmap-months` (`yyyy-MM` desc;
  `:1025`) — `timezoneOffset` only.
- `GET /stats/streaks` — `timezoneOffset`, origin filter → `{ current, max }` (`StatsController:388`).
- `GET /stats/week-hour` — `start`, `end`, `timezoneOffset`, origin filter — sparse points +
  `weekdayCounts` (`:825`); `GET /stats/hourly` same params → per-hour averages + `activeDays`
  (`:594`); `GET /stats/hourly-days` same params → `{ days: [{ date, hourlySeconds[24] }],
  activeDays }`, ≤31 newest active days ascending, `activeDays` untruncated (`:710`,
  `StatsCalculator:137,611-615`).
- **Denominators differ**: `hourly` ÷ active days (midnight-crossing counts on both;
  `StatsCalculator:520-536`); `week-hour` ÷ weekday appearances (`StatsCalculator:670-725`); never
  overlay.
- `GET /stats/distribution` — `type`, `timezoneOffset`, `start`, `end`, origin filter →
  `{ type, entries: [{ name, seconds }] }`; `type` ∈ `LANGUAGES, PROJECTS, TIME_OF_DAY, WEEKDAY,
  DEVICES, IDES`, desc (`StatsController:482`, `DistributionType.java`).
- `GET /stats/recent` — `limit` 1–100 default 20, origin filter — start desc; **no `start`/`end`**
  (`StatsController:934-950`; ignores date filter — origin only).
- `GET /stats/ide-filters` — no params → distinct non-empty IDE names, alphabetical (`StatsController:1061`).
- `GET /stats/achievements` — `timezoneOffset` only — **67 badges / 8 families** (`Achievement.java`,
  `AchievementType.java`); progress per (family, window), not per badge; `type`/`tier` included; see
  [`achievements`](../achievements/references.md).
- **Leaderboard endpoints (`GET /leaderboard`, `GET /leaderboard/languages`)**: the server contract,
  dimension × period matrix, score semantics, zero-score exclusion, language catalogue defaults and
  all page-level policy/formatting/state guidance now live in
  [`leaderboard/references.md`](../leaderboard/references.md) and
  [`leaderboard/principles.md`](../leaderboard/principles.md). Re-read at ctt-server v0.125.10 on
  2026-12-16; the endpoint requires `dimension`, periods depend on dimension (only `GROWTH` rejects
  `ALL`), and illegal/partitioned combinations are HTTP 400 `COMMON_003`.

### Auth / account

- `POST /auth/register` — `{ email, displayName, password, termsVersion, captchaToken? }`; termsVersion must
  equal current published version (`1.1.0` in production since 2026-12-20; raised by ctt-server `0014abe0`,
  `ctt.terms.current-version`) else 400 `USER_008`; password **base64 transport**; 200 `EmptyResponse`;
  rate 60/hr (`AuthController:187`, `UserRegisterRequest.java`, `application.yaml:157`).
- `POST /auth/login` — `{ email, password, deviceId, captchaToken? }`, `deviceId` required; 200
  `LoginResponse` (`userId, accessToken, refreshToken, expiresIn, tokenType, termsExpired`) or 202
  `LoginChallengeResponse` (`twoFactorRequired, challengeToken, expiresIn, passkeyCount`); 30/hr; sets
  `ctt_access_token` (`/`, Lax, 900s) + `ctt_refresh_token` (refresh path, Strict, 14d); mirrors
  `Authorization: Bearer` (`AuthController:278-298`, `CookieHelper.java:18-27`, `application.yaml:175-177`).
- `POST /auth/login/2fa` — `{ challengeToken, code }` TOTP or recovery; 200 `LoginResponse` + cookies;
  10/5min IP; `AUTH_026` dead challenge, `AUTH_027` wrong code (`AuthController:320`).
- `POST /auth/refresh` — body optional; cookie `ctt_refresh_token` first, then body `refreshToken`;
  120/hr IP; `LoginResponse` + cookies; 400 `COMMON_003` when neither; 401 `AUTH_003` revoked/invalid
  or `AUTH_007` expired; 403 `AUTH_009` reuse (`AuthController:414-433`, `TokenRefreshService.java:63-112`).
- `POST /auth/logout` `{ refreshToken }` clears cookies; `/auth/logout-all` revokes all, 5/min (`AuthController:499`).
- `GET /auth/verify-email?token=` public; `POST /auth/resend-verification` `{ email, captchaToken? }`
  — 3/min per email; captcha when configured (`EmailVerificationController:144,312`, `CaptchaService.java`).
- Password reset — `POST /auth/forgot-password` (alias `/auth/password-reset/request`)
  `{ email, captchaToken? }` anti-enumeration 200; `POST /auth/password-reset/confirm` `{ token,
  newPassword }` base64, 15/10min IP (`AuthController:578,676,807`).
- `POST /auth/terms/accept` — JWT; 5/min; returns `LoginResponse` + cookies. Web sessions whose JWT
  `termsVersion` ≠ current published version get 403 `AUTH_019`; API keys exempt; accept path skipped
  (`AuthController:903`, `TermsCheckFilter.java:84-110`, `application.yaml:157-158`).
- `GET /auth/oauth/github/authorize?action=login|bind` → `{ authUrl }` (default `login`; `bind` needs
  JWT; 30/hr IP). Callback fragment `accessToken=…&termsExpired=…` (or `?twoFactorRequired=true` +
  fragment `challengeToken/expiresIn/passkeyCount`); refresh cookie-only (`OAuthCallbackController:179,269,325-370`).
- `GET /auth/oauth/accounts` → `{ accounts: [{ provider, providerLogin, providerEmail, createdAt, updatedAt }] }`;
  `DELETE /auth/oauth/accounts/{provider}` 204; 400 `COMMON_001`, 404 `AUTH_017`, 409 `AUTH_018`
  (`OAuthAccountController:108,225`).
- `GET /users/me` → `UserProfileResponse` (`id,email,displayName,emailVerified,emailChangePending,
  hasPassword,createdAt,lastLoginAt,termsVersion`; `lastLoginAt` always present) (`UserController:172`).
- `PATCH /users/me` — `{ displayName }` → 200 profile; regex 2–50 CJK/kana/hangul/latin/digit/`_`/`-`;
  same name = 200 no write, **no uniqueness** (`USER_005` unused); 10/hr; scope `WRITE` (`UserController:801-806`).
- `DELETE /users/me` — `{ password? }` **base64**; web session required (`AUTH_025` for API key);
  5/hr; `USER_013` 403 if password set and none sent; `USER_014` 401 (`UserController:910-921`,
  `AccountDeletionService.java:78-92`).
- `POST /users/me/password/set` and `/change` — web session only (`AUTH_025`); 5/min; base64 body;
  set → `USER_015` if set; change → `USER_014` wrong current, 409 `PASSWORD_SAME_AS_OLD`
  (`PasswordController:138,272`, `PasswordService.java:73-121`).

### Auth / account — 阶段六（v0.125.10 · 2026-12-16；R1–R3 live since v0.83/v0.87.1; batch revoke v0.88.0）

- `GET /users/me/sessions?limit=20` (clamped 1..100; 60/hr) → **bare array** `[{ id, kind,
  deviceName, ideName, userAgent, createdAt, lastUsedAt, expiresAt, current }]` (**no wrapper**;
  nullable keys always present via `@JsonInclude(ALWAYS)`); sorted `lastUsedAt` desc (nulls last),
  then `createdAt` desc; `kind` = `WEB` | `PLUGIN` (deviceName/ideName only PLUGIN; raw userAgent on
  both, truncated 512, unparsed); `lastUsedAt` null = never refreshed; `current` server-decided,
  always `false` for API key; one login = one row; no `deviceId` (`UserController:424-428`,
  `LoginSessionResponse.java:38-39`, `LoginSessionService.java:84-106`).
- `DELETE /users/me/sessions/{id}` (10/hr; scope `WRITE`) → 204; `404 COMMON_002` absent/foreign;
  deleting current = logout; kicked client gets **`401 AUTH_003`** next refresh, others unaffected;
  access tokens keep ≤15m. General map's `AUTH_003` "reset link invalid" is a wording trap; session
  flow takes terminal path (`UserController:558-562`, `instance.ts:96-103`).
- `POST /users/me/sessions/revoke` `{ sessionIds: [uuid] }` (10/hr; scope `WRITE`) → 200
  `{ revoked, skipped }`; `@NotEmpty`, no nulls, dedup then ≤100 (`400 COMMON_003`, nothing executed);
  `skipped` = unknown/revoked/foreign, sorted, reason-free; locks in that order; audits `SESSION_REVOKED`
  (`UserController:668-670`, `LoginSessionService.java:139-106`).
- `GET /users/me/export?timezoneOffset=<minutes>` — **mandatory** ±720 (missing/out → 400 `COMMON_003`;
  value = `-new Date().getTimezoneOffset()`); 3/hr; scope `READ`. One JSON document
  (`application/json;charset=UTF-8`, no envelope), `Content-Disposition: attachment;
  filename="ctt-export-<yyyy-MM-dd>.json"` (caller-offset date); save bytes as-is. Top level:
  `exportVersion` ("1.0"), `exportTime`, `totalSessions`, `sessions[]` (plugin import format),
  `serverExport{}` (`exportedBy`, `timezoneOffsetMinutes`, `generatedAt` UTC, plus
  account/devices/dailyStats/achievements/achievementProgress/oauthAccounts/loginSessions/apiKeys).
  Timestamps local time without zone except `serverExport.generatedAt`; soft-deleted sessions omitted;
  `sessions[]` text fields use `""`, while `serverExport` nullable timestamps (`lastLoginAt`,
  `lastUsedAt`, `revokedAt`) serialize as literal `null` (`UserController:310-338`,
  `UserExportService.java:165-169,226-228,239-242,398-406`).
- Sessions/`/devices` stay separate (devices = sync subjects, sessions = credentials); refresh vs
  revoke serialize per session. JWT bypasses scope; API-key scope declarations: export `READ`; session
  delete/batch revoke + `PATCH /users/me` `WRITE`; sessions list has none
  (`UserController:308,423,556,666,799`).
- R2 defect fixed: plugin sessions used to be recorded as web sessions with 30-day expiry.

### Email change — `lib/api/email.ts` (request/cancel/status/resend: web session only → `AUTH_025`)

- `GET /users/me/email/status` → `{email, emailVerified, emailChangePending, pendingNewEmail}` (`:512`).
- `POST /users/me/email/change-request` `{ newEmail, password? }` (base64; required for password
  accounts: `USER_013` 403 / `USER_014` 401); 5/hr; 409 `USER_009` pending, 409 `USER_001` taken
  (`EmailChangeController:263`, `EmailChangeService.java:112-122`).
- `POST /users/me/email/change-confirm` `{ token }` (authenticated, no `WebSessionGuard`); token 1h,
  5 failed attempts lock; 410 `USER_010` expired, 400 `USER_011` invalid, 404 `USER_004`; resets
  `emailVerified`, cancels other tokens (`EmailChangeController:404`, `EmailChangeService.java:188-217`).
- `DELETE /users/me/email/change-request` idempotent cancel → 200 (`EmailChangeController:457`);
  `POST /users/me/email/resend-verification` no body, 1/min, 409 `USER_009` if no pending
  (`EmailChangeController:629`).

### 2FA TOTP — `lib/api/two-factor.ts` (web session only; API key → `AUTH_025`)

- `GET /users/me/2fa` → `{ enabled, confirmedAt, recoveryCodesRemaining, hasPassword,
  recentAuthentication }`, all keys always present (`TwoFactorController:66`,
  `TwoFactorStatusResponse.java:20-21`).
- `POST /users/me/2fa/totp/start` `{ currentPassword? }` (base64); 5/hr; password account missing/wrong
  → `USER_013`/`USER_014`; OAuth-only needs recent auth (10m window) else 403 `AUTH_031`; 409 `AUTH_028`
  enabled; returns `{ secret, otpauthUri, digits, period, issuer, expiresAt }`; secret 32 Base32
  chars no padding (`TwoFactorController:97`, `TwoFactorService.java:255-266`,
  `TotpService.java:57-69`, `application.yaml:248`).
- `POST /users/me/2fa/totp/confirm` `{ code }`; 5/5min; → `{ recoveryCodes: [10] }`; `AUTH_026` expired,
  `AUTH_027` bad code, `AUTH_028` already enabled (`TwoFactorController:127`).
- `POST /users/me/2fa/disable` `{ code?, recoveryCode? }` (exactly one else 400 `COMMON_003`); 5/hr;
  **204 No Content** (`TwoFactorController:153-159`, `TwoFactorService.java:232-251`).
- `POST /users/me/2fa/recovery-codes/regenerate` same body; 3/hr → `{ recoveryCodes: [10] }`
  (`TwoFactorController:181`); `AUTH_029` when not enabled; `AUTH_030` when a sensitive action needs
  a code (`ErrorCode.java:58-61`). Recovery codes: 10 single-use `A1B2-C3D4-E5F6-G7H8` style.

### Passkeys — `lib/api/passkey.ts`

- Anonymous: `POST /auth/passkey/options` (30/5min IP) → options; `POST /auth/passkey/assert`
  (20/5min IP) `{ credential }` → `LoginResponse` + cookies; **no second login step**
  (`PasskeyAuthenticationController.java:67,93`).
- Second factor: `POST /auth/2fa/passkey/options` `{ challengeToken }` (20/5min IP);
  `POST /auth/2fa/passkey/assert` `{ challengeToken, credential }` (10/5min IP) → `LoginResponse`;
  `AUTH_026` dead challenge, `AUTH_032` bad challenge, `AUTH_033` failed
  (`PasskeySecondFactorController.java:76,106`).
- Management (web session only; `AUTH_025`): `POST /users/me/passkey/options` 10/hr;
  `POST /users/me/passkey` 10/hr **201** (`AUTH_031` recent auth, `AUTH_034` duplicate);
  `GET /users/me/passkey` bare array; `PATCH /users/me/passkey/{id}` `{ name }` 20/hr;
  `DELETE /users/me/passkey/{id}` 10/hr 204 (`AUTH_031`, `AUTH_018` last credential)
  (`PasskeyController.java:85,120,143,168,199`). `rp-name` config = `Code Time Tracker`
  (`application.yaml:252`).

### API keys — `lib/api/api-keys.ts`

| Endpoint | Notes |
| --- | --- |
| `GET /auth/api-keys` | `{ keys: [...] }`; `AUTH_010` foreign |
| `GET /auth/api-keys/{id}` | `AUTH_010` foreign; READ scope |
| `POST /auth/api-keys` | `{ name, scopes, expiresAt?, code? }`; web session only (`AUTH_025`); 10/hr; 201; see note |
| `DELETE /auth/api-keys/{id}` | revoke, 204 idempotent; WRITE scope |
| `DELETE /auth/api-keys/{id}/delete` | permanent delete, 204; `REVOKED`/`EXPIRED` only; active → 409 `AUTH_023` |

Note: `POST` requires `code` when 2FA is enabled (else 403 `AUTH_030`), max 20 active keys
(`AUTH_024`), raw key shown once. Sources: `ApiKeyController.java:257-263,318,402,486,593`;
`CreateApiKeyRequest.java`; `ApiKeyServiceImpl.java:104-105,158-171`; `application.yaml:232`.

### Devices & sync

- `GET /devices` (READ or SYNC) → `DeviceResponse[]`; `POST /devices` (SYNC, 10/hr) requires UUID
  `deviceId`, returns `DeviceResponse`; 409 `DEVICE_001` foreign; `DELETE /devices/{id}` (WRITE) →
  200 envelope, 404 `COMMON_002`, preserves row (`revokedAt`) (`DeviceController.java:227-343`,
  `DeviceResponse.java:19`).
- `POST /sync/pull` `{ deviceId, lastPulledChangeId, replayFromChangeId? }` → `{ changes[],
  nextCursor, hasMore }`; SYNC; 600/min (`SyncController.java:200-213`, `SyncPullRequest.java`).
- `POST /sync/push` `{ deviceId, sessions[] }` (non-empty ≤1000) → `{ nextCursor }`; SYNC; 120/min;
  device registered first else 404 `COMMON_002` (`SyncController.java:285-292`, `SyncPushRequest.java`).
- `GET /config/public` (public) → `{ termsVersion, captchaSiteKey }` (`ConfigController.java:55,64`);
  production `termsVersion` `1.1.0` since 2026-12-20 (ctt-server `0014abe0`: Editor Plugin covers JetBrains +
  VS Code, provider-specific terms, no data migration); mirror #178 shipped in 0.80.14 ⇒ #177 closable.

## Contract notes

Error codes, distribution semantics, local test infrastructure, summary comparisons and recorded
drift live in [`codebook.md`](codebook.md).
