<script setup lang="ts">
import { ref, computed, toValue, watch } from 'vue'
import { RouterLink, useRouter, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { useMutation } from '@tanstack/vue-query'
import { useAuthStore } from '@/stores/auth'
import { RouteNames } from '@/router/route-names'
import { redirectQueryOf, resolvePostAuthTarget } from '@/router/post-auth-redirect'
import { markOAuthFlowStarted } from '@/lib/utils/oauth-flow'
import { isApiError, mapApiErrorCode } from '@/lib/utils/api-error'
import type { LoginResponse } from '@/lib/schemas/auth.schema'
import { useCooldown } from '@/composables/useCooldown'
import { useResendVerification } from '../composables/useResendVerification'
import { usePublicConfig } from '@/composables/usePublicConfig'
import { getGitHubAuthorizeUrl } from '@/lib/api/auth'
import LoginForm from '../components/LoginForm.vue'
import ResendVerificationCaptcha from '../components/ResendVerificationCaptcha.vue'
import type { useForm } from 'vee-validate'
import type CaptchaWidget from '@/components/CaptchaWidget.vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const { countdown, start } = useCooldown()
const { resend, countdown: resendCountdown, isPending: isResending } = useResendVerification()
const { data: publicConfig } = usePublicConfig()
const captchaSiteKey = computed(() => publicConfig.value?.captchaSiteKey ?? null)

// Form ref for setting inline field errors (AUTH_001)
const loginFormRef = ref<{
  form: ReturnType<typeof useForm>
  captchaRef: InstanceType<typeof CaptchaWidget> | null
} | null>(null)

// Dialog state for specific error scenarios
const showLockedDialog = ref(false)
const showVerificationDialog = ref(false)
const pendingEmail = ref('')
const lockCountdown = ref(0)
const captchaRef = ref<InstanceType<typeof ResendVerificationCaptcha> | null>(null)
const captchaToken = ref<string | null>(null)
const captchaError = ref(false)

watch(captchaToken, (token) => {
  if (token) captchaError.value = false
})

// Reka unmounts DialogContent while closed, so a token solved before closing would otherwise
// survive in this component and hide the freshly mounted widget on reopen.
watch(showVerificationDialog, (isOpen) => {
  captchaToken.value = null
  captchaError.value = false
  if (!isOpen) captchaRef.value?.reset()
})

const redirectQuery = computed(() => redirectQueryOf(route.query))

const mutation = useMutation({
  mutationFn: authStore.login,
  onSuccess: (result) => {
    loginFormRef.value?.captchaRef?.reset()

    // A challenge means the password was right and the account still owes a second step: the
    // store holds the challenge, no token yet, so this page only hands the reader over. `push`
    // keeps the password form one Back press away, unlike a replace.
    if (result.status === 'two-factor') {
      void router.push({ name: RouteNames.LOGIN_TWO_FACTOR, query: redirectQuery.value })
      return
    }

    void router.push(resolvePostAuthTarget(router, route.query.redirect) ?? { name: RouteNames.DASHBOARD })
  },
  onError: (error: unknown) => {
    loginFormRef.value?.captchaRef?.reset()
    if (!isApiError(error)) {
      toast.error(t('auth.errors.loginFailed'), { description: t('auth.errors.unexpected') })
      return
    }

    const errorCode = (error.data as { code?: string })?.code

    switch (errorCode) {
      case 'AUTH_001':
        // Invalid credentials - inline field error on email
        loginFormRef.value?.form.setFieldError('email', mapApiErrorCode('AUTH_001'))
        loginFormRef.value?.form.setFieldError('password', ' ')
        break

      case 'AUTH_004': {
        // Account locked - show locked dialog with countdown
        showLockedDialog.value = true
        // Parse retryAfter from ISO 8601 timestamp
        const data = error.data as { retryAfter?: string } | undefined
        if (data?.retryAfter) {
          const retryDate = new Date(data.retryAfter)
          const now = new Date()
          lockCountdown.value = Math.max(0, Math.floor((retryDate.getTime() - now.getTime()) / 1000))
        }
        break
      }

      case 'AUTH_005':
        // Account suspended
        toast.error(mapApiErrorCode('AUTH_005'))
        break

      case 'AUTH_006':
        // Email not verified - show verification dialog
        showVerificationDialog.value = true
        break

      case 'SECURITY_006':
      case 'SECURITY_007':
        // Captcha verification failed or missing
        toast.error(mapApiErrorCode(errorCode))
        break

      case 'RATE_LIMIT_001':
        // Rate limited - use existing cooldown pattern
        start()
        toast.error(mapApiErrorCode('RATE_LIMIT_001'), {
          description: `Try again in ${countdown.value}s`,
        })
        break

      default:
        // Handle 429 status code (rate limit) without specific error code
        if (error.statusCode === 429) {
          start()
          toast.error(mapApiErrorCode('rate_limit_exceeded'), {
            description: `Try again in ${countdown.value}s`,
          })
        } else {
          // Generic error fallback — never leak HTTP method/path/status
          toast.error(t('auth.errors.loginFailed'), { description: t('auth.errors.tryAgainLater') })
        }
    }
  },
})

/**
 * Finishes a passkey sign-in.
 *
 * The ceremony already proved possession and a local verification, so no second step follows: the
 * response is the same one the password path produces, and the store treats it identically.
 *
 * @param response - the sign-in response the passkey endpoint returned
 */
async function handlePasskeySignIn(response: LoginResponse): Promise<void> {
  await authStore.completeSignIn(response)
  await router.push(resolvePostAuthTarget(router, route.query.redirect) ?? { name: RouteNames.DASHBOARD })
}

/**
 * Turns a failed ceremony into one readable sentence.
 *
 * @param code - the server code, or the local marker for a ceremony the browser refused
 */
function handlePasskeyError(code: string): void {
  const message = code === 'PASSKEY_CEREMONY_FAILED' ? t('auth.errors.tryAgainLater') : mapApiErrorCode(code)
  toast.error(message)
}

const handleSubmit = (data: { email: string; password: string; captchaToken?: string }) => {
  // Store email for potential resend verification dialog
  pendingEmail.value = data.email
  mutation.mutate(data)
}

const isSubmitting = computed(() => toValue(mutation.isPending))

const githubMutation = useMutation({
  // Use 'login' explicitly to match the BIND flow's signature pattern.
  // LoginView serves the OAuth LOGIN flow only; ProfileView uses 'bind'.
  mutationFn: () => getGitHubAuthorizeUrl('login'),
  onSuccess: (data) => {
    const redirect = route.query.redirect
    if (typeof redirect === 'string' && redirect) {
      sessionStorage.setItem('oauth_redirect', redirect)
    }
    // The callback refuses tokens that arrive in a tab which never left for the provider.
    markOAuthFlowStarted()
    globalThis.location.href = data.authUrl
  },
  onError: () => {
    toast.error(t('auth.errors.githubLoginFailed'), { description: t('auth.errors.githubAuthorizeFailed') })
  },
})

const handleGitHubLogin = () => {
  githubMutation.mutate()
}

const handleResendVerification = async () => {
  if (!pendingEmail.value) return
  if (captchaSiteKey.value && !captchaToken.value) {
    captchaError.value = true
    return
  }
  await resend(pendingEmail.value, captchaToken.value ?? undefined)
  captchaRef.value?.reset()
  captchaToken.value = null
}
</script>

<template>
  <div class="mx-auto w-full max-w-sm space-y-10">
    <!-- Header -->
    <div class="space-y-4">
      <div class="flex items-center gap-2.5 lg:hidden">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white shadow-md shadow-primary/20"
        >
          <svg
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <span
          class="whitespace-nowrap text-lg font-emphasis text-foreground dark:text-foreground"
          style="font-feature-settings: 'cv01', 'ss03'"
          >Code Time Tracker</span
        >
      </div>
      <h1
        class="text-3xl font-emphasis text-foreground dark:text-foreground"
        style="font-feature-settings: 'cv01', 'ss03'; letter-spacing: -0.704px"
      >
        {{ t('auth.login.title') }}
      </h1>
      <p
        class="text-base text-muted-foreground dark:text-muted-foreground"
        style="font-feature-settings: 'cv01', 'ss03'"
      >
        {{ t('auth.login.subtitle') }}
      </p>
    </div>

    <!-- Form -->
    <LoginForm
      ref="loginFormRef"
      :loading="isSubmitting"
      :captcha-site-key="captchaSiteKey"
      @submit="handleSubmit"
      @github-login="handleGitHubLogin"
      @passkey="handlePasskeySignIn"
      @passkey-error="handlePasskeyError"
    />

    <!-- Create Account Link -->
    <div class="pt-2 text-center">
      <p class="text-sm text-muted-foreground dark:text-muted-foreground" style="font-feature-settings: 'cv01', 'ss03'">
        {{ t('auth.login.noAccount') }}
        <RouterLink
          :to="{ name: RouteNames.REGISTER }"
          class="ml-1 font-emphasis text-primary underline-offset-4 hover:text-accent hover:underline dark:text-accent dark:hover:text-accent-hover"
          style="font-feature-settings: 'cv01', 'ss03'"
        >
          {{ t('auth.login.createAccountLink') }}
        </RouterLink>
      </p>
    </div>

    <!-- Account Locked Dialog (AUTH_004) -->
    <Dialog v-model:open="showLockedDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ t('auth.locked.title') }}</DialogTitle>
          <DialogDescription>
            {{ t('auth.locked.description') }}
            <br />
            <span v-if="lockCountdown > 0">
              {{ t('auth.locked.retryInPrefix') }} <strong>{{ lockCountdown }}</strong>
              {{ t('auth.locked.retryInSuffix') }}
            </span>
            <span v-else> {{ t('auth.locked.body') }} </span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" @click="showLockedDialog = false"> {{ t('auth.common.close') }} </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Email Not Verified Dialog (AUTH_006) -->
    <Dialog v-model:open="showVerificationDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ t('auth.unverified.title') }}</DialogTitle>
          <DialogDescription>
            {{ t('auth.unverified.prefix') }} <strong>{{ pendingEmail }}</strong>
            {{ t('auth.unverified.suffix') }}
          </DialogDescription>
        </DialogHeader>
        <ResendVerificationCaptcha
          v-if="captchaSiteKey"
          ref="captchaRef"
          v-model="captchaToken"
          :sitekey="captchaSiteKey"
          :show-error="captchaError"
        />
        <DialogFooter>
          <Button variant="outline" @click="showVerificationDialog = false"> {{ t('auth.common.close') }} </Button>
          <Button :disabled="isResending || resendCountdown > 0" @click="handleResendVerification">
            {{
              isResending
                ? t('auth.resendEmail.sending')
                : resendCountdown > 0
                  ? t('auth.resendEmail.in', { seconds: resendCountdown })
                  : t('auth.resendEmail.send')
            }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
