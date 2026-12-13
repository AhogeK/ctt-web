import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useEmailStatus } from './useEmailStatus'

/**
 * The account's email and its verification state, from one source.
 *
 * The row badge and the unverified banner answer the same question, so they must answer from the
 * same value: while the banner read the store and the badge read `/users/me/email`, a verified
 * account could show "Email not verified" directly above its own "Verified" badge.
 *
 * The email-status endpoint wins when it has answered because it is the narrower, more current
 * view. The profile is the fallback, and only when it has actually arrived — an absent profile is
 * not evidence that the address is unverified.
 *
 * @returns `email`, `emailVerified` (`null` while unknown) and whether the answer is still pending
 */
export function useEmailVerification() {
  const authStore = useAuthStore()
  const { data, isPending } = useEmailStatus()

  const email = computed(() => data.value?.email ?? authStore.email)

  const emailVerified = computed<boolean | null>(() => {
    if (data.value) return data.value.emailVerified
    return authStore.profileStatus === 'ready' ? authStore.emailVerified : null
  })

  const isPendingVerification = computed(() => isPending.value && emailVerified.value === null)

  return { email, emailVerified, isPending: isPendingVerification }
}
