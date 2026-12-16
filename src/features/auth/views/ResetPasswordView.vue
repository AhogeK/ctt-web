<script setup lang="ts">
import { ref, computed, toValue } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { useMutation } from '@tanstack/vue-query'
import { RouteNames } from '@/router/route-names'
import { DAILY_MAIL_QUOTA_CODE, isApiError, mapApiErrorCode } from '@/lib/utils/api-error'
import { confirmPasswordReset } from '@/lib/api/auth'
import { ResetPasswordFormSchema, type ResetPasswordForm } from '@/lib/schemas/auth.schema'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm, useFieldValue } from 'vee-validate'
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useCooldown } from '@/composables/useCooldown'
import PasswordStrengthMeter from '../components/PasswordStrengthMeter.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const { countdown, start } = useCooldown()

const router = useRouter()
const route = useRoute()

const token = computed(() => (route.query.token as string) || '')

const form = useForm<ResetPasswordForm>({
  validationSchema: toTypedSchema(ResetPasswordFormSchema),
})

const passwordValue = useFieldValue<string>('newPassword')

const mutation = useMutation({
  mutationFn: (data: { token: string; newPassword: string }) =>
    confirmPasswordReset({ token: data.token, newPassword: data.newPassword }),
  onSuccess: () => {
    toast.success(t('auth.reset.success'))
    void router.push({ name: RouteNames.LOGIN })
  },
  onError: (error: unknown) => {
    if (!isApiError(error)) {
      toast.error(t('auth.reset.failed'))
      return
    }

    const data = error.data as { code?: string } | undefined

    if (error.statusCode === 401 && data?.code === 'AUTH_003') {
      toast.error(mapApiErrorCode('AUTH_003'))
      void router.push({ name: RouteNames.FORGOT_PASSWORD })
    } else if (error.statusCode === 409 && data?.code === 'PASSWORD_SAME_AS_OLD') {
      form.setFieldError('newPassword', mapApiErrorCode('PASSWORD_SAME_AS_OLD'))
    } else if (data?.code === DAILY_MAIL_QUOTA_CODE) {
      // The daily mail budget resets at UTC midnight; no countdown can describe that wait.
      toast.error(mapApiErrorCode(DAILY_MAIL_QUOTA_CODE))
    } else if (error.statusCode === 429) {
      start()
      toast.error(t('auth.reset.tooMany'), {
        description: t('auth.reset.retryIn', { seconds: countdown.value }),
      })
    } else {
      toast.error(t('auth.reset.failed'))
    }
  },
})

const onSubmit = form.handleSubmit((values) => {
  if (!token.value) {
    toast.error(t('auth.reset.invalidLinkTitle'), {
      description: t('auth.reset.invalidLinkHint'),
    })
    return
  }
  mutation.mutate({
    token: token.value,
    newPassword: values.newPassword,
  })
})

const isSubmitting = computed(() => toValue(mutation.isPending))

