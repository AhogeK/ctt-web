import { test, expect, type Page } from '@playwright/test'
import { loginViaForm, mockAuthApis } from '../utils/auth-helpers.js'

/**
 * Dashboard custom-range date picker, end to end.
 *
 * The filter bar used native `<input type="date">` fields, whose calendar and
 * date order follow the browser/OS locale instead of the interface language.
 * These tests drive the replacement picker against the real popover: labels
 * follow an English -> Chinese switch without a reload, choosing a day still
 * writes yyyy-MM-dd into the URL (and therefore the stats queries), and focus
 * returns to the trigger when the popover closes.
 */
async function gotoCustomDashboard(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1600, height: 1080 })
  await mockAuthApis(page)
  await loginViaForm(page)
  await page.goto('/dashboard?start=2026-08-01&end=2026-08-31')
  await expect(page.getByRole('heading', { name: 'Dashboard Overview' })).toBeVisible()
  await expect(page.getByTestId('custom-range')).toBeVisible()
}

test('English picker shows localized labels and applies the chosen day as a filter', async ({ page }) => {
  const statsRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/stats/')) statsRequests.push(request.url())
  })
  await gotoCustomDashboard(page)

  const startTrigger = page.locator('#dash-start')
  const endTrigger = page.locator('#dash-end')
  await expect(startTrigger).toContainText('Aug 1, 2026')
  await expect(endTrigger).toContainText('Aug 31, 2026')

  await startTrigger.click()
  const popover = page.getByTestId('date-picker-popover')
  await expect(popover).toBeVisible()
  await expect(popover.getByTestId('date-picker-month')).toHaveText('August 2026')
  await expect(popover.getByRole('columnheader', { name: 'Sun', exact: true })).toBeVisible()
  await expect(popover.getByRole('columnheader', { name: 'Mon', exact: true })).toBeVisible()

  await popover.locator('button[data-date="2026-08-15"]').click()
  await popover.getByRole('button', { name: 'Apply' }).click()
  await expect(popover).toBeHidden()

  await expect(page).toHaveURL(/start=2026-08-15/)
  await expect(page).toHaveURL(/end=2026-08-31/)
  await expect(startTrigger).toContainText('Aug 15, 2026')
  await expect(startTrigger).toBeFocused()
  await expect
    .poll(() => statsRequests.some((url) => url.includes('start=2026-08-15') && url.includes('end=2026-08-31')))
    .toBe(true)
})

test('switching the interface to Chinese relabels the picker and keeps dates filtering', async ({ page }) => {
  const statsRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/stats/')) statsRequests.push(request.url())
  })
  await gotoCustomDashboard(page)
  await expect(page.locator('#dash-start')).toContainText('Aug 1, 2026')

  // Switch the live dashboard to Chinese through the avatar menu.
  await page.getByRole('button', { name: 'Open user menu' }).click()
  await page.getByRole('menuitem', { name: /Language/ }).press('ArrowRight')
  const chinese = page.getByRole('menuitemradio', { name: '简体中文' })
  await expect(chinese).toBeVisible()
  await chinese.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.getByRole('heading', { name: '统计概览' })).toBeVisible()

  const startTrigger = page.locator('#dash-start')
  await expect(startTrigger).toContainText('2026年8月1日')
  await expect(page.locator('#dash-end')).toContainText('2026年8月31日')

  await startTrigger.click()
  const popover = page.getByTestId('date-picker-popover')
  await expect(popover).toBeVisible()
  await expect(popover.getByTestId('date-picker-month')).toHaveText('2026年8月')
  await expect(popover.getByRole('columnheader', { name: '周一', exact: true })).toBeVisible()
  await expect(popover.getByRole('columnheader', { name: '周日', exact: true })).toBeVisible()
  await expect(popover.locator('button[data-date="2026-08-01"]')).toHaveAttribute('aria-label', '2026年8月1日星期六')

  // Keyboard navigation moves focus across days and selects the new date.
  await expect(popover.locator('button[data-date="2026-08-01"]')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(popover.locator('button[data-date="2026-08-02"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await popover.getByRole('button', { name: '应用' }).click()
  await expect(popover).toBeHidden()

  await expect(page).toHaveURL(/start=2026-08-02/)
  await expect(startTrigger).toContainText('2026年8月2日')
  await expect(startTrigger).toBeFocused()
  await expect.poll(() => statsRequests.some((url) => url.includes('start=2026-08-02'))).toBe(true)
})

test('Escape closes the calendar and returns focus to its trigger', async ({ page }) => {
  await gotoCustomDashboard(page)

  const startTrigger = page.locator('#dash-start')
  await startTrigger.focus()
  await page.keyboard.press('Enter')
  const popover = page.getByTestId('date-picker-popover')
  await expect(popover).toBeVisible()
  await expect(popover.locator('button[data-date="2026-08-01"]')).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(popover).toBeHidden()
  await expect(startTrigger).toBeFocused()
})
