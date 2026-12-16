import { apiFetch } from './instance'
import { RestApiResponseSchema, EmptyResponseDataSchema, type EmptyResponse } from '@/lib/schemas/api.schema'
import {
  LoginRequestSchema,
  LoginResponseSchema,
  RegisterRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
  GitHubAuthorizeResponseSchema,
  type LoginRequest,
  type LoginResponse,
  type RegisterRequest,
  type ForgotPasswordRequest,
  type ResetPasswordRequest,
  type GitHubAuthorizeResponse,
} from '@/lib/schemas/auth.schema'
import {
  LoginChallengeSchema,
  LoginTwoFactorRequestSchema,
  type LoginChallenge,
  type LoginTwoFactorRequest,
} from '@/lib/schemas/two-factor.schema'
import { encodeBase64 } from '@/lib/utils'

/**
 * Outcome of a password login.
 *
 * The server answers `200` with the tokens, or `202` with a challenge when the account has TOTP
 * enabled. Both are successes, so the result is a union rather than a response with empty tokens:
 * the caller has to say which branch it is in, and the compiler will not let it forget.
 */
export type LoginResult =
  | { status: 'authenticated'; response: LoginResponse }
  | { status: 'two-factor'; challenge: LoginChallenge }

/**
 * Authenticates user with email, password, and device ID.
 *
 * Endpoint: POST /api/v1/auth/login
 *
 * @param credentials - Login credentials containing email, password, and deviceId
 * @returns the tokens, or the second-step challenge when the account has TOTP enabled
 * @throws Zod validation error if response doesn't match expected schema
 */
export async function login(credentials: LoginRequest): Promise<LoginResult> {
  // Validate request payload before sending
  const validatedRequest = LoginRequestSchema.parse(credentials)
  const encodedRequest = { ...validatedRequest, password: encodeBase64(validatedRequest.password) }

  const response = await apiFetch<unknown>('/api/v1/auth/login', {
    method: 'POST',
    body: encodedRequest,
  })

  const wrapped = RestApiResponseSchema.parse(response)
  // The challenge is tested first because it is the narrower shape: a token response has no
  // `twoFactorRequired`, so the two never overlap.
  const challenge = LoginChallengeSchema.safeParse(wrapped.data)
  if (challenge.success) {
    return { status: 'two-factor', challenge: challenge.data }
  }
  return { status: 'authenticated', response: LoginResponseSchema.parse(wrapped.data) }
}

/**
 * Redeems the second-step challenge for a session.
 *
 * Endpoint: POST /api/v1/auth/login/2fa
 *
 * @param payload - the challenge token from the first step, and the code the reader entered
 *   (a TOTP code, or an unused recovery code)
 * @returns the same login response a one-step sign-in returns
 * @throws 401 with AUTH_026 when the challenge expired or was already redeemed — no code can fix
 *   that, so the caller has to start over from the password form
 * @throws 401 with AUTH_027 when the code itself is wrong, replayed, or already spent
 * @throws 429 with RATE_LIMIT_001 after five failures; the challenge is ended by then
 */
