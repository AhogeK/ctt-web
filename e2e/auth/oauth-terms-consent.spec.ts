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

test.describe('OAuth terms consent', () => {
  test('shows one dialog and accepts once for a single callback', async ({ page }) => {
    const harness = await installTermsMocks(page)

    await openCallback(page, PRE_CONSENT_TOKEN)

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveCount(1)

    await page.getByRole('button', { name: 'Accept' }).click()

    await page.waitForURL('**/dashboard')
    // The dialog must be gone and stay gone: the replay of the profile request runs with the
    // accepted token, so no rejection can ask for consent a second time.
    await expect(dialog).toHaveCount(0)
    expect(harness.acceptCalls()).toBe(1)
  })

})
