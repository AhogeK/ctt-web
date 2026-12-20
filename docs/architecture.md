# Architecture Overview

## Tech Stack

| Layer        | Technology                                      |
| ------------ | ----------------------------------------------- |
| Framework    | Vue 3.5.47 + TypeScript 6.0 (Strict mode)       |
| Build        | Vite 8 (Rolldown engine)                        |
| Routing      | Vue Router 5 (feature-based modules)            |
| Server State | TanStack Query v5                               |
| Global State | Pinia 4 (auth store with JWT management)        |
| UI           | Reka UI + shadcn-vue + Tailwind CSS v4          |
| HTTP         | ofetch (centralized instance with interceptors) |
| Validation   | Vee-Validate + Zod                              |
| Captcha      | hCaptcha Free Tier (@hcaptcha/vue3-hcaptcha)    |
| Charts       | Apache ECharts + vue-echarts                    |
| Icons        | @lucide/vue                                     |
| i18n         | Vue I18n v11                                    |

## Directory Structure

```text
public/                 # Static files served verbatim (referenced from index.html)
├── theme.js            # First-paint theme bootstrap (external: the CSP is script-src 'self')
├── favicon.{ico,svg}
└── pwa-{192x192,512x512,maskable-512x512}.png

src/
├── features/           # Feature modules
│   ├── achievements/   # Achievements trophy cabinet (AchievementsView)
│   ├── auth/           # Authentication (LoginView, RegisterView)
│   ├── dashboard/      # Dashboard analytics (DashboardHome)
│   ├── devices/        # Device management (DeviceListView)
│   ├── landing/        # Public landing page (LandingView: staged hero + one arriving beat)
│   ├── leaderboard/    # Leaderboard rankings (LeaderboardView)
│   ├── legal/          # Public legal pages (PrivacyView + terms/privacy copy in content/)
│   └── settings/       # User settings (ProfileView, SecurityView, PreferencesView, ApiKeysView)
├── layouts/            # Layout components
│   ├── AuthLayout.vue  # Login/Register layout (minimal, centered)
│   ├── AppLayout.vue   # Main app layout (sidebar, responsive)
│   └── MarketingLayout.vue # Public shell (top bar + content + footer, no sidebar/user menu)
├── components/         # Shared components
│   ├── ui/             # shadcn-vue primitives (Button, Input, etc.)
│   ├── app/            # App-specific components (Sidebar, Header)
│   └── CaptchaWidget.vue # hCaptcha wrapper (conditional render based on captchaSiteKey)
├── lib/                # Core utilities
│   ├── api/            # API layer (instance.ts, auth.ts)
│   ├── schemas/        # Zod schemas (auth.schema.ts)
│   └── utils/          # Utility functions (cn, etc.; barrel in index.ts)
├── stores/             # Pinia stores
│   ├── auth.ts         # Auth store (JWT token management)
│   ├── theme.ts        # Theme store (light/dark/auto, VueUse persistence)
│   ├── motion.ts       # Motion preference (system/reduce/full)
│   └── publicConfig.ts # Public runtime config from the backend
├── router/             # Vue Router configuration
│   ├── index.ts        # Main router setup + auto-import
│   ├── guard.ts        # Navigation guards (auth, NProgress)
│   └── modules/        # Feature route slices
│       ├── achievements.ts # /achievements
│       ├── auth.ts     # /auth/login, /auth/register
│       ├── dashboard.ts # /dashboard
│       ├── devices.ts  # /devices → redirects into the settings group
│       ├── landing.ts  # / (public landing + MarketingLayout)
│       ├── oauth.ts    # /oauth/callback, /oauth/error (rendered inside AuthLayout)
│       ├── leaderboard.ts # /leaderboard
│       ├── legal.ts    # /privacy
│       └── settings.ts # /settings/{profile,security,devices,preferences,api-keys} in the sidebar; /settings → profile
└── views/              # Top-level views (exception pages only;
    └── Exception/      # feature views live under features/)
                        #   404View
```

## Feature-Based Routing

Routes are organized by feature in `src/router/modules/`. Each module exports a `RouteRecordRaw[]` array that is auto-imported via Vite's `import.meta.glob`:

```typescript
// src/router/index.ts
const routeModules = import.meta.glob('./modules/*.ts', { eager: true })

const featureRoutes: RouteRecordRaw[] = []

Object.keys(routeModules).forEach((key) => {
  const mod = (routeModules[key] as { default: RouteRecordRaw[] }).default || []
  featureRoutes.push(...mod)
})
```

### Module Structure

Each route module follows a consistent pattern:

```typescript
// src/router/modules/auth.ts
import type { RouteRecordRaw } from 'vue-router'
import { RouteNames } from '../route-names'

const authRoutes: RouteRecordRaw[] = [
  {
    path: '/auth',
    name: RouteNames.AUTH_LAYOUT,
    component: () => import('@/layouts/AuthLayout.vue'),
    meta: { title: 'Authentication', hideInMenu: true },
    children: [
      {
        path: 'login',
        name: RouteNames.LOGIN,
        component: () => import('@/features/auth/views/LoginView.vue'),
        meta: { title: 'Login', requiresAuth: false, layout: 'auth' },
      },
      {
        path: 'register',
        name: RouteNames.REGISTER,
        component: () => import('@/features/auth/views/RegisterView.vue'),
        meta: { title: 'Register', requiresAuth: false, layout: 'auth' },
      },
    ],
  },
]

export default authRoutes
```

### Child Paths Stay Relative to Their Shell

A child path is written without a leading `/`, so the parent's segment stays in the URL and the
render hierarchy and the address agree:

```typescript
// ✅ The page lives at /auth/login and renders inside AuthLayout
{
  path: 'login',
  component: () => import('@/features/auth/views/LoginView.vue'),
}

// ❌ A leading slash detaches the URL from the shell it renders in
{
  path: '/login',  // URL becomes /login while the page still renders in AuthLayout
  component: () => import('@/features/auth/views/LoginView.vue'),
}
```

The rule matters beyond tidiness: a page rendered in the shell is a _step_ of that shell, and the
address should say so. The OAuth pages are the one case where the path is not ours to choose — the
provider returns the reader to `/oauth/callback` — so they keep that exact URL as children of an
`/oauth` record that mounts the same `AuthLayout`. Anything they render has to fit the panel: a
`min-h-screen` block inside the card makes the card viewport-tall and pushes the whole shell around
between steps.

