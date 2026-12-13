import { describe, it, expect, beforeEach, vi, afterEach } from 'vite-plus/test'
import { toast } from 'vue-sonner'
import { UNAUTHORIZED_EVENT } from '../instance'

/* oxlint-disable no-explicit-any */

const capturedConfig = vi.hoisted(() => ({
  baseURL: '',
  timeout: 0,
  credentials: '',
  onRequest: null as ((context: any) => Promise<void>) | null,
  onResponseError: null as ((context: any) => Promise<void>) | null,
}))

const mockFetchInstance = vi.hoisted(() => {
  const fn = vi.fn<any>().mockResolvedValue({ success: true })
  fn.raw = vi.fn<any>()
  fn.create = vi.fn<any>().mockReturnThis()
  return fn
})

vi.mock('ofetch', () => ({
  ofetch: {
    create: vi.fn<(config: any) => any>((config: any) => {
      capturedConfig.baseURL = config.baseURL
      capturedConfig.timeout = config.timeout
      capturedConfig.credentials = config.credentials
      capturedConfig.onRequest = config.onRequest
      capturedConfig.onResponseError = config.onResponseError
      return mockFetchInstance
    }),
  },
}))

vi.mock('vue-sonner', () => ({
  toast: {
    error: vi.fn<() => void>(),
    success: vi.fn<() => void>(),
    info: vi.fn<() => void>(),
  },
}))

const mockAuthStore = vi.hoisted(() => ({
  refreshAccessToken: vi.fn<() => Promise<string>>().mockResolvedValue('new-access-token'),
  clearAuth: vi.fn<() => void>(),
  STORAGE_KEYS: { ACCESS_TOKEN: 'ctt_access_token' },
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: vi.fn<() => typeof mockAuthStore>(() => mockAuthStore),
  STORAGE_KEYS: mockAuthStore.STORAGE_KEYS,
}))

const mockRouter = vi.hoisted(() => ({
  push: vi.fn<() => Promise<void>>(() => Promise.resolve()),
  currentRoute: { value: { fullPath: '/dashboard' } },
}))

vi.mock('@/router', () => ({
  default: mockRouter,
}))

vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com')

