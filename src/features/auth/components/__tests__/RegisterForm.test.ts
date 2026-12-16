import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { mount, flushPromises } from '@vue/test-utils'
import { fireEvent } from '@testing-library/vue'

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

vi.mock('@/stores/theme', () => ({
  useThemeStore: vi.fn<() => { isDark: boolean }>(() => ({
    isDark: false,
  })),
}))

// ==========================================
// Import component AFTER mocks
// ==========================================

import RegisterForm from '../RegisterForm.vue'

// ==========================================
// Helper Functions
// ==========================================

async function fillValidForm(wrapper: ReturnType<typeof mount>) {
  const emailEl = wrapper.find('input[placeholder="you@example.com"]').element as HTMLInputElement
  const nameEl = wrapper.find('input[placeholder="Your name"]').element as HTMLInputElement
  const passEl = wrapper.find('input[placeholder="Create a strong password"]').element as HTMLInputElement
  const confirmEl = wrapper.find('input[placeholder="Repeat your password"]').element as HTMLInputElement

  await fireEvent.update(emailEl, 'test@example.com')
  await fireEvent.update(nameEl, 'TestUser')
  await fireEvent.update(passEl, 'TestPass1!')
  await fireEvent.update(confirmEl, 'TestPass1!')

  const checkbox = wrapper.find('[role="checkbox"]')
  if (checkbox.exists()) {
    await checkbox.trigger('click')
  }

  // termsVersion is required by RegisterFormSchema but injected by the parent (not a form input)
  const form = (
    wrapper.vm as unknown as { $: { setupState: { form: { setFieldValue: (f: string, v: string) => Promise<void> } } } }
  ).$.setupState.form
  await form.setFieldValue('termsVersion', '1.0.0')
}

// ==========================================
// Tests
// ==========================================

describe('RegisterForm - hCaptcha integration', () => {
  const SITEKEY = '10000000-ffff-ffff-ffff-000000000001'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('CaptchaWidget rendering', () => {
    it('renders CaptchaWidget when captchaSiteKey provided', () => {
      const wrapper = mount(RegisterForm, {
        props: { captchaSiteKey: SITEKEY },
      })

      const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      expect(stub.exists()).toBe(true)
      expect(stub.props('sitekey')).toBe(SITEKEY)
    })

    it('does NOT render CaptchaWidget when captchaSiteKey is null', () => {
      const wrapper = mount(RegisterForm, {
        props: { captchaSiteKey: null },
      })

      const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      expect(stub.exists()).toBe(false)
    })

    it('does NOT render CaptchaWidget when captchaSiteKey is undefined', () => {
      const wrapper = mount(RegisterForm)

      const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      expect(stub.exists()).toBe(false)
    })
  })

  describe('Captcha submission blocking', () => {
    it('blocks submission when captchaSiteKey set but no captchaToken', async () => {
      const wrapper = mount(RegisterForm, {
        props: { captchaSiteKey: SITEKEY },
      })

      await fillValidForm(wrapper)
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
      const wrapper = mount(RegisterForm, {
        props: { captchaSiteKey: SITEKEY },
      })

      await fillValidForm(wrapper)

      // Simulate captcha verification via the hcaptcha stub
      const hcaptchaStub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
      await hcaptchaStub.vm.$emit('verify', 'test-captcha-token')
      await flushPromises()

      // Submit the form
      const onSubmit = (wrapper.vm as unknown as { $: { setupState: { onSubmit: () => Promise<void> } } }).$.setupState
        .onSubmit
      await onSubmit()
      await flushPromises()

      // Submit should be emitted with captchaToken
      expect(wrapper.emitted('submit')).toHaveLength(1)
      expect(wrapper.emitted('submit')![0]).toEqual([
        {
          email: 'test@example.com',
          displayName: 'TestUser',
          password: 'TestPass1!',
          captchaToken: 'test-captcha-token',
        },
      ])
    })
  })
})

describe('RegisterForm - accessible field labels', () => {
  it('associates every field, including the terms checkbox, with a visible label', () => {
    const wrapper = mount(RegisterForm)
    const controls = [
      wrapper.find('input[type="email"]'),
      ...wrapper.findAll('input[type="password"]'),
      wrapper.find('[role="checkbox"]'),
    ]

    expect(controls).toHaveLength(4)
    for (const control of controls) {
      const id = control.attributes('id')
      expect(id).toBeTruthy()
      const label = wrapper.find(`label[for="${id}"]`)
      expect(label.exists()).toBe(true)
      expect(label.text().trim().length).toBeGreaterThan(0)
    }
    // The display name field has no type attribute (defaults to text).
    const nameInput = wrapper.find('input[placeholder="Your name"]')
    expect(nameInput.exists()).toBe(true)
    const nameId = nameInput.attributes('id')
    expect(nameId).toBeTruthy()
    expect(wrapper.find(`label[for="${nameId}"]`).exists()).toBe(true)
  })
})

describe('RegisterForm - password visibility toggles', () => {
  it('names both toggles for assistive technology and keeps them in the tab order', async () => {
    const wrapper = mount(RegisterForm)
    const passwordToggle = wrapper.find('button[aria-label="Show password"]')
    const confirmToggle = wrapper.find('button[aria-label="Show confirm password"]')

    expect(passwordToggle.exists()).toBe(true)
    expect(confirmToggle.exists()).toBe(true)
    expect(passwordToggle.attributes('tabindex')).toBeUndefined()
    expect(confirmToggle.attributes('tabindex')).toBeUndefined()
    expect(wrapper.findAll('input[type="password"]')).toHaveLength(2)

    await passwordToggle.trigger('click')

    expect(wrapper.findAll('input[type="password"]')).toHaveLength(1)
    expect(wrapper.find('button[aria-label="Hide password"]').exists()).toBe(true)
    expect(wrapper.find('button[aria-label="Show confirm password"]').exists()).toBe(true)

    await confirmToggle.trigger('click')

    expect(wrapper.findAll('input[type="password"]')).toHaveLength(0)
    expect(wrapper.find('button[aria-label="Hide confirm password"]').exists()).toBe(true)
  })
})
