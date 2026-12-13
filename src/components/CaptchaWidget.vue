<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import VueHcaptcha from '@hcaptcha/vue3-hcaptcha'
import { resolveHcaptchaLanguage } from '@/lib/utils'

/**
 * Thin wrapper around `@hcaptcha/vue3-hcaptcha` for consistent CAPTCHA integration.
 *
 * Supports `v-model` for the captcha token and exposes a `reset()` method
 * so parent forms can clear the widget after submission (success or error).
 *
 * The API script bakes its language into the `hl` query parameter, and the
 * library injects that script once per document (fixed element id plus a
 * module-level load promise), so a re-render after an interface language
 * change would keep the old language. The wrapper therefore owns that reload:
 * the script and the loaded API are discarded, a fresh script is injected with
 * the new `hl`, and only then does the widget remount. The bound token goes
 * with the old widget, which no longer exists.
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
  /** Interface locale; normalised to the `hl` code hCaptcha accepts */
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

/**
 * Element id the library gives the script it injects. Reusing it keeps one
 * script in the document: the reload replaces the element instead of adding a
 * second loader whose `hl` would conflict.
 */
const HCAPTCHA_SCRIPT_ID = 'hcaptcha-api-script-id'
/** Endpoint the library loads; kept in step so both paths resolve the same API. */
const HCAPTCHA_API_URL = 'https://hcaptcha.com/1/api.js'
/** Global callback marker the library's injected script leaves behind. */
const HCAPTCHA_LOAD_MARKER = '_hcaptchaOnLoad'

/** The `hl` value the widget should render in. */
const hcaptchaLanguage = computed(() => resolveHcaptchaLanguage(props.language))

/** Whether the widget may render — false while the API reloads for a new language. */
const apiReady = ref(true)

/**
 * Whether the API is present in the document. The script defines
 * `window.hcaptcha` while it executes, so this is also the load check.
 */
function apiLoaded(): boolean {
  return Boolean((globalThis as { hcaptcha?: unknown }).hcaptcha)
}

/** Discards the loaded API so the next injection can pick a different `hl`. */
function unloadApi(): void {
  document.getElementById(HCAPTCHA_SCRIPT_ID)?.remove()
  delete (globalThis as { hcaptcha?: unknown }).hcaptcha
  delete (globalThis as unknown as Record<string, unknown>)[HCAPTCHA_LOAD_MARKER]
}

/** Injects the API script for one language and resolves once the API is usable. */
function loadApi(language: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.id = HCAPTCHA_SCRIPT_ID
    script.src = `${HCAPTCHA_API_URL}?render=explicit&hl=${encodeURIComponent(language)}`
    script.async = true
    script.defer = true
    script.addEventListener('load', () => {
      if (apiLoaded()) resolve()
      else reject(new Error('The hCaptcha API loaded without defining `hcaptcha`'))
    })
    script.addEventListener('error', () => reject(new Error('Failed to load the hCaptcha API')))
    document.head.appendChild(script)
  })
}

/** A language requested while a reload is in flight; the loop picks the latest one. */
let pendingLanguage: string | null = null
let reloading = false

/**
 * Reloads the API in `language`.
 *
 * Serialised because a reader can switch languages faster than a script loads:
 * each pass takes the most recent request, so the widget ends in the language
 * that was asked for last rather than in whichever load finished last.
 */
async function reloadApi(language: string): Promise<void> {
  pendingLanguage = language
  if (reloading) return
  reloading = true
  try {
    while (pendingLanguage !== null) {
      const next = pendingLanguage
      pendingLanguage = null

      // Unmount first: the widget's teardown still holds the old API object, so
      // removing the script underneath a live widget would orphan its iframe.
      apiReady.value = false
      modelValue.value = null
      await nextTick()

      unloadApi()
      try {
        await loadApi(next)
        apiReady.value = true
      } catch (error) {
        emit('error', error)
      }
    }
  } finally {
    reloading = false
  }
}

watch(hcaptchaLanguage, (language) => {
  void reloadApi(language)
})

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
    <VueHcaptcha
      v-if="apiReady && !modelValue"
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
