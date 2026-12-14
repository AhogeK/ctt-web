import { test, expect, type Page } from '@playwright/test'
import { mockAuthApis, okEnvelope } from '../utils/auth-helpers.js'

/**
 * The widget language follows the interface language.
 *
 * hCaptcha reads its language from the API script's `hl` parameter, not from
 * the widget call, and `@hcaptcha/vue3-hcaptcha` injects that script only once.
 * Changing the interface language therefore has to replace the script; this
 * spec proves the second request carries `hl=zh` and that the document keeps a
 * single hCaptcha script instead of layering a second loader beside the first.
 *
 * The API script itself is intercepted: the assertion is about the URL the app
 * asks for, and a stand-in keeps the run offline and independent of hCaptcha's
 * availability.
 */
const HCAPTCHA_TEST_SITEKEY = '10000000-ffff-ffff-ffff-000000000001'
const HCAPTCHA_API_URL = /https:\/\/hcaptcha\.com\/1\/api\.js/
const HCAPTCHA_SCRIPT = 'script#hcaptcha-api-script-id'

/**
 * Answers every hCaptcha API load with a minimal stand-in and records the
 * requested URLs, in order. The stand-in defines the global the library calls
 * and fires both load callbacks so either loader can settle.
 */
async function stubHcaptchaApi(page: Page): Promise<string[]> {
  const urls: string[] = []
  await page.route(HCAPTCHA_API_URL, async (route) => {
    urls.push(route.request().url())
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `
        window.hcaptcha = {
          render: function () { return 'stub-widget' },
          remove: function () {},
          reset: function () {},
          execute: function () { return Promise.resolve('stub-token') }
        }
        if (typeof window._hcaptchaOnLoad === 'function') window._hcaptchaOnLoad()
        if (typeof window._cttHcaptchaOnLoad === 'function') window._cttHcaptchaOnLoad()
      `,
    })
  })
  return urls
}

test('switching the interface language reloads the hCaptcha API in Chinese', async ({ page }) => {
  await mockAuthApis(page)
  // The shared mocks disable hCaptcha; this spec needs the widget on screen.
  await page.route('**/api/v1/config/public', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(okEnvelope({ termsVersion: '1', captchaSiteKey: HCAPTCHA_TEST_SITEKEY })),
    })
  })
  const apiUrls = await stubHcaptchaApi(page)

  await page.goto('/auth/login')
  await expect(page.getByTestId('language-menu')).toBeVisible()

  // The default interface language is English, so the first load asks for it.
  await expect.poll(() => apiUrls.length).toBeGreaterThan(0)
  expect(apiUrls.at(-1)).toContain('hl=en')

  await page.getByTestId('language-menu').click()
  await page.getByRole('menuitemradio', { name: '简体中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')

  // The replacement request carries the ISO 639-1 code, not the `zh-CN` tag.
  await expect.poll(() => apiUrls.at(-1)).toContain('hl=zh')

  await expect(page.locator(HCAPTCHA_SCRIPT)).toHaveCount(1)
  await expect(page.locator(HCAPTCHA_SCRIPT)).toHaveAttribute('src', /hl=zh/)
})