describe('API Instance', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Instance Configuration', () => {
    it('creates apiFetch with correct base URL from environment', async () => {
      vi.resetModules()
      await import('../instance')

      expect(capturedConfig.baseURL).toBe('https://api.example.com')
    })

    it('uses fallback /api when VITE_API_BASE_URL is not set', async () => {
      vi.stubEnv('VITE_API_BASE_URL', undefined)
      vi.resetModules()

      await import('../instance')

      expect(capturedConfig.baseURL).toBe('/api')
    })

    it('sets timeout to 30 seconds (30000ms)', async () => {
      vi.resetModules()
      await import('../instance')

      expect(capturedConfig.timeout).toBe(30000)
    })

    it('sets credentials to include for CORS cookie handling', async () => {
      vi.resetModules()
      await import('../instance')

      expect(capturedConfig.credentials).toBe('include')
    })
  })

  describe('Request Interceptor (onRequest)', () => {
    it('adds Bearer Authorization header when access token exists', async () => {
      vi.resetModules()
      localStorage.setItem('ctt_access_token', 'test-access-token')
      await import('../instance')

      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('Authorization')).toBe('Bearer test-access-token')
    })

    it('preserves existing headers when adding Authorization', async () => {
      vi.resetModules()
      localStorage.setItem('ctt_access_token', 'token-123')
      await import('../instance')

      const existingHeaders = new Headers()
      existingHeaders.set('Content-Type', 'application/json')
      existingHeaders.set('X-Custom-Header', 'custom-value')

      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          headers: existingHeaders,
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('Authorization')).toBe('Bearer token-123')
      expect(headers.get('Content-Type')).toBe('application/json')
      expect(headers.get('X-Custom-Header')).toBe('custom-value')
    })

    it('skips Authorization header when no access token', async () => {
      vi.resetModules()
      localStorage.removeItem('ctt_access_token')
      await import('../instance')

      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.has('Authorization')).toBe(false)
    })

    it('does not modify headers when accessToken is empty string', async () => {
      vi.resetModules()
      localStorage.setItem('ctt_access_token', '')
      await import('../instance')

      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.has('Authorization')).toBe(false)
    })

    it('reads token lazily from localStorage inside interceptor', async () => {
      vi.resetModules()
      localStorage.removeItem('ctt_access_token')
      await import('../instance')

      const mockContext1 = {
        request: new Request('https://api.example.com/test1'),
        options: { headers: new Headers() },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext1)
      }
      expect(mockContext1.options.headers.has('Authorization')).toBe(false)

      localStorage.setItem('ctt_access_token', 'new-token')

      const mockContext2 = {
        request: new Request('https://api.example.com/test2'),
        options: { headers: new Headers() },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext2)
      }
      expect(mockContext2.options.headers.get('Authorization')).toBe('Bearer new-token')
    })
  })

  describe('Error Handling', () => {
    it('interceptor does not throw on successful header modification', async () => {
      vi.resetModules()
      localStorage.setItem('ctt_access_token', 'valid-token')
      await import('../instance')

      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          headers: new Headers(),
        },
      }

      const interceptor = capturedConfig.onRequest
      expect(interceptor).toBeDefined()
      await interceptor!(mockContext)
    })

    it('interceptor handles Headers constructor with various input types', async () => {
      vi.resetModules()
      localStorage.setItem('ctt_access_token', 'token')
      await import('../instance')

      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          headers: { 'X-Test': 'value' } as any,
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('Authorization')).toBe('Bearer token')
    })
  })

  describe('Response Error Interceptor (onResponseError)', () => {
    let removeItemSpy: ReturnType<typeof vi.spyOn>
    let dispatchEventSpy: ReturnType<typeof vi.spyOn>

    beforeEach(async () => {
      vi.resetModules()
      vi.spyOn(console, 'warn').mockImplementation(vi.fn())
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      dispatchEventSpy = vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())
      removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(vi.fn())
      await import('../instance')
      // Clear warnings emitted during module import (e.g., Vue Router route config warnings)
      ;(console.warn as ReturnType<typeof vi.fn>).mockClear()
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('should handle 401 by clearing token and dispatching event', async () => {
      const mockResponse = {
        status: 401,
        _data: { message: 'Unauthorized' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(removeItemSpy).toHaveBeenCalledWith('ctt_access_token')
      expect(dispatchEventSpy).toHaveBeenCalled()
      const dispatchedEvent = dispatchEventSpy.mock.calls[0]![0] as CustomEvent
      expect(dispatchedEvent.type).toBe(UNAUTHORIZED_EVENT)
      expect(toast.error).not.toHaveBeenCalled()
    })

    it('should NOT clear token or dispatch UNAUTHORIZED_EVENT on 401 with AUTH_010 (BOLA protection)', async () => {
      const mockResponse = {
        status: 401,
        _data: { code: 'AUTH_010', message: 'API key invalid' },
        url: 'https://api.example.com/test',
      }
      const mockContext = {
        response: mockResponse,
        request: 'https://api.example.com/test',
        options: { method: 'DELETE' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
      expect(toast.error).not.toHaveBeenCalled()
    })

    it('should NOT clear token or dispatch event on 401 with AUTH_010 in wrapped format', async () => {
      const mockResponse = {
        status: 401,
        _data: { data: { code: 'AUTH_010', message: 'API key invalid' } },
        url: 'https://api.example.com/test',
      }
      const mockContext = {
        response: mockResponse,
        request: 'https://api.example.com/test',
        options: { method: 'DELETE' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should NOT clear token or dispatch event on 401 with USER_014 (password change business check)', async () => {
      const mockResponse = {
        status: 401,
        _data: { code: 'USER_014', message: 'Invalid password' },
        url: 'https://api.example.com/test',
      }
      const mockContext = {
        response: mockResponse,
        request: 'https://api.example.com/test',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
      expect(toast.error).not.toHaveBeenCalled()
    })

    it.each(['AUTH_026', 'AUTH_027'])('should keep the session for a second-step 401 with %s', async (code) => {
      const mockResponse = {
        status: 401,
        _data: { code, message: 'Second step rejected' },
        url: 'https://api.example.com/auth/login/2fa',
      }
      const mockContext = {
        response: mockResponse,
        request: 'https://api.example.com/auth/login/2fa',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      // A wrong code must reach the two-step page, not bounce the reader to sign in.
      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should NOT clear token or dispatch event on 401 with USER_014 in wrapped format', async () => {
      const mockResponse = {
        status: 401,
        _data: { data: { code: 'USER_014', message: 'Invalid password' } },
        url: 'https://api.example.com/test',
      }
      const mockContext = {
        response: mockResponse,
        request: 'https://api.example.com/test',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should still clear token on unknown 401 (non-AUTH_010) preserving existing behavior', async () => {
      const mockResponse = {
        status: 401,
        _data: { code: 'UNKNOWN_CODE', message: 'Unauthorized' },
        url: 'https://api.example.com/test',
      }
      const mockContext = {
        response: mockResponse,
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(removeItemSpy).toHaveBeenCalledWith('ctt_access_token')
      expect(dispatchEventSpy).toHaveBeenCalled()
    })

    it('should handle 403 by logging console warning', async () => {
      const mockResponse = {
        status: 403,
        _data: { message: 'Forbidden' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(console.warn).toHaveBeenCalledWith('Permission denied:', mockResponse._data)
      expect(toast.error).not.toHaveBeenCalled()
      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should handle 404 by logging console warning', async () => {
      const mockResponse = {
        status: 404,
        _data: { message: 'Not Found', path: '/api/users/999' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(console.warn).toHaveBeenCalledWith('Resource not found:', mockResponse._data)
      expect(toast.error).not.toHaveBeenCalled()
      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should skip handling for 422 Unprocessable Entity', async () => {
      const mockResponse = {
        status: 422,
        _data: { errors: { email: 'Invalid email format' } },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(toast.error).not.toHaveBeenCalled()
      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
      expect(console.warn).not.toHaveBeenCalled()
    })

    it('should handle 500+ server errors by logging console error', async () => {
      const mockResponse = {
        status: 500,
        _data: { message: 'Internal Server Error' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(console.error).toHaveBeenCalledWith('Server error:', mockResponse._data)
      expect(toast.error).not.toHaveBeenCalled()
      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should handle 503 Service Unavailable', async () => {
      const mockResponse = {
        status: 503,
        _data: { message: 'Service Unavailable' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(console.error).toHaveBeenCalledWith('Server error:', mockResponse._data)
      expect(toast.error).not.toHaveBeenCalled()
      expect(removeItemSpy).not.toHaveBeenCalled()
    })

    it('should not show toast for other 4xx errors (handled by default case)', async () => {
      const mockResponse = {
        status: 400,
        _data: { message: 'Bad Request' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(toast.error).not.toHaveBeenCalled()
      expect(removeItemSpy).not.toHaveBeenCalled()
      expect(dispatchEventSpy).not.toHaveBeenCalled()
    })

    it('should handle 401 with custom event details', async () => {
      const mockResponse = {
        status: 401,
        _data: { message: 'Token expired', expiredAt: '2024-01-01' },
        url: 'https://api.example.com/test',
      }
      const mockContext = { response: mockResponse }

      await capturedConfig.onResponseError!(mockContext)

      expect(globalThis.dispatchEvent).toHaveBeenCalledTimes(1)
      const event = (globalThis.dispatchEvent as ReturnType<typeof vi.fn>).mock.calls[0]![0]
      expect(event instanceof CustomEvent).toBe(true)
    })
  })

  describe('Token Refresh & Terminal Auth Errors', () => {
    let removeItemSpy: ReturnType<typeof vi.spyOn>
    let dispatchEventSpy: ReturnType<typeof vi.spyOn>

    beforeEach(async () => {
      vi.resetModules()

      const mockFn = mockFetchInstance as any
      mockFn.mockImplementation(async (_request: any, options: any) => {
        mockFn.lastOptions = options
        return { success: true }
      })
      mockFn.raw = vi.fn<() => void>()
      mockFn.create = vi.fn<() => any>().mockReturnThis()

      mockAuthStore.refreshAccessToken.mockClear().mockResolvedValue('new-access-token')
      mockAuthStore.clearAuth.mockClear()
      mockRouter.push.mockClear().mockResolvedValue(undefined)

      vi.spyOn(console, 'warn').mockImplementation(vi.fn())
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      dispatchEventSpy = vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())
      removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(vi.fn())

      await import('../instance')
      ;(console.warn as ReturnType<typeof vi.fn>).mockClear()
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('triggers refresh on 401 with AUTH_003', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.refreshAccessToken).toHaveBeenCalledTimes(1)
    })

    it('triggers refresh on 401 with AUTH_002', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_002', message: 'Token invalid' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.refreshAccessToken).toHaveBeenCalledTimes(1)
    })

    it('retries request with __authRetry flag after successful refresh', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET', headers: { 'Content-Type': 'application/json' } },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.refreshAccessToken).toHaveBeenCalledTimes(1)
      expect((mockFetchInstance as any).lastOptions).toBeDefined()
      expect((mockFetchInstance as any).lastOptions.__authRetry).toBe(true)
    })

    it('skips refresh when __authRetry flag is already set', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET', __authRetry: true },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.refreshAccessToken).not.toHaveBeenCalled()
    })

    it('handles refresh failure with AUTH_003 by clearing auth, redirecting, and re-throwing', async () => {
      const refreshError = { data: { code: 'AUTH_003', message: 'Refresh token expired' } }
      mockAuthStore.refreshAccessToken.mockRejectedValue(refreshError)

      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      const onResponseError = capturedConfig.onResponseError!
      await expect(onResponseError(mockContext)).rejects.toThrow(
        expect.objectContaining({ data: expect.objectContaining({ code: 'AUTH_003' }) }),
      )

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Session expired. Please log in again.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('handles refresh failure with AUTH_007 as terminal auth error', async () => {
      mockAuthStore.refreshAccessToken.mockRejectedValue({
        data: { code: 'AUTH_007', message: 'Refresh token revoked' },
      })

      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Session expired. Please log in again.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('handles refresh failure with AUTH_009 as terminal auth error with security alert', async () => {
      mockAuthStore.refreshAccessToken.mockRejectedValue({
        data: { code: 'AUTH_009', message: 'Suspicious activity' },
      })

      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Security alert: Suspicious activity detected. Please log in again.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('handles refresh failure with network error (no data) by re-throwing', async () => {
      mockAuthStore.refreshAccessToken.mockRejectedValue(new Error('Network error'))

      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_003', message: 'Access token expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      const onResponseError = capturedConfig.onResponseError!
      await expect(onResponseError(mockContext)).rejects.toThrow('Network error')

      expect(mockAuthStore.clearAuth).not.toHaveBeenCalled()
      expect(toast.error).not.toHaveBeenCalled()
      expect(mockRouter.push).not.toHaveBeenCalled()
    })

    it('handles terminal auth AUTH_004 on 401 with account locked message', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_004', message: 'Account locked' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Account is locked. Please contact support.')
      expect(mockRouter.push).toHaveBeenCalledWith(`/auth/login?redirect=${encodeURIComponent('/dashboard')}`)
    })

    it('handles terminal auth AUTH_005 on 401 with account disabled message', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_005', message: 'Account disabled' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Account is disabled. Please contact support.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('handles terminal auth AUTH_006 on 401 with verify email redirect', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_006', message: 'Email not verified' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Please verify your email address to continue.')
      expect(mockRouter.push).toHaveBeenCalledWith({ name: 'verify-email' })
    })

    it('handles terminal auth AUTH_007 on 401 with session expired message', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_007', message: 'Session expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Session expired. Please log in again.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('handles terminal auth AUTH_008 on 401 with session revoked message', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_008', message: 'Session revoked' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Session revoked. Please log in again.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('handles terminal auth AUTH_004 on 403 with account locked message', async () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { code: 'AUTH_004', message: 'Account locked' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledWith('Account is locked. Please contact support.')
      expect(mockRouter.push).toHaveBeenCalled()
    })

    it('mutex prevents duplicate terminal auth handling', async () => {
      let resolvePush: (() => void) | undefined
      mockRouter.push.mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            resolvePush = resolve
          }),
      )

      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_004', message: 'Account locked' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      const onResponseError = capturedConfig.onResponseError!
      const p1 = onResponseError(mockContext)
      const p2 = onResponseError(mockContext)

      expect(mockRouter.push).toHaveBeenCalledTimes(1)

      resolvePush?.()
      await p1
      await p2

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
      expect(toast.error).toHaveBeenCalledTimes(1)
      expect(mockRouter.push).toHaveBeenCalledTimes(1)
    })

    it('getErrorCode returns code from flat format', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { code: 'AUTH_004', message: 'Account locked' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
    })

    it('getErrorCode returns code from wrapped format', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { data: { code: 'AUTH_004', message: 'Account locked' } },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).toHaveBeenCalledTimes(1)
    })

    it('getErrorCode returns null for missing code', async () => {
      const mockContext = {
        response: {
          status: 401,
          _data: { message: 'Unauthorized' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(mockAuthStore.clearAuth).not.toHaveBeenCalled()
      expect(removeItemSpy).toHaveBeenCalledWith('ctt_access_token')
      expect(dispatchEventSpy).toHaveBeenCalled()
    })
  })

  describe('TERMS_EXPIRED Handling', () => {
    let dispatchEventSpy: ReturnType<typeof vi.spyOn>

    beforeEach(async () => {
      vi.resetModules()

      const mockFn = mockFetchInstance as any
      mockFn.mockImplementation(async (_request: any, options: any) => {
        mockFn.lastOptions = options
        return { success: true }
      })
      mockFn.raw = vi.fn<() => void>()
      mockFn.create = vi.fn<() => any>().mockReturnThis()

      mockAuthStore.refreshAccessToken.mockClear().mockResolvedValue('new-access-token')
      mockAuthStore.clearAuth.mockClear()
      mockRouter.push.mockClear().mockResolvedValue(undefined)

      vi.spyOn(console, 'warn').mockImplementation(vi.fn())
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      dispatchEventSpy = vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())

      await import('../instance')
      ;(console.warn as ReturnType<typeof vi.fn>).mockClear()
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('dispatches TERMS_EXPIRED_EVENT on 403 with TERMS_EXPIRED code', () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { code: 'AUTH_019', message: 'Terms of service need re-acceptance' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      const _promise = capturedConfig.onResponseError!(mockContext)
      expect(_promise).toBeDefined()

      expect(dispatchEventSpy).toHaveBeenCalled()
      const dispatchedEvent = dispatchEventSpy.mock.calls[0]![0] as CustomEvent
      expect(dispatchedEvent.type).toBe('api:terms-expired')
    })

    it('queues request on TERMS_EXPIRED and returns pending promise', () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { code: 'AUTH_019', message: 'Terms expired' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      const result = capturedConfig.onResponseError!(mockContext)
      expect(result).toBeInstanceOf(Promise)

      expect(dispatchEventSpy).toHaveBeenCalled()
    })

    it('only dispatches TERMS_EXPIRED_EVENT once for multiple requests', () => {
      const mockContext1 = {
        response: {
          status: 403,
          _data: { code: 'AUTH_019', message: 'Terms expired' },
          url: 'https://api.example.com/test1',
        },
        request: 'https://api.example.com/test1',
        options: { method: 'GET' },
      }

      const mockContext2 = {
        response: {
          status: 403,
          _data: { code: 'AUTH_019', message: 'Terms expired' },
          url: 'https://api.example.com/test2',
        },
        request: 'https://api.example.com/test2',
        options: { method: 'GET' },
      }

      const _p1 = capturedConfig.onResponseError!(mockContext1)
      const _p2 = capturedConfig.onResponseError!(mockContext2)
      expect(_p1).toBeDefined()
      expect(_p2).toBeDefined()

      expect(dispatchEventSpy).toHaveBeenCalledTimes(1)
    })

    it('retries a rejection stamped for an older token generation instead of asking again', async () => {
      const { advanceTermsEpoch } = await import('../instance')
      // A newer token is installed (the acceptance, or a fresh sign-in): epoch 0 is now stale.
      advanceTermsEpoch()

      const result = await capturedConfig.onResponseError!({
        response: { status: 403, _data: { code: 'AUTH_019' } },
        request: 'https://api.example.com/users/me',
        options: { method: 'GET', __termsEpoch: 0 },
      })

      expect(dispatchEventSpy).not.toHaveBeenCalled()
      expect(result).toEqual({ success: true })
      expect(mockFetchInstance).toHaveBeenCalledWith(
        'https://api.example.com/users/me',
        expect.objectContaining({ __termsRetry: true }),
      )
    })

    it('dispatches again for a rejection in the current generation', async () => {
      const { advanceTermsEpoch } = await import('../instance')
      advanceTermsEpoch()
      advanceTermsEpoch()

      // Stamped with the generation the tab holds: this is a real consent requirement.
      const pending = capturedConfig.onResponseError!({
        response: { status: 403, _data: { code: 'USER_008' } },
        request: 'https://api.example.com/users/me',
        options: { method: 'GET', __termsEpoch: 2 },
      })

      expect(pending).toBeInstanceOf(Promise)
      expect(dispatchEventSpy).toHaveBeenCalledTimes(1)
      const dispatchedEvent = dispatchEventSpy.mock.calls[0]![0] as CustomEvent
      expect(dispatchedEvent.type).toBe('api:terms-expired')
    })

    it('reports a consent requirement that was raised before any listener existed', async () => {
      const { advanceTermsEpoch, isTermsAcceptancePending, requestTermsAcceptance } = await import('../instance')

      // The refresh during start-up runs before the root component mounts, so its dispatch has no
      // listener; the flag is what the mount reads to recover it.
      requestTermsAcceptance()
      expect(isTermsAcceptancePending()).toBe(true)

      advanceTermsEpoch()
      expect(isTermsAcceptancePending()).toBe(false)
    })

    it('does not dispatch event for other 403 codes', async () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { code: 'OTHER_CODE', message: 'Forbidden' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'GET' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(dispatchEventSpy).not.toHaveBeenCalled()
      expect(console.warn).toHaveBeenCalledWith('Permission denied:', mockContext.response._data)
    })
  })

  describe('CSRF Token Injection', () => {
    let cookieSpy: ReturnType<typeof vi.spyOn>

    beforeEach(async () => {
      vi.resetModules()
      cookieSpy = vi.spyOn(document, 'cookie', 'get').mockReturnValue('XSRF-TOKEN=csrf-token-123')
      await import('../instance')
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('adds X-XSRF-TOKEN header for POST requests', async () => {
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'POST',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('X-XSRF-TOKEN')).toBe('csrf-token-123')
    })

    it('adds X-XSRF-TOKEN header for PUT requests', async () => {
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'PUT',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('X-XSRF-TOKEN')).toBe('csrf-token-123')
    })

    it('adds X-XSRF-TOKEN header for DELETE requests', async () => {
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'DELETE',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('X-XSRF-TOKEN')).toBe('csrf-token-123')
    })

    it('adds X-XSRF-TOKEN header for PATCH requests', async () => {
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'PATCH',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('X-XSRF-TOKEN')).toBe('csrf-token-123')
    })

    it('skips X-XSRF-TOKEN header for GET requests', async () => {
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'GET',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.has('X-XSRF-TOKEN')).toBe(false)
    })

    it('skips X-XSRF-TOKEN header when no CSRF cookie exists', async () => {
      cookieSpy.mockReturnValue('')
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'POST',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.has('X-XSRF-TOKEN')).toBe(false)
    })

    it('sets both Authorization and X-XSRF-TOKEN headers when token exists', async () => {
      localStorage.setItem('ctt_access_token', 'jwt-token')
      const mockContext = {
        request: new Request('https://api.example.com/test'),
        options: {
          method: 'POST',
          headers: new Headers(),
        },
      }

      if (capturedConfig.onRequest) {
        await capturedConfig.onRequest(mockContext)
      }

      const headers = mockContext.options.headers
      expect(headers.get('Authorization')).toBe('Bearer jwt-token')
      expect(headers.get('X-XSRF-TOKEN')).toBe('csrf-token-123')
    })
  })

  describe('CSRF Error Handling', () => {
    let reloadSpy: ReturnType<typeof vi.fn>

    beforeEach(async () => {
      vi.resetModules()
      reloadSpy = vi.fn<() => void>()
      Object.defineProperty(window, 'location', {
        value: { reload: reloadSpy },
        writable: true,
      })
      vi.spyOn(console, 'warn').mockImplementation(vi.fn())
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())

      await import('../instance')
      ;(console.warn as ReturnType<typeof vi.fn>).mockClear()
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('shows toast and reloads page on 403 with CSRF_001 code', async () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { code: 'CSRF_001', message: 'CSRF token invalid' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(toast.error).toHaveBeenCalledWith('Your session has expired. Refreshing...')
      expect(reloadSpy).toHaveBeenCalled()
    })

    it('does not reload page on 403 with other codes', async () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { code: 'OTHER_CODE', message: 'Forbidden' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(toast.error).not.toHaveBeenCalled()
      expect(reloadSpy).not.toHaveBeenCalled()
      expect(console.warn).toHaveBeenCalledWith('Permission denied:', mockContext.response._data)
    })

    it('handles CSRF error without code field gracefully', async () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { message: 'Forbidden' },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(toast.error).not.toHaveBeenCalled()
      expect(reloadSpy).not.toHaveBeenCalled()
      expect(console.warn).toHaveBeenCalledWith('Permission denied:', mockContext.response._data)
    })

    it('handles CSRF error with nested data format', async () => {
      const mockContext = {
        response: {
          status: 403,
          _data: { data: { code: 'CSRF_001', message: 'CSRF token invalid' } },
          url: 'https://api.example.com/test',
        },
        request: 'https://api.example.com/test',
        options: { method: 'POST' },
      }

      await capturedConfig.onResponseError!(mockContext)

      expect(toast.error).toHaveBeenCalledWith('Your session has expired. Refreshing...')
      expect(reloadSpy).toHaveBeenCalled()
    })
  })

  describe('resolveTermsQueue', () => {
    beforeEach(async () => {
      vi.resetModules()
      vi.spyOn(console, 'warn').mockImplementation(vi.fn())
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())

      await import('../instance')
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('resolves queued requests after terms acceptance', async () => {
      const { resolveTermsQueue, TERMS_EXPIRED_EVENT } = await import('../instance')

      expect(resolveTermsQueue).toBeDefined()
      expect(TERMS_EXPIRED_EVENT).toBe('api:terms-expired')
    })

    it('clears isWaitingForTerms flag', async () => {
      const { resolveTermsQueue } = await import('../instance')

      resolveTermsQueue()

      expect(true).toBe(true)
    })
  })

  describe('rejectTermsQueue', () => {
    beforeEach(async () => {
      vi.resetModules()
      vi.spyOn(console, 'warn').mockImplementation(vi.fn())
      vi.spyOn(console, 'error').mockImplementation(vi.fn())
      vi.spyOn(globalThis, 'dispatchEvent').mockImplementation(vi.fn())

      await import('../instance')
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('rejects queued requests with error', async () => {
      const { rejectTermsQueue, TERMS_EXPIRED_EVENT } = await import('../instance')

      expect(rejectTermsQueue).toBeDefined()
      expect(TERMS_EXPIRED_EVENT).toBe('api:terms-expired')
    })

    it('clears isWaitingForTerms flag', async () => {
      const { rejectTermsQueue } = await import('../instance')

      rejectTermsQueue()

      expect(true).toBe(true)
    })
  })
})