### Route Meta Fields

| Field          | Type      | Purpose                                                                                  |
| -------------- | --------- | ---------------------------------------------------------------------------------------- |
| `title`        | `string`  | Page title (document.title + NProgress)                                                  |
| `requiresAuth` | `boolean` | Auth guard check (redirect to Login). Absent/false = public                              |
| `guestOnly`    | `boolean` | Send authenticated visitors to the dashboard — never set it on a public page such as `/` |
| `layout`       | `string`  | Layout type ('auth' or 'app')                                                            |
| `hideInMenu`   | `boolean` | Hide route from sidebar navigation                                                       |

## Lazy Loading Strategy

All route components use dynamic imports for code splitting:

```typescript
// Layouts
component: () => import('@/layouts/AuthLayout.vue')
component: () => import('@/layouts/AppLayout.vue')
component: () => import('@/layouts/MarketingLayout.vue')

// Feature views
component: () => import('@/features/auth/views/LoginView.vue')
component: () => import('@/features/dashboard/views/DashboardHome.vue')
component: () => import('@/features/settings/views/ProfileView.vue')
```

### Benefits

- **Reduced initial bundle**: Only loads code for current route
- **Improved LCP**: Smaller initial JavaScript payload
- **Better INP**: Less main thread blocking during navigation
- **Cache efficiency**: Feature chunks cached independently

### Chunk Load Error Handling

Router handles deployment-induced chunk failures:

```typescript
// src/router/index.ts
router.onError((error, to) => {
  const isChunkLoadFailed =
    error.message.includes('Failed to fetch dynamically imported module') ||
    error.message.includes('Importing a module script failed')

  if (isChunkLoadFailed && !to.query.retried) {
    console.warn('[Router] New version detected, reloading page...', error)
    const targetPath = to.fullPath
    const separator = targetPath.includes('?') ? '&' : '?'
    window.location.href = `${targetPath}${separator}retried=1`
  }
})
```

## Chunk Optimization

Vite's `manualChunks` configuration groups related modules into separate bundles:

```typescript
// vite.config.ts
build: {
  rollupOptions: {
    output: {
      manualChunks: (id) => {
        if (id.includes('node_modules')) {
          return 'vendor'
        }
        if (id.includes('src/features/auth')) {
          return 'feature-auth'
        }
        if (id.includes('src/features/dashboard')) {
          return 'feature-dashboard'
        }
        if (id.includes('src/features/settings')) {
          return 'feature-settings'
        }
        if (id.includes('src/features/devices')) {
          return 'feature-devices'
        }
        if (id.includes('src/features/leaderboard')) {
          return 'feature-leaderboard'
        }
      },
    },
  },
}
```

### Chunk Groups

| Chunk                 | Contents                           | Load Trigger                    |
| --------------------- | ---------------------------------- | ------------------------------- |
| `vendor`              | All `node_modules` dependencies    | Initial load                    |
| `feature-auth`        | Auth views, components, logic      | Navigate to `/auth`             |
| `feature-dashboard`   | Dashboard views, charts, analytics | Navigate to `/dashboard`        |
| `feature-settings`    | Settings views, forms, API key UI  | Navigate to `/settings`         |
| `feature-devices`     | Device list, device management     | Navigate to `/settings/devices` |
| `feature-leaderboard` | Leaderboard rankings, composables  | Navigate to `/leaderboard`      |

## State Management

### Layer Separation

| State Type       | Tool           | Use Case                                          |
| ---------------- | -------------- | ------------------------------------------------- |
| **Server State** | TanStack Query | API data, caching, refetching, optimistic updates |
| **Global State** | Pinia          | Auth session, theme, motion preference, UI state  |
| **URL State**    | Vue Router     | Filters, pagination, search params                |

### Auth Store (Pinia)

```typescript
// src/stores/auth.ts
import { getOrCreateDeviceId } from '@/lib/utils/device'

export const useAuthStore = defineStore('auth', () => {
  // The refresh token is not here at all: it lives only in the httpOnly `ctt_refresh_token` cookie,
  // so no script on the page can read it. An older build kept a copy under `ctt_refresh_token` in
  // localStorage; the store deletes that key on creation.
  const accessToken = ref<string | null>(null)
  const userId = ref<string | null>(null)
  const tokenExpiry = ref<number | null>(null)

  // Device ID: represents physical device, NOT user session
  // Persists across login/logout cycles, NOT cleared in clearAuth()
  const deviceId = ref<string>(getOrCreateDeviceId())

  const isAuthenticated = computed(() => {
    if (!accessToken.value) return false
    if (!tokenExpiry.value) return true
    return Date.now() < tokenExpiry.value
  })

  function setAuth(response: LoginResponse): void {
    accessToken.value = response.accessToken
    userId.value = response.userId
    tokenExpiry.value = Date.now() + response.expiresIn * 1000
  }

  function clearAuth(): void {
    accessToken.value = null
    userId.value = null
    tokenExpiry.value = null
    // Note: deviceId is intentionally NOT cleared — represents physical device
  }

  // Caller provides email + password only; deviceId injected transparently
  async function login(credentials: Omit<LoginRequest, 'deviceId'>): Promise<LoginResult> {
    const payload: LoginRequest = { ...credentials, deviceId: deviceId.value }
    const result = await loginApi(payload)
    // A challenge is not a session: only the authenticated branch receives tokens.
    if (result.status === 'two-factor') {
      pendingTwoFactor.value = result.challenge
      return result
    }
    // completeSignIn stores the tokens, raises TERMS_EXPIRED_EVENT when the terms changed, and
    // fetches the profile once storage has settled.
    await completeSignIn(result.response)
    return result
  }

  return {
    accessToken,
    userId,
    tokenExpiry,
    deviceId,
    isAuthenticated,
    setAuth,
    clearAuth,
    login,
  }
})
```

### Legal pages

`/privacy` (public, no account needed) carries the privacy and cookie notice: a table listing every
cookie and storage key the build writes, with its purpose, lifetime and whether consent is needed,
followed by the sections that explain what is not collected, who the controller is, and how to export
or delete what exists. It is a route rather than a dialog so it can be linked, quoted and read by
someone who has not signed in.

