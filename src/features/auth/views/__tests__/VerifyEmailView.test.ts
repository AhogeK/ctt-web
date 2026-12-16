import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import VerifyEmailView from '../VerifyEmailView.vue'

const mockPush = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockVerifyEmail = vi.hoisted(() => vi.fn<(token: string) => Promise<void>>())
const mockResend = vi.hoisted(() => vi.fn<(email: string, captchaToken?: string) => Promise<boolean>>())

let publicConfigData: { captchaSiteKey: string | null } | null = null

vi.mock('vue-router', () => ({
  useRoute: vi.fn<() => { query: Record<string, unknown> }>(() => ({
    query: { token: 'expired-token' },
  })),
  useRouter: vi.fn<() => { push: (...args: unknown[]) => unknown }>(() => ({
    push: mockPush,
  })),
}))

vi.mock('@/lib/api/auth', () => ({
  verifyEmail: mockVerifyEmail,
}))

vi.mock('@/composables/usePublicConfig', () => ({
  usePublicConfig: vi.fn<() => { data: { value: { captchaSiteKey: string | null } | null } }>(() => ({
    data: ref(publicConfigData),
  })),
}))

vi.mock('@/stores/theme', () => ({
  useThemeStore: vi.fn<() => { isDark: boolean }>(() => ({
    isDark: false,
  })),
}))

vi.mock('@hcaptcha/vue3-hcaptcha', () => ({
  default: {
    name: 'VueHcaptchaStub',
    props: ['sitekey', 'theme', 'size', 'language'],
    expose: ['reset'],
    methods: {
      reset: vi.fn<() => void>(),
    },
    template: '<div class="hcaptcha-stub" />',
  },
}))

vi.mock('../../composables/useResendVerification', () => ({
  useResendVerification: () => ({
    resend: mockResend,
    countdown: ref(0),
    isPending: ref(false),
  }),
}))

describe('VerifyEmailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockVerifyEmail.mockRejectedValue(new Error('expired'))
    mockResend.mockResolvedValue(true)
    publicConfigData = null
  })

  it('associates the resend email input with a real label', async () => {
    const wrapper = mount(VerifyEmailView)
    await flushPromises()

    const input = wrapper.get('#resend-email')
    const labelId = wrapper.get('label[for="resend-email"]')

    expect(input.element.tagName).toBe('INPUT')
    expect(input.attributes('type')).toBe('email')
    expect(labelId.text()).toBe('Enter your email address')
  })

  it('renders no captcha when hCaptcha is not configured', async () => {
    const wrapper = mount(VerifyEmailView)
    await flushPromises()

    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)
  })

  it('requires the captcha token before resending when hCaptcha is configured', async () => {
    publicConfigData = { captchaSiteKey: '10000000-ffff-ffff-ffff-000000000001' }
    const wrapper = mount(VerifyEmailView)
    await flushPromises()

    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)

    await wrapper.get('#resend-email').setValue('user@example.com')
    const resendButton = wrapper.findAll('button').find((b) => b.text().includes('Resend verification email'))
    await resendButton!.trigger('click')
    await flushPromises()

    expect(mockResend).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Please complete the captcha verification')
  })

  it('sends the solved captcha token with the resend request', async () => {
    publicConfigData = { captchaSiteKey: '10000000-ffff-ffff-ffff-000000000001' }
    const wrapper = mount(VerifyEmailView)
    await flushPromises()

    await wrapper.get('#resend-email').setValue('user@example.com')
    const hcaptcha = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await hcaptcha.vm.$emit('verify', 'test-captcha-token')
    await flushPromises()

    const resendButton = wrapper.findAll('button').find((b) => b.text().includes('Resend verification email'))
    await resendButton!.trigger('click')
    await flushPromises()

    expect(mockResend).toHaveBeenCalledWith('user@example.com', 'test-captcha-token')
  })
})
