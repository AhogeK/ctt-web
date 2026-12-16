<script setup lang="ts">
import { ref, shallowRef, watch, computed } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm, useFieldValue } from 'vee-validate'
import { RegisterFormSchema, type RegisterFormData } from '@/lib/schemas/auth.schema'
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { resolveHcaptchaLanguage } from '@/lib/hcaptcha'
import PasswordStrengthMeter from './PasswordStrengthMeter.vue'
import TermsDialog from './TermsDialog.vue'
import { Eye, EyeOff } from '@lucide/vue'
import { useThemeStore } from '@/stores/theme'
import CaptchaWidget from '@/components/CaptchaWidget.vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  /** Server-side field errors mapped to field names */
  serverErrors?: Record<string, string>
  /** hCaptcha site key from public config — widget hidden when null/undefined */
  captchaSiteKey?: string | null
}>()

const emit = defineEmits<{
  /** Emitted when form validation passes with user registration data (without termsVersion) */
  submit: [data: RegisterFormData]
}>()

const form = useForm({
  validationSchema: toTypedSchema(RegisterFormSchema),
  initialValues: {
    agreedToTerms: false,
  },
})

const showPassword = shallowRef(false)
const showConfirmPassword = shallowRef(false)
const showTerms = shallowRef(false)
const { t, locale } = useI18n()
const themeStore = useThemeStore()
const captchaTheme = computed(() => (themeStore.isDark ? 'dark' : 'light'))
const captchaLanguage = computed(() => resolveHcaptchaLanguage(locale.value))
const captchaRef = ref<InstanceType<typeof CaptchaWidget> | null>(null)
const captchaToken = ref<string | null>(null)
const captchaError = ref(false)

function onCaptchaVerify(token: string) {
  captchaToken.value = token
  captchaError.value = false
}

function onCaptchaExpire() {
  captchaToken.value = null
}

const passwordValue = useFieldValue<string>('password')

// Valid field names for server errors
const VALID_FIELDS = ['email', 'displayName', 'password', 'confirmPassword'] as const

// Apply server errors to form fields when they arrive
watch(
  () => props.serverErrors,
  (errors) => {
    if (!errors) return
    for (const [field, message] of Object.entries(errors)) {
      if (VALID_FIELDS.includes(field as (typeof VALID_FIELDS)[number])) {
        form.setFieldError(field as (typeof VALID_FIELDS)[number], message)
      }
    }
  },
  { immediate: true },
)

const onSubmit = form.handleSubmit((values) => {
  // Block submission if captcha is required but not completed
  if (props.captchaSiteKey && !captchaToken.value) {
    captchaError.value = true
    return
  }
  emit('submit', {
    email: values.email,
    displayName: values.displayName,
    password: values.password,
    captchaToken: captchaToken.value ?? undefined,
  })
})

defineExpose({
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
            autocomplete="email"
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

    <FormField v-slot="{ componentField }" name="displayName">
      <FormItem>
        <FormLabel
          class="text-sm font-emphasis text-foreground/80 dark:text-muted-foreground"
          style="font-feature-settings: 'cv01', 'ss03'"
          >{{ t('auth.register.displayName') }}</FormLabel
        >
        <FormControl>
          <Input
            :placeholder="t('auth.register.displayNamePlaceholder')"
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
        <FormLabel
          class="text-sm font-emphasis text-foreground/80 dark:text-muted-foreground"
          style="font-feature-settings: 'cv01', 'ss03'"
          >{{ t('auth.common.password') }}</FormLabel
        >
        <div class="relative">
          <FormControl>
            <Input
              :type="showPassword ? 'text' : 'password'"
              :placeholder="t('auth.register.passwordPlaceholder')"
              autocomplete="new-password"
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
        <PasswordStrengthMeter :password="passwordValue ?? ''" />
        <FormMessage />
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
              :placeholder="t('auth.register.confirmPasswordPlaceholder')"
              autocomplete="new-password"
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
              showConfirmPassword ? t('settings.password.hideConfirmation') : t('settings.password.showConfirmation')
            "
            @click="showConfirmPassword = !showConfirmPassword"
          >
            <EyeOff v-if="!showConfirmPassword" class="h-4 w-4" />
            <Eye v-else class="h-4 w-4" />
          </button>
        </div>
        <FormMessage />
      </FormItem>
    </FormField>

    <FormField v-slot="{ value, handleChange }" name="agreedToTerms">
      <FormItem>
        <div class="flex items-start gap-2">
          <FormControl>
            <Checkbox :checked="value" @update:model-value="handleChange" class="mt-0.5 cursor-pointer" />
          </FormControl>
          <div class="grid gap-1.5 leading-tight">
            <FormLabel class="text-sm font-normal text-foreground/80 dark:text-muted-foreground">
              {{ t('auth.register.termsPrefix') }}
              <button
                type="button"
                class="cursor-pointer text-primary hover:text-accent underline transition-colors"
                @click="showTerms = true"
              >
                {{ t('auth.terms.title') }}
              </button>
            </FormLabel>
          </div>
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
      :class="
        cn(
          'group w-full h-10 rounded-md bg-primary text-white font-emphasis text-base',
          'shadow-lg shadow-primary/15 transition-[box-shadow,transform] duration-200',
          'active:scale-[0.98]',
        )
      "
      style="font-feature-settings: 'cv01', 'ss03'"
    >
      <span class="relative z-10">{{ t('auth.register.createAccount') }}</span>
    </Button>
  </form>
  <TermsDialog v-if="showTerms" v-model:open="showTerms" :read-only="true" />
</template>