Its content lives in `src/features/legal/content/privacy-{en,zh}.ts` and follows the interface
language; `privacy-parity.test.ts` fails when the two languages disagree on an entry, and when a key
the source can write is missing from the table. That second check scans every source file through the
bundler: literals inside storage calls, `ctt`-prefixed literals in files that touch storage, and key
constants declared in helpers (`SIDEBAR_COOKIE_NAME`, `CSRF_COOKIE_NAME`). It errs towards reporting
too much — a spurious name is one line in `NOT_STORAGE` — so adding storage without adding a row is a
red test, not a silent omission.

The notice publishes an operator contact when the deployment sets `VITE_OPERATOR_CONTACT`; without it
the page says plainly that no address has been published, because the operator — not the software —
is the controller. The terms of service sit in the same folder and link to it.

### Token lifecycle

The access token is a short-lived JWT kept in `localStorage`; the refresh token is not in the page at
all. `POST /api/v1/auth/refresh` reads it from the httpOnly `ctt_refresh_token` cookie (HttpOnly,
Secure, `SameSite=Strict`, `Path` limited to the refresh endpoint), so the request carries no body and
`credentials: 'include'` is what supplies the credential. A script that runs on the page can steal at
most the access token, and only until it expires.

Three rules follow from the token being single use:

- **One refresh at a time per tab.** Concurrent 401s share one in-flight promise.
- **One refresh at a time across tabs.** `navigator.locks` serializes them under `ctt-refresh`; two
  tabs spending the same token would make the server read the second as a replay (`AUTH_009`, which
  revokes every session the account holds). Where the API is missing, the request is unguarded and
  the server's answer stands.
- **A throttled refresh is not a dead session.** `429` schedules a retry after the reported wait
  (a minute when the server sends none) instead of clearing the session; `AUTH_003`, `AUTH_007`,
  `AUTH_009` and `COMMON_003` do end it.

### Motion Store (Pinia)

