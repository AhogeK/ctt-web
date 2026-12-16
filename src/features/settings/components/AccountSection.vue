<script setup lang="ts">
/**
 * Account section component for ProfileView.
 *
 * Displays user email (with verification badge), display name,
 * registration time, and email change management actions.
 */
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePublicConfig } from '@/composables/usePublicConfig'
import { useAuthStore } from '@/stores/auth'
import { useEmailStatus } from '@/features/settings/composables/useEmailStatus'
import { useEmailVerification } from '@/features/settings/composables/useEmailVerification'
import { useEmailChange } from '@/features/settings/composables/useEmailChange'
import { useResendVerification } from '@/features/auth/composables/useResendVerification'
import { useSetPassword } from '@/features/settings/composables/useSetPassword'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn, formatDate } from '@/lib/utils'
import SetPasswordDialog from './SetPasswordDialog.vue'
import { SETTINGS_ACTION_BUTTON_CLASS } from './action-button'
import DisplayNameDialog from './DisplayNameDialog.vue'
import ResendVerificationCaptchaDialog from '@/features/auth/components/ResendVerificationCaptchaDialog.vue'

const authStore = useAuthStore()
const { t } = useI18n()
const { data: emailStatus } = useEmailStatus()
const { isDialogOpen } = useEmailChange()
const { resend, countdown, isPending: isResendPending } = useResendVerification()

/** Shared dialog state from useSetPassword composable */
const { isDialogOpen: isSetPasswordDialogOpen } = useSetPassword()

/** Whether the display-name dialog is open. */
const isDisplayNameDialogOpen = ref(false)

/**
 * The published terms version, fetched only when the profile has not supplied one.
 *
 * The server's copy of the account is authoritative; the public config is what a reader sees
 * before the profile request lands, so the row is never blank on first paint.
 */
const { data: publicConfig } = usePublicConfig(computed(() => authStore.termsVersion === null))
const termsVersionLabel = computed(() => authStore.termsVersion ?? publicConfig.value?.termsVersion ?? '—')
const captchaSiteKey = computed(() => publicConfig.value?.captchaSiteKey ?? null)
const captchaDialogOpen = ref(false)

/** Label for the password button based on detection state */
const passwordButtonLabel = computed(() => {
  return authStore.hasPassword ? t('settings.account.changePassword') : t('settings.account.setPassword')
})

/** Shared action button styling for outline buttons in the account section */
// One source for the address and its verification state, shared with the banner above: two
// sources let a verified account show "Email not verified" over its own "Verified" badge.
const { email, emailVerified, isPending: isEmailStatusPending } = useEmailVerification()
const emailChangePending = computed(() => emailStatus.value?.emailChangePending ?? false)
const pendingNewEmail = computed(() => emailStatus.value?.pendingNewEmail ?? null)

/** Whether the profile has not answered yet, which is not the same as a missing value. */
const isProfilePending = computed(() => authStore.profileStatus === 'idle' || authStore.profileStatus === 'loading')
const displayName = computed(() => authStore.displayName ?? '—')

/**
 * Asks for the profile when nothing has asked yet.
 *
 * A start-up refresh that was rate limited keeps the session without fetching the profile, and a
 * fetch that failed leaves the previous answer missing: without this the rows would pulse, or sit
 * on a dash, for as long as the tab stays open.
 */
onMounted(() => {
  if (authStore.profileStatus === 'idle' || authStore.profileStatus === 'failed') {
    void authStore.fetchUserProfile()
  }
})

// A registration is a date, not a moment: the seconds of `formatDateTime` are noise here.
const formattedRegistrationTime = computed(() => (authStore.createdAt ? formatDate(authStore.createdAt) : '—'))

const sectionLabelClass = 'text-sm font-medium text-muted-foreground dark:text-muted-foreground'
const sectionValueClass = 'text-sm text-foreground dark:text-foreground'

function handleOpenChangeDialog() {
  isDialogOpen.value = true
}

