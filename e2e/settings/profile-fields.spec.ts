import { test, expect, type Page } from '@playwright/test'
import { loginViaForm, mockAuthApis, okEnvelope } from '../utils/auth-helpers.js'
import { TEST_USER } from '../fixtures/auth.js'

/**
 * The profile page must show what `/users/me` returned, and it must not contradict itself.
 *
 * A GitHub-only account once rendered `Display Name` and `Registered` as dashes while the banner
 * above them claimed the email was unverified — over a row that said `Verified`. The data was
 * present in every answer; the page read the banner from one source and the badge from another,
 * and had no way to tell "not loaded yet" from "no value".
 */

/** What `/users/me/email/status` answers for a verified account. */
const VERIFIED_EMAIL_STATUS = {
  email: TEST_USER.email,
  emailVerified: true,
  emailChangePending: false,
  pendingNewEmail: null,
}

/**
 * Mocks the status endpoint the badge and the banner read.
 *
 * @param page - the page under test
 * @param emailVerified - the verification state to report
 */
async function installEmailStatus(page: Page, emailVerified: boolean): Promise<void> {
  await page.route('**/api/v1/users/me/email/status', async (route) => {
    await route.fulfill({
      json: okEnvelope({ ...VERIFIED_EMAIL_STATUS, emailVerified }),
    })
  })
}

test.describe('Profile fields', () => {
  test('renders the account it fetched and stays consistent about verification', async ({ page }) => {
    await mockAuthApis(page)
    await installEmailStatus(page, true)

    await loginViaForm(page)
    await page.goto('/settings/profile')

    await expect(page.getByTestId('account-display-name')).toHaveText(TEST_USER.displayName)

    const registered = page.getByTestId('account-registered')
    await expect(registered).not.toHaveText('—')
    await expect(registered).not.toHaveText('Loading…')

    // One source for both: a verified account shows the badge and no warning banner.
    await expect(page.getByText('Verified', { exact: true })).toBeVisible()
    await expect(page.getByText('Email not verified')).toHaveCount(0)
  })

  test('shows the loading rhythm, not a dash, while the profile has not answered', async ({ page }) => {
    await mockAuthApis(page)
    await installEmailStatus(page, true)
    // The production screenshot was taken while this request had not answered. Holding it open
    // reproduces that state instead of racing it.
    await page.route('**/api/v1/users/me', () => new Promise<void>(() => {}))

    await loginViaForm(page)
    await page.goto('/settings/profile')

    await expect(page.getByTestId('account-display-name')).toHaveText('Loading…')
    await expect(page.getByTestId('account-registered')).toHaveText('Loading…')
    // An unanswered profile is not evidence of an unverified address.
    await expect(page.getByText('Email not verified')).toHaveCount(0)
  })

  test('warns only when the account really is unverified', async ({ page }) => {
    await mockAuthApis(page)
    await installEmailStatus(page, false)

    await loginViaForm(page)
    await page.goto('/settings/profile')

    await expect(page.getByText('Email not verified')).toBeVisible()
    await expect(page.getByText('Unverified', { exact: true })).toBeVisible()
  })
})
