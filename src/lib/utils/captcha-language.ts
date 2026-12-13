/**
 * hCaptcha's widget language (`hl`).
 *
 * The API takes an ISO 639-1 code (`?hl=zh`), not the BCP 47 tag the interface
 * stores (`zh-CN`). A tag passed verbatim is silently ignored, which leaves the
 * widget in English, so the normalisation lives here — one mapping for the auth
 * forms that render the widget and for the wrapper that reloads the API script.
 */

/** hCaptcha's code for Simplified Chinese. */
const HCAPTCHA_CHINESE = 'zh'

/**
 * hCaptcha's own default. Also the explicit fallback for a locale it has no
 * code for: the widget stays readable rather than receiving an unknown value.
 */
export const DEFAULT_HCAPTCHA_LANGUAGE = 'en'

/**
 * Maps an interface locale onto the code hCaptcha accepts.
 *
 * Any Chinese tag (`zh`, `zh-CN`, `zh-TW`) renders the Chinese widget; every
 * other tag falls back to English, matching the application's own
 * `normalizeLocale` policy of collapsing region variants.
 *
 * @param locale - interface locale, as stored by the application
 * @returns an `hl` value hCaptcha understands
 */
export function resolveHcaptchaLanguage(locale: string | null | undefined): string {
  const tag = (locale ?? '').trim().toLowerCase()
  if (tag.startsWith('zh')) return HCAPTCHA_CHINESE
  return DEFAULT_HCAPTCHA_LANGUAGE
}
