import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ResendVerificationCaptchaDialog from '../ResendVerificationCaptchaDialog.vue'

vi.mock('@/components/ui/dialog', () => ({
  Dialog: { props: ['open'], emits: ['update:open'], template: '<div><slot /></div>' },
  DialogContent: { template: '<div><slot /></div>' },
  DialogDescription: { template: '<div><slot /></div>' },
  DialogFooter: { template: '<div><slot /></div>' },
  DialogHeader: { template: '<div><slot /></div>' },
  DialogTitle: { template: '<div><slot /></div>' },
}))

vi.mock('@/components/ui/button', () => ({
  Button: { template: '<button><slot /></button>' },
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

describe('ResendVerificationCaptchaDialog', () => {
  const SITEKEY = '10000000-ffff-ffff-ffff-000000000001'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requires a solved captcha before confirming', async () => {
    const wrapper = mount(ResendVerificationCaptchaDialog, {
      props: { open: true, email: 'user@example.com', sitekey: SITEKEY },
    })

    expect(wrapper.text()).toContain('user@example.com')
    const confirmButton = wrapper.findAll('button').find((b) => b.text().includes('Resend Email'))
    await confirmButton!.trigger('click')
    await flushPromises()

    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.text()).toContain('Please complete the captcha verification')
  })

  it('emits confirm with the captcha token once solved', async () => {
    const wrapper = mount(ResendVerificationCaptchaDialog, {
      props: { open: true, email: 'user@example.com', sitekey: SITEKEY },
    })

    const hcaptcha = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await hcaptcha.vm.$emit('verify', 'test-captcha-token')
    await flushPromises()

    const confirmButton = wrapper.findAll('button').find((b) => b.text().includes('Resend Email'))
    await confirmButton!.trigger('click')

    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('confirm')![0]).toEqual(['test-captcha-token'])
  })

  it('clears the token after a failed request so it can be retried', async () => {
    const wrapper = mount(ResendVerificationCaptchaDialog, {
      props: { open: true, email: 'user@example.com', sitekey: SITEKEY, loading: false },
    })

    const hcaptcha = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await hcaptcha.vm.$emit('verify', 'first-token')
    await flushPromises()

    await wrapper.setProps({ loading: true })
    await wrapper.setProps({ loading: false })
    await nextTick()

    const confirmButton = wrapper.findAll('button').find((b) => b.text().includes('Resend Email'))
    await confirmButton!.trigger('click')

    expect(wrapper.emitted('confirm')).toBeUndefined()
    expect(wrapper.text()).toContain('Please complete the captcha verification')
  })
})
