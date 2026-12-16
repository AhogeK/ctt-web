<script setup lang="ts">
/**
 * Email verification warning banner.
 *
 * Displayed when the authenticated user's email is not verified.
 * Provides a resend verification button with 60-second cooldown
 * to prevent abuse (backend rate limit: 3 requests/minute).
 */
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { AlertTriangle, Mail, Loader2 } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { useEmailVerification } from '@/features/settings/composables/useEmailVerification'
import { useResendVerification } from '@/features/auth/composables/useResendVerification'
import { usePublicConfig } from '@/composables/usePublicConfig'
import ResendVerificationCaptchaDialog from '@/features/auth/components/ResendVerificationCaptchaDialog.vue'
import { cn } from '@/lib/utils'

const { t } = useI18n()
const { email, emailVerified } = useEmailVerification()

const { resend, countdown, isPending } = useResendVerification()
const { data: publicConfig } = usePublicConfig()
const captchaSiteKey = computed(() => publicConfig.value?.captchaSiteKey ?? null)
const captchaDialogOpen = ref(false)

/**
 * Shown only when the address is known to be unverified.
 *
 * `null` means the answer has not arrived: warning a verified account because its profile is
 * still loading is worse than staying quiet for the few hundred milliseconds it takes.
 */
const isVisible = computed(() => emailVerified.value === false)

const buttonLabel = computed(() => {
  if (countdown.value > 0) return t('settings.verification.resendIn', { seconds: countdown.value })
  return t('settings.verification.resend')
})

function handleResend() {
  if (!email.value) return
  if (captchaSiteKey.value) {
    captchaDialogOpen.value = true
    return
  }
  void resend(email.value)
}

async function handleCaptchaConfirm(token: string) {
  if (!email.value) return
  const ok = await resend(email.value, token)
  if (ok) captchaDialogOpen.value = false
}
</script>

<template>
  <div
    v-if="isVisible"
    role="alert"
    :class="
      cn(
        'flex items-start gap-3 rounded-lg border p-4',
        'border-warning-border bg-warning-surface text-warning',
        'dark:border-warning-border dark:bg-warning-surface dark:text-warning',
      )
    "
  >
    <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0 text-warning dark:text-warning" />
    <div class="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="space-y-1">
        <p class="text-sm font-medium">{{ t('settings.verification.title') }}</p>
        <p class="text-sm text-warning dark:text-warning/80">
          {{ t('settings.verification.description') }}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        :class="
          cn(
            'shrink-0 gap-1.5',
            'border-warning-border bg-white text-warning',
            'hover:bg-warning-surface hover:text-warning',
            'dark:border-warning-border dark:bg-warning-surface dark:text-warning',
            'dark:hover:bg-warning-surface',
          )
        "
        :disabled="isPending || countdown > 0"
        @click="handleResend"
      >
        <Loader2 v-if="isPending" class="h-4 w-4 animate-spin" />
        <Mail v-else class="h-4 w-4" />
        {{ buttonLabel }}
      </Button>
    </div>
  </div>

  <ResendVerificationCaptchaDialog
    v-if="captchaSiteKey"
    v-model:open="captchaDialogOpen"
    :email="email ?? ''"
    :sitekey="captchaSiteKey"
    :loading="isPending"
    @confirm="handleCaptchaConfirm"
  />
</template>
