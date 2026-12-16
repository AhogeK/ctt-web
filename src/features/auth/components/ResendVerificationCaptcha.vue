<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import CaptchaWidget from '@/components/CaptchaWidget.vue'
import { resolveHcaptchaLanguage } from '@/lib/hcaptcha'
import { useThemeStore } from '@/stores/theme'

/**
 * hCaptcha widget for the resend-verification flow.
 *
 * Wraps `CaptchaWidget` with the shared theme/language wiring and the
 * "captcha required" validation message, and exposes `reset()` so callers can
 * clear the single-use token after each attempt.
 */
defineProps<{
  /** hCaptcha site key from public config */
  sitekey: string
  /** Whether to show the "complete the captcha" validation message */
  showError?: boolean
}>()

/** Two-way bound captcha token — `null` when not verified or after reset. */
const token = defineModel<string | null>({ default: null })

const { locale } = useI18n()
const themeStore = useThemeStore()
const captchaRef = ref<InstanceType<typeof CaptchaWidget> | null>(null)

const theme = computed<'light' | 'dark'>(() => (themeStore.isDark ? 'dark' : 'light'))
const language = computed(() => resolveHcaptchaLanguage(locale.value))

defineExpose({
  /** Reset the hCaptcha widget and clear the bound token */
  reset: () => {
    captchaRef.value?.reset()
    token.value = null
  },
})
</script>

<template>
  <div class="space-y-2">
    <CaptchaWidget ref="captchaRef" v-model="token" :sitekey="sitekey" :theme="theme" :language="language" />
    <p v-if="showError" class="text-center text-sm text-destructive">
      {{ $t('auth.common.captchaRequired') }}
    </p>
  </div>
</template>
