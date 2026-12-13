import { describe, expect, it } from 'vitest'
import { DEFAULT_HCAPTCHA_LANGUAGE, resolveHcaptchaLanguage } from '../captcha-language'

describe('resolveHcaptchaLanguage', () => {
  it('maps the Chinese locale onto the ISO 639-1 code hCaptcha accepts', () => {
    // `zh-CN` is the application tag; hCaptcha only understands `zh`, and the
    // difference is exactly what kept the widget in English.
    expect(resolveHcaptchaLanguage('zh-CN')).toBe('zh')
    expect(resolveHcaptchaLanguage('zh-TW')).toBe('zh')
  })

  it('maps English onto its own code', () => {
    expect(resolveHcaptchaLanguage('en')).toBe('en')
  })

  it('falls back explicitly for anything else', () => {
    expect(resolveHcaptchaLanguage('fr')).toBe(DEFAULT_HCAPTCHA_LANGUAGE)
    expect(resolveHcaptchaLanguage('')).toBe(DEFAULT_HCAPTCHA_LANGUAGE)
    expect(resolveHcaptchaLanguage(null)).toBe(DEFAULT_HCAPTCHA_LANGUAGE)
    expect(resolveHcaptchaLanguage(undefined)).toBe(DEFAULT_HCAPTCHA_LANGUAGE)
  })
})
