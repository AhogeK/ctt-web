import { describe, it, expect, beforeEach, vi, afterEach } from 'vite-plus/test'
import { setActivePinia, createPinia } from 'pinia'
import { ref } from 'vue'
import { useAuthStore, STORAGE_KEYS, clearRefreshTimer } from '../auth'
import * as authApi from '@/lib/api/auth'
import * as userApi from '@/lib/api/user'
import type { LoginResponse } from '@/lib/schemas/auth.schema'
import type { UserProfile } from '@/lib/schemas/user.schema'
import { queryClient } from '@/lib/query'

/**
 * Mock the auth APIs to avoid actual HTTP requests during tests.
 */
vi.mock('@/lib/api/auth', () => ({
  login: vi.fn<() => Promise<LoginResponse>>(),
  loginWithTwoFactorCode: vi.fn<() => Promise<LoginResponse>>(),
  refresh: vi.fn<() => Promise<LoginResponse>>(),
  logoutAll: vi.fn<() => Promise<void>>(),
  refreshAccessToken: vi.fn<() => Promise<string>>(),
}))

/**
 * Mock the user APIs to avoid actual HTTP requests during tests.
 */
vi.mock('@/lib/api/user', () => ({
  fetchCurrentUser: vi.fn<() => Promise<UserProfile>>(),
}))

/**
 * Mock the router module to avoid circular dependency and actual navigation.
 */
vi.mock('@/router', () => ({
  default: {
    push: vi.fn<() => Promise<void>>(),
  },
}))

/**
 * Mock VueUse's useStorage to prevent timer creation during tests.
 */
vi.mock('@vueuse/core', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  useStorage: vi.fn<any>((key: string, defaultValue: unknown) => {
    const storedValue = localStorage.getItem(key)
    let parsedValue = defaultValue
    if (storedValue) {
      try {
        parsedValue = JSON.parse(storedValue)
      } catch {
        parsedValue = storedValue
      }
    }
    const refValue = ref(parsedValue)
    return refValue
  }),
}))

