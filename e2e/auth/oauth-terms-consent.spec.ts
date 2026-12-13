import { test, expect, type Page, type Route } from '@playwright/test'
import { mockAuthApis, okEnvelope } from '../utils/auth-helpers.js'
import { TEST_USER } from '../fixtures/auth.js'

/**
 * One GitHub sign-in must produce one terms dialog.
 *
 * The server hands the callback a token that predates the consent, so every request made with it
 * is answered `403 AUTH_019` until the reader accepts. Two things used to make that produce a
 * second dialog and a second `TERMS_ACCEPTED` row: the queued replay after acceptance ran before
 * the new token reached `localStorage`, and the rejection it then earned was treated as a fresh
 * consent requirement. These tests pin the token-aware mock the production server provides, so
 * the replay only succeeds when the browser really sends the accepted token.
 */

/** Token the callback hands over: consent not yet given. */
const PRE_CONSENT_TOKEN = 'pre-consent-token'

/** Token the acceptance endpoint issues: consent recorded. */
const POST_CONSENT_TOKEN = 'post-consent-token'

interface Harness {
  acceptCalls: () => number
}

/**
 * Mocks the endpoints the callback and the profile fetch touch.
 *
 * `/users/me` answers by the token it is called with, exactly as the server's terms filter does:
 * the pre-consent token is rejected, the post-consent one is served.
 *
 * @param page - the page under test
 * @returns counters the assertions read
 */
async function installTermsMocks(page: Page): Promise<Harness> {
  await mockAuthApis(page)

  let acceptCalls = 0

  await page.route('**/api/v1/users/me', async (route: Route) => {
    const authorization = route.request().headers()['authorization'] ?? ''
    if (authorization === `Bearer ${POST_CONSENT_TOKEN}`) {
      await route.fulfill({ json: okEnvelope(TEST_USER) })
      return
    }
    await route.fulfill({
      status: 403,
      json: { code: 'AUTH_019', message: 'Terms of service need re-acceptance' },
    })
  })

  await page.route('**/api/v1/auth/terms/accept', async (route: Route) => {
    acceptCalls += 1
    await route.fulfill({
      json: okEnvelope({
        accessToken: POST_CONSENT_TOKEN,
        refreshToken: 'post-consent-refresh',
        tokenType: 'Bearer',
        userId: TEST_USER.id,
        expiresIn: 3600,
        termsExpired: false,
      }),
    })
  })

  return { acceptCalls: () => acceptCalls }
}

/**
 * Opens the callback the way the provider does: this tab started the flow, and the fragment
 * carries the session.
 *
 * @param page - the page under test
 * @param preConsentToken - the access token the callback hands over
 */
async function openCallback(page: Page, preConsentToken: string): Promise<void> {
  await page.addInitScript(() => sessionStorage.setItem('ctt.oauth-flow', '1'))
  await page.goto(`/oauth/callback#accessToken=${preConsentToken}&termsExpired=true`)
}

/**
 * A stored session whose consent lapsed.
 *
 * The start-up refresh runs before the root component mounts, so its `termsExpired` answer has no
 * listener to reach; the mount has to recover the requirement from the request layer's own state.
 *
 * @param page - the page under test
 */
async function installLapsedConsent(page: Page): Promise<void> {
  await mockAuthApis(page)

  let accepted = false

  await page.route('**/api/v1/auth/refresh', async (route: Route) => {
    await route.fulfill({
      json: okEnvelope({
        accessToken: PRE_CONSENT_TOKEN,
        refreshToken: 'boot-refresh',
        tokenType: 'Bearer',
        userId: TEST_USER.id,
        expiresIn: 3600,
        termsExpired: true,
      }),
    })
  })

  await page.route('**/api/v1/users/me', async (route: Route) => {
    const authorization = route.request().headers()['authorization'] ?? ''
    if (accepted && authorization === `Bearer ${POST_CONSENT_TOKEN}`) {
      await route.fulfill({ json: okEnvelope(TEST_USER) })
      return
    }
    await route.fulfill({
      status: 403,
      json: { code: 'AUTH_019', message: 'Terms of service need re-acceptance' },
    })
  })

  await page.route('**/api/v1/auth/terms/accept', async (route: Route) => {
    accepted = true
    await route.fulfill({
      json: okEnvelope({
        accessToken: POST_CONSENT_TOKEN,
        refreshToken: 'post-consent-refresh',
        tokenType: 'Bearer',
        userId: TEST_USER.id,
        expiresIn: 3600,
        termsExpired: false,
      }),
    })
  })
}

test.describe('OAuth terms consent', () => {
  test('recovers a requirement raised before the app mounted', async ({ page }) => {
    await installLapsedConsent(page)
    await page.addInitScript((token) => localStorage.setItem('ctt_access_token', token), PRE_CONSENT_TOKEN)

    await page.goto('/dashboard')

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await page.getByRole('button', { name: 'Accept' }).click()

    await expect(dialog).toHaveCount(0)
  })

  test('shows one dialog and accepts once for a single callback', async ({ page }) => {
    const harness = await installTermsMocks(page)

    await openCallback(page, PRE_CONSENT_TOKEN)

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveCount(1)

    // The queued profile request is replayed the moment acceptance resolves. Waiting for that
    // answer, and for it to be served rather than rejected, is what makes the assertion below
    // about the replay instead of about a happy path that has not reached it yet.
    const replay = page.waitForResponse((response) => response.url().endsWith('/api/v1/users/me'))
    await page.getByRole('button', { name: 'Accept' }).click()
    expect((await replay).status()).toBe(200)

    await page.waitForURL('**/dashboard')
    // The dialog must be gone and stay gone: the replay carried the accepted token.
    await expect(dialog).toHaveCount(0)
    expect(harness.acceptCalls()).toBe(1)
  })

})