The reduce-motion preference is a third store, separate from the theme store: dark colours and animation are
independent answers, so they get independent storage keys (`ctt.motion` vs the theme's keys) and independent
semantics.

The store owns one decision — **should motion be suppressed right now** — and publishes it to the document as
`<html data-motion="reduce" | "full">`. The attribute carries the _resolved conclusion_, not the stored
choice, because CSS cannot combine a media query with a stored value: the stylesheet reads this one attribute
and asks nothing else. That is what lets an explicit "Full motion" override a system that asks for less, and
an explicit "Reduce motion" apply on a machine whose system allows animation.

```typescript
// src/stores/motion.ts
const isReduced = computed(() =>
  preference.value === 'system' ? prefersReducedMotion.value : preference.value === 'reduce',
)

watch([preference, prefersReducedMotion], applyMotionAttribute, { immediate: true, flush: 'sync' })
```

The watcher — rather than the setter — is what writes the attribute, so a change in another tab and a change of
the operating-system setting take the same path. `public/theme.js` resolves the same decision before the first
paint, for the same reason the theme class is written there: the bundle runs too late to stop the first frame
from animating.

The stylesheet gates every motion rule set on `html:not([data-motion='reduce'])` — the marketing entrances, the
scroll reveals and the pinned stage all disappear rather than merely shortening, because a zeroed animation
still honours its `animation-delay` and would hold its first frame. Canvas animation sits outside the cascade
and reads the store's `isReduced` directly.

### When to Use Each

- **TanStack Query**: Fetching dashboard stats, API keys list, leaderboard data
- **Pinia**: Storing JWT tokens, user preferences, sidebar collapsed state
- **Vue Router**: Dashboard date range filter, settings tab selection

## API Layer

### Centralized Instance

```typescript
// src/lib/api/instance.ts
const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export const apiFetch = ofetch.create({
  baseURL: BASE_URL,
  timeout: 30000,
  credentials: 'include',

  async onRequest({ options }) {
    const authStore = useAuthStore()
    if (authStore.accessToken) {
      const headers = new Headers(options.headers)
      headers.set('Authorization', `Bearer ${authStore.accessToken}`)
      options.headers = headers
    }
  },
})
```

### Request Flow

1. Component calls API function (e.g., `loginApi(credentials)`)
2. `apiFetch` intercepts request, injects `Authorization: Bearer <token>`
3. Request sent to `BASE_URL` (env-configured or `/api` proxy)
4. Response parsed, validated with Zod schema
5. TanStack Query caches result, triggers UI update

### API Module Pattern

```typescript
// src/lib/api/auth.ts
import { apiFetch } from './instance'
import type { LoginRequest, LoginResponse } from '@/lib/schemas/auth.schema'

export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}
```

### Captcha Token Pattern

Auth forms (login, register, forgot-password) include optional hCaptcha verification:

**Schema additions:**

```typescript
// LoginRequest, RegisterRequest, ForgotPasswordRequest
captchaToken: z.string().optional()

// PublicConfig (fetched on app init)
captchaSiteKey: z.string().nullable() // null = captcha disabled
```

**Frontend behavior:**

- `captchaSiteKey` fetched from `/public/config` on app init
- If `captchaSiteKey` is non-null, CaptchaWidget renders on auth forms
- Form submission blocked if captcha required but no token obtained
- Graceful degradation: null site key disables captcha entirely

**Backend verification:**

- Server verifies tokens via `POST https://hcaptcha.com/siteverify`
- Token validated server-side before processing auth request

**Error codes:**

| Code           | Meaning                     |
| -------------- | --------------------------- |
| `SECURITY_006` | Captcha verification failed |
| `SECURITY_007` | Captcha token missing       |

### Two-Step Login (TOTP)

An account with TOTP enabled cannot be signed in by a password alone. The server answers the
password step with `202` and a one-time challenge instead of tokens, and only the second step
returns the session.

| Step | Endpoint                      | Success                          | Failure                                                                 |
| ---- | ----------------------------- | -------------------------------- | ----------------------------------------------------------------------- |
| 1    | `POST /api/v1/auth/login`     | `200` tokens, or `202` challenge | `401 AUTH_001` invalid credentials, `401 AUTH_004` locked               |
| 2    | `POST /api/v1/auth/login/2fa` | `200` tokens                     | `401 AUTH_026` challenge expired/used, `401 AUTH_027` wrong code, `429` |

**Why a discriminated union, not a nullable result.** `login()` in `src/lib/api/auth.ts` returns
`LoginResult` — `{ status: 'authenticated' }` or `{ status: 'two-factor' }`. A client that treated
every 2xx as "signed in" would sail on with no tokens at all; the union makes the compiler force
the branch instead of leaving it to discipline.

**Challenge lifetime.** The challenge is single-use and lives five minutes. The store keeps it in
memory only (`pendingTwoFactor`): persisting it would put a credential in storage that a stale tab
could replay, and a reload cannot honour it anyway — the server answers `AUTH_026`, so the page
sends the reader back to the password form.

**Second step page.** `/auth/login/2fa` (`LoginTwoFactorView`) accepts a 6-digit TOTP code or a
recovery code, since both are redeemed through the same field. `AUTH_027` is shown beside the
field and keeps the challenge alive for another attempt; `AUTH_026` and `429` clear it and return
to `/auth/login`. A visitor who opens the page without a challenge is redirected there on mount.

**OAuth with TOTP.** The provider callback cannot answer `202` (it is a browser redirect), so the
server redirects to `{frontend}/oauth/callback?twoFactorRequired=true#challengeToken=…&expiresIn=…`.
The fragment is parsed and wiped with `history.replaceState` before navigation, then parked in the
same store field the password flow uses, so both entries share one second-step page.

See also:

- `src/features/auth/views/LoginTwoFactorView.vue` — second-step form, countdown, error branches
- `src/lib/schemas/two-factor.schema.ts` — `LoginChallenge` + `LoginTwoFactorRequest`
- `src/router/modules/auth.ts` — route record for `/auth/login/2fa`

### OAuth Discriminator Pattern

GitHub OAuth serves two distinct flows through a single authorize endpoint:

| Flow    | `action` query | Auth required | Callback behavior                                                               |
| ------- | -------------- | ------------- | ------------------------------------------------------------------------------- |
| `login` | `login`        | No (public)   | Creates/signs in user; redirects to `/oauth/callback?accessToken=…`             |
| `bind`  | `bind`         | Yes (Bearer)  | Attaches GitHub to current user; redirects to `/settings/profile?linked=github` |

**Implementation:**

- Frontend uses `getGitHubAuthorizeUrl(action: 'login' | 'bind' = 'login')` from `src/lib/api/auth.ts`. The `action` parameter is serialized as a query param; `apiFetch` interceptor injects `Authorization: Bearer <token>` automatically when present, so the bind flow piggybacks on the same HTTP client.
- LoginView (login flow) and ProfileView (bind flow) each call the same endpoint with a different action value.
- Backend (ctt-server) inspects `action` in the OAuth state payload: LOGIN creates/finds user + issues tokens; BIND attaches provider to existing user without modifying the session.

**Token invariants for BIND:**

- The user's `ctt_access_token` / `ctt_refresh_token` are NOT modified by the BIND callback. The browser session is byte-for-byte identical before and after a successful bind.
- If BIND fails (conflict, validation, etc.), the session is likewise unaffected.

**Error handling for BIND:**

- On failure, backend redirects to `/settings/profile?linked={provider}&error={errorCode}` with no token params.
- Frontend listens for these query params in `ProfileView.onMounted` and shows a mapped toast via `src/lib/errors/oauth-bind-error-messages.ts` (8 codes mapped + fallback).
- URL is cleaned via `router.replace({ query: {} })` to prevent toast re-trigger on refresh.

**Why a discriminator and not two endpoints?**

- Single OAuth flow state machine in the backend (one `OAuthStatePayload.Action` enum, one Redis-backed state record).
- Symmetric authorize/callback URLs simplify the frontend (one component to render redirects, one set of error states).
- Adding new providers (Google, GitLab) requires only the provider enum + the bind action; no URL proliferation.

See also:

- `src/lib/api/auth.ts` — `getGitHubAuthorizeUrl` signature + JSDoc
- `src/lib/errors/oauth-bind-error-messages.ts` — error code → toast copy mapping
- Runtime config (staleTime, refetchOnWindowFocus) of the binding status query

### OAuth Account Management Endpoints

In addition to the BIND flow (above), OAuth account management uses two
non-discriminated endpoints that operate on existing bindings:

| Method   | Endpoint                                 | Auth       | Purpose                                                       |
| -------- | ---------------------------------------- | ---------- | ------------------------------------------------------------- |
| `GET`    | `/api/v1/auth/oauth/accounts`            | Bearer JWT | List current user's OAuth bindings (provider + providerLogin) |
| `DELETE` | `/api/v1/auth/oauth/accounts/{provider}` | Bearer JWT | Unbind a single provider from the current user (e.g. GitHub)  |

**Implementation:**

- `src/lib/api/oauth-account.ts` exposes both functions: `fetchLinkedOAuthAccounts(signal?)` and `unbindOAuthAccount(provider)`.
- `fetchLinkedOAuthAccounts` accepts an optional `AbortSignal` so TanStack Query can cancel in-flight requests on component unmount. The signal is forwarded to `apiFetch` → ofetch.
- `unbindOAuthAccount` issues a `DELETE` with the provider URL-encoded in the path. Returns `void` on 204 No Content; 4xx errors propagate for the caller's error-mapping to surface.

**Session invariant:**

- Neither endpoint issues new tokens. The browser's `ctt_access_token` / `ctt_refresh_token` are unchanged by either call.
- The `apiFetch` interceptor (instance.ts:188-196) may trigger token refresh on 401 if the access token is expired, but the UNBIND operation itself does not rotate credentials.

**Frontend flow (UNBIND):**

1. ProfileView shows a Disconnect button when the user has a binding (state-aware via `v-if="!githubBinding"`).
2. Click opens a shadcn-vue `Dialog` for confirmation.
3. Confirm triggers `useMutation` calling `unbindOAuthAccount('github')`.
4. On 204: `toast.success` + `refetchOAuthAccounts()` + dialog close.
5. On error: `toast.error` with mapped message (see `getOAuthUnbindErrorMessage`) + dialog close.
6. `AUTH_001` short-circuit: no toast (interceptor redirects to login).

### User Profile Endpoint

| Method | Endpoint           | Auth       | Purpose                                                        |
| ------ | ------------------ | ---------- | -------------------------------------------------------------- |
| `GET`  | `/api/v1/users/me` | Bearer JWT | Current user's profile (id, email, displayName, emailVerified) |

**Implementation:**

- `src/lib/schemas/user.schema.ts` — `UserProfileSchema` validates `RestApiResponseSchema.data`
  payload (id, email, displayName, emailVerified, createdAt, lastLoginAt, termsVersion).
- `src/lib/api/user.ts` — `fetchCurrentUser()` wraps `apiFetch` → `RestApiResponseSchema` → inner
  `UserProfileSchema` (consistent with oauth-account and auth wiring).
- `src/stores/auth.ts` — exposes `displayName`, `email`, `emailVerified`, `lastLoginAt` refs +
  `fetchUserProfile()` action. `clearAuth()` resets all four to null.

**Why Pinia and not TanStack Query?**

- Profile data is session-scoped (read on every authenticated render, refreshed rarely).
- Server-state caching via TanStack Query adds no value over Pinia's synchronous reactivity for
  identity fields already co-located with the auth session they describe.
- `fetchUserProfile()` is fire-and-forget on app init; failures are silent (console.warn + return null).

### Email Change Feature

The email change feature allows users to update their email address with a two-step verification flow: request → confirm via email link.

#### API Endpoints

| Method   | Endpoint                                     | Auth       | Purpose                                             |
| -------- | -------------------------------------------- | ---------- | --------------------------------------------------- |
| `GET`    | `/api/v1/users/me/email/status`              | Bearer JWT | Fetch email status (verified, pending change, etc.) |
| `POST`   | `/api/v1/users/me/email/change-request`      | Bearer JWT | Initiate email change, sends verification email     |
| `POST`   | `/api/v1/users/me/email/change-confirm`      | Bearer JWT | Confirm email change with token from email link     |
| `DELETE` | `/api/v1/users/me/email/change-request`      | Bearer JWT | Cancel a pending email change request               |
| `POST`   | `/api/v1/users/me/email/resend-verification` | Bearer JWT | Resend verification email for pending change        |

#### Frontend Component Structure

```text
features/settings/
├── components/
│   ├── AccountSection.vue           # Displays email + verification badge, triggers dialog
│   ├── EmailChangeDialog.vue        # Change email form with progressive password reveal
│   └── EmailVerificationBanner.vue  # Warning banner for unverified emails
├── composables/
│   ├── useEmailChange.ts            # Email change mutations (request/confirm/cancel/resend)
│   └── useEmailStatus.ts            # TanStack Query for GET /email/status
└── views/
    └── ProfileView.vue              # Composes AccountSection + EmailChangeDialog
```

#### Composable Pattern

`useEmailChange` uses a **module-level shared ref** for dialog state, so all callers
(AccountSection, ProfileView) share the same `isDialogOpen` without prop drilling:

```typescript
// src/features/settings/composables/useEmailChange.ts

// Module-level — shared across all callers
const isDialogOpen = ref(false)

export function useEmailChange() {
  const queryClient = useQueryClient()

  const requestMutation = useMutation({/* POST /change-request */})
  const confirmMutation = useMutation({/* POST /change-confirm */})
  const cancelMutation = useMutation({/* DELETE /change-request */})
  const resendMutation = useMutation({/* POST /resend-verification */})

  return {
    requestMutation,
    confirmMutation,
    cancelMutation,
    resendMutation,
    isDialogOpen,
  }
}
```

`useEmailStatus` wraps a TanStack Query with 30s stale time:

```typescript
// src/features/settings/composables/useEmailStatus.ts
export function useEmailStatus() {
  return useQuery({
    queryKey: ['email-status'],
    queryFn: () => fetchEmailStatus(),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  })
}
```

#### Progressive Password Reveal

`EmailChangeDialog` implements a two-phase form: first attempt sends an empty password;
if the backend returns `USER_013` (password required), the password field appears inline:

```typescript
// Phase 1: Try without password
requestMutation.mutate(
  { newEmail, password: '' },
  {
    onError: (error) => {
      if (extractErrorCode(error) === 'USER_013') {
        showPasswordField.value = true // Reveal password field
      }
    },
  },
)

// Phase 2: Submit with password
requestMutation.mutate({ newEmail, password })
```

This avoids asking for a password when the backend doesn't require it (e.g., recently authenticated sessions).

#### Error Codes

| Code       | Meaning           | Frontend Behavior                                |
| ---------- | ----------------- | ------------------------------------------------ |
| `USER_009` | Already pending   | Toast with suggestion to cancel existing request |
| `USER_010` | Token expired     | Toast suggesting to request a new change         |
| `USER_011` | Invalid token     | Toast suggesting to check the email link         |
| `USER_013` | Password required | Reveals password field in dialog (first attempt) |
| `USER_014` | Wrong password    | Toast error (subsequent attempts with password)  |

Error code mapping lives in `src/lib/utils/api-error.ts`.

#### Security Considerations

- **Password verification**: Backend may require current password (`USER_013`) depending on session age — prevents unauthorized email takeover
- **Rate limiting**: Backend enforces rate limits on `change-request` and `resend-verification` endpoints
- **Token-based confirmation**: Email change requires clicking a verification link sent to the new address
- **Pending state visibility**: `GET /email/status` returns `emailChangePending` and `pendingNewEmail` so the UI can show pending state and allow cancellation

### Account & Security Feature

Two halves of one surface: the profile card edits the account, and the security page reports where the
account is signed in and how to take its data elsewhere.

#### API Endpoints

| Method   | Endpoint                                  | Auth       | Purpose                                                  |
| -------- | ----------------------------------------- | ---------- | -------------------------------------------------------- |
| `PATCH`  | `/api/v1/users/me`                        | Bearer JWT | Change the display name; answers with the stored profile |
| `GET`    | `/api/v1/users/me/sessions?limit=`        | Bearer JWT | Active sign-ins, most recently used first (a bare array) |
| `DELETE` | `/api/v1/users/me/sessions/{id}`          | Bearer JWT | Revoke one sign-in; `204`, no body                       |
| `POST`   | `/api/v1/users/me/sessions/revoke`        | Bearer JWT | End several at once; `200` with `{revoked, skipped}`     |
| `GET`    | `/api/v1/users/me/export?timezoneOffset=` | Bearer JWT | The account's data as one JSON attachment                |

The session list contains **active** sign-ins only — a revoked or expired one is not reported — and
the server sorts it and decides which row is the caller's own. The client renders both as they
arrive: re-sorting would replace the server's notion of "most recent", and deriving `current` here
would mean sending a credential the server does not need.

#### Frontend Component Structure

```text
features/settings/
├── components/
│   ├── AccountSection.vue          # Email, display name (with its rename dialog), accepted terms version
│   ├── DisplayNameDialog.vue       # PATCH /users/me; the response replaces the store's profile
│   ├── TwoFactorCard.vue           # Second factor: state, setup / re-setup / disable / regenerate entries
│   ├── TwoFactorSetupDialog.vue    # Password → QR + key → confirm code → recovery codes
│   ├── TwoFactorConfirmDialog.vue  # Disable / regenerate, one field for a code or a recovery code
│   ├── RecoveryCodesPanel.vue      # The one-time batch: copy, download, "I stored these codes"
│   ├── LoginSessionsCard.vue       # Sign-ins, folded by client; per-sign-in revoke
│   └── DataExportCard.vue          # Saves the export blob as it arrived
├── composables/
│   ├── useTwoFactor.ts             # Status query + setup / confirm / disable / regenerate
│   └── useLoginSessions.ts         # TanStack Query for the list + the revoke mutation
└── views/
    └── SecurityView.vue            # Composes the cards and the one freshness notice, strongest control first
```

#### Passkey endpoints

| Method   | Path                               | Notes                                                                                                                                                           |
| -------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/api/v1/auth/passkey/options`     | Anonymous; returns assertion options with no `allowCredentials` (discoverable)                                                                                  |
| `POST`   | `/api/v1/auth/passkey/assert`      | Anonymous; returns the ordinary sign-in response, no second step                                                                                                |
| `POST`   | `/api/v1/users/me/passkey/options` | Session + recent authentication; creation options with the account's existing ids excluded                                                                      |
| `POST`   | `/api/v1/users/me/passkey`         | Session + recent authentication; `201` with the stored credential                                                                                               |
| `GET`    | `/api/v1/users/me/passkey`         | Session; metadata only, never credential material                                                                                                               |
| `PATCH`  | `/api/v1/users/me/passkey/{id}`    | Session; renames one entry                                                                                                                                      |
| `DELETE` | `/api/v1/users/me/passkey/{id}`    | Session + recent authentication; `204`                                                                                                                          |
| `POST`   | `/api/v1/auth/2fa/passkey/options` | Anonymous + `challengeToken`; the server names the account's credentials, and the first ceremony ignores that list so the authenticator can offer what it holds |
| `POST`   | `/api/v1/auth/2fa/passkey/assert`  | Anonymous + `challengeToken`; answers the step, returns the same sign-in response                                                                               |

The anonymous sign-in challenge is rate limited per address, so a page load spends one only for a
reader who set up or used a passkey in this browser before — the flag
`src/lib/utils/passkey-preference.ts` keeps, cleared when the last credential is removed. Everyone
else asks for one when they act: the button, or the first focus of the username field. The flag is
scoped to the browser, not the account: the login page has no account to ask about before an address
is typed, and looking one up by email would tell an unauthenticated visitor that an address holds a
passkey. The second-step pair differs from the sign-in pair in one way that matters: the
challenge already belongs to one account, so the server names that account's credentials and a foreign
one must not answer it. The client does not filter that list: it asks the authenticator first, without
naming anything, and only falls back to the server's list when nothing answered — a stale entry in the
list would otherwise make the browser wait for a credential that can never arrive, which reads as a
button that does nothing. `src/lib/utils/webauthn.ts` converts between the browser's buffers and the
base64url strings on the wire; `usePasskeySignIn` runs the sign-in assertion, `useSecondFactorPasskey`
the second-step one, and `usePasskeys` the registration, rename and removal. `PasskeyCard.vue` and
`PasskeyNameDialog.vue` are the card and its label dialog inside `SecurityView.vue`.

#### Two-factor endpoints

| Method | Path                                             | Notes                                                                                                           |
| ------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/users/me/2fa`                           | `enabled`, `confirmedAt`, `recoveryCodesRemaining`, `hasPassword`, `recentAuthentication`                       |
| `POST` | `/api/v1/users/me/2fa/totp/start`                | Body carries `currentPassword` (base64) for password accounts; answers with the secret and its `otpauth://` URI |
| `POST` | `/api/v1/users/me/2fa/totp/confirm`              | Six-digit code; answers with the ten recovery codes, once                                                       |
| `POST` | `/api/v1/users/me/2fa/disable`                   | `{ code }` or `{ recoveryCode }`; answers **204 with no body**                                                  |
| `POST` | `/api/v1/users/me/2fa/recovery-codes/regenerate` | Same credential shape; answers with a fresh batch                                                               |

The recovery codes are hashed on the server and returned exactly once, so the client shows them in
a panel that refuses every dismissal route until the reader confirms they stored them.

````

#### Two sign-out paths

`logout()` in the auth store revokes **every** session (`POST /auth/logout-all`). Revoking the
session the reader is using — from the security page — calls `DELETE` for that one id and then runs
the same local teardown. Both paths end in `signOutLocally()`: tokens, profile and cached server
data cleared, one confirmation toast, redirect to sign-in.

#### Folding repeated sign-ins

One server row is one login, so an account that signs in repeatedly — or clears its cookies without
signing out — accumulates rows that all read the same client name. The card therefore renders the
current sign-in on its own row and folds the rest into one row per client with a count; the
individual sign-ins appear when that client is expanded, and each is revocable there.

A whole client ends in one call (`POST …/sessions/revoke`, at most 100 distinct ids per call, ten
calls an hour). The call is partial-success by design: ids that are unknown, already revoked or
someone else's come back in `skipped` instead of failing the batch, which is what makes a retry
after a timeout converge. `skipped` carries no reasons — turning "not revoked" into "exists but is
not yours" is the leak the server avoids, so the client reports only the count.

A refusal carries `Retry-After`: the limiter is a fixed window and the header is the counter's
remaining lifetime, so the batch action disables itself for exactly that long. An hour is only the
fallback when no hint arrives, and the deadline is remembered for the tab so a reload does not
re-offer an action the server will refuse.

#### Export

The document is written to disk byte for byte and never parsed: re-serialising it would reorder keys
and drop whatever this client does not model, while the editor plugins import the file back field
for field. The file name comes from `Content-Disposition`; the client invents one only when the header
named no file. A blob download cannot read an error code, so an expired token on this request takes
the sign-out path instead of a silent refresh.

### API Error Utility

- **Location**: `src/lib/utils/api-error.ts`
- **Functions**:
  - `getErrorMessage(error)` — Extracts user-friendly message from API errors
  - `isApiError(error)` — Type guard for structured API error responses
  - `mapApiErrorCode(code)` — Maps server error codes to localized messages
- **Usage**: Centralized error handling across auth views (LoginView, RegisterView)
- **Benefits**:
  - Consistent error message formatting
  - Type-safe error handling
  - Single source for error code mapping

### ofetch Error Object Structure

ofetch throws a structured error object on non-2xx responses:

```typescript
interface ApiError {
  statusCode: number // HTTP status code (401, 409, 429...)
  statusMessage?: string // HTTP status text ("Unauthorized", "Conflict"...)
  message?: string // ofetch-generated error description
  data?: unknown // Server JSON response body
}
````

**Backend ctt-server response body**:

```json
{
  "code": "AUTH_001",
  "message": "Invalid email or password",
  "httpStatus": 401,
  "traceId": "...",
  "timestamp": "..."
}
```

**Correct error code extraction**:

```typescript
// ✅ Correct: Extract code from error.data
const errorCode = (error.data as { code?: string })?.code

// ❌ Wrong: error.error does not exist (it's statusMessage)
const errorCode = error.error
```

**Toast policy**:

- Known error codes → use `mapApiErrorCode()` for user-friendly messages
- Unknown API errors → fixed "Please try again later" (never leak technical details)
- Never display HTTP methods, paths, or status codes in toasts

## Interface Language (i18n)

Vue I18n v11 (`11.4.14`) with two catalogues: `en` bundled as the source language and fallback,
`zh-CN` as its own chunk loaded the first time it is selected.

- **Resolution**: stored preference (`ctt.locale`) > browser language > English; region variants
  (`zh-TW`, `zh-Hans`) collapse onto the one Chinese catalogue. `setLocale` is the only writer —
  instance, formatters, `<html lang>` and storage update together, and a `storage` listener follows
  other tabs.
- **First paint**: `main.ts` awaits `initI18n()` before mounting, so the first frame is already in
  the resolved language (no flash of the wrong one).
- **Formatters**: `formatWeekdayShort` / `formatMonthShort` / `formatDateTime` in `lib/utils` read
  the active locale; chart axis labels and tooltips use them too. Direct
  `toLocale*String('en-US')` is forbidden.
- **Module-level copy**: Zod schemas and constant tables run outside setup — they use
  `i18n.global.t` (declared above the schema).
- **Guard**: `pnpm check:i18n` (`scripts/check-i18n.mjs`) rejects Chinese literals in app source,
  catalogue key drift and hard-coded `en-US` formatting.
- **Escaping**: `@` and `|` are link/plural syntax in messages — an unescaped one fails the whole
  catalogue at load (`Invalid linked format`); write `{'@'}`.

## Navigation Guards

```typescript
// src/router/guard.ts
export function setupRouterGuards(router: Router) {
  router.beforeEach((to, _from, next) => {
    // titleKey is optional: routes without one fall back to the English title.
    const title = to.meta.titleKey ? i18n.global.t(to.meta.titleKey) : to.meta.title
    if (title) {
      document.title = `${title} - Code Time Tracker`
    }

    NProgress.start()

    if (to.meta.requiresAuth && !isAuthenticated()) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }

    next()
  })

  router.afterEach(() => {
    NProgress.done()
  })
}
```

### Guard Responsibilities

- **Title update**: Set `document.title` from route meta
- **Progress bar**: NProgress start/stop for visual feedback
- **Auth check**: Redirect unauthenticated users to Login
- **Redirect preservation**: Store target path in query param for post-login redirect

## Exception Handling Architecture

### Error Boundary Hierarchy

| Level       | Location        | Scope                    | Purpose                                    |
| ----------- | --------------- | ------------------------ | ------------------------------------------ |
| **Root**    | `App.vue`       | Entire application       | Catch-all for uncaught rendering errors    |
| **Layout**  | `AppLayout.vue` | Main content area (slot) | Isolate page failures, keep nav functional |
| **Feature** | Feature views   | Individual components    | Optional, for critical feature isolation   |

### ErrorBoundary Component

```vue
<!-- src/components/app/ErrorBoundary.vue -->
<script setup lang="ts">
interface Props {
  /** Whether to stop error propagation to parent error boundaries */
  stopPropagation?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  stopPropagation: true,
})

