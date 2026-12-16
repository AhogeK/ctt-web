import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import LoginView from '../LoginView.vue'

// ==========================================
// Hoisted Mock Variables (must be before vi.mock)
// ==========================================

const mockPush = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockResolve = vi.hoisted(() =>
  vi.fn<(raw: string) => { meta: { requiresAuth: boolean } }>((raw) => ({
    // Unit-boundary stub: the resolver only reads meta.requiresAuth; the real
    // route table is exercised by the login/OAuth e2e specs.
    meta: { requiresAuth: !raw.startsWith('/auth') && raw !== '/' },
  })),
)
const routeQueryState = vi.hoisted(() => ({ value: {} as Record<string, unknown> }))
const mockToastError = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockMutate = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockStart = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockIsApiError = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockMapApiErrorCode = vi.hoisted(() => vi.fn<(code: string) => string>((code) => code))
const mockCaptchaReset = vi.hoisted(() => vi.fn<() => void>())
const mockResend = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())

const countdownState = vi.hoisted(() => ({ value: 0 }))
const isPendingRef = vi.hoisted(() => ({ __v_isRef: true, value: false }))
const publicConfigData = vi.hoisted(() => ({
  value: { captchaSiteKey: '10000000-ffff-ffff-ffff-000000000001' as string | null, termsVersion: '1.0' },
}))

const mutations = vi.hoisted(
  () =>
    [] as Array<{
      onSuccess?: (result?: unknown) => void
      onError?: (error: unknown) => void
      mutate: (...args: unknown[]) => unknown
      isPending: { value: boolean }
    }>,
)

// ==========================================
// Mocks
// ==========================================

vi.mock('vue-router', () => ({
  useRouter: vi.fn<() => { push: (...args: unknown[]) => unknown; resolve: (raw: string) => unknown }>(() => ({
    push: mockPush,
    resolve: mockResolve,
  })),
  useRoute: vi.fn<() => { query: Record<string, unknown> }>(() => ({
    query: routeQueryState.value,
  })),
  RouterLink: vi.fn<
    (_: unknown, ctx: { slots: { default?: () => unknown }; attrs: Record<string, unknown> }) => unknown
  >((_, { slots }) => slots?.default?.()),
  createRouter: vi.fn<() => { install: () => void; onError: () => void }>(() => ({
    install: vi.fn<() => void>(),
    onError: vi.fn<() => void>(),
  })),
  createWebHistory: vi.fn<() => void>(),
}))

vi.mock('@/router', () => ({
  default: {
    push: vi.fn<() => void>(),
    currentRoute: { value: { fullPath: '/' } },
  },
}))

vi.mock('vue-sonner', () => ({
  toast: {
    error: mockToastError,
  },
}))

vi.mock('@tanstack/vue-query', () => ({
  QueryClient: vi.fn<() => void>(),
  useMutation: vi.fn<
    (options: { onSuccess?: (result?: unknown) => void; onError?: (error: unknown) => void }) => {
      mutate: (...args: unknown[]) => unknown
      isPending: { value: boolean }
    }
  >((options) => {
    const mutation = {
      onSuccess: options.onSuccess,
      onError: options.onError,
      mutate: mockMutate,
      isPending: isPendingRef,
    }
    mutations.push(mutation)
    return mutation
  }),
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: vi.fn<() => { login: () => void }>(() => ({
    login: vi.fn<() => void>(),
  })),
}))

vi.mock('@/composables/useCooldown', () => ({
  useCooldown: vi.fn<() => { countdown: { value: number }; start: (...args: unknown[]) => unknown }>(() => ({
    countdown: countdownState,
    start: mockStart,
  })),
}))

vi.mock('../../composables/useResendVerification', () => ({
  useResendVerification: vi.fn<() => { resend: unknown; countdown: { value: number }; isPending: { value: boolean } }>(
    () => ({
      resend: mockResend,
      countdown: ref(0),
      isPending: ref(false),
    }),
  ),
}))

vi.mock('@/stores/theme', async () => (await import('@/test/captcha-mocks')).themeStoreMock())

vi.mock('@hcaptcha/vue3-hcaptcha', async () => (await import('@/test/captcha-mocks')).hcaptchaStubMock())

vi.mock('@/composables/usePublicConfig', () => ({
  usePublicConfig: vi.fn<() => { data: unknown; isLoading: { value: boolean }; error: { value: null } }>(() => ({
    data: publicConfigData,
    isLoading: { value: false },
    error: { value: null },
  })),
}))

