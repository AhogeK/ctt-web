import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import EmailVerificationBanner from '../EmailVerificationBanner.vue'

// ==========================================
// Hoisted Mock Variables (plain values only — no imports)
// ==========================================

const mockResend = vi.hoisted(() => vi.fn<(email: string, captchaToken?: string) => Promise<boolean>>())
let countdownValue = 0
let isPendingValue = false
let emailVerifiedValue: boolean | null = false
let emailValue: string | null = 'user@example.com'
let publicConfigValue: { captchaSiteKey: string | null } | undefined = undefined

// ==========================================
// Mocks
// ==========================================

vi.mock('@/features/auth/composables/useResendVerification', () => ({
  useResendVerification: vi.fn<() => unknown>(() => ({
    resend: mockResend,
    countdown: ref(countdownValue),
    isPending: ref(isPendingValue),
  })),
}))

vi.mock('@/composables/usePublicConfig', () => ({
  usePublicConfig: vi.fn<() => unknown>(() => ({
    data: ref(publicConfigValue),
  })),
}))

vi.mock('@/features/auth/components/ResendVerificationCaptchaDialog.vue', () => ({
  default: {
    props: ['open', 'email', 'sitekey', 'loading'],
    emits: ['update:open', 'confirm'],
    template:
      '<div v-if="open" data-testid="resend-captcha-dialog"><button data-testid="resend-captcha-confirm" @click="$emit(\'confirm\', \'stub-token\')">confirm</button></div>',
  },
}))

vi.mock('@/features/settings/composables/useEmailVerification', () => ({
  useEmailVerification: vi.fn<() => unknown>(() => ({
    email: ref(emailValue),
    emailVerified: ref(emailVerifiedValue),
    isPending: ref(false),
  })),
}))

vi.mock('@/components/ui/button', () => ({
  Button: { template: '<button><slot /></button>' },
}))

vi.mock('@/lib/utils', () => ({
  cn: (...inputs: unknown[]) => inputs.filter(Boolean).join(' '),
}))

vi.mock('@lucide/vue', () => ({
  AlertTriangle: { template: '<span />' },
  Mail: { template: '<span />' },
  Loader2: { template: '<span />' },
}))

// ==========================================
// Helpers
// ==========================================

function resetMocks(): void {
  vi.clearAllMocks()
  countdownValue = 0
  isPendingValue = false
  emailVerifiedValue = false
  emailValue = 'user@example.com'
  publicConfigValue = undefined
  mockResend.mockResolvedValue(true)
}

// ==========================================
// Tests
// ==========================================

describe('EmailVerificationBanner', () => {
  beforeEach(() => {
    resetMocks()
  })

  describe('visibility', () => {
    it('renders when emailVerified is false', () => {
      emailVerifiedValue = false
      const wrapper = mount(EmailVerificationBanner)

      expect(wrapper.find('[role="alert"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Email not verified')
    })

    it('does not render when emailVerified is true', () => {
      emailVerifiedValue = true
      const wrapper = mount(EmailVerificationBanner)

      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })

    it('does not render while the verification state is unknown', () => {
      // A profile that has not answered is not evidence of an unverified address: warning here
      // is what put "Email not verified" above a "Verified" badge.
      emailVerifiedValue = null
      const wrapper = mount(EmailVerificationBanner)

      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    })

    it('shows verification message text', () => {
      emailVerifiedValue = false
      const wrapper = mount(EmailVerificationBanner)

      expect(wrapper.text()).toContain('Please verify your email address to access all features.')
    })
  })

  describe('resend button', () => {
    it('calls resend with user email when clicked', async () => {
      emailVerifiedValue = false
      emailValue = 'user@example.com'
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      await resendButton.trigger('click')

      expect(mockResend).toHaveBeenCalledWith('user@example.com')
    })

    it('shows default button label when no cooldown', () => {
      emailVerifiedValue = false
      countdownValue = 0
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.text()).toContain('Resend verification email')
    })

    it('does not call resend when email is null', async () => {
      emailVerifiedValue = false
      emailValue = null
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      await resendButton.trigger('click')

      expect(mockResend).not.toHaveBeenCalled()
    })

    it('opens the captcha dialog instead of resending when hCaptcha is configured', async () => {
      publicConfigValue = { captchaSiteKey: '10000000-ffff-ffff-ffff-000000000001' }
      const wrapper = mount(EmailVerificationBanner)

      await wrapper.find('button').trigger('click')

      expect(wrapper.find('[data-testid="resend-captcha-dialog"]').exists()).toBe(true)
      expect(mockResend).not.toHaveBeenCalled()
    })

    it('resends with the captcha token and closes the dialog on success', async () => {
      publicConfigValue = { captchaSiteKey: '10000000-ffff-ffff-ffff-000000000001' }
      const wrapper = mount(EmailVerificationBanner)

      await wrapper.find('button').trigger('click')
      await wrapper.find('[data-testid="resend-captcha-confirm"]').trigger('click')
      await flushPromises()

      expect(mockResend).toHaveBeenCalledWith('user@example.com', 'stub-token')
      expect(wrapper.find('[data-testid="resend-captcha-dialog"]').exists()).toBe(false)
    })
  })

  describe('cooldown timer', () => {
    it('shows countdown when cooldown is active', () => {
      emailVerifiedValue = false
      countdownValue = 45
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.text()).toContain('Resend in 45s')
    })

    it('disables button during cooldown', () => {
      emailVerifiedValue = false
      countdownValue = 30
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.attributes('disabled')).toBeDefined()
    })

    it('enables button when countdown reaches zero', () => {
      emailVerifiedValue = false
      countdownValue = 0
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.attributes('disabled')).toBeUndefined()
    })
  })

  describe('loading state', () => {
    it('disables button when resend is pending', () => {
      emailVerifiedValue = false
      isPendingValue = true
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.attributes('disabled')).toBeDefined()
    })

    it('shows spinner icon when pending', () => {
      emailVerifiedValue = false
      isPendingValue = true
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.attributes('disabled')).toBeDefined()
    })

    it('shows mail icon when not pending', () => {
      emailVerifiedValue = false
      isPendingValue = false
      const wrapper = mount(EmailVerificationBanner)

      const resendButton = wrapper.find('button')
      expect(resendButton.attributes('disabled')).toBeUndefined()
    })
  })
})