function handleResendVerification() {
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

function handleOpenSetPasswordDialog() {
  isSetPasswordDialogOpen.value = true
}

/**
 * Refreshes the user profile so `hasPassword` reflects the newly-set password,
 * which flips the password button label from "Set Password" to "Change Password".
 */
function handleSetPasswordSuccess() {
  void authStore.fetchUserProfile()
}
</script>

<template>
  <div data-surface="card" class="rounded-lg border border-border dark:border-white/8 bg-muted dark:bg-card p-6">
    <h2 class="text-lg font-medium text-foreground dark:text-foreground mb-4">{{ t('settings.account.title') }}</h2>

    <!-- A definition table: one label column, one value column, and the row's action in a column
         of its own, so every action lands on the same vertical line. -->
    <div class="flex flex-col divide-y divide-border dark:divide-white/8">
      <!-- Email -->
      <div
        class="flex flex-col gap-1.5 py-3.5 first:pt-0 sm:grid sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
      >
        <span :class="sectionLabelClass">{{ t('settings.account.email') }}</span>
        <div class="flex flex-wrap items-center gap-2">
          <span v-if="isEmailStatusPending" :class="cn(sectionValueClass, 'animate-pulse')">
            {{ t('settings.account.loading') }}
          </span>
          <span v-else :class="sectionValueClass">{{ email }}</span>
          <Badge
            v-if="!isEmailStatusPending && emailVerified === true"
            variant="default"
            class="bg-success text-white dark:bg-success"
          >
            {{ t('settings.account.verified') }}
          </Badge>
          <Badge
            v-else-if="!isEmailStatusPending && emailVerified === false"
            variant="secondary"
            class="bg-warning-surface text-warning dark:bg-warning-surface dark:text-warning"
          >
            {{ t('settings.account.unverified') }}
          </Badge>
        </div>
        <div class="flex flex-wrap items-center gap-2 sm:justify-end">
          <Button variant="outline" :class="SETTINGS_ACTION_BUTTON_CLASS" @click="handleOpenChangeDialog">
            {{ t('settings.account.changeEmail') }}
          </Button>
          <Button
            v-if="emailVerified === false"
            variant="outline"
            :class="SETTINGS_ACTION_BUTTON_CLASS"
            :disabled="isResendPending || countdown > 0"
            data-testid="verify-email-button"
            @click="handleResendVerification"
          >
            <template v-if="isResendPending">{{ t('settings.account.sending') }}</template>
            <template v-else-if="countdown > 0">{{ t('settings.account.resendIn', { seconds: countdown }) }}</template>
            <template v-else>{{ t('settings.account.verifyEmail') }}</template>
          </Button>
        </div>
      </div>

      <!-- Pending email change -->
      <div
        v-if="emailChangePending && pendingNewEmail"
        class="rounded-md border border-warning-border bg-warning-surface p-3 dark:border-warning-border dark:bg-warning-surface"
        data-testid="email-change-pending"
      >
        <p class="text-sm text-warning dark:text-warning">
          {{ t('settings.account.emailChangePending') }}
          <span class="font-medium">{{ pendingNewEmail }}</span>
        </p>
        <p class="mt-1 text-xs text-warning dark:text-warning">{{ t('settings.account.checkInbox') }}</p>
      </div>

      <!-- Display name -->
      <div
        class="flex flex-col gap-1.5 py-3.5 sm:grid sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
      >
        <span :class="sectionLabelClass">{{ t('settings.account.displayName') }}</span>
        <span :class="cn(sectionValueClass, isProfilePending && 'animate-pulse')" data-testid="account-display-name">
          {{ isProfilePending ? t('settings.account.loading') : displayName }}
        </span>
        <div class="flex items-center sm:justify-end">
          <Button
            variant="outline"
            :class="SETTINGS_ACTION_BUTTON_CLASS"
            data-testid="edit-display-name"
            @click="isDisplayNameDialogOpen = true"
          >
            {{ t('settings.account.editDisplayName') }}
          </Button>
        </div>
      </div>

      <!-- Password -->
      <div
        class="flex flex-col gap-1.5 py-3.5 sm:grid sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
      >
        <span :class="sectionLabelClass">{{ t('settings.account.password') }}</span>
        <span :class="sectionValueClass" data-testid="account-password-state">
          {{ authStore.hasPassword ? t('settings.account.passwordSet') : t('settings.account.passwordNotSet') }}
        </span>
        <div class="flex items-center sm:justify-end">
          <Button
            variant="outline"
            :class="SETTINGS_ACTION_BUTTON_CLASS"
            data-testid="set-password-button"
            @click="handleOpenSetPasswordDialog"
          >
            {{ passwordButtonLabel }}
          </Button>
        </div>
      </div>

      <!-- Registration time -->
      <div
        class="flex flex-col gap-1.5 py-3.5 sm:grid sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
      >
        <span :class="sectionLabelClass">{{ t('settings.account.registered') }}</span>
        <span :class="cn(sectionValueClass, isProfilePending && 'animate-pulse')" data-testid="account-registered">
          {{ isProfilePending ? t('settings.account.loading') : formattedRegistrationTime }}
        </span>
        <span aria-hidden="true" />
      </div>

      <!-- Terms version on record -->
      <div
        class="flex flex-col gap-1.5 py-3.5 last:pb-0 sm:grid sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:gap-4"
      >
        <span :class="sectionLabelClass">{{ t('settings.account.termsVersion') }}</span>
        <span :class="sectionValueClass" data-testid="account-terms-version">{{ termsVersionLabel }}</span>
        <span aria-hidden="true" />
      </div>
    </div>
  </div>

  <SetPasswordDialog
    :open="isSetPasswordDialogOpen"
    :has-password="authStore.hasPassword"
    @update:open="isSetPasswordDialogOpen = $event"
    @success="handleSetPasswordSuccess"
  />

  <DisplayNameDialog
    :open="isDisplayNameDialogOpen"
    :current-name="authStore.displayName ?? ''"
    @update:open="isDisplayNameDialogOpen = $event"
  />

  <ResendVerificationCaptchaDialog
    v-if="captchaSiteKey"
    v-model:open="captchaDialogOpen"
    :email="email ?? ''"
    :sitekey="captchaSiteKey"
    :loading="isResendPending"
    @confirm="handleCaptchaConfirm"
  />
</template>
