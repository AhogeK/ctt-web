<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { z } from 'zod'
import { RouterLink } from 'vue-router'
import { RouteNames } from '@/router/route-names'
import { StrongPasswordSchema } from '@/lib/schemas/auth.schema'
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { resolveHcaptchaLanguage } from '@/lib/hcaptcha'
import { Eye, EyeOff, KeyRound } from '@lucide/vue'
import { useThemeStore } from '@/stores/theme'
import { i18n } from '@/i18n'

/** The Zod schema below runs outside setup, so validation copy resolves through the global instance. */
const t = i18n.global.t
import CaptchaWidget from '@/components/CaptchaWidget.vue'
import type { LoginResponse } from '@/lib/schemas/auth.schema'
import { usePasskeySignIn } from '../composables/usePasskeySignIn'
import { hasUsedPasskey } from '@/lib/utils/passkey-preference'

const emit = defineEmits<{
  /** Emitted when form validation passes with user login credentials */
  submit: [data: { email: string; password: string; captchaToken?: string }]
  /** Emitted when user clicks GitHub OAuth login button */
  'github-login': []
  /** Emitted when a passkey finished the ceremony and the server returned a session */
  passkey: [response: LoginResponse]
  /** Emitted when the ceremony failed; carries the server code, or `PASSKEY_CEREMONY_FAILED` */
  'passkey-error': [code: string]
}>()

const props = defineProps<{
  /** Whether the form is currently submitting (disables button + shows loading) */
  loading?: boolean
  /** hCaptcha site key from public config — widget hidden when null/undefined */
  captchaSiteKey?: string | null
}>()

/**
 * UI-only validation schema for the login form.
 *
 * deviceId is NOT included here because it's injected by the auth store
 * (not a user-facing field). The full LoginRequestSchema with deviceId
 * is applied at the API layer.
 */
const LoginFormSchema = z.object({
  email: z
    .string({ error: () => t('auth.validation.emailRequired') })
    .min(1, { error: () => t('auth.validation.emailRequired') })
    .pipe(z.email({ error: () => t('auth.validation.invalidEmail') })),
  password: StrongPasswordSchema,
})

const form = useForm({
  validationSchema: toTypedSchema(LoginFormSchema),
})

const showPassword = shallowRef(false)
const themeStore = useThemeStore()
const captchaTheme = computed(() => (themeStore.isDark ? 'dark' : 'light'))
const captchaLanguage = computed(() => resolveHcaptchaLanguage(i18n.global.locale.value))
const captchaRef = ref<InstanceType<typeof CaptchaWidget> | null>(null)
const passkey = usePasskeySignIn()
/** Whether a passkey attempt is still waiting for the reader; one at a time, but not one ever. */
let passkeyPending = false
const captchaToken = ref<string | null>(null)
const captchaError = ref(false)
const isGithubLoading = ref(false)

function onCaptchaVerify(token: string) {
  captchaToken.value = token
  captchaError.value = false
}

function onCaptchaExpire() {
  captchaToken.value = null
}

function handleGithubLogin() {
  // Block if captcha is required but not completed
  if (props.captchaSiteKey && !captchaToken.value) {
    captchaError.value = true
    return
  }
  isGithubLoading.value = true
  emit('github-login')
}

/**
 * Starts the passkey ceremony.
 *
 * @param mediation - the field's autofill (`conditional`) or the explicit button (`optional`)
 */
async function startPasskey(mediation: 'conditional' | 'optional'): Promise<void> {
  const response = await passkey.signIn(mediation)
  if (response) emit('passkey', response)
}

/**
 * Runs one passkey attempt at a time.
 *
 * The browser keeps a request suspended while the reader types, and stacking another would spend a
 * challenge from an endpoint limited per address for nothing. A settled attempt — picked, dismissed
 * or refused — releases the latch, so the reader can try again without reloading the page.
 *
 * @param mediation - the field's autofill, or the direct picker
 */