const hasError = shallowRef(false)
const errorInfo = ref<Error | null>(null)

onErrorCaptured((error, instance, info) => {
  hasError.value = true
  errorInfo.value = error
  console.error('[ErrorBoundary Captured]', error, { instance, info })
  return !props.stopPropagation // false = stop propagation
})

function handleReset() {
  hasError.value = false
  errorInfo.value = null
}
</script>

<template>
  <div v-if="hasError" class="error-boundary">
    <h3>Component Render Error</h3>
    <p>Please refresh the page or contact administrator</p>
    <details v-if="isDev && errorInfo">
      <!-- Error details in development mode -->
    </details>
    <Button @click="handleReset">Try Again</Button>
  </div>
  <slot v-else />
</template>
```

### Error Flow Diagram

```text
┌─────────────────────────────────────────────────────────────────┐
│                         App.vue                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ ErrorBoundary (Root)                                       │  │
│  │  ┌─────────────────────────────────────────────────────┐  │  │
│  │  │ RouterView                                           │  │  │
│  │  │  ┌───────────────────────────────────────────────┐  │  │  │
│  │  │  │ AppLayout.vue                                  │  │  │  │
│  │  │  │  ┌─────────────────────────────────────────┐  │  │  │  │
│  │  │  │  │ Sidebar + Header (unprotected)          │  │  │  │  │
│  │  │  │  └─────────────────────────────────────────┘  │  │  │  │
│  │  │  │  ┌─────────────────────────────────────────┐  │  │  │  │
│  │  │  │  │ ErrorBoundary (Layout)                  │  │  │  │  │
│  │  │  │  │  ┌───────────────────────────────────┐  │  │  │  │  │
│  │  │  │  │  │ Main Content (slot)               │  │  │  │  │  │
│  │  │  │  │  │  ┌─────────────────────────────┐  │  │  │  │  │  │
│  │  │  │  │  │  │ Feature View Component     │  │  │  │  │  │  │
│  │  │  │  │  │  │  ❌ Error thrown here       │  │  │  │  │  │  │
│  │  │  │  │  │  └─────────────────────────────┘  │  │  │  │  │  │
│  │  │  │  │  └───────────────────────────────────┘  │  │  │  │  │
│  │  │  │  └─────────────────────────────────────────┘  │  │  │  │
│  │  │  └───────────────────────────────────────────────┘  │  │  │
│  │  └─────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────┘  │
│  Toaster (Sonner)                                               │
└─────────────────────────────────────────────────────────────────┘

