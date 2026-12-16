import { test, expect, type Page } from '@playwright/test'
import { mockAuthApis, nowIso, okEnvelope } from '../utils/auth-helpers.js'

/**
 * Resending a verification email must include the hCaptcha token when the
 * server has hCaptcha configured, and keep working without one otherwise.
 *
 * The real hCaptcha API script is intercepted with a minimal stand-in that
 * verifies immediately, so the only thing under test is what the app sends.
 */
const HCAPTCHA_TEST_SITEKEY = '10000000-ffff-ffff-ffff-000000000001'
const HCAPTCHA_API_URL = /https:\/\/hcaptcha\.com\/1\/api\.js/
const VERIFY_EMAIL_PATH = '/auth/verify-email?token=expired'

async function installCaptchaApi(page: Page): Promise<string[]> {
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
              options.callback('e2e-captcha-ok')
              var root = document.documentElement
              var count = Number(root.getAttribute('data-captcha-stub-verifications') || 0)
              root.setAttribute('data-captcha-stub-verifications', String(count + 1))
            }
            return 'stub-widget'
          },
          getResponse: function () { return 'e2e-captcha-ok' },
          getRespKey: function () { return 'stub-key' },
          remove: function () {},
          reset: function () {},
          execute: function () { return Promise.resolve('e2e-captcha-ok') }
        }
        if (typeof window._hcaptchaOnLoad === 'function') window._hcaptchaOnLoad()
        if (typeof window._cttHcaptchaOnLoad === 'function') window._cttHcaptchaOnLoad()
      `,
    })
  })
  return apiUrls
}

/** Resend route whose responses are supplied per call. */
async function captureResendRequests(
  page: Page,
  respond: (call: number) => { status: number; body: unknown },
): Promise<Array<Record<string, unknown>>> {
  const bodies: Array<Record<string, unknown>> = []
  await page.route('**/api/v1/auth/resend-verification', async (route) => {
    bodies.push(JSON.parse(route.request().postData() ?? '{}') as Record<string, unknown>)
    const { status, body } = respond(bodies.length)
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    })
  })
  return bodies
}

async function mockVerifyEmailExpired(page: Page): Promise<void> {
  await page.route('**/api/v1/auth/verify-email**', async (route) => {
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        message: 'Invalid verification link',
        code: 'MAIL_006',
        data: null,
        timestamp: nowIso(),
      }),
    })
  })
}

async function mockConfig(page: Page, sitekey: string | null): Promise<void> {
  await page.route('**/api/v1/config/public', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(okEnvelope({ termsVersion: '1', captchaSiteKey: sitekey })),
    })
  })
}

const resendSuccess = () => ({
  status: 200,
  body: okEnvelope({ success: true, message: 'Verification email sent', timestamp: nowIso(), idempotentSkip: false }),
})

test('sends the hCaptcha token when resending a verification email', async ({ page }) => {
  await mockAuthApis(page)
  await installCaptchaApi(page)
  await mockConfig(page, HCAPTCHA_TEST_SITEKEY)
  await mockVerifyEmailExpired(page)
  const bodies = await captureResendRequests(page, resendSuccess)

  await page.goto(VERIFY_EMAIL_PATH)
  await page.getByLabel('Enter your email address').fill('user@example.com')
  await expect(page.locator('html')).toHaveAttribute('data-captcha-stub-verifications', '1')

  await page.getByRole('button', { name: 'Resend verification email' }).click()

  await expect.poll(() => bodies.length).toBe(1)
  expect(bodies[0]).toEqual({ email: 'user@example.com', captchaToken: 'e2e-captcha-ok' })
})

test('works without a captcha token when hCaptcha is not configured', async ({ page }) => {
  await mockAuthApis(page)
  const apiUrls = await installCaptchaApi(page)
  await mockConfig(page, null)
  await mockVerifyEmailExpired(page)
  const bodies = await captureResendRequests(page, resendSuccess)

  await page.goto(VERIFY_EMAIL_PATH)
  await page.getByLabel('Enter your email address').fill('user@example.com')
  await page.getByRole('button', { name: 'Resend verification email' }).click()

  await expect.poll(() => bodies.length).toBe(1)
  expect(bodies[0]).toEqual({ email: 'user@example.com' })
  expect(apiUrls).toHaveLength(0)
})

test('surfaces SECURITY_006 and resets the captcha for a retry', async ({ page }) => {
  await mockAuthApis(page)
  await installCaptchaApi(page)
  await mockConfig(page, HCAPTCHA_TEST_SITEKEY)
  await mockVerifyEmailExpired(page)
  const bodies = await captureResendRequests(page, (call) =>
    call === 1
      ? {
          status: 400,
          body: {
            success: false,
            message: 'Captcha verification failed',
            code: 'SECURITY_006',
            data: null,
            timestamp: nowIso(),
          },
        }
      : resendSuccess(),
  )

  await page.goto(VERIFY_EMAIL_PATH)
  await page.getByLabel('Enter your email address').fill('user@example.com')
  await expect(page.locator('html')).toHaveAttribute('data-captcha-stub-verifications', '1')

  await page.getByRole('button', { name: 'Resend verification email' }).click()

  await expect(page.getByText('Captcha verification failed. Please try again.')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-captcha-stub-verifications', '2')

  await page.getByRole('button', { name: 'Resend verification email' }).click()

  await expect.poll(() => bodies.length).toBe(2)
  expect(bodies[1]).toEqual({ email: 'user@example.com', captchaToken: 'e2e-captcha-ok' })
})
