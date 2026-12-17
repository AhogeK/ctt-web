import { test, expect, type Page } from '@playwright/test'
import { loginViaForm, mockAuthApis } from '../utils/auth-helpers.js'

/**
 * Dashboard custom-range date picker, end to end.
 *
 * The filter bar used native `<input type="date">` fields, whose calendar and
 * date order follow the browser/OS locale instead of the interface language.
 * These tests drive the replacement picker against the real popover: labels
 * follow an English -> Chinese switch without a reload, choosing a day still
 * writes yyyy-MM-dd into the URL (and therefore the stats queries), the fields
 * keep their bounding boxes across the switch, and focus follows Apply/Clear,
 * Escape and interactions with other controls.
 */
async function gotoCustomDashboard(page: Page, start = '2026-08-01', end = '2026-08-31'): Promise<void> {
  await page.setViewportSize({ width: 1600, height: 1080 })
  await mockAuthApis(page)
  await loginViaForm(page)
  await page.goto(`/dashboard?start=${start}&end=${end}`)
  await expect(page.getByRole('heading', { name: 'Dashboard Overview' })).toBeVisible()
  await expect(page.getByTestId('custom-range')).toBeVisible()
}

/** Element box rounded to two decimals so layout assertions compare pixels, not fp noise. */
function roundBox(box: { x: number; y: number; width: number; height: number } | null) {
  if (!box) throw new Error('Expected an element bounding box')
  return {
    x: Number(box.x.toFixed(2)),
    y: Number(box.y.toFixed(2)),
    width: Number(box.width.toFixed(2)),
    height: Number(box.height.toFixed(2)),
  }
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

  // Clear removes the bound from the URL and hands focus back to the trigger.
  await startTrigger.click()
  await expect(popover).toBeVisible()
  await popover.getByRole('button', { name: 'Clear' }).click()
  await expect(popover).toBeHidden()
  await expect(startTrigger).toBeFocused()
  await expect(page).not.toHaveURL(/start=/)
  await expect(startTrigger).toContainText('Select date')
})

test('switching the interface to Chinese relabels the picker and keeps dates filtering', async ({ page }) => {
  const statsRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/stats/')) statsRequests.push(request.url())
  })
  await gotoCustomDashboard(page)
  await expect(page.locator('#dash-start')).toContainText('Aug 1, 2026')
  await page.evaluate(() => document.fonts.ready)
  const startBefore = roundBox(await page.locator('#dash-start').boundingBox())
  const endBefore = roundBox(await page.locator('#dash-end').boundingBox())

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
  await page.evaluate(() => document.fonts.ready)
  expect(roundBox(await startTrigger.boundingBox())).toEqual(startBefore)
  expect(roundBox(await page.locator('#dash-end').boundingBox())).toEqual(endBefore)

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

test('clicking End while Start is open opens End on the first click', async ({ page }) => {
  await gotoCustomDashboard(page, '2026-08-01', '2026-09-30')
  const startTrigger = page.locator('#dash-start')
  const endTrigger = page.locator('#dash-end')

  await startTrigger.click()
  const popover = page.getByTestId('date-picker-popover')
  await expect(popover.getByTestId('date-picker-month')).toHaveText('August 2026')

  await endTrigger.click()
  await expect(page.getByTestId('date-picker-popover')).toHaveCount(1)
  await expect(popover.getByTestId('date-picker-month')).toHaveText('September 2026')
  await expect(endTrigger).toContainText('Sep 30, 2026')
})

test('clicking the Device select while Start is open closes Start and focuses the Device control', async ({ page }) => {
  await gotoCustomDashboard(page)
  const startTrigger = page.locator('#dash-start')
  await startTrigger.click()
  await expect(page.getByTestId('date-picker-popover')).toBeVisible()

  const deviceTrigger = page.locator('[role="combobox"][aria-labelledby="filter-device-label"]')
  await deviceTrigger.click()

  const listbox = page.getByRole('listbox')
  await expect(listbox).toBeVisible()
  await expect(page.getByTestId('date-picker-popover')).toHaveCount(0)
  await expect(startTrigger).not.toBeFocused()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const active = document.activeElement
        const trigger = document.querySelector('[role="combobox"][aria-labelledby="filter-device-label"]')
        return active === trigger || Boolean(active?.closest('[role="listbox"]'))
      }),
    )
    .toBe(true)
})
