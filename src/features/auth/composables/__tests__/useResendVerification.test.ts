import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { useResendVerification } from '../useResendVerification'
import * as authApi from '@/lib/api/auth'
import type { EmptyResponse } from '@/lib/schemas/api.schema'

vi.mock('@/lib/api/auth', () => ({
  resendVerification:
    vi.fn<
      (email: string, captchaToken?: string) => Promise<{ success: boolean; message: string; timestamp: string }>
    >(),
}))

vi.mock('vue-sonner', () => ({
  toast: {
    success: vi.fn<(message: string, options?: { description?: string }) => void>(),
    error: vi.fn<(message: string, options?: { description?: string }) => void>(),
    info: vi.fn<(message: string, options?: { description?: string }) => void>(),
  },
}))

import { toast } from 'vue-sonner'

describe('useResendVerification', () => {
  const testEmail = 'test@example.com'

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('initial state', () => {
    it('returns object with resend, countdown, and isPending', () => {
      const { resend, countdown, isPending } = useResendVerification()

      expect(typeof resend).toBe('function')
      expect(countdown.value).toBe(0)
      expect(isPending.value).toBe(false)
    })
  })

  describe('successful resend', () => {
    it('calls resendVerification API with correct email', async () => {
      vi.mocked(authApi.resendVerification).mockResolvedValueOnce({
        success: true,
        message: 'Verification email sent',
        timestamp: new Date().toISOString(),
      })

      const { resend } = useResendVerification()
      await resend(testEmail)

      expect(authApi.resendVerification).toHaveBeenCalledWith(testEmail)
    })

    it('forwards the captcha token when provided', async () => {
      vi.mocked(authApi.resendVerification).mockResolvedValueOnce({
        success: true,
        message: 'Verification email sent',
        timestamp: new Date().toISOString(),
      })

      const { resend } = useResendVerification()
      const result = await resend(testEmail, 'captcha-token')

      expect(authApi.resendVerification).toHaveBeenCalledWith(testEmail, 'captcha-token')
      expect(result).toBe(true)
    })

    it('shows success toast on successful resend', async () => {
      vi.mocked(authApi.resendVerification).mockResolvedValueOnce({
        success: true,
        message: 'Verification email sent',
        timestamp: new Date().toISOString(),
      })

      const { resend } = useResendVerification()
      await resend(testEmail)

      expect(toast.success).toHaveBeenCalledWith('Verification email sent', {
        description: 'Please check your inbox',
      })
    })

    it('starts 60-second countdown after successful resend', async () => {
      vi.mocked(authApi.resendVerification).mockResolvedValueOnce({
        success: true,
        message: 'Verification email sent',
        timestamp: new Date().toISOString(),
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      expect(countdown.value).toBe(60)

      await vi.advanceTimersByTimeAsync(30_000)
      expect(countdown.value).toBe(30)

      await vi.advanceTimersByTimeAsync(30_000)
      expect(countdown.value).toBe(0)
    })

    it('sets isPending to true during API call, then false after', async () => {
      let resolvePromise: (value: unknown) => void
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      vi.mocked(authApi.resendVerification).mockReturnValueOnce(pendingPromise as Promise<EmptyResponse>)

      const { resend, isPending } = useResendVerification()

      const resendPromise = resend(testEmail)

      expect(isPending.value).toBe(true)

      resolvePromise!({ success: true, message: 'OK', timestamp: new Date().toISOString() })
      await resendPromise

      expect(isPending.value).toBe(false)
    })
  })

  describe('countdown behavior', () => {
    it('prevents resend while countdown is active', async () => {
      vi.mocked(authApi.resendVerification).mockResolvedValueOnce({
        success: true,
        message: 'Verification email sent',
        timestamp: new Date().toISOString(),
      })

      const { resend, countdown } = useResendVerification()

      await resend(testEmail)
      expect(countdown.value).toBe(60)

      vi.mocked(authApi.resendVerification).mockClear()

      await resend(testEmail)
      expect(authApi.resendVerification).not.toHaveBeenCalled()
    })

    it('allows resend after countdown reaches zero', async () => {
      vi.mocked(authApi.resendVerification)
        .mockResolvedValueOnce({
          success: true,
          message: 'First sent',
          timestamp: new Date().toISOString(),
        })
        .mockResolvedValueOnce({
          success: true,
          message: 'Second sent',
          timestamp: new Date().toISOString(),
        })

      const { resend, countdown } = useResendVerification()

      await resend(testEmail)
      expect(countdown.value).toBe(60)

      await vi.advanceTimersByTimeAsync(60_000)
      expect(countdown.value).toBe(0)

      await resend(testEmail)
      expect(authApi.resendVerification).toHaveBeenCalledTimes(2)
      expect(countdown.value).toBe(60)
    })

    it('decrements countdown by 1 every second', async () => {
      vi.mocked(authApi.resendVerification).mockResolvedValueOnce({
        success: true,
        message: 'Verification email sent',
        timestamp: new Date().toISOString(),
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      expect(countdown.value).toBe(60)

      await vi.advanceTimersByTimeAsync(1_000)
      expect(countdown.value).toBe(59)

      await vi.advanceTimersByTimeAsync(10_000)
      expect(countdown.value).toBe(49)

      await vi.advanceTimersByTimeAsync(49_000)
      expect(countdown.value).toBe(0)
    })
  })

  describe('error handling', () => {
    it('shows error toast on generic API failure', async () => {
      // Mock a real API error with statusCode so isApiError recognizes it
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 500,
      })

      const { resend } = useResendVerification()
      await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith('Failed to resend verification email', {
        description: 'Please try again later',
      })
    })

    it('shows default error message when error has no message', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({})

      const { resend } = useResendVerification()
      await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith('Failed to resend verification email', {
        description: 'Please try again later',
      })
    })

    it('handles 429 rate limit error with 60-second countdown', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 429,
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith('Too many requests', {
        description: 'Please wait 60 seconds before trying again',
      })
      expect(countdown.value).toBe(60)
    })

    it('keeps the 60-second countdown for RATE_LIMIT_001', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 429,
        data: { code: 'RATE_LIMIT_001' },
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith('Too many requests', {
        description: 'Please wait 60 seconds before trying again',
      })
      expect(countdown.value).toBe(60)
    })

    it('shows the daily-limit message without a countdown for RATE_LIMIT_002', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 429,
        data: { code: 'RATE_LIMIT_002' },
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith(
        'The daily email limit has been reached. Email sending resumes after midnight UTC.',
      )
      expect(countdown.value).toBe(0)

      await vi.advanceTimersByTimeAsync(60_000)
      expect(countdown.value).toBe(0)
    })

    it('handles 409 USER_007 error (email already verified)', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 409,
        data: { code: 'USER_007' },
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      // The reply must not confirm whether that address is already verified: an anonymous caller
      // would otherwise have an account oracle. It answers exactly as a real send does.
      expect(toast.success).toHaveBeenCalledWith('Verification email sent', {
        description: 'Please check your inbox',
      })
      expect(toast.info).not.toHaveBeenCalled()
      expect(countdown.value).toBe(60)
    })

    it('surfaces SECURITY_006 without starting a countdown', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 400,
        data: { code: 'SECURITY_006' },
      })

      const { resend, countdown } = useResendVerification()
      const result = await resend(testEmail, 'captcha-token')

      expect(toast.error).toHaveBeenCalledWith('Captcha verification failed. Please try again.')
      expect(result).toBe(false)
      expect(countdown.value).toBe(0)
    })

    it('surfaces SECURITY_007 without starting a countdown', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 400,
        data: { code: 'SECURITY_007' },
      })

      const { resend, countdown } = useResendVerification()
      const result = await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith('Please complete the captcha verification.')
      expect(result).toBe(false)
      expect(countdown.value).toBe(0)
    })

    it('handles 409 non-USER_007 error as generic error', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        statusCode: 409,
        data: { code: 'OTHER_ERROR' },
      })

      const { resend } = useResendVerification()
      await resend(testEmail)

      expect(toast.error).toHaveBeenCalledWith('Failed to resend verification email', {
        description: 'Please try again later',
      })
    })

    it('does not start countdown on generic error', async () => {
      vi.mocked(authApi.resendVerification).mockRejectedValueOnce({
        message: 'Server error',
      })

      const { resend, countdown } = useResendVerification()
      await resend(testEmail)

      expect(countdown.value).toBe(0)
    })
  })

  describe('concurrent calls', () => {
    it('prevents resend while another resend is pending', async () => {
      let resolvePromise: (value: unknown) => void
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      vi.mocked(authApi.resendVerification).mockReturnValue(pendingPromise as Promise<EmptyResponse>)

      const { resend } = useResendVerification()

      const firstPromise = resend(testEmail)

      await resend(testEmail)

      expect(authApi.resendVerification).toHaveBeenCalledTimes(1)

      resolvePromise!({ success: true, message: 'OK', timestamp: new Date().toISOString() })
      await firstPromise
    })
  })
})
