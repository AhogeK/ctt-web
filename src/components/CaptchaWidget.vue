<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import VueHcaptcha from '@hcaptcha/vue3-hcaptcha'
import { Button } from '@/components/ui/button'
import { getLoadedHcaptchaLanguage, reloadHcaptchaApi, resolveHcaptchaLanguage } from '@/lib/hcaptcha'

/**
 * Thin wrapper around `@hcaptcha/vue3-hcaptcha` for consistent CAPTCHA integration.
 *
 * Supports `v-model` for the captcha token and exposes a `reset()` method
 * so parent forms can clear the widget after submission (success or error).
 *
 * The widget language lives in the API script's `hl` parameter, and the library
 * injects that script only once, so a language change cannot take effect from a
 * re-render alone. The wrapper reloads the script through `@/lib/hcaptcha`,
 * keeps the widget unmounted while that happens, and drops the token that
 * belonged to the old widget.
 *
 * @example
 * ```vue
 * <CaptchaWidget v-model="captchaToken" :sitekey="siteKey" language="zh-CN" />
 * ```
 */
interface Props {
  /** hCaptcha site key from the developer dashboard */
  sitekey: string
  /** Widget color theme (defaults to hCaptcha's own default) */
  theme?: 'light' | 'dark'
  /** Widget display size */
  size?: 'normal' | 'compact' | 'invisible'
  /** Interface locale or an `hl` code; normalised to the code hCaptcha accepts */
  language?: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  /** Fired when the user successfully completes the captcha */
  verify: [token: string]
  /** Fired when a previously valid token expires */
  expire: []
  /** Fired on captcha rendering or verification errors */
  error: [error: unknown]
  /** Fired when the challenge modal is dismissed without completion */
  challengeExpired: []
}>()

/** Two-way bound captcha token — `null` when not verified or after expiry/error */
const modelValue = defineModel<string | null>()

const hcaptchaRef = ref<InstanceType<typeof VueHcaptcha> | null>(null)
const { t } = useI18n()

/** The `hl` value the widget should render in. */
const hcaptchaLanguage = computed(() => resolveHcaptchaLanguage(props.language))

/**
 * An API left in the document by an earlier route can predate the current
 * interface language: the library short-circuits on `window.hcaptcha` and never
 * re-reads the language, so the widget reconciles before it mounts.
 */
const loadedLanguage = getLoadedHcaptchaLanguage()

/** Whether the widget may render — false while the API reloads for a new language. */
const apiReady = ref(loadedLanguage === null || loadedLanguage === hcaptchaLanguage.value)

/** Whether both loader attempts failed, so the widget offers its own retry. */
const loadFailed = ref(false)

onMounted(() => {
  if (!apiReady.value) void switchLanguage(hcaptchaLanguage.value)
})

/**
 * Switches the whole widget over to `language`.
 *
 * The order matters: the widget unmounts before its script is removed (its
 * teardown still holds the old API object), and the bound token is discarded
 * because it was issued for a widget that no longer exists. The retry belongs
 * here: the library's load promise is settled once, so a remount after a failed
 * replacement would call `render` before the new script defines the API.
 */
async function switchLanguage(language: string): Promise<void> {
  loadFailed.value = false
  apiReady.value = false
  modelValue.value = null
  await nextTick()
  try {
    await reloadHcaptchaApi(language)
  } catch (firstError) {
    try {
      await reloadHcaptchaApi(language)
    } catch {
      emit('error', firstError)
      // Keep the widget unmounted: remounting now would let the library render
      // against an undefined API and leave no captcha for the form to submit.
      loadFailed.value = true
      return
    }
  }
  apiReady.value = true
}

watch(hcaptchaLanguage, (language) => {
  void switchLanguage(language)
})

/** Retries the current language through the loader after a double failure. */
function retryLoad(): void {
  void switchLanguage(hcaptchaLanguage.value)
}

function onVerify(token: string) {
  modelValue.value = token
  emit('verify', token)
}

function onExpire() {
  modelValue.value = null
  emit('expire')
}

function onError(error: unknown) {
  modelValue.value = null
  emit('error', error)
}

function onChallengeExpired() {
  modelValue.value = null
  emit('challengeExpired')
}

defineExpose({
  /** Reset the hCaptcha widget and clear the bound token */
  reset: () => {
    hcaptchaRef.value?.reset()
    modelValue.value = null
  },
})
</script>

<template>
  <div class="flex justify-center">
    <div v-if="loadFailed" class="flex flex-col items-center gap-2 text-center" role="alert">
      <p class="text-sm text-destructive">{{ t('auth.common.captchaLoadFailed') }}</p>
      <Button type="button" variant="outline" size="sm" @click="retryLoad">
        {{ t('auth.common.tryAgain') }}
      </Button>
    </div>
    <VueHcaptcha
      v-else-if="apiReady && !modelValue"
      ref="hcaptchaRef"
      :key="`${theme}-${hcaptchaLanguage}`"
      :sitekey="sitekey"
      :theme="theme"
      :size="size"
      :language="hcaptchaLanguage"
      :sentry="false"
      @verify="onVerify"
      @expired="onExpire"
      @error="onError"
      @challengeExpired="onChallengeExpired"
    />
  </div>
</template>
