import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { mount, flushPromises } from '@vue/test-utils'

// ==========================================
// Hoisted Mock Variables (must be before vi.mock)
// ==========================================

const mockHcaptchaReset = vi.hoisted(() => vi.fn<() => void>())

// ==========================================
// Mocks
// ==========================================

vi.mock('@hcaptcha/vue3-hcaptcha', () => ({
  default: {
    name: 'VueHcaptchaStub',
    props: ['sitekey', 'theme', 'size', 'language'],
    expose: ['reset'],
    methods: {
      reset: mockHcaptchaReset,
    },
    template: '<div class="hcaptcha-stub" />',
  },
}))

vi.mock('vue-router', () => ({
  RouterLink: {
    name: 'RouterLink',
    props: ['to'],
    template: '<a><slot /></a>',
  },
}))

vi.mock('@/router/route-names', () => ({
  RouteNames: {
    FORGOT_PASSWORD: 'forgot-password',
  },
}))

// The passkey composable imports the API barrel, whose instance module pulls in the auth store and,
// through it, the real router. This suite never exercises a passkey ceremony, so only the two
// functions that composable calls are stubbed instead of loading the application's network stack
// (and the router it drags along).
vi.mock('@/lib/api', () => ({
  fetchPasskeyAssertionOptions: vi.fn<() => void>(),
  assertPasskey: vi.fn<() => void>(),
}))

vi.mock('@/stores/theme', () => ({
  useThemeStore: vi.fn<() => { isDark: boolean }>(() => ({
    isDark: false,
  })),
}))

// ==========================================
// Import component AFTER mocks
// ==========================================

import LoginForm from '../LoginForm.vue'
import { setLocale } from '@/i18n'

// ==========================================
// Tests
// ==========================================

describe('LoginForm - validation copy', () => {
  it('resolves the required message again after the language changes', async () => {
    // A message captured at module load would stay in the first language forever; comparing two
    // submits on one instance shows whether the copy follows the switch.
    const { setLocale } = await import('@/i18n')
    const wrapper = mount(LoginForm)
    const onSubmit = (wrapper.vm as unknown as { $: { setupState: { onSubmit: () => Promise<void> } } }).$.setupState
      .onSubmit

    try {
      await onSubmit()
      await flushPromises()
      expect(wrapper.text()).toContain('Email is required')

      await setLocale('zh-CN')
      await onSubmit()
      await flushPromises()

      // An empty address has no format to complain about, so the required sentence is the one due.
      expect(wrapper.text()).toContain('请输入邮箱')
      expect(wrapper.text()).not.toContain('Email is required')
    } finally {
      await setLocale('en')
    }
  })
})

describe('LoginForm - hCaptcha integration', () => {
  const SITEKEY = '10000000-ffff-ffff-ffff-000000000001'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('CaptchaWidget rendering', () => {
    it('renders CaptchaWidget when captchaSiteKey provided', () => {
      const wrapper = mount(LoginForm, {
        props: { captchaSiteKey: SITEKEY },
      })

      const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      expect(stub.exists()).toBe(true)
      expect(stub.props('sitekey')).toBe(SITEKEY)
    })

    it('does NOT render CaptchaWidget when captchaSiteKey is null', () => {
      const wrapper = mount(LoginForm, {
        props: { captchaSiteKey: null },
      })

      const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      expect(stub.exists()).toBe(false)
    })

    it('does NOT render CaptchaWidget when captchaSiteKey is undefined', () => {
      const wrapper = mount(LoginForm)

      const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      expect(stub.exists()).toBe(false)
    })
  })

  describe('Captcha submission blocking', () => {
    it('blocks submission when captchaSiteKey set but no captchaToken', async () => {
      const wrapper = mount(LoginForm, {
        props: { captchaSiteKey: SITEKEY },
      })

      // Fill in valid form fields via the exposed form instance
      const exposed = wrapper.vm as unknown as {
        form: { setFieldValue: (name: string, value: string) => Promise<void> }
      }
      await exposed.form.setFieldValue('email', 'test@example.com')
      await exposed.form.setFieldValue('password', 'TestPass1!')
      await flushPromises()

      // Submit the form without completing captcha
      // Note: trigger('submit') doesn't propagate through Vee-Validate's handleSubmit
      // in jsdom; call the handler directly via setup state instead.
      const onSubmit = (wrapper.vm as unknown as { $: { setupState: { onSubmit: () => Promise<void> } } }).$.setupState
        .onSubmit
      await onSubmit()
      await flushPromises()

      // Submit should NOT be emitted
      expect(wrapper.emitted('submit')).toBeUndefined()

      // Captcha error message should be visible (opacity-100)
      const errorMsg = wrapper.find('.text-destructive')
      expect(errorMsg.text()).toContain('Please complete the captcha verification')
      expect(errorMsg.classes()).toContain('opacity-100')
    })

    it('emits submit with captchaToken when captcha completed', async () => {
      const wrapper = mount(LoginForm, {
        props: { captchaSiteKey: SITEKEY },
      })

      // Fill in valid form fields via the exposed form instance
      const exposed = wrapper.vm as unknown as {
        form: { setFieldValue: (name: string, value: string) => Promise<void> }
      }
      await exposed.form.setFieldValue('email', 'test@example.com')
      await exposed.form.setFieldValue('password', 'TestPass1!')

      const hcaptchaStub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      await hcaptchaStub.vm.$emit('verify', 'test-captcha-token')
      await flushPromises()

      const onSubmit = (wrapper.vm as unknown as { $: { setupState: { onSubmit: () => Promise<void> } } }).$.setupState
        .onSubmit
      await onSubmit()
      await flushPromises()

      // Submit should be emitted with captchaToken
      expect(wrapper.emitted('submit')).toHaveLength(1)
      expect(wrapper.emitted('submit')![0]).toEqual([
        {
          email: 'test@example.com',
          password: 'TestPass1!',
          captchaToken: 'test-captcha-token',
        },
      ])
    })
  })
})

