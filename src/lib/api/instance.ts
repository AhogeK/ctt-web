import { ofetch, type FetchOptions } from 'ofetch'
import { STORAGE_KEYS, useAuthStore } from '@/stores/auth'
import { injectCsrfHeader } from '@/lib/utils/csrf'
import { toast } from 'vue-sonner'
import { i18n } from '@/i18n'
import router from '@/router'
import { RouteNames } from '@/router/route-names'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

/**
 * Extended fetch options with internal retry flag.
 * Used to prevent infinite refresh loops in the interceptor.
 */
export interface ApiFetchOptions extends FetchOptions {
  __authRetry?: boolean
  /** Token generation this request was issued under; a stale one must not ask for consent again. */
  __termsEpoch?: number
  /** Marks the single retry a stale-epoch terms rejection is allowed to make. */
  __termsRetry?: boolean
}

/** Event dispatched on 401 responses that cannot be recovered. Auth guards listen for this to trigger logout. */
export const UNAUTHORIZED_EVENT = 'api:unauthorized'

/** Event dispatched when terms of service need re-acceptance. App.vue listens to show TermsDialog. */
export const TERMS_EXPIRED_EVENT = 'api:terms-expired'

const CSRF_ERROR_CODES = new Set(['CSRF_001'])

/**
 * Generation counter for the access token this tab holds.
 *
 * A 403 that says the terms expired is only meaningful for the token it was issued under. Two
 * requests can fail for that reason in one round (the profile fetch right after an OAuth callback
 * and the page's own queries), and one of them can land *after* the reader accepted — carrying a
 * token whose consent is already recorded. Both are the same epoch and must produce one dialog;
 * a later one belongs to an older epoch and must produce none.
 */
let termsEpoch = 0

/** The epoch a dialog was already opened for; `null` means no dialog is owed. */
let termsDialogEpoch: number | null = null

/**
 * Opens the terms dialog unless it is already owed for this token generation.
 *
 * Every dispatcher goes through here — the sign-in paths that read `termsExpired` from a response
 * and the interceptor that reads it from a 403 — so one generation cannot open two dialogs.
 */
export function requestTermsAcceptance(): void {
  if (termsDialogEpoch === termsEpoch) return
  termsDialogEpoch = termsEpoch
  globalThis.dispatchEvent(new CustomEvent(TERMS_EXPIRED_EVENT))
}

/**
 * Starts a new token generation, called whenever the tab installs or drops a session.
 *
 * Accepting the terms produces a token that carries the consent, so any rejection still in flight
 * for the old one is stale: it is retried with the current token instead of asking again.
 */
export function advanceTermsEpoch(): void {
  termsEpoch += 1
  termsDialogEpoch = null
}

/**
 * Whether a consent dialog is owed for the current token generation.
 *
 * The root component mounts after `initializeAuth()` has already refreshed the token, so a
 * requirement raised during that refresh has no listener to reach. Reading the gate on mount
 * recovers it without a timer, and without letting the same requirement open two dialogs.
 */
export function isTermsAcceptancePending(): boolean {
  return termsDialogEpoch === termsEpoch
}

let isTerminalAuthHandling = false

/**
 * Auth error codes that cannot be recovered via token refresh and require user intervention.
 *
 * Unlike retryable codes (AUTH_002: Token expired, AUTH_003: Token invalid) which trigger
 * automatic token refresh, these terminal errors require explicit user action:
 * - AUTH_003/AUTH_007/AUTH_008/AUTH_009: Session invalidated → re-login required
 * - AUTH_006: Email not verified → verification flow required
 * - AUTH_004/AUTH_005: Account locked/suspended → support contact required
 *
 * `messageKey` is separate from `api.errors.*`: the same code means different things per
 * endpoint (AUTH_003 is a dead reset link there, a dead session here), so reusing the
 * generic table would tell the user the wrong story.
 *
 * @see ctt-server ErrorCode enum for server-side definitions
 */
const TERMINAL_AUTH_CODES: Record<string, { route: string; messageKey: string }> = {
  AUTH_003: { route: RouteNames.LOGIN, messageKey: 'app.sessionExpired' },
  AUTH_007: { route: RouteNames.LOGIN, messageKey: 'app.sessionExpired' },
  AUTH_008: { route: RouteNames.LOGIN, messageKey: 'app.sessionRevoked' },
  AUTH_006: { route: RouteNames.VERIFY_EMAIL, messageKey: 'app.verifyEmailToContinue' },
  AUTH_004: { route: RouteNames.LOGIN, messageKey: 'app.accountLocked' },
  AUTH_005: { route: RouteNames.LOGIN, messageKey: 'app.accountSuspended' },
  AUTH_009: { route: RouteNames.LOGIN, messageKey: 'app.sessionSuspicious' },
}