async function runPasskey(mediation: 'conditional' | 'optional'): Promise<void> {
  if (passkeyPending) return
  passkeyPending = true
  try {
    await startPasskey(mediation)
  } finally {
    passkeyPending = false
  }
}

/** Arms the field-driven ceremony when the reader reaches the username field. */
function armConditionalPasskey(): void {
  if (!passkey.conditionalSupported.value) return
  void runPasskey('conditional')
}

/**
 * Offers the passkey straight away to a reader who has used one here before.
 *
 * Asking the authenticator on every visit would open a system picker for people who hold no
 * passkey, which is worse than one extra click for the people who do. Remembering a successful use
 * separates the two, and the button below stays as the way in for anyone the guess misses.
 */
onMounted(() => {
  if (passkey.supported && hasUsedPasskey()) void runPasskey('optional')
})

// Both entry points stay: the field's autofill serves readers who start typing, and the button
// serves everyone else — including browsers that offer autofill but never mention it.
const passkeyButtonVisible = computed(() => passkey.supported)

// The view owns the wording: this component only reports which failure the ceremony hit.
watch(passkey.errorCode, (code) => {
  if (code) emit('passkey-error', code)
})

const onSubmit = form.handleSubmit((values) => {
  // Block submission if captcha is required but not completed
  if (props.captchaSiteKey && !captchaToken.value) {
    captchaError.value = true
    return
  }
  emit('submit', {
    email: values.email,
    password: values.password,
    captchaToken: captchaToken.value ?? undefined,
  })
})

// Expose form instance for parent to set field errors (e.g., AUTH_001)
defineExpose({
  form,
  captchaRef,
})
</script>

