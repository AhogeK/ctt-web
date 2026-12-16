import { test, expect, type Page, type Route } from '@playwright/test'
import { setupApiKeysPage, openCreateDialog, submitCreateForm, fulfillError } from './helpers.js'
import { errorBody, TEST_RAW_KEY, TEST_NEW_KEY } from './fixtures.js'
import { okEnvelope } from '../utils/auth-helpers.js'

const TWO_FACTOR_STATUS_PATH = '**/api/v1/users/me/2fa'

const TWO_FACTOR_DISABLED = {
  enabled: false,
  confirmedAt: null,
  recoveryCodesRemaining: 0,
  hasPassword: true,
  recentAuthentication: true,
}

const TWO_FACTOR_ENABLED = {
  enabled: true,
  confirmedAt: '2026-11-01T10:00:00Z',
  recoveryCodesRemaining: 10,
  hasPassword: true,
  recentAuthentication: true,
}

/** Mock the 2FA status endpoint the create dialog consults when it opens. */
async function mockTwoFactorStatus(page: Page, status: typeof TWO_FACTOR_ENABLED | typeof TWO_FACTOR_DISABLED) {
  await page.route(TWO_FACTOR_STATUS_PATH, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(okEnvelope(status)),
    })
  })
}

/** Record the JSON body of each POST to the create endpoint and let the test decide the reply. */
async function interceptCreatePost(
  page: Page,
  reply: (route: Route, body: Record<string, unknown>) => Promise<void>,
): Promise<Record<string, unknown>[]> {
  const bodies: Record<string, unknown>[] = []
  await page.route('**/api/v1/auth/api-keys', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }
    const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>
    bodies.push(body)
    await reply(route, body)
  })
  return bodies
}

function fulfillCreated(route: Route): Promise<void> {
  return route.fulfill({
    status: 201,
    contentType: 'application/json',
    body: JSON.stringify(okEnvelope({ rawKey: TEST_RAW_KEY, apiKey: TEST_NEW_KEY })),
  })
}

test.describe('API key create flow with two-factor authentication', () => {
  test('asks for a code when 2FA is enabled and sends it', async ({ page }) => {
    await setupApiKeysPage(page, [])
    await mockTwoFactorStatus(page, TWO_FACTOR_ENABLED)
    const bodies = await interceptCreatePost(page, async (route) => fulfillCreated(route))

    await openCreateDialog(page)
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('#api-key-code')).toBeVisible()

    await submitCreateForm(page, 'Protected Key', '123456')

    await expect(page.getByRole('alertdialog')).toBeVisible()
    await expect(page.getByRole('alertdialog').getByLabel('API key')).toHaveValue(TEST_RAW_KEY)
    expect(bodies).toHaveLength(1)
    expect(bodies[0]).toMatchObject({ name: 'Protected Key', code: '123456' })
  })

  test('keeps the existing flow and omits code when 2FA is disabled', async ({ page }) => {
    await setupApiKeysPage(page, [])
    await mockTwoFactorStatus(page, TWO_FACTOR_DISABLED)
    const bodies = await interceptCreatePost(page, async (route) => fulfillCreated(route))

    await openCreateDialog(page)
    await expect(page.getByRole('dialog').locator('#api-key-code')).toHaveCount(0)
    await submitCreateForm(page, 'Plain Key')

    await expect(page.getByRole('alertdialog')).toBeVisible()
    expect(bodies).toHaveLength(1)
    expect(bodies[0]).toEqual(expect.objectContaining({ name: 'Plain Key' }))
    expect(bodies[0]).not.toHaveProperty('code')
  })

  test('reveals the code field on 403 AUTH_030 and succeeds after entering a code', async ({ page }) => {
    await setupApiKeysPage(page, [])
    await mockTwoFactorStatus(page, TWO_FACTOR_DISABLED)
    const bodies = await interceptCreatePost(page, async (route, body) => {
      if (body.code) {
        await fulfillCreated(route)
        return
      }
      await fulfillError(route, 403, errorBody('AUTH_030', 'Two-factor verification is required for this action'))
    })

    await openCreateDialog(page)
    await submitCreateForm(page, 'Late 2FA Key')

    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('#api-key-code')).toBeVisible()
    await expect(dialog.getByRole('alert')).toContainText('This action needs two-factor verification')
    await expect(dialog.locator('#api-key-name')).toHaveValue('Late 2FA Key')

    await dialog.locator('#api-key-code').fill('123456')
    await dialog.getByRole('button', { name: 'Create API Key' }).click()

    await expect(page.getByRole('alertdialog')).toBeVisible()
    expect(bodies).toHaveLength(2)
    expect(bodies[1]).toMatchObject({ name: 'Late 2FA Key', code: '123456' })
  })

  test('shows an inline invalid-code error on 401 AUTH_027 and allows retry', async ({ page }) => {
    await setupApiKeysPage(page, [])
    await mockTwoFactorStatus(page, TWO_FACTOR_ENABLED)
    const bodies = await interceptCreatePost(page, async (route, body) => {
      if (body.code === '654321') {
        await fulfillCreated(route)
        return
      }
      await fulfillError(route, 401, errorBody('AUTH_027', 'Invalid two-factor code'))
    })

    await openCreateDialog(page)
    const dialog = page.getByRole('dialog')
    await submitCreateForm(page, 'Retry Key', '000000')

    await expect(dialog.getByRole('alert')).toContainText('not valid or has expired')
    await expect(dialog.locator('#api-key-code')).toHaveValue('')
    await expect(dialog.locator('#api-key-name')).toHaveValue('Retry Key')

    await dialog.locator('#api-key-code').fill('654321')
    await dialog.getByRole('button', { name: 'Create API Key' }).click()

    await expect(page.getByRole('alertdialog')).toBeVisible()
    expect(bodies).toHaveLength(2)
    expect(bodies[1]).toMatchObject({ name: 'Retry Key', code: '654321' })
  })
})