Error propagation: Feature → Layout Boundary → Root Boundary → Global Handler
```

### Router Chunk Load Errors

```typescript
// src/router/index.ts
router.onError((error, to) => {
  const isChunkLoadFailed =
    error.message.includes('Failed to fetch dynamically imported module') ||
    error.message.includes('Importing a module script failed')

  if (isChunkLoadFailed && !to.query.retried) {
    console.warn('[Router] New version detected, reloading page...', error)
    const targetPath = to.fullPath
    const separator = targetPath.includes('?') ? '&' : '?'
    globalThis.location.href = `${targetPath}${separator}retried=1`
  } else if (isChunkLoadFailed) {
    console.error('[Router] Chunk load failed after retry, manual refresh required:', error)
  }
})
```

Handles deployment-induced failures when old chunks are deleted after new deployment.

### 404View

```vue
<!-- src/views/Exception/404View.vue -->
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { RouteNames } from '@/router/route-names'

const router = useRouter()

function handleGoHome() {
  router.push({ name: RouteNames.HOME })
}

function handleGoBack() {
  router.back()
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center">
    <h1 class="text-8xl font-bold text-primary/20">404</h1>
    <h2 class="mt-4 text-3xl font-bold">Page Not Found</h2>
    <p class="mt-4 max-w-md text-muted-foreground">The page you are looking for does not exist or has been removed.</p>
    <div class="mt-8 flex gap-4">
      <Button variant="default" @click="handleGoHome">Go Home</Button>
      <Button variant="outline" @click="handleGoBack">Go Back</Button>
    </div>
  </div>
</template>
```

Route configuration:

```typescript
// src/router/index.ts
{
  path: '/:pathMatch(.*)*',
  name: RouteNames.NOT_FOUND,
  component: () => import('@/views/Exception/404View.vue'),
  meta: { title: 'Not Found', hideInMenu: true },
}
```

### Global Error Handlers

```typescript
// src/main.ts
function handleVueError(err: unknown, instance: unknown, info: string): void {
  console.error('[Vue Global Error]', { error: err, component: instance, info })
  reportError(err, { route: String(router.currentRoute.value.name ?? '/'), source: 'vue' })
}

function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  console.error('[Unhandled Promise Rejection]', event.reason)
  reportError(event.reason, { route: String(router.currentRoute.value.name ?? '/'), source: 'unhandledrejection' })
  event.preventDefault()
}