// Password visibility toggle
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)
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
        {{ t('auth.reset.resetPassword') }}
      </h1>
      <p
        class="text-base text-muted-foreground dark:text-muted-foreground"
        style="font-feature-settings: 'cv01', 'ss03'"
      >
        {{ t('auth.reset.subtitle') }}
      </p>
    </div>

    <!-- Error State: No token -->
    <div v-if="!token" class="space-y-6">
      <div
        :class="
          cn(
            'flex h-16 w-16 items-center justify-center rounded-2xl',
            'bg-destructive/10 text-destructive dark:bg-destructive/15',
          )
        "
      >
        <svg
          class="h-8 w-8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      </div>
      <div class="space-y-3">
        <h1
          class="text-2xl font-emphasis text-foreground dark:text-foreground sm:text-3xl"
          style="font-feature-settings: 'cv01', 'ss03'; letter-spacing: -0.704px"
        >
          {{ t('auth.reset.invalidLinkTitle') }}
        </h1>
        <p
          class="text-base text-muted-foreground dark:text-muted-foreground"
          style="font-feature-settings: 'cv01', 'ss03'"
        >
          {{ t('auth.reset.invalidLinkHint') }}
        </p>
      </div>
      <Button
        :class="
          cn(
            'w-full h-11 rounded-md font-emphasis',
            'bg-primary text-white hover:bg-primary/90',
            'dark:bg-primary dark:hover:bg-primary/80',
          )
        "
        @click="router.push({ name: RouteNames.FORGOT_PASSWORD })"
        style="font-feature-settings: 'cv01', 'ss03'"
      >
        {{ t('auth.reset.requestNewLink') }}
      </Button>
    </div>

    <!-- Form -->
    <form v-else @submit="onSubmit" class="flex flex-col gap-3 pt-4">
      <FormField v-slot="{ componentField }" name="newPassword">
        <FormItem>
          <FormLabel
            class="text-sm font-emphasis text-foreground/80 dark:text-muted-foreground"
            style="font-feature-settings: 'cv01', 'ss03'"
            >{{ t('auth.reset.newPassword') }}</FormLabel
          >
          <div class="relative">
            <FormControl>
              <Input
                :type="showNewPassword ? 'text' : 'password'"
                :placeholder="t('auth.reset.newPasswordPlaceholder')"
                :class="
                  cn(
                    'h-11 rounded-md border border-border bg-secondary text-foreground',
                    'placeholder:text-muted-foreground transition-[color,box-shadow] duration-200',
                    'focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20',
                    'dark:border-white/8 dark:bg-white/2 dark:text-foreground dark:placeholder:text-muted-foreground',
                    'dark:focus:border-primary dark:focus:bg-white/4 dark:focus:ring-primary/25',
                  )
                "
                v-bind="componentField"
              />
            </FormControl>
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground/80 dark:text-muted-foreground dark:hover:text-secondary-foreground"
              :aria-label="
                showNewPassword ? t('settings.deleteAccount.hidePassword') : t('settings.deleteAccount.showPassword')
              "
              @click="showNewPassword = !showNewPassword"
            >
              <svg
                v-if="!showNewPassword"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
                />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
              <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
          <PasswordStrengthMeter :password="passwordValue || ''" />
          <FormMessage class="min-h-0" />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="confirmPassword">
        <FormItem>
          <FormLabel
            class="text-sm font-emphasis text-foreground/80 dark:text-muted-foreground"
            style="font-feature-settings: 'cv01', 'ss03'"
            >{{ t('auth.common.confirmPassword') }}</FormLabel
          >
          <div class="relative">
            <FormControl>
              <Input
                :type="showConfirmPassword ? 'text' : 'password'"
                :placeholder="t('auth.reset.confirmPasswordPlaceholder')"
                :class="
                  cn(
                    'h-11 rounded-md border border-border bg-secondary text-foreground',
                    'placeholder:text-muted-foreground transition-[color,box-shadow] duration-200',
                    'focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20',
                    'dark:border-white/8 dark:bg-white/2 dark:text-foreground dark:placeholder:text-muted-foreground',
                    'dark:focus:border-primary dark:focus:bg-white/4 dark:focus:ring-primary/25',
                  )
                "
                v-bind="componentField"
              />
            </FormControl>
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground/80 dark:text-muted-foreground dark:hover:text-secondary-foreground"
              :aria-label="
                showConfirmPassword ? t('settings.password.hideConfirmation') : t('settings.password.showConfirmation')
              "
              @click="showConfirmPassword = !showConfirmPassword"
            >
              <svg
                v-if="!showConfirmPassword"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"
                />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
              <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
          <FormMessage />
        </FormItem>
      </FormField>

      <Button
        type="submit"
        :disabled="isSubmitting"
        :class="
          cn(
            'group w-full h-11 mt-3 rounded-md bg-primary text-white font-emphasis text-base',
            'shadow-lg shadow-primary/25 transition-[box-shadow,transform] duration-200',
            'active:scale-[0.98]',
          )
        "
        style="font-feature-settings: 'cv01', 'ss03'"
      >
        <svg
          v-if="isSubmitting"
          class="mr-2 h-4 w-4 animate-spin"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
          <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round" />
        </svg>
        <span class="relative z-10">{{
          isSubmitting ? t('auth.reset.resetting') : t('auth.reset.resetPassword')
        }}</span>
      </Button>
    </form>

    <Button
      variant="ghost"
      :class="cn('w-full h-11 font-emphasis text-muted-foreground')"
      @click="router.push({ name: RouteNames.LOGIN })"
      style="font-feature-settings: 'cv01', 'ss03'"
    >
      {{ t('auth.common.backToSignIn') }}
    </Button>
  </div>
</template>