vi.mock('@/lib/utils/api-error', () => ({
  isApiError: mockIsApiError,
  mapApiErrorCode: mockMapApiErrorCode,
}))

vi.mock('@/router/route-names', () => ({
  RouteNames: {
    LANDING: 'landing',
    NOT_FOUND: 'not-found',
    AUTH_LAYOUT: 'auth-layout',
    LOGIN: 'login',
    LOGIN_TWO_FACTOR: 'login-two-factor',
    REGISTER: 'register',
    REGISTER_SUCCESS: 'register-success',
    VERIFY_EMAIL: 'verify-email',
    FORGOT_PASSWORD: 'forgot-password',
    RESET_PASSWORD: 'reset-password',
    DASHBOARD: 'dashboard',
    DASHBOARD_HOME: 'dashboard-home',
    DEVICES: 'devices',
    DEVICES_LIST: 'devices-list',
    SETTINGS: 'settings',
    SETTINGS_PROFILE: 'settings-profile',
    SETTINGS_API_KEYS: 'settings-api-keys',
    SETTINGS_DEVICES: 'settings-devices',
    LEADERBOARD: 'leaderboard',
  },
}))

function createLoginFormStub() {
  return defineComponent({
    name: 'LoginForm',
    props: {
      loading: { type: [Boolean, Object], default: false },
      captchaSiteKey: { type: [String, null], default: null },
    },
    emits: ['submit', 'passkey-success', 'passkey-error'],
    setup(_: unknown, { expose }: { expose: (exposed: Record<string, unknown>) => void }) {
      expose({
        form: { setFieldError: vi.fn<() => void>() },
        captchaRef: { reset: mockCaptchaReset },
      })
      return {}
    },
    template: '<div data-testid="login-form"><span data-testid="captcha-site-key">{{ captchaSiteKey }}</span></div>',
  })
}

// Mirrors reka-ui's unmountOnHide: dialog content disappears when closed, while parent state lives on.
vi.mock('@/components/ui/dialog', () => ({
  Dialog: { props: ['open'], emits: ['update:open'], template: '<div v-if="open"><slot /></div>' },
  DialogContent: { template: '<div><slot /></div>' },
  DialogDescription: { template: '<div><slot /></div>' },
  DialogFooter: { template: '<div><slot /></div>' },
  DialogHeader: { template: '<div><slot /></div>' },
  DialogTitle: { template: '<div><slot /></div>' },
}))

vi.mock('@/components/ui/button', () => ({
  Button: { template: '<button><slot /></button>' },
}))

// ==========================================
// Helper Functions
// ==========================================

/** What the store hands back once the password alone is enough. */
const signedIn = { status: 'authenticated' as const, response: {} }

function createApiError(statusCode: number, code?: string): unknown {
  return {
    statusCode,
    statusMessage: 'Error',
    message: 'An error occurred',
    data: code ? { code } : undefined,
  }
}

function resetMocks() {
  vi.clearAllMocks()
  countdownState.value = 0
  isPendingRef.value = false
  publicConfigData.value = { captchaSiteKey: '10000000-ffff-ffff-ffff-000000000001', termsVersion: '1.0' }
  mutations.length = 0
  mockMutate.mockClear()
  mockPush.mockClear()
  mockToastError.mockClear()
  routeQueryState.value = {}
  mockStart.mockClear()
  mockCaptchaReset.mockClear()
  mockIsApiError.mockReset()
  mockMapApiErrorCode.mockReset().mockImplementation((code) => code)
  mockResend.mockReset()
}

// ==========================================
// Tests
// ==========================================

