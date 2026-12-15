import { describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import VerifyEmailView from '../VerifyEmailView.vue'

const mockPush = vi.hoisted(() => vi.fn<(...args: unknown[]) => unknown>())
const mockVerifyEmail = vi.hoisted(() => vi.fn<(token: string) => Promise<void>>())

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

vi.mock('../../composables/useResendVerification', () => ({
  useResendVerification: () => ({
    resend: vi.fn<() => Promise<void>>(),
    countdown: ref(0),
    isPending: ref(false),
  }),
}))

describe('VerifyEmailView', () => {
  it('associates the resend email input with a real label', async () => {
    mockVerifyEmail.mockRejectedValue(new Error('expired'))

    const wrapper = mount(VerifyEmailView)
    await flushPromises()

    const input = wrapper.get('#resend-email')
    const labelId = wrapper.get('label[for="resend-email"]')

    expect(input.element.tagName).toBe('INPUT')
    expect(input.attributes('type')).toBe('email')
    expect(labelId.text()).toBe('Enter your email address')
  })
})
