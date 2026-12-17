import { test, expect, type Page } from '@playwright/test'

/**
 * First-visit locale detection with no stored preference.
 *
 * A visitor landing for the first time has an empty `ctt.locale`. The interface must
 * already be in the language the browser asks for on the first painted frame — the
 * catalogue is loaded before mount, so there is no English frame for a Chinese visitor.
 * Each describe runs in a fresh context with its own browser locale, so no test can
 * inherit another's storage.
 */

type FirstPaint = { text: string | null; lang: string | null }

declare global {
  interface Window {
    __firstPaint?: FirstPaint
  }
}

/** Record the first non-empty `#app` render, before any later locale switch could hide a flash. */
async function installFirstPaintProbe(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const result: FirstPaint = { text: null, lang: null }
    window.__firstPaint = result
    const check = () => {
      const text = document.querySelector('#app')?.textContent?.trim() ?? ''
      if (text && result.text === null) {
        result.text = text
        result.lang = document.documentElement.getAttribute('lang')
      }
    }
    new MutationObserver(check).observe(document, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['lang'],
    })
    check()
  })
}

async function firstPaint(page: Page): Promise<FirstPaint> {
  return page.evaluate(() => window.__firstPaint ?? { text: null, lang: null })
}

test.describe('first visit — zh-CN browser', () => {
  test.use({ locale: 'zh-CN' })

  test('paints Chinese with <html lang="zh-CN"> before any English frame', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', {
        get: () => ['zh-CN', 'zh'],
        configurable: true,
      })
    })
    await installFirstPaintProbe(page)
    await page.goto('/')

    await expect(page.getByTestId('marketing-cta')).toHaveText('登录')
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')

    const paint = await firstPaint(page)
    expect(paint.lang).toBe('zh-CN')
    expect(paint.text ?? '').toContain('看清你的编码时间')
    expect(paint.text ?? '').not.toContain('Know where your coding time')
  })
})

test.describe('first visit — zh-TW browser', () => {
  test.use({ locale: 'zh-TW' })

  test('collapses zh-TW onto the shipped Chinese catalogue', async ({ page }) => {
    await installFirstPaintProbe(page)
    await page.goto('/')

    await expect(page.getByTestId('marketing-cta')).toHaveText('登录')
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    expect((await firstPaint(page)).lang).toBe('zh-CN')
  })
})

test.describe('first visit — zh-Hans-CN browser', () => {
  test.use({ locale: 'zh-CN' })

  test('collapses zh-Hans-CN onto the shipped Chinese catalogue', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', {
        get: () => ['zh-Hans-CN', 'zh'],
        configurable: true,
      })
    })
    await installFirstPaintProbe(page)
    await page.goto('/')

    await expect(page.getByTestId('marketing-cta')).toHaveText('登录')
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    expect((await firstPaint(page)).lang).toBe('zh-CN')
  })
})

test.describe('first visit — en-US browser', () => {
  test.use({ locale: 'en-US' })

  test('stays English', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', {
        get: () => ['en-US', 'en'],
        configurable: true,
      })
    })
    await installFirstPaintProbe(page)
    await page.goto('/')

    await expect(page.getByTestId('marketing-cta')).toHaveText('Sign in')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    const paint = await firstPaint(page)
    expect(paint.lang).toBe('en')
    expect(paint.text ?? '').toContain('Know where your coding time')
  })
})

test.describe('first visit — empty language list', () => {
  test.use({ locale: 'zh-TW' })

  test('falls back to navigator.language', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'languages', { get: () => [], configurable: true })
    })
    await page.goto('/')

    await expect(page.getByTestId('marketing-cta')).toHaveText('登录')
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  })
})

test.describe('stored preference wins', () => {
  test.use({ locale: 'zh-CN' })

  test('an explicit English choice beats a Chinese browser', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ctt.locale', 'en'))
    await installFirstPaintProbe(page)
    await page.goto('/')

    await expect(page.getByTestId('marketing-cta')).toHaveText('Sign in')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect((await firstPaint(page)).lang).toBe('en')
  })

  test.describe('with an English browser', () => {
    test.use({ locale: 'en-US' })

    test('an explicit Chinese choice beats an English browser', async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('ctt.locale', 'zh-CN'))
      await installFirstPaintProbe(page)
      await page.goto('/')

      await expect(page.getByTestId('marketing-cta')).toHaveText('登录')
      await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
      expect((await firstPaint(page)).lang).toBe('zh-CN')
    })
  })
})