describe('Auth Store', () => {
  let store: ReturnType<typeof useAuthStore>

  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    store = useAuthStore()
  })

  /**
   * Tests for store initialization behavior.
   */
  describe('initialization', () => {
    it('initializes with null values when no stored data', () => {
      expect(store.accessToken).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
      expect(store.userId).toBeNull()
      expect(store.isAuthenticated).toBe(false)
    })

    it('restores the access token and drops a refresh token an older build stored', () => {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'test-token')
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'test-refresh')
      localStorage.setItem(STORAGE_KEYS.USER_ID, 'user-123')

      // Create new store instance to trigger initialization
      setActivePinia(createPinia())
      const newStore = useAuthStore()

      expect(newStore.accessToken).toBe('test-token')
      expect(newStore.userId).toBe('user-123')
      // The refresh token belongs to an httpOnly cookie now; a leftover copy is a readable credential.
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
    })
  })

  /**
   * Tests for setAuth action behavior.
   */
  describe('setAuth', () => {
    it('stores auth data from login response', () => {
      const mockResponse = {
        accessToken: 'new-token',
        refreshToken: 'new-refresh',
        userId: 'user-456',
        expiresIn: 3600,
        tokenType: 'Bearer' as const,
        termsExpired: false,
      }

      store.setAuth(mockResponse)

      expect(store.accessToken).toBe('new-token')
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
      expect(store.userId).toBe('user-456')
      expect(store.tokenExpiry).toBeDefined()
    })

    it('calculates token expiry correctly', () => {
      const mockResponse = {
        accessToken: 'token',
        refreshToken: 'refresh',
        userId: 'user',
        expiresIn: 3600, // 1 hour
        tokenType: 'Bearer' as const,
        termsExpired: false,
      }

      const beforeExpiry = Date.now()
      store.setAuth(mockResponse)
      const afterExpiry = Date.now() + 3600 * 1000

      expect(store.tokenExpiry).toBeGreaterThan(beforeExpiry)
      expect(store.tokenExpiry).toBeLessThanOrEqual(afterExpiry)
    })
  })

  /**
   * A refresh can outlive the session it belongs to; whatever it returns must not bring that
   * session back, and a reply for another account is not a token for this one.
   */
  describe('refreshAccessToken', () => {
    /** A JWT-shaped token whose payload carries the claims the store reads. */
    function tokenFor(userId: string, expiresIn: number): string {
      const payload = btoa(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + expiresIn }))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      return `header.${payload}.signature`
    }

    it('does not restore a session that ended while the refresh was in flight', async () => {
      store.setAuth({
        accessToken: tokenFor('user-1', 900),
        refreshToken: 'refresh-1',
        userId: 'user-1',
        expiresIn: 900,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      let resolveRefresh: (value: unknown) => void = () => {}
      vi.mocked(authApi.refresh).mockReturnValue(
        new Promise((resolve) => {
          resolveRefresh = resolve
        }) as never,
      )

      const inFlight = store.refreshAccessToken()
      store.clearAuth()
      resolveRefresh({
        accessToken: tokenFor('user-1', 900),
        refreshToken: 'refresh-2',
        termsExpired: false,
      })
      await inFlight

      // Signing out is final for this tab: the reply belongs to a session that no longer exists.
      expect(store.accessToken).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
    })

    it('refuses a refresh that answers with a token for another account', async () => {
      store.setAuth({
        accessToken: tokenFor('user-1', 900),
        refreshToken: 'refresh-1',
        userId: 'user-1',
        expiresIn: 900,
        tokenType: 'Bearer',
        termsExpired: false,
      })
      vi.mocked(authApi.refresh).mockResolvedValue({
        accessToken: tokenFor('user-2', 900),
        refreshToken: 'refresh-2',
        termsExpired: false,
      } as never)

      await expect(store.refreshAccessToken()).rejects.toThrow('different account')

      expect(store.accessToken).toBeNull()
      expect(store.userId).toBeNull()
    })

    it('refreshes under the cross-tab lock, so two tabs never spend the token at once', async () => {
      store.setAuth({
        accessToken: tokenFor('user-1', 900),
        refreshToken: 'unused',
        userId: 'user-1',
        expiresIn: 900,
        tokenType: 'Bearer',
        termsExpired: false,
      })
      vi.mocked(authApi.refresh).mockResolvedValue({
        accessToken: tokenFor('user-1', 900),
        refreshToken: 'unused',
        userId: 'user-1',
        expiresIn: 900,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      const requested: string[] = []
      vi.stubGlobal('navigator', {
        locks: {
          request: async (name: string, callback: () => Promise<unknown>) => {
            requested.push(name)
            return await callback()
          },
        },
      })

      await store.refreshAccessToken()
      vi.unstubAllGlobals()

      // The token is single use: a second tab spending it is a replay the server answers by
      // revoking every session the account has.
      expect(requested).toEqual(['ctt-refresh'])
    })

    it('moves the expiry forward so a refreshed token is not treated as expired', async () => {
      store.setAuth({
        accessToken: tokenFor('user-1', 60),
        refreshToken: 'refresh-1',
        userId: 'user-1',
        expiresIn: 60,
        tokenType: 'Bearer',
        termsExpired: false,
      })
      vi.mocked(authApi.refresh).mockResolvedValue({
        accessToken: tokenFor('user-1', 3600),
        refreshToken: 'refresh-2',
        termsExpired: false,
      } as never)

      await store.refreshAccessToken()

      expect(store.tokenExpiry).toBeGreaterThan(Date.now() + 3000 * 1000)
    })
  })

  /**
   * Tests for clearAuth action behavior.
   */
  describe('clearAuth', () => {
    it('forgets the terms version and the pending email change', () => {
      store.applyProfile({
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'alice@example.com',
        displayName: 'Alice',
        emailVerified: true,
        createdAt: '2026-01-15T10:30:00Z',
        lastLoginAt: null,
        termsVersion: '1.0.0',
        emailChangePending: true,
        hasPassword: true,
      })

      store.clearAuth()

      expect(store.termsVersion).toBeNull()
      expect(store.emailChangePending).toBe(false)
    })

    it('clears all auth state', () => {
      store.setAuth({
        accessToken: 'token',
        refreshToken: 'refresh',
        userId: 'user',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      store.clearAuth()

      expect(store.accessToken).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
      expect(store.userId).toBeNull()
      expect(store.tokenExpiry).toBeNull()
    })

    it('removes tokens from localStorage', () => {
      store.setAuth({
        accessToken: 'token',
        refreshToken: 'refresh',
        userId: 'user',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      store.clearAuth()

      expect(store.accessToken).toBeNull()
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
      expect(store.userId).toBeNull()
    })

    it('clears the query cache, so a later sign-in on this tab starts from nothing', () => {
      // Cached server data belongs to the session that fetched it, and the next account to sign in
      // on this tab is not necessarily the same one. Without this, the new reader is served the
      // previous account's panels until the entries go stale — a leak, not a stale render.
      const clearSpy = vi.spyOn(queryClient, 'clear')

      store.clearAuth()

      expect(clearSpy).toHaveBeenCalledTimes(1)
      clearSpy.mockRestore()
    })

    it('resets hasPassword to false', () => {
      store.setAuth({
        accessToken: 'token',
        refreshToken: 'refresh',
        userId: 'user',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      store.clearAuth()

      expect(store.hasPassword).toBe(false)
    })
  })

  /**
   * Tests for clearRefreshTimer timer cleanup behavior.
   * Covers clearing pending timer and cleanup on logout.
   */
  describe('clearRefreshTimer', () => {
    beforeEach(() => {
      localStorage.clear()
      vi.clearAllMocks()
      vi.useFakeTimers()
      vi.clearAllTimers()
      setActivePinia(createPinia())
      useAuthStore().__resetTimerForTesting()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('clears pending refresh timer', async () => {
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout')
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
      const expiresIn = 3600
      const mockResponse = {
        accessToken: 'token',
        refreshToken: 'refresh',
        userId: 'user',
        expiresIn,
        tokenType: 'Bearer' as const,
        termsExpired: false,
      }

      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'refresh-token')
      setActivePinia(createPinia())
      const store = useAuthStore()

      vi.mocked(authApi.refresh).mockResolvedValue(mockResponse)

      store.setAuth({ ...mockResponse, termsExpired: false })

      // Timer should be scheduled
      expect(setTimeoutSpy).toHaveBeenCalled()

      clearRefreshTimer()

      // clearTimeout should be called
      expect(clearTimeoutSpy).toHaveBeenCalled()

      // Advance time past scheduled refresh time
      vi.advanceTimersByTime(expiresIn * 1000)

      // Refresh should NOT be called after timer cleared
      expect(authApi.refresh).not.toHaveBeenCalled()

      setTimeoutSpy.mockRestore()
      clearTimeoutSpy.mockRestore()
    })

    it('handles clearing when no timer scheduled', () => {
      localStorage.clear()
      setActivePinia(createPinia())

      const timerCountBefore = vi.getTimerCount()

      expect(() => clearRefreshTimer()).not.toThrow()
      expect(vi.getTimerCount()).toBe(timerCountBefore)
    })

    it('timer cleanup on logout when clearRefreshTimer called', async () => {
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout')
      const expiresIn = 3600
      const mockResponse = {
        accessToken: 'token',
        refreshToken: 'refresh',
        userId: 'user',
        expiresIn,
        tokenType: 'Bearer' as const,
        termsExpired: false,
      }

      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, 'refresh-token')
      setActivePinia(createPinia())
      const store = useAuthStore()

      vi.mocked(authApi.refresh).mockResolvedValue(mockResponse)

      store.setAuth({ ...mockResponse, termsExpired: false })

      // Timer should be scheduled
      expect(setTimeoutSpy).toHaveBeenCalled()

      store.clearAuth()

      // clearRefreshTimer should be called on logout
      expect(clearTimeoutSpy).toHaveBeenCalled()

      // Advance time past scheduled refresh
      vi.advanceTimersByTime(expiresIn * 1000)

      // No refresh should happen after logout
      expect(authApi.refresh).not.toHaveBeenCalled()

      setTimeoutSpy.mockRestore()
      clearTimeoutSpy.mockRestore()
    })
  })

  describe('initializeAuth', () => {
    it('does not ask the server when this browser never had a session', async () => {
      setActivePinia(createPinia())
      store = useAuthStore()

      const result = await store.initializeAuth()

      // The cookie cannot be inspected, so the stored access token is what says a session may exist.
      expect(result).toBe(false)
      expect(authApi.refresh).not.toHaveBeenCalled()
    })

    it('exchanges the cookie for a new access token on a returning visit', async () => {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'stale-access-token')
      setActivePinia(createPinia())
      store = useAuthStore()

      vi.mocked(authApi.refresh).mockResolvedValue({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        userId: 'user-id',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      const result = await store.initializeAuth()

      expect(result).toBe(true)
      expect(store.accessToken).toBe('new-access-token')
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
    })

    it('returns false and clears auth when the cookie is gone', async () => {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'stale-access-token')
      setActivePinia(createPinia())
      store = useAuthStore()

      vi.mocked(authApi.refresh).mockRejectedValue(new Error('AUTH_003'))

      const result = await store.initializeAuth()

      expect(result).toBe(false)
      expect(store.accessToken).toBeNull()
      expect(store.userId).toBeNull()
    })

    it('keeps the session when the refresh is only rate limited', async () => {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'stale-access-token')
      setActivePinia(createPinia())
      store = useAuthStore()
      store.setAuth({
        accessToken: 'stale-access-token',
        refreshToken: 'unused',
        userId: 'user-id',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      vi.mocked(authApi.refresh).mockRejectedValue({
        statusCode: 429,
        data: { code: 'RATE_LIMIT_001' },
      })

      // A throttled refresh is not a dead session: the store waits instead of ejecting the reader.
      await expect(store.refreshAccessToken()).rejects.toBeDefined()
      expect(store.accessToken).toBe('stale-access-token')
    })
  })

  describe('fetchUserProfile', () => {
    it('populates displayName, email, emailVerified, lastLoginAt on success', async () => {
      const mockProfile: UserProfile = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'alice@example.com',
        displayName: 'Alice',
        emailVerified: true,
        createdAt: '2026-01-15T10:30:00Z',
        lastLoginAt: '2026-07-01T09:15:00Z',
        termsVersion: '1.0.0',
        emailChangePending: false,
        hasPassword: true,
      }
      vi.mocked(userApi.fetchCurrentUser).mockResolvedValue(mockProfile)

      const result = await store.fetchUserProfile()

      expect(result).toEqual(mockProfile)
      expect(store.displayName).toBe('Alice')
      expect(store.email).toBe('alice@example.com')
      expect(store.emailVerified).toBe(true)
      expect(store.lastLoginAt).toBe('2026-07-01T09:15:00Z')
      expect(store.hasPassword).toBe(true)
      // The settings page shows the accepted terms version and whether an email change is
      // pending; both come from this response and nowhere else.
      expect(store.termsVersion).toBe('1.0.0')
      expect(store.emailChangePending).toBe(false)
    })

    it('stores hasPassword from profile response', async () => {
      const mockProfile: UserProfile = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'oauth-user@example.com',
        displayName: 'OAuth User',
        emailVerified: true,
        createdAt: '2026-01-15T10:30:00Z',
        lastLoginAt: '2026-07-01T09:15:00Z',
        termsVersion: '1.0.0',
        emailChangePending: false,
        hasPassword: false,
      }
      vi.mocked(userApi.fetchCurrentUser).mockResolvedValue(mockProfile)

      await store.fetchUserProfile()

      expect(store.hasPassword).toBe(false)
    })

    it('returns null and warns on API failure', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      vi.mocked(userApi.fetchCurrentUser).mockRejectedValue(new Error('Network error'))

      const result = await store.fetchUserProfile()

      expect(result).toBeNull()
      expect(store.displayName).toBeNull()
      expect(consoleWarnSpy).toHaveBeenCalled()
      consoleWarnSpy.mockRestore()
    })

    it('deduplicates concurrent calls (Promise lock)', async () => {
      const mockProfile: UserProfile = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'bob@example.com',
        displayName: 'Bob',
        emailVerified: false,
        createdAt: '2026-01-15T10:30:00Z',
        lastLoginAt: null,
        termsVersion: '1.0.0',
        emailChangePending: false,
        hasPassword: false,
      }
      // Reset call counter so prior tests in this describe block don't inflate it
      vi.mocked(userApi.fetchCurrentUser).mockClear()
      // Simulate slow fetch
      let resolveProfile!: (v: UserProfile) => void
      vi.mocked(userApi.fetchCurrentUser).mockReturnValue(
        new Promise((resolve) => {
          resolveProfile = resolve
        }),
      )

      const promise1 = store.fetchUserProfile()
      const promise2 = store.fetchUserProfile()
      expect(userApi.fetchCurrentUser).toHaveBeenCalledTimes(1) // only ONE network call

      resolveProfile(mockProfile)
      await Promise.all([promise1, promise2])

      expect(store.displayName).toBe('Bob')
    })
  })

  describe('login', () => {
    it('calls login API with credentials and deviceId', async () => {
      vi.mocked(authApi.login).mockResolvedValue({
        status: 'authenticated',
        response: {
          accessToken: 'test-access-token',
          refreshToken: 'test-refresh-token',
          userId: 'user-id',
          expiresIn: 3600,
          tokenType: 'Bearer',
          termsExpired: false,
        },
      })

      const result = await store.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
      })

      expect(authApi.login).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'SecurePass1!',
        deviceId: store.deviceId,
      })
      expect(result).toMatchObject({ status: 'authenticated' })
      expect(store.accessToken).toBe('test-access-token')
    })

    it('sets auth state on successful login', async () => {
      vi.mocked(authApi.login).mockResolvedValue({
        status: 'authenticated',
        response: {
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          userId: 'new-user-id',
          expiresIn: 7200,
          tokenType: 'Bearer',
          termsExpired: false,
        },
      })

      await store.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
      })

      expect(store.accessToken).toBe('new-access-token')
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
      expect(store.userId).toBe('new-user-id')
      expect(store.isAuthenticated).toBe(true)
    })

    it('dispatches TERMS_EXPIRED_EVENT when termsExpired is true', async () => {
      const dispatchEventSpy = vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())

      vi.mocked(authApi.login).mockResolvedValue({
        status: 'authenticated',
        response: {
          accessToken: 'test-access-token',
          refreshToken: 'test-refresh-token',
          userId: 'user-id',
          expiresIn: 3600,
          tokenType: 'Bearer',
          termsExpired: true,
        },
      })

      const result = await store.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
      })

      expect(dispatchEventSpy).toHaveBeenCalled()
      const dispatchedEvent = dispatchEventSpy.mock.calls[0]![0] as CustomEvent
      expect(dispatchedEvent.type).toBe('api:terms-expired')

      expect(result).toMatchObject({ status: 'authenticated', response: { termsExpired: true } })
      expect(store.accessToken).toBe('test-access-token')

      dispatchEventSpy.mockRestore()
    })

    it('sets auth state even when termsExpired is true (user is authenticated)', async () => {
      vi.mocked(authApi.login).mockResolvedValue({
        status: 'authenticated',
        response: {
          accessToken: 'test-access-token',
          refreshToken: 'test-refresh-token',
          userId: 'user-id',
          expiresIn: 3600,
          tokenType: 'Bearer',
          termsExpired: true,
        },
      })

      await store.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
      })

      expect(store.accessToken).toBe('test-access-token')
      expect(localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN)).toBeNull()
      expect(store.userId).toBe('user-id')
      expect(store.isAuthenticated).toBe(true)
    })

    it('returns response with termsExpired flag', async () => {
      vi.mocked(authApi.login).mockResolvedValue({
        status: 'authenticated',
        response: {
          accessToken: 'test-access-token',
          refreshToken: 'test-refresh-token',
          userId: 'user-id',
          expiresIn: 3600,
          tokenType: 'Bearer',
          termsExpired: true,
        },
      })

      const result = await store.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
      })

      expect(result).toMatchObject({ status: 'authenticated', response: { termsExpired: true } })
    })

    it('propagates login API error', async () => {
      const loginError = new Error('Invalid credentials')
      vi.mocked(authApi.login).mockRejectedValue(loginError)

      await expect(
        store.login({
          email: 'user@example.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow('Invalid credentials')
    })

    it('propagates network error on connection failure', async () => {
      const networkError = new TypeError('Failed to fetch')
      vi.mocked(authApi.login).mockRejectedValue(networkError)

      await expect(
        store.login({
          email: 'user@example.com',
          password: 'SecurePass1!',
        }),
      ).rejects.toThrow('Failed to fetch')
    })
  })

  describe('two-factor login', () => {
    const challenge = {
      twoFactorRequired: true as const,
      challengeToken: 'challenge-token',
      expiresIn: 300,
      passkeyCount: 0,
    }

    it('parks the challenge without signing anyone in', async () => {
      vi.mocked(userApi.fetchCurrentUser).mockClear()
      vi.mocked(authApi.login).mockResolvedValue({ status: 'two-factor', challenge })

      const result = await store.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
      })

      expect(result).toEqual({ status: 'two-factor', challenge })
      expect(store.pendingTwoFactor).toEqual(challenge)
      expect(store.accessToken).toBeNull()
      // A challenge is not a session: nothing may be written and no profile may be asked for.
      expect(userApi.fetchCurrentUser).not.toHaveBeenCalled()
    })

    it('stores the session once the second step is accepted', async () => {
      vi.mocked(authApi.loginWithTwoFactorCode).mockResolvedValue({
        accessToken: 'second-step-access',
        refreshToken: 'second-step-refresh',
        userId: 'user-id',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })
      store.setTwoFactorChallenge(challenge)

      await store.completeTwoFactorLogin('123456')

      expect(authApi.loginWithTwoFactorCode).toHaveBeenCalledWith({
        challengeToken: 'challenge-token',
        code: '123456',
      })
      expect(store.accessToken).toBe('second-step-access')
      expect(store.pendingTwoFactor).toBeNull()
    })

    it('keeps the challenge when only the code was wrong', async () => {
      vi.mocked(authApi.loginWithTwoFactorCode).mockRejectedValue(
        Object.assign(new Error('bad code'), { data: { code: 'AUTH_027' } }),
      )
      store.setTwoFactorChallenge(challenge)

      await expect(store.completeTwoFactorLogin('000000')).rejects.toThrow('bad code')

      expect(store.pendingTwoFactor).toEqual(challenge)
      expect(store.accessToken).toBeNull()
    })

    it('drops a stale challenge once a one-step sign-in replaces it', async () => {
      vi.mocked(authApi.login).mockResolvedValue({
        status: 'authenticated',
        response: {
          accessToken: 'plain-access',
          refreshToken: 'plain-refresh',
          userId: 'user-id',
          expiresIn: 3600,
          tokenType: 'Bearer',
          termsExpired: false,
        },
      })
      store.setTwoFactorChallenge(challenge)

      await store.login({ email: 'user@example.com', password: 'SecurePass1!' })

      // Nothing is left to verify: a later visit to the second-step page must find no challenge.
      expect(store.pendingTwoFactor).toBeNull()
      expect(store.accessToken).toBe('plain-access')
    })

    it('drops the challenge on sign-out', () => {
      store.setTwoFactorChallenge(challenge)

      store.signOutLocally()

      expect(store.pendingTwoFactor).toBeNull()
    })

    it('drops a dead challenge so the page can no longer offer another attempt', async () => {
      vi.mocked(authApi.loginWithTwoFactorCode).mockRejectedValue(
        Object.assign(new Error('expired'), { data: { code: 'AUTH_026' } }),
      )
      store.setTwoFactorChallenge(challenge)

      await expect(store.completeTwoFactorLogin('123456')).rejects.toThrow('expired')

      expect(store.pendingTwoFactor).toBeNull()
    })
  })

  /**
   * The request hook reads the token from localStorage, and `useStorage` only flushes on a watcher
   * tick. A request issued in the same tick as a token install — the queued replay after terms
   * acceptance, the retry after a refresh — would therefore send the previous token, and the
   * server would answer 403 again. These pin the synchronous write that removes that window.
   */
  describe('access token persistence', () => {
    it('writes the token to localStorage before setAuth returns', () => {
      store.setAuth({
        accessToken: 'fresh-token',
        refreshToken: 'fresh-refresh',
        userId: 'user-1',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })

      expect(localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)).toBe('fresh-token')
    })

    it('writes the accepted token to localStorage before setAuthFromTermsAcceptance returns', () => {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, 'pre-consent-token')

      store.setAuthFromTermsAcceptance({
        accessToken: 'post-consent-token',
        refreshToken: 'post-consent-refresh',
        termsExpired: false,
      })

      expect(localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)).toBe('post-consent-token')
    })

    it('removes the token from localStorage before clearAuth returns', () => {
      store.setAuth({
        accessToken: 'doomed-token',
        refreshToken: 'doomed-refresh',
        userId: 'user-1',
        expiresIn: 3600,
        tokenType: 'Bearer',
        termsExpired: false,
      })
      // Without this the assertion below would pass on a store that never stored anything.
      expect(localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)).toBe('doomed-token')

      store.clearAuth()

      expect(localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN)).toBeNull()
    })
  })
})
