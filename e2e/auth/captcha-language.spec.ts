import { test, expect, type Page } from '@playwright/test'
import { TEST_USER, TEST_USER_CREDENTIALS } from '../fixtures/auth.js'
import { mockAuthApis, okEnvelope } from '../utils/auth-helpers.js'

/**
 * The widget language follows the interface language.
 *
 * hCaptcha reads its language from the API script's `hl` parameter, not from
 * the widget call, and `@hcaptcha/vue3-hcaptcha` injects that script only once.
 * Changing the interface language therefore has to replace the script, and a
 * later route that mounts the widget has to replace a script it inherited in
 * the old language. Both cases are exercised here; the API script itself is
 * intercepted so the assertion is about the URL the app requests and the run
 * stays offline.
 */
const HCAPTCHA_TEST_SITEKEY = '10000000-ffff-ffff-ffff-000000000001'
const HCAPTCHA_API_URL = /https:\/\/hcaptcha\.com\/1\/api\.js/
const HCAPTCHA_SCRIPT = 'script#hcaptcha-api-script-id'

/**
 * Serve a minimal `api.js` stand-in and record every requested URL, in order.
 *
 * The stand-in defines the global the library calls, fires the load callbacks,
 * and answers the widget's verification callback so the auth form can submit.
 */
async function installCaptcha(page: Page): Promise<string[]> {
  const apiUrls: string[] = []
  await page.route(HCAPTCHA_API_URL, async (route) => {
    apiUrls.push(route.request().url())
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `
        window.hcaptcha = {
          render: function (element, options) {
            if (options && typeof options.callback === 'function') {
              options.callback('stub-token')
              var root = document.documentElement
              var count = Number(root.getAttribute('data-captcha-stub-verifications') || 0)
              root.setAttribute('data-captcha-stub-verifications', String(count + 1))
            }
            return 'stub-widget'
          },
          getResponse: function () { return 'stub-token' },
          getRespKey: function () { return 'stub-key' },
          remove: function () {},
          reset: function () {},
          execute: function () { return Promise.resolve('stub-token') }
        }
        if (typeof window._hcaptchaOnLoad === 'function') window._hcaptchaOnLoad()
        if (typeof window._cttHcaptchaOnLoad === 'function') window._cttHcaptchaOnLoad()
      `,
    })
  })

  await mockAuthApis(page)
  // The shared mocks disable hCaptcha; these tests need the widget on screen.
  await page.route('**/api/v1/config/public', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(okEnvelope({ termsVersion: '1', captchaSiteKey: HCAPTCHA_TEST_SITEKEY })),
    })
  })
  return apiUrls
}

/** The `hl` of the most recent API request, parsed rather than substring-matched. */
function lastRequestedHl(apiUrls: string[]): string | null {
  const last = apiUrls.at(-1)
  return last ? new URL(last).searchParams.get('hl') : null
}

/** The `hl` of the script currently in the document. */
async function scriptHl(page: Page): Promise<string | null> {
  const src = await page.locator(HCAPTCHA_SCRIPT).getAttribute('src')
  return src ? new URL(src).searchParams.get('hl') : null
}

test('switching the interface language reloads the hCaptcha API in Chinese', async ({ page }) => {
  const apiUrls = await installCaptcha(page)

  await page.goto('/auth/login')
  await expect(page.getByTestId('language-menu')).toBeVisible()

  // The default interface language is English, so the first load asks for it.
  await expect.poll(() => lastRequestedHl(apiUrls)).toBe('en')

  await page.getByTestId('language-menu').click()
  await page.getByRole('menuitemradio', { name: '简体中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')

  // The replacement request carries the ISO 639-1 code, not the `zh-CN` tag.
  await expect.poll(() => lastRequestedHl(apiUrls)).toBe('zh')
  await expect(page.locator(HCAPTCHA_SCRIPT)).toHaveCount(1)
  expect(await scriptHl(page)).toBe('zh')
})

test('a language chosen while no widget is mounted reaches the next login', async ({ page }) => {
  const apiUrls = await installCaptcha(page)

  await page.goto('/auth/login')
  // The stand-in verifies the widget before the form can submit.
  await expect(page.locator('html')).toHaveAttribute('data-captcha-stub-verifications', '1')
  await page.getByPlaceholder('you@example.com').fill(TEST_USER.email)
  await page.getByPlaceholder('Enter your password').fill(TEST_USER_CREDENTIALS.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL('**/dashboard')

  // The dashboard mounts no widget, so this switch cannot touch the API script.
  await page.getByRole('button', { name: 'Open user menu' }).click()
  /*
   * Open the nested submenu from the keyboard rather than hovering it. This is a
   * portalled layer over a dashboard that is still settling, and on CI the
   * pointer click resolved to the item but landed on the submenu's popper
   * wrapper, dismissing the submenu instead of selecting the language.
   * ArrowRight opens the same radio group and Enter selects it, so nothing
   * depends on a hit test against the portal.
   */
  await page.getByRole('menuitem', { name: /Language/ }).press('ArrowRight')
  const chinese = page.getByRole('menuitemradio', { name: '简体中文' })
  await expect(chinese).toBeVisible()
  await chinese.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  expect(lastRequestedHl(apiUrls)).toBe('en')

  // Signing out is a client-side route change: the English script is still loaded.
  await page.getByRole('button', { name: '打开用户菜单' }).click()
  await page.getByRole('menuitem', { name: '退出登录' }).click()
  await page.waitForURL(/\/auth\/login/)

  // The login form mounts in Chinese and replaces the inherited English API.
  await expect.poll(() => lastRequestedHl(apiUrls)).toBe('zh')
  await expect(page.locator(HCAPTCHA_SCRIPT)).toHaveCount(1)
  expect(await scriptHl(page)).toBe('zh')
})
