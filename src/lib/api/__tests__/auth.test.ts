import { describe, it, expect, vi, beforeEach } from 'vite-plus/test'
import * as authApi from '@/lib/api/auth'
import { apiFetch } from '@/lib/api/instance'

// Mock the apiFetch module
vi.mock('../instance', () => ({
  apiFetch: vi.fn<() => Promise<unknown>>(),
}))

describe('auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('login', () => {
    it('sends POST request with validated credentials and returns tokens', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Login successful',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'mock-access-token-xyz',
          refreshToken: 'mock-refresh-token-xyz',
          expiresIn: 3600,
          tokenType: 'Bearer',
        },
      })

      const result = await authApi.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
        deviceId: 'device-001',
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/login', {
        method: 'POST',
        body: {
          email: 'user@example.com',
          password: 'U2VjdXJlUGFzczEh',
          deviceId: 'device-001',
        },
      })
      expect(result).toMatchObject({
        status: 'authenticated',
        response: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'mock-access-token-xyz',
          refreshToken: 'mock-refresh-token-xyz',
          expiresIn: 3600,
          tokenType: 'Bearer',
        },
      })
    })

    it('defaults tokenType to Bearer when not provided', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Login successful',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'mock-access-token',
          refreshToken: 'mock-refresh-token',
          expiresIn: 7200,
        },
      })

      const result = await authApi.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
        deviceId: 'device-001',
      })

      expect(result).toMatchObject({ status: 'authenticated', response: { tokenType: 'Bearer' } })
    })

    it('reports the second-step challenge instead of pretending to be signed in', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Operation successful',
        timestamp: '2026-10-31T12:00:00Z',
        data: {
          twoFactorRequired: true,
          challengeToken: 'challenge-token',
          expiresIn: 300,
        },
      })

      const result = await authApi.login({
        email: 'user@example.com',
        password: 'SecurePass1!',
        deviceId: 'device-001',
      })

      expect(result).toEqual({
        status: 'two-factor',
        challenge: {
          twoFactorRequired: true,
          challengeToken: 'challenge-token',
          expiresIn: 300,
          // The server always reports the count; absent means no passkey could answer.
          passkeyCount: 0,
        },
      })
    })

    it('rejects invalid email format', async () => {
      await expect(
        authApi.login({
          email: 'not-an-email',
          password: 'SecurePass1!',
          deviceId: 'device-001',
        }),
      ).rejects.toThrow('Invalid email format')
    })

    it('rejects empty password (schema requires min 8 chars)', async () => {
      await expect(
        authApi.login({
          email: 'user@example.com',
          password: '',
          deviceId: 'device-001',
        }),
      ).rejects.toThrow('Password is required')
    })

    it('rejects missing deviceId', async () => {
      await expect(
        authApi.login({
          email: 'user@example.com',
          password: 'SecurePass1!',
          deviceId: '',
        }),
      ).rejects.toThrow('Device ID is required')
    })

    it('propagates API error on invalid credentials', async () => {
      const apiError = new Error('Invalid email or password')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(
        authApi.login({
          email: 'user@example.com',
          password: 'WrongPassword1!',
          deviceId: 'device-001',
        }),
      ).rejects.toThrow('Invalid email or password')
    })

    it('propagates network error on connection failure', async () => {
      const networkError = new TypeError('Failed to fetch')
      vi.mocked(apiFetch).mockRejectedValue(networkError)

      await expect(
        authApi.login({
          email: 'user@example.com',
          password: 'SecurePass1!',
          deviceId: 'device-001',
        }),
      ).rejects.toThrow('Failed to fetch')
    })

    it('rejects response missing required fields', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        // accessToken missing — should fail Zod validation
        refreshToken: 'mock-refresh-token',
        expiresIn: 3600,
      })

      // Zod validation should fail with specific field error
      await expect(
        authApi.login({
          email: 'user@example.com',
          password: 'SecurePass1!',
          deviceId: 'device-001',
        }),
      ).rejects.toThrow(/accessToken|invalid/i)
    })
  })

  describe('register', () => {
    it('sends POST request with validated payload', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'User registered successfully',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: true,
          message: 'User registered successfully',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.register({
        email: 'user@example.com',
        displayName: 'TestUser',
        password: 'SecurePass1!',
        termsVersion: '1.0.0',
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/register', {
        method: 'POST',
        body: {
          email: 'user@example.com',
          displayName: 'TestUser',
          password: 'U2VjdXJlUGFzczEh',
          termsVersion: '1.0.0',
        },
      })
      expect(result.success).toBe(true)
      expect(result.message).toBe('User registered successfully')
    })

    it('strips confirmPassword from payload', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: true,
          message: 'OK',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      // Pass data with extra confirmPassword field
      const dataWithExtra: Record<string, unknown> = {
        email: 'user@example.com',
        displayName: 'TestUser',
        password: 'SecurePass1!',
        confirmPassword: 'SecurePass1!',
        termsVersion: '1.0.0',
      }

      // Test Zod passthrough: extra fields should be stripped by schema parsing
      await authApi.register(dataWithExtra as Parameters<typeof authApi.register>[0])

      // Verify confirmPassword was stripped by Zod parsing
      const callArgs = vi.mocked(apiFetch).mock.calls[0]![1]
      expect(callArgs!.body).not.toHaveProperty('confirmPassword')
    })

    it('rejects invalid email format', async () => {
      await expect(
        authApi.register({
          email: 'not-an-email',
          displayName: 'TestUser',
          password: 'SecurePass1!',
          termsVersion: '1.0.0',
        }),
      ).rejects.toThrow('Invalid email format')
    })

    it('rejects weak password', async () => {
      await expect(
        authApi.register({
          email: 'user@example.com',
          displayName: 'TestUser',
          password: 'weak',
          termsVersion: '1.0.0',
        }),
      ).rejects.toThrow('Password must be at least 8 characters')
    })

    it('rejects display name with invalid characters', async () => {
      await expect(
        authApi.register({
          email: 'user@example.com',
          displayName: 'Test@User!',
          password: 'SecurePass1!',
          termsVersion: '1.0.0',
        }),
      ).rejects.toThrow('Invalid display name format')
    })

    it('rejects display name that is too short', async () => {
      await expect(
        authApi.register({
          email: 'user@example.com',
          displayName: 'A',
          password: 'SecurePass1!',
          termsVersion: '1.0.0',
        }),
      ).rejects.toThrow('Invalid display name format')
    })
  })

  describe('verifyEmail', () => {
    it('sends GET request with token as query param', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Email verified successfully',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: true,
          message: 'Email verified successfully',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.verifyEmail('abc-123-token')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/verify-email', {
        method: 'GET',
        query: { token: 'abc-123-token' },
      })
      expect(result.success).toBe(true)
      expect(result.message).toBe('Email verified successfully')
    })

    it('sends GET request with empty token (backend validates)', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: false,
        message: 'Invalid token',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: false,
          message: 'Invalid token',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.verifyEmail('')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/verify-email', {
        method: 'GET',
        query: { token: '' },
      })
      expect(result.success).toBe(false)
    })
  })

  describe('resendVerification', () => {
    it('sends POST request with email in body', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Verification email sent',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: true,
          message: 'Verification email sent',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.resendVerification('user@example.com')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/resend-verification', {
        method: 'POST',
        body: { email: 'user@example.com' },
      })
      expect(result.success).toBe(true)
      expect(result.message).toBe('Verification email sent')
    })

    it('includes captchaToken in body when provided', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Verification email sent',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: true,
          message: 'Verification email sent',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.resendVerification('user@example.com', 'stub-token-123')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/resend-verification', {
        method: 'POST',
        body: { email: 'user@example.com', captchaToken: 'stub-token-123' },
      })
      expect(result.success).toBe(true)
    })

    it('sends POST request with invalid email (backend validates)', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: false,
        message: 'Invalid email format',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: false,
          message: 'Invalid email format',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.resendVerification('not-an-email')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/resend-verification', {
        method: 'POST',
        body: { email: 'not-an-email' },
      })
      expect(result.success).toBe(false)
    })

    it('sends POST request with empty email (backend validates)', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: false,
        message: 'Email is required',
        timestamp: '2026-04-11T10:00:00Z',
        data: {
          success: false,
          message: 'Email is required',
          timestamp: '2026-04-11T10:00:00Z',
        },
      })

      const result = await authApi.resendVerification('')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/resend-verification', {
        method: 'POST',
        body: { email: '' },
      })
      expect(result.success).toBe(false)
    })
  })

  describe('refresh', () => {
    it('posts without a body and returns new tokens', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Token refresh successful',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          expiresIn: 3600,
          tokenType: 'Bearer',
        },
      })

      const result = await authApi.refresh()

      // No body: the token rides in the httpOnly cookie, which the browser attaches itself.
      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/refresh', {
        method: 'POST',
        __authRetry: true,
      })
      expect(result.accessToken).toBe('new-access-token')
      expect(result.refreshToken).toBe('new-refresh-token')
      expect(result.expiresIn).toBe(3600)
      expect(result.tokenType).toBe('Bearer')
    })

    it('defaults tokenType to Bearer when not provided', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Token refresh successful',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          expiresIn: 7200,
        },
      })

      const result = await authApi.refresh()

      expect(result.tokenType).toBe('Bearer')
    })

    it('rejects response missing required fields', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Token refresh successful',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'new-access-token',
          expiresIn: 3600,
        },
      })

      await expect(authApi.refresh()).rejects.toThrow(/invalid/i)
    })

    it('propagates API error on invalid refresh token', async () => {
      const apiError = new Error('Invalid refresh token')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(authApi.refresh()).rejects.toThrow('Invalid refresh token')
    })
  })

  describe('logoutAll', () => {
    it('sends POST request without body', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      await authApi.logoutAll()

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/logout-all', {
        method: 'POST',
      })
    })

    it('propagates API error on failure', async () => {
      const apiError = new Error('Unauthorized')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(authApi.logoutAll()).rejects.toThrow('Unauthorized')
    })

    it('propagates rate limit error (429)', async () => {
      const rateLimitError = new Error('Too many requests')
      vi.mocked(apiFetch).mockRejectedValue(rateLimitError)

      await expect(authApi.logoutAll()).rejects.toThrow('Too many requests')
    })
  })

  describe('forgotPassword', () => {
    it('sends POST request with email and returns void', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Password reset email sent',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          success: true,
          message: 'Password reset email sent',
          timestamp: '2026-04-28T12:00:00Z',
        },
      })

      const result = await authApi.forgotPassword({ email: 'user@example.com' })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: { email: 'user@example.com' },
      })
      expect(result).toEqual({
        success: true,
        message: 'Password reset email sent',
        timestamp: '2026-04-28T12:00:00Z',
      })
    })

    it('rejects invalid email format', async () => {
      await expect(authApi.forgotPassword({ email: 'not-an-email' })).rejects.toThrow('Invalid email format')
    })

    it('rejects empty email', async () => {
      await expect(authApi.forgotPassword({ email: '' })).rejects.toThrow('Email is required')
    })

    it('propagates API error on failure', async () => {
      const apiError = new Error('Service unavailable')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(authApi.forgotPassword({ email: 'user@example.com' })).rejects.toThrow('Service unavailable')
    })
  })

  describe('confirmPasswordReset', () => {
    it('sends POST request with token and base64-encoded newPassword and returns void', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      const result = await authApi.confirmPasswordReset({
        token: 'reset-token-abc123',
        newPassword: 'SecurePass1!',
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/password-reset/confirm', {
        method: 'POST',
        body: {
          token: 'reset-token-abc123',
          newPassword: 'U2VjdXJlUGFzczEh',
        },
      })
      expect(result).toBeUndefined()
    })

    it('rejects weak password', async () => {
      await expect(
        authApi.confirmPasswordReset({
          token: 'reset-token-abc123',
          newPassword: 'weak',
        }),
      ).rejects.toThrow('Password must be at least 8 characters')
    })

    it('accepts password without uppercase (no complexity requirement)', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      const result = await authApi.confirmPasswordReset({
        token: 'reset-token-abc123',
        newPassword: 'lowercase1!',
      })

      expect(result).toBeUndefined()
    })

    it('accepts password without lowercase (no complexity requirement)', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      const result = await authApi.confirmPasswordReset({
        token: 'reset-token-abc123',
        newPassword: 'UPPERCASE1!',
      })

      expect(result).toBeUndefined()
    })

    it('accepts password without digit (no complexity requirement)', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      const result = await authApi.confirmPasswordReset({
        token: 'reset-token-abc123',
        newPassword: 'NoDigits!',
      })

      expect(result).toBeUndefined()
    })

    it('accepts password without special character (no complexity requirement)', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      const result = await authApi.confirmPasswordReset({
        token: 'reset-token-abc123',
        newPassword: 'NoSpecial1',
      })

      expect(result).toBeUndefined()
    })

    it('rejects empty token', async () => {
      await expect(
        authApi.confirmPasswordReset({
          token: '',
          newPassword: 'SecurePass1!',
        }),
      ).rejects.toThrow('Reset token is required')
    })

    it('propagates API error on invalid token', async () => {
      const apiError = new Error('Invalid or expired reset token')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(
        authApi.confirmPasswordReset({
          token: 'invalid-token',
          newPassword: 'SecurePass1!',
        }),
      ).rejects.toThrow('Invalid or expired reset token')
    })

    it('propagates network error on connection failure', async () => {
      const networkError = new TypeError('Failed to fetch')
      vi.mocked(apiFetch).mockRejectedValue(networkError)

      await expect(
        authApi.confirmPasswordReset({
          token: 'reset-token-abc123',
          newPassword: 'SecurePass1!',
        }),
      ).rejects.toThrow('Failed to fetch')
    })
  })

  describe('acceptTerms', () => {
    it('sends POST request and returns auth response with tokens', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Terms accepted',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          expiresIn: 3600,
          tokenType: 'Bearer',
          termsExpired: false,
        },
      })

      const result = await authApi.acceptTerms()

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/terms/accept', {
        method: 'POST',
      })
      expect(result.accessToken).toBe('new-access-token')
      expect(result.refreshToken).toBe('new-refresh-token')
      expect(result.termsExpired).toBe(false)
    })

    it('defaults termsExpired to false when not provided', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Terms accepted',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          expiresIn: 3600,
          tokenType: 'Bearer',
        },
      })

      const result = await authApi.acceptTerms()

      expect(result.termsExpired).toBe(false)
    })

    it('rejects response missing accessToken', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Terms accepted',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          refreshToken: 'new-refresh-token',
        },
      })

      await expect(authApi.acceptTerms()).rejects.toThrow(/accessToken|invalid/i)
    })

    it('rejects response missing refreshToken', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Terms accepted',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          accessToken: 'new-access-token',
        },
      })

      await expect(authApi.acceptTerms()).rejects.toThrow(/invalid/i)
    })

    it('propagates API error on unauthorized (401)', async () => {
      const apiError = new Error('Unauthorized')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(authApi.acceptTerms()).rejects.toThrow('Unauthorized')
    })

    it('propagates API error on forbidden (403)', async () => {
      const apiError = new Error('Forbidden')
      vi.mocked(apiFetch).mockRejectedValue(apiError)

      await expect(authApi.acceptTerms()).rejects.toThrow('Forbidden')
    })

    it('propagates network error on connection failure', async () => {
      const networkError = new TypeError('Failed to fetch')
      vi.mocked(apiFetch).mockRejectedValue(networkError)

      await expect(authApi.acceptTerms()).rejects.toThrow('Failed to fetch')
    })

    it('propagates server error (500)', async () => {
      const serverError = new Error('Internal Server Error')
      vi.mocked(apiFetch).mockRejectedValue(serverError)

      await expect(authApi.acceptTerms()).rejects.toThrow('Internal Server Error')
    })
  })

  describe('getGitHubAuthorizeUrl', () => {
    it('sends GET request with action=bind when bind is provided', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          authUrl: 'https://github.com/login/oauth/authorize?client_id=test&state=xyz',
        },
      })

      await authApi.getGitHubAuthorizeUrl('bind')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/oauth/github/authorize', {
        method: 'GET',
        query: { action: 'bind' },
      })
    })

    it('sends GET request with action=login when no action is provided (default)', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-04-28T12:00:00Z',
        data: {
          authUrl: 'https://github.com/login/oauth/authorize?client_id=test&state=xyz',
        },
      })

      await authApi.getGitHubAuthorizeUrl()

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/oauth/github/authorize', {
        method: 'GET',
        query: { action: 'login' },
      })
    })

    it('rejects non-HTTPS authUrl in response', async () => {
      vi.mocked(apiFetch).mockResolvedValueOnce({
        success: true,
        message: 'Operation successful',
        data: { authUrl: 'http://github.com/login/oauth/authorize?client_id=test' },
        timestamp: '2026-04-22T10:00:00Z',
      })

      await expect(authApi.getGitHubAuthorizeUrl('bind')).rejects.toThrow(/https|HTTPS/)
    })

    it('rejects javascript: authUrl in response', async () => {
      vi.mocked(apiFetch).mockResolvedValueOnce({
        success: true,
        message: 'Operation successful',
        data: { authUrl: 'javascript:alert(1)' },
        timestamp: '2026-04-22T10:00:00Z',
      })

      await expect(authApi.getGitHubAuthorizeUrl('bind')).rejects.toThrow(/https|HTTPS/)
    })

    it('accepts https:// authUrl in response', async () => {
      vi.mocked(apiFetch).mockResolvedValueOnce({
        success: true,
        message: 'Operation successful',
        data: { authUrl: 'https://github.com/login/oauth/authorize?client_id=test' },
        timestamp: '2026-04-22T10:00:00Z',
      })

      await expect(authApi.getGitHubAuthorizeUrl('bind')).resolves.toEqual({
        authUrl: 'https://github.com/login/oauth/authorize?client_id=test',
      })
    })
  })

  describe('loginWithTwoFactorCode', () => {
    it('posts the challenge and the code, and returns the session', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'Login successful',
        timestamp: '2026-10-31T12:00:00Z',
        data: {
          userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          accessToken: 'access',
          refreshToken: 'refresh',
          expiresIn: 3600,
        },
      })

      const result = await authApi.loginWithTwoFactorCode({
        challengeToken: 'challenge-token',
        code: '  123456  ',
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/login/2fa', {
        method: 'POST',
        body: { challengeToken: 'challenge-token', code: '123456' },
      })
      expect(result.accessToken).toBe('access')
    })

    it('refuses a blank code before it reaches the network', async () => {
      const failure = await authApi
        .loginWithTwoFactorCode({ challengeToken: 'challenge-token', code: '   ' })
        .catch((error: unknown) => error)

      expect(failure).toBeInstanceOf(Error)
      expect(apiFetch).not.toHaveBeenCalled()
    })
  })
})
