<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { useMutation } from '@tanstack/vue-query'
import { useSessionStorage } from '@vueuse/core'
import { register } from '@/lib/api/auth'
import { RouteNames } from '@/router/route-names'
import { DAILY_MAIL_QUOTA_CODE, isApiError, mapApiErrorCode } from '@/lib/utils/api-error'
import { useCooldown } from '@/composables/useCooldown'
import { usePublicConfig } from '@/composables/usePublicConfig'
import { SESSION_STORAGE_KEYS } from '@/stores/auth'
import { type RegisterFormData } from '@/lib/schemas/auth.schema'
import RegisterForm from '../components/RegisterForm.vue'
import type CaptchaWidget from '@/components/CaptchaWidget.vue'

const { t } = useI18n()

const router = useRouter()
const { countdown, start } = useCooldown()
const serverErrors = ref<Record<string, string>>()
const registeredEmail = ref('')
const { data: publicConfig } = usePublicConfig()
const termsVersion = computed(() => publicConfig.value?.termsVersion ?? '')
const captchaSiteKey = computed(() => publicConfig.value?.captchaSiteKey ?? null)
const registerFormRef = ref<{
  captchaRef: InstanceType<typeof CaptchaWidget> | null
} | null>(null)
// Write to sessionStorage (tab-scoped, no history leakage) - MUST be at top-level for VueUse
const pendingEmail = useSessionStorage<string>(SESSION_STORAGE_KEYS.PENDING_VERIFICATION_EMAIL, null)

const mutation = useMutation({
  mutationFn: register,
  onSuccess: () => {
    registerFormRef.value?.captchaRef?.reset()
    serverErrors.value = undefined
    pendingEmail.value = registeredEmail.value
    router.push({ name: RouteNames.REGISTER_SUCCESS })
  },
  onError: (error: unknown) => {
    registerFormRef.value?.captchaRef?.reset()
    serverErrors.value = undefined
    if (isApiError(error)) {
      const data = error.data as { code?: string } | undefined
      if (error.statusCode === 409 && data?.code === 'USER_001') {
        serverErrors.value = { email: mapApiErrorCode('USER_001') }
      } else if (data?.code === DAILY_MAIL_QUOTA_CODE) {
        // The daily mail budget resets at UTC midnight; a countdown would promise otherwise.
        toast.error(mapApiErrorCode(DAILY_MAIL_QUOTA_CODE))
      } else if (error.statusCode === 429) {
        start()
        toast.error(mapApiErrorCode('rate_limit_exceeded'), {
          description: t('auth.errors.waitSeconds', { seconds: countdown.value }),
        })
      } else if (error.statusCode === 400 && data?.code === 'USER_008') {
        toast.error(mapApiErrorCode('USER_008'), {
          description: t('auth.errors.refreshPage'),
        })
      } else if (data?.code === 'SECURITY_006' || data?.code === 'SECURITY_007') {
        toast.error(mapApiErrorCode(data.code))
      } else {
        toast.error(t('auth.errors.registrationFailed'), { description: t('auth.errors.tryAgainLater') })
      }
    } else {
      toast.error(t('auth.errors.registrationFailed'), { description: t('auth.errors.unexpected') })
    }
  },
})

const handleSubmit = (data: RegisterFormData) => {
  registeredEmail.value = data.email
  mutation.mutate({ ...data, termsVersion: termsVersion.value })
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
        {{ t('auth.register.title') }}
      </h1>
      <p
        class="text-base text-muted-foreground dark:text-muted-foreground"
        style="font-feature-settings: 'cv01', 'ss03'"
      >
        {{ t('auth.register.subtitle') }}
      </p>
    </div>

    <!-- Form -->
    <RegisterForm
      ref="registerFormRef"
      :server-errors="serverErrors"
      :captcha-site-key="captchaSiteKey"
      @submit="handleSubmit"
    />

    <!-- Sign In Link -->
    <div class="pt-2 text-center">
      <p class="text-sm text-muted-foreground dark:text-muted-foreground" style="font-feature-settings: 'cv01', 'ss03'">
        {{ t('auth.register.haveAccount') }}
        <RouterLink
          :to="{ name: RouteNames.LOGIN }"
          class="ml-1 font-emphasis text-primary underline-offset-4 hover:text-accent hover:underline dark:text-accent dark:hover:text-accent-hover"
          style="font-feature-settings: 'cv01', 'ss03'"
        >
          {{ t('auth.register.signInLink') }}
        </RouterLink>
      </p>
    </div>
  </div>
</template>