/**
 * Represents a queued request blocked by TERMS_EXPIRED (403 with TERMS_EXPIRED code).
 *
 * When the server rejects a request due to outdated terms acceptance, the request is
 * suspended in this queue rather than failing immediately. After the user accepts the
 * new terms via TermsDialog, all queued requests are replayed automatically via
 * resolveTermsQueue(). If the user declines, all requests are rejected via rejectTermsQueue().
 *
 * This ensures seamless UX - users don't lose in-flight requests during the terms update flow.
 */
interface PendingTermsRequest {
  resolve: (value: unknown) => void
  reject: (reason: Error) => void
  request: RequestInfo
  options: ApiFetchOptions
}

const pendingTermsQueue: PendingTermsRequest[] = []

function processTermsQueue(error: Error | null): void {
  for (const p of pendingTermsQueue) {
    if (error) {
      p.reject(error)
    } else {
      // Replay the request
      p.resolve(apiFetch(p.request, p.options))
    }
  }
  pendingTermsQueue.length = 0
}

function getErrorCode(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null

  // GlobalExceptionHandler returns flat ErrorResponse with code at top level
  if ('code' in data) {
    const code = (data as Record<string, unknown>).code
    if (typeof code === 'string') return code
  }

  // JwtAuthenticationFilter returns wrapped RestApiResponse with code in data.data
  if ('data' in data) {
    const nested = (data as Record<string, unknown>).data
    if (nested && typeof nested === 'object' && 'code' in nested) {
      const code = (nested as Record<string, unknown>).code
      if (typeof code === 'string') return code
    }
  }

  return null
}

function handleTerminalAuthError(errorCode: string): void {
  if (isTerminalAuthHandling) return

  const config = TERMINAL_AUTH_CODES[errorCode]
  if (!config) return

  isTerminalAuthHandling = true

  useAuthStore().clearAuth()
  toast.error(i18n.global.t(config.messageKey))

  const currentPath = router.currentRoute.value.fullPath
  const redirectPath =
    config.route === RouteNames.LOGIN
      ? `/auth/login?redirect=${encodeURIComponent(currentPath)}`
      : { name: config.route }

  void router.push(redirectPath as Parameters<typeof router.push>[0]).finally(() => {
    isTerminalAuthHandling = false
  })
}

/**
 * 401 codes that reject this one request rather than the session behind it.
 *
 * @see handle401Error for why each of them must reach its caller untouched
 */
const RESOURCE_LEVEL_401_CODES = new Set(['AUTH_010', 'USER_014', 'AUTH_026', 'AUTH_027'])

async function handle401Error(
  errorCode: string | null,
  request: RequestInfo,
  options: ApiFetchOptions,
): Promise<Response | undefined> {
  const isRetryable = errorCode === 'AUTH_002' || errorCode === 'AUTH_003'
  const hasRetryFlag = options?.__authRetry

  if (isRetryable && !hasRetryFlag) {
    return await attemptTokenRefresh(request, options)
  }

  if (errorCode && TERMINAL_AUTH_CODES[errorCode]) {
    handleTerminalAuthError(errorCode)
    return undefined
  }

  // Resource-level 401s: the request's own credentials were rejected while the
  // session — if there is one — remains valid. AUTH_010 is API key BOLA
  // protection, USER_014 is a wrong current password during a password change,
  // and AUTH_026/027 belong to the second login step (dead challenge / wrong
  // code). None may clear the access token or dispatch UNAUTHORIZED_EVENT:
  // doing so would eject the reader mid-flow, and for the login step it would
  // also bounce them off the page that is meant to show the error. Return
  // undefined so ofetch throws the original error to the caller instead.
  if (RESOURCE_LEVEL_401_CODES.has(errorCode ?? '')) {
    return undefined
  }

  localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN)
  globalThis.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
  return undefined
}