export async function loginWithTwoFactorCode(payload: LoginTwoFactorRequest): Promise<LoginResponse> {
  const body = LoginTwoFactorRequestSchema.parse(payload)
  const response = await apiFetch<unknown>('/api/v1/auth/login/2fa', {
    method: 'POST',
    body,
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return LoginResponseSchema.parse(wrapped.data)
}

/**
 * Logs out user from all devices by invalidating all refresh tokens.
 *
 * Endpoint: POST /api/v1/auth/logout-all
 * Rate limited: 5 requests per minute per user (enforced by backend).
 * On rate limit exceeded, backend returns 429 with retryAfter header.
 *
 * No request body required — user ID is extracted from JWT by backend.
 * Authentication: relies on interceptor to inject Bearer token.
 *
 * @throws Error if logout-all request fails (including 429 rate limit)
 */
export async function logoutAll(): Promise<void> {
  await apiFetch('/api/v1/auth/logout-all', {
    method: 'POST',
  })
}

/**
 * Exchanges the browser's refresh cookie for a new access token.
 *
 * Endpoint: POST /api/v1/auth/refresh
 *
 * The token itself never reaches this code: the server reads it from the httpOnly
 * `ctt_refresh_token` cookie, which `credentials: 'include'` sends. Nothing in the body — a client
 * that keeps its own copy turns one httpOnly credential into a script-readable one.
 *
 * @returns Parsed response with the new access token and token lifetime
 * @throws `COMMON_003` when no cookie is present, `AUTH_003`/`AUTH_007` when it is dead,
 * `AUTH_009` when it was replayed, `RATE_LIMIT_001` past 120 calls per hour per address
 */
export async function refresh(): Promise<LoginResponse> {
  // __authRetry prevents infinite refresh loops in the interceptor
  const response = await apiFetch<unknown>('/api/v1/auth/refresh', {
    method: 'POST',
    __authRetry: true,
  } as Record<string, unknown>)

  const wrapped = RestApiResponseSchema.parse(response)
  return LoginResponseSchema.parse(wrapped.data)
}

/**
 * Registers a new user account.
 *
 * Endpoint: POST /api/v1/auth/register
 *
 * The request payload is validated against RegisterRequestSchema before sending,
 * which strips any extraneous fields (e.g., confirmPassword) and ensures only
 * API-contract fields are transmitted.
 *
 * @param data - Registration payload containing email, displayName, and password
 * @returns Parsed API response with success status and message
 * @throws Zod validation error if request or response doesn't match expected schema
 */
export async function register(data: RegisterRequest): Promise<EmptyResponse> {
  const cleanPayload = RegisterRequestSchema.parse(data)
  const encodedPayload = { ...cleanPayload, password: encodeBase64(cleanPayload.password) }

  const response = await apiFetch<unknown>('/api/v1/auth/register', {
    method: 'POST',
    body: encodedPayload,
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return EmptyResponseDataSchema.parse(wrapped.data)
}

/**
 * Verifies user email address with the provided token.
 *
 * Endpoint: GET /api/v1/auth/verify-email?token=xxx
 *
 * Note: Backend uses GET with query parameter (not POST). The token is extracted
 * from the email verification link and passed as a query parameter.
 *
 * @param token - Email verification token from the verification email link
 * @returns Parsed API response with success status and message
 * @throws Zod validation error if response doesn't match expected schema
 */
export async function verifyEmail(token: string): Promise<EmptyResponse> {
  const response = await apiFetch<unknown>('/api/v1/auth/verify-email', {
    method: 'GET',
    query: { token },
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return EmptyResponseDataSchema.parse(wrapped.data)
}

/**
 * Resends the email verification message to the specified address.
 *
 * Endpoint: POST /api/v1/auth/resend-verification
 * Rate limited: 3 requests per minute per email (enforced by backend).
 *
 * @param email - The email address to resend verification to
 * @param captchaToken - hCaptcha token when hCaptcha is configured, omitted otherwise
 * @returns Parsed API response with success status and message
 * @throws Zod validation error if request or response doesn't match expected schema
 */
export async function resendVerification(email: string, captchaToken?: string): Promise<EmptyResponse> {
  const response = await apiFetch<unknown>('/api/v1/auth/resend-verification', {
    method: 'POST',
    body: captchaToken ? { email, captchaToken } : { email },
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return EmptyResponseDataSchema.parse(wrapped.data)
}

/**
 * Requests a password reset email for the given address.
 *
 * Endpoint: POST /api/v1/auth/forgot-password
 * Rate limited: 3 requests per 10 minutes per email, 30 per hour per IP.
 *
 * Anti-enumeration: Backend always returns 200 OK regardless of whether the
 * email exists in the database. This prevents attackers from determining which
 * emails are registered.
 *
 * @param data - Object containing the email address to send the password reset link to
 * @throws Zod validation error if request doesn't match expected schema
 */
export async function forgotPassword(data: ForgotPasswordRequest): Promise<EmptyResponse> {
  const cleanPayload = ForgotPasswordRequestSchema.parse(data)

  const response = await apiFetch<unknown>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: cleanPayload,
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return EmptyResponseDataSchema.parse(wrapped.data)
}

/**
 * Confirms and executes a password reset using the token from the email link.
 *
 * Endpoint: POST /api/v1/auth/password-reset/confirm
 * Rate limited: 15 requests per 10 minutes per IP.
 *
 * On success, all existing sessions for the user are terminated.
 *
 * @param data - Reset payload containing token and newPassword
 * @throws Zod validation error if request payload doesn't match expected schema
 */
export async function confirmPasswordReset(data: ResetPasswordRequest): Promise<void> {
  const cleanPayload = ResetPasswordRequestSchema.parse(data)
  const encodedPayload = { ...cleanPayload, newPassword: encodeBase64(cleanPayload.newPassword) }
  await apiFetch('/api/v1/auth/password-reset/confirm', {
    method: 'POST',
    body: encodedPayload,
  })
}

/**
 * Accepts the latest terms of service.
 *
 * Endpoint: POST /api/v1/terms/accept
 *
 * @returns Parsed auth response with new access token and refresh token
 * @throws Zod validation error if response doesn't match expected schema
 */
export async function acceptTerms(): Promise<LoginResponse> {
  const response = await apiFetch<unknown>('/api/v1/auth/terms/accept', {
    method: 'POST',
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return LoginResponseSchema.parse(wrapped.data)
}

/**
 * Discriminator for the GitHub OAuth flow.
 *
 * - `'login'`: First-time GitHub sign-in via LoginForm. Public endpoint — no JWT required.
 *   On callback the user may be created or logged in.
 *
 * - `'bind'`: Link an existing Code Time Tracker account to GitHub (used by ProfileView).
 *   REQUIRES a valid JWT (Authorization header auto-injected by apiFetch interceptor). On
 *   callback the GitHub account is attached to the currently authenticated user WITHOUT
 *   issuing new Code Time Tracker credentials; the user's existing session is preserved.
 */
export type GitHubOAuthAction = 'login' | 'bind'

/**
 * Gets the GitHub OAuth authorization URL for either login or bind flow.
 *
 * Endpoint: GET /api/v1/auth/oauth/github/authorize?action={login|bind}
 *
 * - `action='login'` (default): No authentication required. Used by LoginForm for
 *   first-time GitHub sign-in. Returns an authUrl that the user is redirected to
 *   for OAuth authorization. On callback, the user may be created or logged in.
 *
 * - `action='bind'`: REQUIRES valid JWT (Authorization header auto-injected by
 *   apiFetch interceptor). Used by ProfileView to link an existing account to GitHub.
 *   Returns an authUrl that, on callback, attaches the GitHub account to the
 *   currently authenticated user WITHOUT issuing new Code Time Tracker credentials.
 *   The user's existing session is preserved (browser tokens unchanged). On success, redirects
 *   to /settings/profile?linked=github. On failure, redirects to
 *   /settings/profile?linked=github&error={code}.
 *
 * Rate limited: 30 requests per hour per IP.
 * The returned authUrl contains a one-time state parameter for CSRF protection.
 * Frontend should redirect the user to this URL immediately — do not cache.
 *
 * @param action - 'login' (default) or 'bind'. Controls the OAuth flow semantics.
 * @returns Object containing the GitHub authorization URL
 * @throws Zod validation error if response doesn't match expected schema
 * @throws 401 AUTH_001 if action='bind' is called without a valid JWT
 */
export async function getGitHubAuthorizeUrl(action: GitHubOAuthAction = 'login'): Promise<GitHubAuthorizeResponse> {
  const response = await apiFetch<unknown>('/api/v1/auth/oauth/github/authorize', {
    method: 'GET',
    query: { action },
  })

  const wrapped = RestApiResponseSchema.parse(response)
  return GitHubAuthorizeResponseSchema.parse(wrapped.data)
}
