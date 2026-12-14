import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// Hoist mock references so they are available when vi.mock() is hoisted
const mockReset = vi.hoisted(() => vi.fn<() => void>())

vi.mock('@hcaptcha/vue3-hcaptcha', () => ({
  default: {
    name: 'VueHcaptchaStub',
    props: ['sitekey', 'theme', 'size', 'language'],
    expose: ['reset'],
    methods: {
      reset: mockReset,
    },
    template: '<div class="hcaptcha-stub" />',
  },
}))

import CaptchaWidget from '../CaptchaWidget.vue'

/** The global the API script defines; tests only read and replace one entry. */
const hcaptchaGlobal = globalThis as { hcaptcha?: unknown }

describe('CaptchaWidget', () => {
  const SITEKEY = '10000000-ffff-ffff-ffff-000000000001'
  const SCRIPT_ID = 'hcaptcha-api-script-id'

  /** Every script tag carrying hCaptcha's id. */
  function scriptTags(): NodeListOf<Element> {
    return document.querySelectorAll(`script[id="${SCRIPT_ID}"]`)
  }

  /**
   * Pretends the library has already injected and run the API script for a
   * language, which is the state a later switch starts from.
   */
  function installLoadedApi(language: string): HTMLScriptElement {
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = `https://hcaptcha.com/1/api.js?render=explicit&hl=${language}`
    document.head.appendChild(script)
    hcaptchaGlobal.hcaptcha = { render: vi.fn<() => string>() }
    return script
  }

  /** Lets the replacement script define its global and finish loading. */
  function finishLoad(script: HTMLScriptElement): void {
    hcaptchaGlobal.hcaptcha = { render: vi.fn<() => string>() }
    script.dispatchEvent(new Event('load'))
  }

  beforeEach(() => {
    vi.clearAllMocks()
    scriptTags().forEach((script) => script.remove())
    delete hcaptchaGlobal.hcaptcha
    delete (globalThis as Record<string, unknown>)._cttHcaptchaOnLoad
  })

  it('renders VueHcaptcha with the correct sitekey prop', () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    expect(stub.exists()).toBe(true)
    expect(stub.props('sitekey')).toBe(SITEKEY)
  })

  it('initializes with modelValue as null', () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    // No update:modelValue event should be emitted on mount
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('emits "verify" and sets modelValue when onVerify fires', async () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await stub.vm.$emit('verify', 'test-token-abc')

    expect(wrapper.emitted('verify')).toHaveLength(1)
    expect(wrapper.emitted('verify')![0]).toEqual(['test-token-abc'])
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['test-token-abc'])
  })

  it('sets modelValue to null and emits "expire" on token expiry', async () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    // Widget is visible, emit expired directly
    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await stub.vm.$emit('expired')

    expect(wrapper.emitted('expire')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([null])
  })

  it('sets modelValue to null and emits "error" on captcha error', async () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    // Widget is visible, emit error directly
    const errorPayload = new Error('captcha-failed')
    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await stub.vm.$emit('error', errorPayload)

    expect(wrapper.emitted('error')).toHaveLength(1)
    expect(wrapper.emitted('error')![0]).toEqual([errorPayload])
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([null])
  })

  it('sets modelValue to null and emits "challengeExpired" when challenge dismissed', async () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    // Widget is visible, emit challengeExpired directly
    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await stub.vm.$emit('challengeExpired')

    expect(wrapper.emitted('challengeExpired')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([null])
  })

  it('reset() calls hcaptchaRef.reset() and clears modelValue', async () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY },
    })

    // First verify to set modelValue
    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    await stub.vm.$emit('verify', 'active-token')
    await nextTick()

    // Widget should be hidden after verification
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)

    // Trigger reset via the exposed method
    const exposed = wrapper.vm as unknown as { reset: () => void }
    exposed.reset()
    await nextTick()

    // Widget should be visible again after reset
    const stubAfterReset = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    expect(stubAfterReset.exists()).toBe(true)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(2)
    expect(wrapper.emitted('update:modelValue')![1]).toEqual([null])
  })

  it('passes theme, size, and the mapped language through to VueHcaptcha', () => {
    const wrapper = mount(CaptchaWidget, {
      props: {
        sitekey: SITEKEY,
        theme: 'dark',
        size: 'compact',
        language: 'zh-CN',
      },
    })

    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    expect(stub.props('theme')).toBe('dark')
    expect(stub.props('size')).toBe('compact')
    expect(stub.props('language')).toBe('zh')
  })

  it('re-injects the API script with the new hl when the language changes', async () => {
    const initialScript = installLoadedApi('en')
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY, language: 'en' },
    })

    await wrapper.setProps({ language: 'zh-CN' })
    await flushPromises()

    const injected = document.getElementById(SCRIPT_ID) as HTMLScriptElement
    expect(injected).not.toBe(initialScript)
    expect(initialScript.isConnected).toBe(false)
    expect(scriptTags()).toHaveLength(1)
    expect(new URL(injected.src).searchParams.get('hl')).toBe('zh')

    // The widget stays unmounted until the replacement API is usable.
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)
    finishLoad(injected)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)
    expect(scriptTags()).toHaveLength(1)
  })

  it('retries the loader itself after a failed replacement', async () => {
    installLoadedApi('en')
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY, language: 'en' },
    })

    await wrapper.setProps({ language: 'zh-CN' })
    await flushPromises()
    const firstAttempt = document.getElementById(SCRIPT_ID) as HTMLScriptElement
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)

    firstAttempt.dispatchEvent(new Event('error'))
    await flushPromises()

    // The wrapper owns the retry: the library's load promise is already
    // settled, so a remount here would render against an undefined API.
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)
    expect(wrapper.emitted('error')).toBeUndefined()
    const retry = document.getElementById(SCRIPT_ID) as HTMLScriptElement
    expect(retry).not.toBe(firstAttempt)
    expect(scriptTags()).toHaveLength(1)
    expect(new URL(retry.src).searchParams.get('hl')).toBe('zh')

    finishLoad(retry)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  })

  it('keeps the widget unmounted when both loader attempts fail', async () => {
    installLoadedApi('en')
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY, language: 'en' },
    })

    await wrapper.setProps({ language: 'zh-CN' })
    await flushPromises()
    document.getElementById(SCRIPT_ID)?.dispatchEvent(new Event('error'))
    await flushPromises()
    document.getElementById(SCRIPT_ID)?.dispatchEvent(new Event('error'))
    await flushPromises()

    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)
    expect(scriptTags()).toHaveLength(0)
    expect(wrapper.emitted('error')).toHaveLength(1)

    // The widget owns its recovery: the message and retry stay inside it, so
    // no form needs to listen for the error event to offer a way forward.
    const alert = wrapper.find('[role="alert"]')
    expect(alert.exists()).toBe(true)
    expect(alert.text()).toContain('The verification widget could not load.')
    await alert.find('button').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    const recovered = document.getElementById(SCRIPT_ID) as HTMLScriptElement
    expect(new URL(recovered.src).searchParams.get('hl')).toBe('zh')
    expect(scriptTags()).toHaveLength(1)

    finishLoad(recovered)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)
  })

  it('replaces an API left by an earlier route before mounting', async () => {
    // The state after a language switch on a page without a widget and a
    // client-side route change back to a form: the document still holds `en`.
    installLoadedApi('en')
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY, language: 'zh-CN' },
    })

    // The stale widget is not rendered; the replacement is already requested.
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)
    await flushPromises()

    const injected = document.getElementById(SCRIPT_ID) as HTMLScriptElement
    expect(scriptTags()).toHaveLength(1)
    expect(new URL(injected.src).searchParams.get('hl')).toBe('zh')

    finishLoad(injected)
    await flushPromises()

    const stub = wrapper.findComponent({ name: 'VueHcaptchaStub' })
    expect(stub.exists()).toBe(true)
    expect(stub.props('language')).toBe('zh')
  })

  it('leaves the first mount to the library', async () => {
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY, language: 'en' },
    })
    await flushPromises()

    // No script exists yet, so the wrapper does not race the library's own
    // injection with the language the widget was configured with.
    expect(scriptTags()).toHaveLength(0)
    expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)
  })

  it('clears the bound token when the language changes', async () => {
    installLoadedApi('en')
    const wrapper = mount(CaptchaWidget, {
      props: { sitekey: SITEKEY, language: 'en', modelValue: 'stale-token' },
    })

    await wrapper.setProps({ language: 'zh-CN' })
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])

    finishLoad(document.getElementById(SCRIPT_ID) as HTMLScriptElement)
    await flushPromises()
  })
})
