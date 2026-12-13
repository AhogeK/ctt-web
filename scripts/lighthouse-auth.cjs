/**
 * Seeds or clears the browser session before a Lighthouse run, so the same recipe can audit both
 * the public pages and the pages that require a session.
 *
 * It runs in the browser LHCI has launched, then Lighthouse opens its own tab in the same browser:
 * localStorage is shared per origin, so a seed written here is the session the audit loads with.
 * The response the refresh endpoint returns is part of the mock server (`scripts/lighthouse-server.mjs`);
 * this script only writes the storage keys `initializeAuth` reads before it refreshes.
 *
 * The seed is written on a static file rather than a route: no app boot, no redirect, and the
 * origin is the same one the audit uses.
 *
 * The colour scheme is seeded through the same keys the app reads (`vueuse-color-scheme` for
 * `useDark`, `theme-appearance` for the chosen mode): a stored choice makes `initTheme` keep it, so
 * the light and dark profiles render the same way on a developer's dark-mode machine and on a
 * runner. Chrome's `--force-dark-mode` is not enough here — the app's own keys would still decide
 * for a returning visitor, and the flag itself is ignored when a puppeteer script owns the launch.
 */
const TOKENS = {
  accessToken: 'mock-access-token-eyJhbGciOiJIUzI1NiJ9.payload.signature',
  refreshToken: 'mock-refresh-token-d4f5e6a7b8c9d0e1f2a3b4c5d6e7f8a9',
  userId: '11111111-1111-4111-8111-111111111111',
  sessionHint: '1',
}

/** Pages that require a session; everything else is audited as a first-time visitor. */
const SESSION_PATHS = ['/dashboard', '/settings']

module.exports = async (browser, { url }) => {
  const target = new URL(url)
  const seeded = SESSION_PATHS.some((path) => target.pathname.startsWith(path))
  const scheme = process.env.LH_PROFILE?.endsWith('-dark') ? 'dark' : 'light'

  const page = await browser.newPage()
  try {
    await page.goto(new URL('/theme.js', target).href, { waitUntil: 'domcontentloaded' })
    await page.evaluate(
      ({ tokens, seeded, scheme }) => {
        if (seeded) {
          localStorage.setItem('ctt_access_token', tokens.accessToken)
          localStorage.setItem('ctt_refresh_token', tokens.refreshToken)
          localStorage.setItem('ctt_user_id', tokens.userId)
          localStorage.setItem('ctt_session', tokens.sessionHint)
        } else {
          for (const key of ['ctt_access_token', 'ctt_refresh_token', 'ctt_user_id', 'ctt_session']) {
            localStorage.removeItem(key)
          }
        }
        localStorage.setItem('vueuse-color-scheme', scheme)
        localStorage.setItem('theme-appearance', scheme)
      },
      { tokens: TOKENS, seeded, scheme },
    )
  } finally {
    await page.close()
  }
}