describe('LoginView - hCaptcha integration', () => {
  beforeEach(() => {
    resetMocks()
  })

  describe('brand mark', () => {
    it('shows the product name in full instead of the CTT shorthand', () => {
      const wrapper = mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })

      // The card's logotype is the one place the product names itself; a shorthand there is the
      // regression this guards, so assert the exact text rather than a substring.
      const marks = wrapper.findAll('span').filter((node) => node.text() === 'Code Time Tracker')
      expect(marks).toHaveLength(1)
      expect(wrapper.text()).not.toMatch(/\bCTT\b/)
    })
  })

  describe('captchaSiteKey passthrough', () => {
    it('passes captchaSiteKey from public config to LoginForm', () => {
      const wrapper = mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })

      const formStub = wrapper.findComponent({ name: 'LoginForm' })
      expect(formStub.exists()).toBe(true)
      expect(formStub.props('captchaSiteKey')).toBe('10000000-ffff-ffff-ffff-000000000001')
    })

    it('passes null when captchaSiteKey is not in public config', () => {
      publicConfigData.value = { captchaSiteKey: null, termsVersion: '1.0' }

      const wrapper = mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })

      const formStub = wrapper.findComponent({ name: 'LoginForm' })
      expect(formStub.props('captchaSiteKey')).toBeNull()
    })
  })

  describe('Captcha ref reset', () => {
    it('resets captcha ref after successful login', () => {
      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      // First mutation is the login mutation
      expect(mutations.length).toBeGreaterThanOrEqual(1)
      const loginMutation = mutations[0]!
      expect(loginMutation.onSuccess).toBeDefined()

      loginMutation.onSuccess!(signedIn)

      expect(mockCaptchaReset).toHaveBeenCalledOnce()
    })

    it('resets captcha ref after failed login', () => {
      mockIsApiError.mockReturnValue(false)

      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      // First mutation is the login mutation
      expect(mutations.length).toBeGreaterThanOrEqual(1)
      const loginMutation = mutations[0]!
      expect(loginMutation.onError).toBeDefined()

      loginMutation.onError!(new Error('test error'))

      expect(mockCaptchaReset).toHaveBeenCalledOnce()
    })
  })

  describe('Post-login navigation', () => {
    it('lands on the dashboard when no redirect is present', () => {
      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      mutations[0]!.onSuccess!(signedIn)
      expect(mockPush).toHaveBeenCalledWith({ name: 'dashboard' })
    })

    it('hands a second-step challenge to the two-factor page instead of signing in', () => {
      routeQueryState.value = { redirect: '/settings/profile' }
      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })

      mutations[0]!.onSuccess!({
        status: 'two-factor',
        challenge: { twoFactorRequired: true, challengeToken: 'challenge-token', expiresIn: 300 },
      })

      expect(mockPush).toHaveBeenCalledWith({
        name: 'login-two-factor',
        query: { redirect: '/settings/profile' },
      })
    })

    it('honours a redirect that points at an in-app page', () => {
      routeQueryState.value = { redirect: '/settings/profile' }
      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      mutations[0]!.onSuccess!(signedIn)
      expect(mockPush).toHaveBeenCalledWith('/settings/profile')
    })

    it('falls back to the dashboard when the redirect points at a public page', () => {
      routeQueryState.value = { redirect: '/' }
      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      mutations[0]!.onSuccess!(signedIn)
      expect(mockPush).toHaveBeenCalledWith({ name: 'dashboard' })
      expect(mockPush).not.toHaveBeenCalledWith('/')
    })
  })

  describe('resend verification captcha', () => {
    const RESEND_EMAIL = 'user@example.com'

    function openVerificationDialog(wrapper: VueWrapper, error: unknown): void {
      wrapper.findComponent({ name: 'LoginForm' }).vm.$emit('submit', { email: RESEND_EMAIL })
      mockIsApiError.mockReturnValue(true)
      mutations[0]!.onError!(error)
    }

    it('blocks resending without a captcha token', async () => {
      const wrapper = mount(LoginView, { global: { stubs: { LoginForm: createLoginFormStub() } } })
      openVerificationDialog(wrapper, createApiError(400, 'AUTH_006'))
      await flushPromises()

      expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)
      const sendButton = wrapper.findAll('button').find((b) => b.text().includes('Resend Email'))
      await sendButton!.trigger('click')
      await flushPromises()

      expect(mockResend).not.toHaveBeenCalled()
      expect(wrapper.find('.text-destructive').text()).toContain('Please complete the captcha verification')
    })

    it('forwards the solved captcha token with the resend request', async () => {
      const wrapper = mount(LoginView, { global: { stubs: { LoginForm: createLoginFormStub() } } })
      openVerificationDialog(wrapper, createApiError(400, 'AUTH_006'))
      await flushPromises()

      await wrapper.findComponent({ name: 'VueHcaptchaStub' }).vm.$emit('verify', 'test-captcha-token')
      await flushPromises()
      const sendButton = wrapper.findAll('button').find((b) => b.text().includes('Resend Email'))
      await sendButton!.trigger('click')
      await flushPromises()

      expect(mockResend).toHaveBeenCalledWith(RESEND_EMAIL, 'test-captcha-token')
    })

    it('clears a stale captcha token when the dialog closes and reopens', async () => {
      const wrapper = mount(LoginView, { global: { stubs: { LoginForm: createLoginFormStub() } } })
      openVerificationDialog(wrapper, createApiError(400, 'AUTH_006'))
      await flushPromises()

      await wrapper.findComponent({ name: 'VueHcaptchaStub' }).vm.$emit('verify', 'stale-token')
      await flushPromises()

      const closeButton = wrapper.findAll('button').find((b) => b.text().trim() === 'Close')
      await closeButton!.trigger('click')
      await flushPromises()
      expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(false)

      openVerificationDialog(wrapper, createApiError(400, 'AUTH_006'))
      await flushPromises()
      expect(wrapper.findComponent({ name: 'VueHcaptchaStub' }).exists()).toBe(true)

      const sendButton = wrapper.findAll('button').find((b) => b.text().includes('Resend Email'))
      await sendButton!.trigger('click')
      await flushPromises()
      expect(mockResend).not.toHaveBeenCalled()
      expect(wrapper.find('.text-destructive').text()).toContain('Please complete the captcha verification')
    })
  })

  describe('SECURITY error messages', () => {
    it('marks the tab before leaving for the provider', async () => {
      // jsdom would navigate for real; the assertion is about what the click leaves behind.
      const original = globalThis.location
      Object.defineProperty(globalThis, 'location', {
        configurable: true,
        writable: true,
        value: { href: '' },
      })

      mount(LoginView, { global: { stubs: { LoginForm: createLoginFormStub() } } })
      sessionStorage.clear()
      // The GitHub mutation is the one the view registers last: login and resend come first.
      const github = mutations[mutations.length - 1]!
      github.onSuccess!({ authUrl: 'https://github.com/login/oauth/authorize?x=1' })

      // The callback refuses a hand-off this tab never started, so the marker is what makes an
      // OAuth sign-in possible at all.
      expect(sessionStorage.getItem('ctt.oauth-flow')).toBe('1')
      Object.defineProperty(globalThis, 'location', { configurable: true, writable: true, value: original })
      sessionStorage.clear()
    })

    it('shows the mapped sentence for a refused passkey attempt, not the code', async () => {
      mockMapApiErrorCode.mockReturnValue('That did not work. Try again.')
      const wrapper = mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      wrapper.findComponent({ name: 'LoginForm' }).vm.$emit('passkey-error', 'AUTH_033')
      await flushPromises()

      expect(mockToastError).toHaveBeenCalledWith('That did not work. Try again.')
    })

    it('says to try again when the browser itself refused the ceremony', async () => {
      const wrapper = mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      wrapper.findComponent({ name: 'LoginForm' }).vm.$emit('passkey-error', 'PASSKEY_CEREMONY_FAILED')
      await flushPromises()

      expect(mockToastError).toHaveBeenCalledTimes(1)
      expect(mockToastError.mock.calls[0]?.[0]).not.toBe('PASSKEY_CEREMONY_FAILED')
    })

    it('displays error message for SECURITY_006 (captcha verification failed)', () => {
      mockIsApiError.mockReturnValue(true)
      mockMapApiErrorCode.mockReturnValue('Captcha verification failed. Please try again.')

      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      // First mutation is the login mutation
      expect(mutations.length).toBeGreaterThanOrEqual(1)
      const loginMutation = mutations[0]!
      expect(loginMutation.onError).toBeDefined()

      const error = createApiError(400, 'SECURITY_006')
      loginMutation.onError!(error)

      expect(mockMapApiErrorCode).toHaveBeenCalledWith('SECURITY_006')
      expect(mockToastError).toHaveBeenCalledWith('Captcha verification failed. Please try again.')
    })

    it('displays error message for SECURITY_007 (missing captcha token)', () => {
      mockIsApiError.mockReturnValue(true)
      mockMapApiErrorCode.mockReturnValue('Please complete the captcha verification.')

      mount(LoginView, {
        global: { stubs: { LoginForm: createLoginFormStub() } },
      })
      // First mutation is the login mutation
      expect(mutations.length).toBeGreaterThanOrEqual(1)
      const loginMutation = mutations[0]!
      expect(loginMutation.onError).toBeDefined()

      const error = createApiError(400, 'SECURITY_007')
      loginMutation.onError!(error)

      expect(mockMapApiErrorCode).toHaveBeenCalledWith('SECURITY_007')
      expect(mockToastError).toHaveBeenCalledWith('Please complete the captcha verification.')
    })
  })
})
