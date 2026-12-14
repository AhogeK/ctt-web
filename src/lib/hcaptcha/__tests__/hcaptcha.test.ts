import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { flushPromises } from '@vue/test-utils'
import { DEFAULT_HCAPTCHA_LANGUAGE, HCAPTCHA_SCRIPT_ID, reloadHcaptchaApi, resolveHcaptchaLanguage } from '../index'

/**
 * The globals this module and the library write. `globalThis` is a known
 * object, so a named view is enough; tests do not fabricate external input.
 */
const hcaptchaGlobal = globalThis as { hcaptcha?: unknown; _cttHcaptchaOnLoad?: () => void }

/** A loaded script plus the API object it would have defined. */
function installLoadedApi(language: string): HTMLScriptElement {
  const script = document.createElement('script')
  script.id = HCAPTCHA_SCRIPT_ID
  script.src = `https://hcaptcha.com/1/api.js?render=explicit&hl=${language}`
  document.head.appendChild(script)
  hcaptchaGlobal.hcaptcha = { render: () => 'widget' }
  return script
}

/** The replacement script currently in the document. */
function currentScript(): HTMLScriptElement {
  return document.getElementById(HCAPTCHA_SCRIPT_ID) as HTMLScriptElement
}

/** Every script tag carrying hCaptcha's id. */
function scriptTags(): NodeListOf<Element> {
  return document.querySelectorAll(`script[id="${HCAPTCHA_SCRIPT_ID}"]`)
}

/** The `hl` the replacement script was injected with. */
function currentHl(): string | null {
  return new URL(currentScript().src).searchParams.get('hl')
}

/** Lets the API define its global and the browser finish the script load. */
function finishLoad(script: HTMLScriptElement): void {
  hcaptchaGlobal.hcaptcha = { render: () => 'widget' }
  script.dispatchEvent(new Event('load'))
}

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

describe('reloadHcaptchaApi', () => {
  beforeEach(() => {
    document.querySelectorAll(`script[id="${HCAPTCHA_SCRIPT_ID}"]`).forEach((script) => script.remove())
    delete hcaptchaGlobal.hcaptcha
    delete hcaptchaGlobal._cttHcaptchaOnLoad
  })

  afterEach(() => {
    document.querySelectorAll(`script[id="${HCAPTCHA_SCRIPT_ID}"]`).forEach((script) => script.remove())
    delete hcaptchaGlobal.hcaptcha
    delete hcaptchaGlobal._cttHcaptchaOnLoad
  })

  it('replaces the script instead of adding a second one, with the new hl', async () => {
    const initial = installLoadedApi('en')

    const reload = reloadHcaptchaApi('zh')
    const replacement = currentScript()

    expect(replacement).not.toBe(initial)
    expect(initial.isConnected).toBe(false)
    expect(scriptTags()).toHaveLength(1)
    expect(currentHl()).toBe('zh')
    // The API object of the old language is gone until the replacement defines it.
    expect(hcaptchaGlobal.hcaptcha).toBeUndefined()

    finishLoad(replacement)
    await reload

    expect(scriptTags()).toHaveLength(1)
    expect(currentHl()).toBe('zh')
  })

  it('leaves the loaded script alone when the language already matches', async () => {
    const initial = installLoadedApi('zh')

    await reloadHcaptchaApi('zh')

    expect(currentScript()).toBe(initial)
    expect(scriptTags()).toHaveLength(1)
  })

  it('settles on the last requested language when switches overlap', async () => {
    installLoadedApi('en')

    const toChinese = reloadHcaptchaApi('zh')
    // The reader switches again while the Chinese script is still loading.
    const toEnglish = reloadHcaptchaApi('en')

    const chineseScript = currentScript()
    expect(currentHl()).toBe('zh')
    expect(scriptTags()).toHaveLength(1)

    finishLoad(chineseScript)
    await flushPromises()

    // The queued request has already replaced the intermediate script.
    const englishScript = currentScript()
    expect(englishScript).not.toBe(chineseScript)
    expect(scriptTags()).toHaveLength(1)
    expect(currentHl()).toBe('en')

    finishLoad(englishScript)
    await Promise.all([toChinese, toEnglish])

    expect(scriptTags()).toHaveLength(1)
    expect(currentHl()).toBe('en')
  })

  it('resolves through the script callback the API calls when it is ready', async () => {
    installLoadedApi('en')

    const reload = reloadHcaptchaApi('zh')
    const script = currentScript()
    expect(new URL(script.src).searchParams.get('onload')).toBe('_cttHcaptchaOnLoad')

    hcaptchaGlobal.hcaptcha = { render: () => 'widget' }
    hcaptchaGlobal._cttHcaptchaOnLoad?.()

    await expect(reload).resolves.toBeUndefined()
    expect(scriptTags()).toHaveLength(1)
  })

  it('serves a queued language after the previous replacement fails', async () => {
    installLoadedApi('en')

    const toChinese = reloadHcaptchaApi('zh')
    // The second switch arrives while the Chinese script is still loading.
    const toEnglish = reloadHcaptchaApi('en')
    const chineseScript = currentScript()
    expect(currentHl()).toBe('zh')

    chineseScript.dispatchEvent(new Event('error'))
    await flushPromises()

    // The failed tag is gone and the queued request produced its own script.
    const englishScript = currentScript()
    expect(englishScript).not.toBe(chineseScript)
    expect(scriptTags()).toHaveLength(1)
    expect(currentHl()).toBe('en')

    finishLoad(englishScript)
    await Promise.all([toChinese, toEnglish])

    expect(scriptTags()).toHaveLength(1)
    expect(currentHl()).toBe('en')
  })

  it('removes a failed replacement and retries cleanly afterwards', async () => {
    installLoadedApi('en')

    const failed = reloadHcaptchaApi('zh')
    currentScript().dispatchEvent(new Event('error'))
    await expect(failed).rejects.toThrow('Failed to load the hCaptcha API')

    // Nothing broken is left for the library to mistake for a load in progress.
    expect(scriptTags()).toHaveLength(0)
    expect(hcaptchaGlobal.hcaptcha).toBeUndefined()

    const retry = reloadHcaptchaApi('zh')
    const retriedScript = currentScript()
    expect(currentHl()).toBe('zh')
    finishLoad(retriedScript)
    await expect(retry).resolves.toBeUndefined()
    expect(scriptTags()).toHaveLength(1)
  })
})
