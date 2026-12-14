/**
 * hCaptcha language and API-script ownership.
 *
 * The API script bakes the widget language into its `hl` query parameter, and
 * `@hcaptcha/vue3-hcaptcha` injects that script once per document under a fixed
 * element id (with a module-level load promise). Changing the language prop
 * therefore cannot change the language: the tag is already there and the API
 * already loaded. Both halves of the fix live here, so the auth forms, the
 * widget wrapper and the tests share one mapping and one loader.
 */

/** hCaptcha's code for Simplified Chinese. */
const HCAPTCHA_CHINESE = 'zh'

/**
 * hCaptcha's own default. Also the explicit fallback for a locale it has no
 * code for: the widget stays readable rather than receiving an unknown value.
 */
export const DEFAULT_HCAPTCHA_LANGUAGE = 'en'

/**
 * Element id the library gives the script it injects. Reusing it keeps one
 * script in the document: a reload replaces the element instead of adding a
 * second loader whose `hl` would conflict.
 */
export const HCAPTCHA_SCRIPT_ID = 'hcaptcha-api-script-id'

/** Endpoint the library loads; kept in step so both paths resolve the same API. */
const HCAPTCHA_API_URL = 'https://hcaptcha.com/1/api.js'

/** Global the replacement script calls once the API is ready. */
const HCAPTCHA_ONLOAD = '_cttHcaptchaOnLoad'

/**
 * Maps an interface locale onto the code hCaptcha accepts.
 *
 * hCaptcha takes an ISO 639-1 code (`hl=zh`), not the BCP 47 tag the interface
 * stores (`zh-CN`); a tag passed verbatim is silently ignored and the widget
 * stays English. Any Chinese tag renders the Chinese widget; every other tag
 * falls back to English, matching the application's own `normalizeLocale`
 * policy of collapsing region variants.
 *
 * @param locale - interface locale, as stored by the application
 * @returns an `hl` value hCaptcha understands
 */
export function resolveHcaptchaLanguage(locale: string | null | undefined): string {
  const tag = (locale ?? '').trim().toLowerCase()
  if (tag.startsWith('zh')) return HCAPTCHA_CHINESE
  return DEFAULT_HCAPTCHA_LANGUAGE
}

type HcaptchaGlobals = Record<string, unknown>

/** Global object, typed once so the hCaptcha entries can be written and cleared. */
const hcaptchaGlobals = globalThis as HcaptchaGlobals

/**
 * Whether the API is present in the document. The script defines
 * `window.hcaptcha` while it executes, so this is also the load check.
 */
function apiLoaded(): boolean {
  return Boolean(hcaptchaGlobals.hcaptcha)
}

/** The `hl` value baked into an existing script, when it has one. */
function loadedLanguage(script: Element): string | null {
  const { src } = script as HTMLScriptElement
  if (!src) return null
  return new URL(src).searchParams.get('hl')
}

/**
 * The language of the API already loaded in the document.
 *
 * A widget mounted later on another route inherits whatever script the previous
 * route left behind; the library short-circuits on `window.hcaptcha` and never
 * re-reads the language, so a mount has to compare this value with its own.
 *
 * @returns the loaded `hl`, or `null` when no API is loaded (a first mount,
 * where the library injects the script with the current language itself)
 */
export function getLoadedHcaptchaLanguage(): string | null {
  const script = document.getElementById(HCAPTCHA_SCRIPT_ID)
  if (!script || !apiLoaded()) return null
  return loadedLanguage(script)
}

/** Discards the API script and the API object it defined. */
function unloadHcaptchaApi(): void {
  document.getElementById(HCAPTCHA_SCRIPT_ID)?.remove()
  delete hcaptchaGlobals.hcaptcha
  delete hcaptchaGlobals[HCAPTCHA_ONLOAD]
}

/**
 * Injects the API script in `language`.
 *
 * Resolves when the API has defined `window.hcaptcha`, which the real script
 * does from inside its own onload callback — the same signal the library waits
 * for. The script's `load` event is only a shortcut for an API that defines the
 * global synchronously; it never rejects on its own, so a late definition still
 * settles through the callback.
 */
function injectHcaptchaApi(language: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (error?: Error): void => {
      if (settled) return
      settled = true
      delete hcaptchaGlobals[HCAPTCHA_ONLOAD]
      if (error) reject(error)
      else if (apiLoaded()) resolve()
      else reject(new Error('The hCaptcha API loaded without defining `hcaptcha`'))
    }

    hcaptchaGlobals[HCAPTCHA_ONLOAD] = () => finish()

    const params = new URLSearchParams({
      render: 'explicit',
      onload: HCAPTCHA_ONLOAD,
      hl: language,
    })
    const script = document.createElement('script')
    script.id = HCAPTCHA_SCRIPT_ID
    script.src = `${HCAPTCHA_API_URL}?${params.toString()}`
    script.async = true
    script.defer = true
    script.addEventListener('load', () => {
      if (apiLoaded()) finish()
    })
    script.addEventListener('error', () => finish(new Error('Failed to load the hCaptcha API')))
    document.head.appendChild(script)
  })
}

/** A language requested while a reload is in flight; the loop picks the latest. */
let pendingLanguage: string | null = null
let reloading: Promise<void> | null = null

/**
 * Loads the API in `language`, replacing any script already in the document.
 *
 * Serialised because a reader can switch languages faster than a script loads:
 * each pass takes the most recent request, so the widget ends in the language
 * asked for last rather than in whichever load finished last. Idempotent: the
 * document keeps exactly one script, and a request for the language that is
 * already loaded leaves that script untouched.
 *
 * @param language - an `hl` code returned by {@link resolveHcaptchaLanguage}
 * @returns a promise that resolves once the API for the latest request is usable
 */
export function reloadHcaptchaApi(language: string): Promise<void> {
  pendingLanguage = language
  if (!reloading) {
    reloading = drainReloads().finally(() => {
      reloading = null
    })
  }
  return reloading
}

async function drainReloads(): Promise<void> {
  while (pendingLanguage !== null) {
    const language = pendingLanguage
    pendingLanguage = null

    const current = document.getElementById(HCAPTCHA_SCRIPT_ID)
    if (current && apiLoaded() && loadedLanguage(current) === language) continue

    unloadHcaptchaApi()
    try {
      await injectHcaptchaApi(language)
    } catch (error) {
      // A failed script must not stay: the library treats its element id as
      // "already loading" and would never inject again, and a half-executed
      // script may have left a broken global behind.
      unloadHcaptchaApi()
      if (pendingLanguage === null || pendingLanguage === language) {
        pendingLanguage = null
        throw error
      }
      // A newer language is queued; the shared promise serves it, so this
      // failure does not reach the callers waiting on the final language.
    }
  }
}