describe('LoginForm - GitHub login button loading state', () => {
  it('renders GitHub button enabled by default', () => {
    const wrapper = mount(LoginForm)

    const githubButton = wrapper
      .findAll('button[type="button"]')
      .find((btn) => btn.text().includes('Continue with GitHub'))
    expect(githubButton).toBeDefined()
    expect(githubButton!.attributes('disabled')).toBeUndefined()
  })

  it('disables GitHub button after click', async () => {
    const wrapper = mount(LoginForm)

    const githubButton = wrapper
      .findAll('button[type="button"]')
      .find((btn) => btn.text().includes('Continue with GitHub'))
    await githubButton!.trigger('click')

    expect(githubButton!.attributes('disabled')).toBeDefined()
  })

  it('shows "Connecting to GitHub..." text after click', async () => {
    const wrapper = mount(LoginForm)

    const githubButton = wrapper
      .findAll('button[type="button"]')
      .find((btn) => btn.text().includes('Continue with GitHub'))
    await githubButton!.trigger('click')

    expect(githubButton!.text()).toContain('Connecting to GitHub...')
    expect(githubButton!.text()).not.toContain('Continue with GitHub')
  })

  it('shows spinner with animate-spin class after click', async () => {
    const wrapper = mount(LoginForm)

    const githubButton = wrapper
      .findAll('button[type="button"]')
      .find((btn) => btn.text().includes('Continue with GitHub'))
    await githubButton!.trigger('click')

    const spinner = githubButton!.find('svg.animate-spin')
    expect(spinner.exists()).toBe(true)
  })

  it('emits github-login event when clicked without captcha requirement', async () => {
    const wrapper = mount(LoginForm)

    const githubButton = wrapper
      .findAll('button[type="button"]')
      .find((btn) => btn.text().includes('Continue with GitHub'))
    await githubButton!.trigger('click')

    expect(wrapper.emitted('github-login')).toHaveLength(1)
  })
})

describe('LoginForm - accessible field labels', () => {
  it.each(['input[type="email"]', 'input[type="password"]'])('associates %s with a visible label', (selector) => {
    const wrapper = mount(LoginForm)
    const control = wrapper.find(selector)

    expect(control.exists()).toBe(true)
    const id = control.attributes('id')
    expect(id).toBeTruthy()
    const label = wrapper.find(`label[for="${id}"]`)
    expect(label.exists()).toBe(true)
    expect(label.text().trim().length).toBeGreaterThan(0)
  })
})

describe('LoginForm - password visibility toggle', () => {
  it('names the toggle for assistive technology and keeps it in the tab order', async () => {
    const wrapper = mount(LoginForm)
    const toggle = wrapper.find('button[aria-label="Show password"]')

    expect(toggle.exists()).toBe(true)
    expect(toggle.attributes('tabindex')).toBeUndefined()
    expect(wrapper.find('input[type="password"]').exists()).toBe(true)

    await toggle.trigger('click')

    expect(wrapper.find('input[type="text"]').exists()).toBe(true)
    expect(wrapper.find('button[aria-label="Hide password"]').exists()).toBe(true)
  })

  it('localizes the toggle accessible name after switching language', async () => {
    const wrapper = mount(LoginForm)

    try {
      await setLocale('zh-CN')
      await flushPromises()

      const toggle = wrapper.find('button[aria-label="显示密码"]')
      expect(toggle.exists()).toBe(true)
      expect(toggle.attributes('tabindex')).toBeUndefined()

      await toggle.trigger('click')

      expect(wrapper.find('button[aria-label="隐藏密码"]').exists()).toBe(true)
    } finally {
      await setLocale('en')
    }
  })
})
