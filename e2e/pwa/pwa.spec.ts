import { test, expect, type Page } from '@playwright/test'

/**
 * The installed app, checked against the production build the preview server serves.
 *
 * Three promises are asserted, because each one fails silently in production if it breaks: the
 * manifest exists with the fields a launcher reads, the worker installs and activates, and the
 * worker's caches hold this build's own files and nothing else — no API response, no cross-origin
 * response. The last check is the one that matters for security: a cached authenticated response is
 * a response replayed to the next person on the device.
 */

const ACTIVE_WORKER_TIMEOUT_MS = 15_000

/** Waits until a worker for this origin has finished activating. */
async function waitForActiveWorker(page: Page): Promise<void> {
  await page.waitForFunction(
    async () => {
      if (!('serviceWorker' in navigator)) return false
      const registration = await navigator.serviceWorker.getRegistration()
      return registration?.active?.state === 'activated'
    },
    undefined,
    { timeout: ACTIVE_WORKER_TIMEOUT_MS },
  )
}

/**
 * Navigates until the document is served by the worker.
 *
 * The worker deliberately does not claim the page that registered it (`clientsClaim: false`): an
 * open tab keeps the release it loaded, which is what makes the update prompt meaningful. Control
 * therefore arrives on the *next* navigation, and the browser can need one more than the test
 * expects while the registration settles — so the reload is retried instead of raced.
 */
async function reloadIntoControl(page: Page): Promise<void> {
  await expect
    .poll(
      async () => {
        await page.reload()
        return page.evaluate(() => navigator.serviceWorker.controller !== null)
      },
      { timeout: ACTIVE_WORKER_TIMEOUT_MS, intervals: [250, 500, 1000] },
    )
    .toBe(true)
}

test('serves a web app manifest naming the product, the icons and the shell', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest')

  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('manifest')

  const manifest = (await response.json()) as {
    name?: string
    short_name?: string
    display?: string
    start_url?: string
    scope?: string
    theme_color?: string
    background_color?: string
    icons?: { src?: string; sizes?: string; purpose?: string }[]
  }

  expect(manifest.name).toBe('Code Time Tracker')
  expect(manifest.short_name).toBe('Code Time Tracker')
  expect(manifest.display).toBe('standalone')
  expect(manifest.start_url).toBe('/')
  expect(manifest.scope).toBe('/')
  expect(manifest.theme_color).toBe('#08090a')
  expect(manifest.background_color).toBe('#08090a')

  const sizes = manifest.icons?.map((icon) => icon.sizes) ?? []
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']))
  expect(manifest.icons?.some((icon) => icon.purpose === 'maskable')).toBe(true)

  for (const icon of manifest.icons ?? []) {
    const iconResponse = await request.get(icon.src ?? '')
    expect(iconResponse.status()).toBe(200)
    expect(iconResponse.headers()['content-type']).toBe('image/png')
  }
})

test('serves the worker and activates it in the browser', async ({ page, request }) => {
  const worker = await request.get('/sw.js')
  expect(worker.status()).toBe(200)
  expect(worker.headers()['content-type']).toContain('javascript')

  await page.goto('/')
  await waitForActiveWorker(page)

  // A second load is what the worker controls; without that the app still runs, just online-only.
  await reloadIntoControl(page)
})

test('keeps API responses and cross-origin traffic out of every cache', async ({ page }) => {
  await page.goto('/')
  await waitForActiveWorker(page)
  await reloadIntoControl(page)

  let apiRequests = 0
  await page.route('**/ctt-server/api/v1/users/me', async (route) => {
    apiRequests += 1
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, message: 'Success', data: { id: 'pwa-test' } }),
    })
  })

  // The fetch has to reach the network: a worker that answered it from a cache would also answer
  // it for the next person signed in on this device.
  const status = await page.evaluate(async () => (await fetch('/ctt-server/api/v1/users/me')).status)
  expect(status).toBe(200)
  expect(apiRequests).toBe(1)

  const cached = await page.evaluate(async () => {
    const urls: string[] = []
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const request of await cache.keys()) urls.push(request.url)
    }
    return { origin: globalThis.location.origin, urls }
  })

  expect(cached.urls.length).toBeGreaterThan(0)
  expect(cached.urls.some((url) => url.includes('/ctt-server'))).toBe(false)
  expect(cached.urls.some((url) => !url.startsWith(cached.origin))).toBe(false)
})

test('boots the app from the cache with the network down', async ({ page, context }) => {
  await page.goto('/')
  await waitForActiveWorker(page)
  await reloadIntoControl(page)

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})