<template>
  <form @submit="onSubmit" class="flex flex-col gap-3 pt-4">
    <FormField v-slot="{ componentField }" name="email">
      <FormItem>
        <FormLabel
          class="text-sm font-emphasis text-foreground/80 dark:text-muted-foreground"
          style="font-feature-settings: 'cv01', 'ss03'"
          >{{ t('auth.common.email') }}</FormLabel
        >
        <FormControl>
          <Input
            type="email"
            :placeholder="t('auth.common.emailPlaceholder')"
            autocomplete="username webauthn"
            @focus="armConditionalPasskey"
            :class="
              cn(
                'h-10 rounded-md border border-border bg-secondary text-foreground',
                'placeholder:text-muted-foreground transition-[color,box-shadow] duration-200',
                'focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20',
                'dark:border-white/8 dark:bg-white/2 dark:text-foreground dark:placeholder:text-muted-foreground',
                'dark:focus:border-primary dark:focus:bg-white/4 dark:focus:ring-primary/25',
              )
            "
            v-bind="componentField"
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <FormField v-slot="{ componentField }" name="password">
      <FormItem>
        <div class="flex items-center justify-between">
          <FormLabel
            class="text-sm font-emphasis text-foreground/80 dark:text-muted-foreground"
            style="font-feature-settings: 'cv01', 'ss03'"
            >{{ t('auth.common.password') }}</FormLabel
          >
          <RouterLink
            :to="{ name: RouteNames.FORGOT_PASSWORD }"
            class="text-sm font-emphasis text-primary underline-offset-4 hover:text-accent hover:underline dark:text-accent dark:hover:text-accent-hover"
            style="font-feature-settings: 'cv01', 'ss03'"
          >
            {{ t('auth.login.forgotPassword') }}
          </RouterLink>
        </div>
        <div class="relative">
          <FormControl>
            <Input
              :type="showPassword ? 'text' : 'password'"
              :placeholder="t('auth.common.passwordPlaceholder')"
              autocomplete="current-password"
              :class="
                cn(
                  'h-10 rounded-md border border-border bg-secondary text-foreground',
                  'placeholder:text-muted-foreground transition-[color,box-shadow] duration-200',
                  'focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20',
                  'dark:border-white/8 dark:bg-white/2 dark:text-foreground dark:placeholder:text-muted-foreground',
                  'dark:focus:border-primary dark:focus:bg-white/4 dark:focus:ring-primary/25',
                  'pr-10',
                )
              "
              v-bind="componentField"
            />
          </FormControl>
          <button
            type="button"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
            :aria-label="
              showPassword ? t('settings.deleteAccount.hidePassword') : t('settings.deleteAccount.showPassword')
            "
            @click="showPassword = !showPassword"
          >
            <EyeOff v-if="!showPassword" class="h-4 w-4" />
            <Eye v-else class="h-4 w-4" />
          </button>
        </div>
        <FormMessage />
      </FormItem>
    </FormField>

    <CaptchaWidget
      v-if="captchaSiteKey"
      ref="captchaRef"
      v-model="captchaToken"
      :sitekey="captchaSiteKey"
      :theme="captchaTheme"
      :language="captchaLanguage"
      @verify="onCaptchaVerify"
      @expired="onCaptchaExpire"
    />
    <div class="min-h-6 text-center">
      <p
        class="text-sm text-destructive transition-opacity duration-200"
        :class="captchaError ? 'opacity-100' : 'opacity-0'"
      >
        {{ t('auth.common.captchaRequired') }}
      </p>
    </div>

    <Button
      type="submit"
      :disabled="loading"
      :class="
        cn(
          'group w-full h-10 rounded-md bg-primary text-white font-emphasis text-base',
          'shadow-lg shadow-primary/15 transition-[box-shadow,transform] duration-200',
          'active:scale-[0.98]',
        )
      "
      style="font-feature-settings: 'cv01', 'ss03'"
    >
      <svg
        v-if="loading"
        class="mr-2 h-4 w-4 animate-spin"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
        <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round" />
      </svg>
      <span class="relative z-10">{{ loading ? t('auth.login.signingIn') : t('auth.login.signIn') }}</span>
    </Button>

    <div class="relative my-2">
      <div class="absolute inset-0 flex items-center">
        <div class="w-full border-t border-border dark:border-white/8" />
      </div>
      <div class="relative flex justify-center text-xs">
        <span class="bg-secondary px-2 text-muted-foreground dark:bg-white/2 dark:text-muted-foreground">{{
          t('auth.common.or')
        }}</span>
      </div>
    </div>

    <Button
      type="button"
      variant="outline"
      :disabled="isGithubLoading"
      :class="
        cn(
          'w-full h-10 rounded-md font-emphasis text-sm',
          'border-border bg-white text-foreground!',
          'dark:border-white/8 dark:bg-white/2 dark:text-foreground!',
          'transition-[background-color,border-color] duration-200',
          'hover:bg-white! hover:border-primary!',
          'dark:hover:bg-white/5! dark:hover:border-accent/50!',
        )
      "
      style="font-feature-settings: 'cv01', 'ss03'"
      @click="handleGithubLogin"
    >
      <svg
        v-if="isGithubLoading"
        class="mr-2 h-4 w-4 animate-spin"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
        <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round" />
      </svg>
      <svg v-else class="mr-2 h-4 w-4" viewBox="0 0 16 16" fill="currentColor">
        <path
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
        />
      </svg>
      {{ isGithubLoading ? t('auth.login.connectingToGithub') : t('auth.login.continueWithGithub') }}
    </Button>

    <Button
      v-if="passkeyButtonVisible"
      type="button"
      variant="outline"
      :disabled="passkey.pending.value"
      :class="
        cn(
          'w-full h-10 rounded-md font-emphasis text-sm',
          'border-border bg-white text-foreground!',
          'dark:border-white/8 dark:bg-white/2 dark:text-foreground!',
          'transition-[background-color,border-color] duration-200',
          'hover:bg-white! hover:border-primary!',
          'dark:hover:bg-white/5! dark:hover:border-accent/50!',
        )
      "
      data-testid="passkey-sign-in"
      @click="runPasskey('optional')"
    >
      <KeyRound class="mr-2 h-4 w-4" aria-hidden="true" />
      {{ passkey.pending.value ? t('auth.login.passkeyWaiting') : t('auth.login.passkeyButton') }}
    </Button>
  </form>
</template>