app.config.errorHandler = handleVueError
window.addEventListener('unhandledrejection', handleUnhandledRejection)
```

### Toast Notifications (Sonner)

```vue
<!-- src/App.vue -->
<template>
  <ErrorBoundary>
    <RouterView />
  </ErrorBoundary>
  <Toaster position="top-right" :expand="true" rich-colors />
</template>
```

Usage in components:

```typescript
import { toast } from 'vue-sonner'

// Success notification
toast.success('API key created successfully')

// Error notification
toast.error('Failed to save settings')

// Promise-based (shows loading → success/error)
toast.promise(saveSettings(), {
  loading: 'Saving...',
  success: 'Settings saved',
  error: 'Failed to save',
})
```

### Best Practices

1. **Wrap critical sections**: Use ErrorBoundary around components that may fail (data fetching, complex rendering)
2. **Keep navigation functional**: Layout-level boundary ensures sidebar/header remain usable during page errors
3. **Provide retry options**: `handleReset()` allows users to attempt recovery without full page refresh
4. **Log with prefixes**: Use `[ErrorBoundary Captured]`, `[Router]`, `[Vue Global Error]` for easy log filtering
5. **Dev mode details**: Show error stack in development, hide in production for security
6. **Chunk error recovery**: Auto-reload on deployment-induced chunk failures with single retry
7. **Type-safe navigation**: Use `RouteNames` constants for 404 navigation actions
8. **Error reporting**: Global handlers route through `reportError` (`@/lib/observability`), which forwards to Sentry once a deployment configures `VITE_SENTRY_DSN` on a non-local origin (Sentry is initialized after mount; local development and previews send nothing)

## AuthLayout: the pointer-light stacking model

The login shell's showcase column stacks three glass panels in a flex column. Each panel carries an
inline `transform` driven by `useCardTilt`, which makes it a **stacking context** — so a panel's own
`::after` can never be occluded by a neighbouring panel (`A < B` and `B < A` cannot both hold).

The underglow therefore lives in a **single scene-level layer** (`.auth-underglow`, `z-index: 0` below
every card):

```
.auth-3d-scene            isolation: isolate
├── .auth-underglow       z-index: 0   one emitter, anchored to the hovered card's box
├── .auth-dashboard       z-index: 1   opaque card = occluder
└── .auth-cards-container z-index: 2   opaque cards = occluders
```

Consequences that fall out of the structure rather than from per-card tuning: light appears in the gaps,
a blocked ray reappears in the next gap, no face is ever washed, and all three panels behave identically.
Two budgets keep it honest — the emitter box must outlive the light (`margin ≥ radius + 2σ`, currently
136px against a 110px gradient with a 24px blur, since a background can never paint outside its box), and
the visible geometry must not follow the pointer (only the bright core does; the box changes only when
the pointer changes cards).

The pointer physics share one clock: `useCardTilt` normalises to an **isotropic** reference radius
(`hypot(w, h) / 2.4`) so equal pointer travel yields equal angular increments on any aspect ratio, then
clamps to the unit disk so a corner cannot ask for a composite tilt larger than an edge.