async function attemptTokenRefresh(request: RequestInfo, options: ApiFetchOptions): Promise<Response | undefined> {
  try {
    await useAuthStore().refreshAccessToken()
    // __authRetry is an internal flag to prevent infinite refresh loops
    return apiFetch(request, { ...options, __authRetry: true } as Record<string, unknown>) as unknown as
      | Response
      | undefined
  } catch (refreshError) {
    const refreshErrData = (refreshError as { data?: unknown }).data
    const refreshErrCode = refreshErrData ? getErrorCode(refreshErrData) : null

    if (refreshErrCode === 'AUTH_003') {
      handleTerminalAuthError('AUTH_003')
      throw refreshError
    }

    if (refreshErrCode && TERMINAL_AUTH_CODES[refreshErrCode]) {
      handleTerminalAuthError(refreshErrCode)
      return undefined
    }

    if (!refreshErrCode) {
      throw refreshError
    }

    return undefined
  }
}

/**
 * Pre-configured HTTP client with automatic Bearer token injection,
 * token refresh on 401 (AUTH_002/AUTH_003), and terminal auth error routing.
 *
 * - Reads access token from localStorage on every request
 * - On 401 with AUTH_002/AUTH_003: attempts token refresh, then retries
 * - On terminal auth errors (AUTH_004–009): clears auth, shows toast, redirects
 * - On 403 with CSRF code: shows toast and reloads page to obtain fresh CSRF token
 * - Falls back to dispatching UNAUTHORIZED_EVENT for unknown 401 codes
 */
export const apiFetch = ofetch.create({
  baseURL: BASE_URL,
  timeout: 30000,
  credentials: 'include',

  async onRequest({ options }) {
    // Stamped on the request itself: the rejection handler compares it with the generation the
    // tab holds now, which is the only way to tell a real consent requirement from a stale reply.
    ;(options as ApiFetchOptions).__termsEpoch = termsEpoch
    const headers = new Headers(options.headers)

    const accessToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)
    if (accessToken) {
      headers.set('Authorization', `Bearer ${accessToken}`)
    }

    const method = (options.method ?? 'GET').toString()
    injectCsrfHeader(headers, method)

    options.headers = headers
  },

  // ofetch's FetchHook type doesn't capture the retry pattern (returning ofetch from onResponseError)
  // @ts-expect-error - return type mismatch when retrying request
  onResponseError: async (ctx: {
    response: { status: number; _data?: unknown }
    request: RequestInfo
    options: ApiFetchOptions
  }) => {
    const { response, request, options } = ctx
    const errorCode = getErrorCode(response._data)

    if (response.status === 401) {
      return handle401Error(errorCode, request, options)
    }

    if (response.status === 403) {
      if (errorCode === 'AUTH_019' || errorCode === 'USER_008') {
        // A rejection for a token this tab has already replaced says nothing about the current
        // session: retry it with the token in hand rather than ask the reader to consent twice.
        // An unstamped call is one that never went through the request hook, so it cannot be
        // stale — treat it as current rather than retrying a request it did not make.
        const issuedEpoch = ctx.options.__termsEpoch
        const isStale = issuedEpoch !== undefined && issuedEpoch !== termsEpoch
        if (isStale && !ctx.options.__termsRetry) {
          return apiFetch(request, { ...options, __termsRetry: true } as unknown as ApiFetchOptions)
        }

        // Queue this request for replay after terms acceptance
        const pending = new Promise((resolve, reject) => {
          pendingTermsQueue.push({ resolve, reject, request, options })
        })

        requestTermsAcceptance()

        return pending
      }

      if (errorCode && CSRF_ERROR_CODES.has(errorCode)) {
        toast.error(i18n.global.t('app.sessionRefreshing'))
        window.location.reload()
        return
      }

      if (errorCode && TERMINAL_AUTH_CODES[errorCode]) {
        handleTerminalAuthError(errorCode)
        return
      }
      if (import.meta.env.DEV) console.warn('Permission denied:', response._data)
      return
    }

    if (response.status === 404) {
      if (import.meta.env.DEV) console.warn('Resource not found:', response._data)
      return
    }

    if (response.status >= 500) {
      if (import.meta.env.DEV) console.error('Server error:', response._data)
    }
  },
})

/**
 * Resolves all pending TERMS_EXPIRED requests by replaying them.
 * Called by TermsDialog after successful terms acceptance.
 */
export function resolveTermsQueue(): void {
  processTermsQueue(null)
}

/**
 * Rejects all pending TERMS_EXPIRED requests.
 * Called by TermsDialog when user rejects or closes the dialog.
 */
export function rejectTermsQueue(): void {
  const error = new Error('Terms acceptance required')
  processTermsQueue(error)
}
