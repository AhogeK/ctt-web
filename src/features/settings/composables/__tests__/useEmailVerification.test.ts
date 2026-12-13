import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { ref } from 'vue'
import { useEmailVerification } from '../useEmailVerification'

/**
 * Mutable state the mocked sources read.
 *
 * The composable's whole job is to decide between two sources, so both are exposed here and each
 * case moves one of them.
 */
let statusData: { email: string; emailVerified: boolean } | undefined
let statusPending = false
const storeEmail = ref<string | null>('account@example.com')
const storeEmailVerified = ref(false)
const storeProfileStatus = ref<'idle' | 'loading' | 'ready' | 'failed'>('idle')

vi.mock('../useEmailStatus', () => ({
  useEmailStatus: vi.fn<() => unknown>(() => ({
    data: ref(statusData),
    isPending: ref(statusPending),
  })),
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: vi.fn<() => unknown>(() => ({
    email: storeEmail.value,
    emailVerified: storeEmailVerified.value,
    profileStatus: storeProfileStatus.value,
  })),
}))

describe('useEmailVerification', () => {
  beforeEach(() => {
    statusData = undefined
    statusPending = false
    storeEmail.value = 'account@example.com'
    storeEmailVerified.value = false
    storeProfileStatus.value = 'idle'
  })

  it('prefers the email-status answer over the profile', () => {
    statusData = { email: 'status@example.com', emailVerified: true }
    storeEmailVerified.value = false
    storeProfileStatus.value = 'ready'

    const state = useEmailVerification()

    expect(state.email.value).toBe('status@example.com')
    expect(state.emailVerified.value).toBe(true)
  })

  it('falls back to the profile only once the profile has arrived', () => {
    storeEmailVerified.value = true
    storeProfileStatus.value = 'ready'

    const state = useEmailVerification()

    expect(state.emailVerified.value).toBe(true)
  })

  it('reports an unknown state while the profile is still loading', () => {
    // An absent answer is not an unverified address: claiming `false` here is what put the banner
    // above a "Verified" badge.
    storeEmailVerified.value = false
    storeProfileStatus.value = 'loading'

    const state = useEmailVerification()

    expect(state.emailVerified.value).toBeNull()
  })

  it('reports pending only while nothing has answered', () => {
    storeProfileStatus.value = 'ready'
    storeEmailVerified.value = true
    statusPending = true

    const state = useEmailVerification()

    expect(state.isPending.value).toBe(false)
  })
})
