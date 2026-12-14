/**
 * The single declaration of what the installed app may keep on disk.
 *
 * `vite.config.ts` reads this module when it emits `sw.js` and `manifest.webmanifest`, and the unit
 * tests read the same values — so a test asserts the policy the build actually ships instead of a
 * copy that can drift from it. Nothing here touches the DOM or Node: both sides load it.
 */

/**
 * The product name, verbatim. The tab title, the manifest and the launcher label all come from this
 * one string; there is no established abbreviation, so `short_name` repeats it rather than inventing
 * one a launcher would then have to truncate differently.
 */
export const PWA_NAME = 'Code Time Tracker'

/**
 * What `index.html` paints before any stylesheet has applied: the canvas token from DESIGN.md
 * (`--background: #08090a`). One value for both roles, so the splash screen and the first frame are
 * the same black instead of two near-blacks.
 */
export const PWA_THEME_COLOR = '#08090a'

/** Artwork shipped from `public/`. Generated from the favicon's own motifs; no CDN, no remote URL. */
export interface PwaManifestIcon {
  src: string
  sizes: string
  type: 'image/png'
  purpose: 'any' | 'maskable'
}

export interface PwaManifest {
  name: string
  short_name: string
  description: string
  lang: string
  start_url: string
  scope: string
  display: 'standalone'
  theme_color: string
  background_color: string
  icons: PwaManifestIcon[]
}

export const PWA_MANIFEST: PwaManifest = {
  name: PWA_NAME,
  short_name: PWA_NAME,
  description: 'Track the time you spend writing code.',
  lang: 'en',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: PWA_THEME_COLOR,
  background_color: PWA_THEME_COLOR,
  icons: [
    { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}

/**
 * `prompt`, not `autoUpdate`.
 *
 * `autoUpdate` reloads the whole page the moment a release is found — the tab does come back on the
 * new HTML, so this is not a consistency argument. The cost is that the reload is unasked for, and
 * arrives whenever a deploy happens: a half-written API key, an open dialog, a scroll position, a
 * form nobody submitted. This app's settings screens are exactly where that loss would land. The
 * prompt lets the person take the new release at a moment that costs them nothing; the hourly
 * update check in `register.ts` makes sure a long-lived tab still hears about a deploy.
 */
export const PWA_REGISTER_TYPE = 'prompt'

/**
 * Build outputs worth keeping offline: the entry, the lazy route chunks, styles, the artwork and
 * the manifest. Deliberately no `json` — `release.json` names a release and belongs to the network,
 * and no data file is a build artifact.
 */
export const PWA_PRECACHE_GLOB_PATTERNS = ['**/*.{js,css,html,svg,png,ico,woff,woff2,webmanifest}']

/** Source maps are for the error tracker, never for the browser, and never worth their size offline. */
export const PWA_PRECACHE_GLOB_IGNORES = ['**/*.map']

/**
 * A deep link the router does not know still has to boot the app: every navigation is answered by
 * the precached shell.
 */
export const PWA_NAVIGATE_FALLBACK = '/index.html'

/**
 * Paths that are never answered from the cache, even as navigations.
 *
 * `/ctt-server` is the production API (nginx tunnels it to the backend) and `/api` is the dev
 * server's proxy to the same thing. A navigation to either must reach the server so its own 401 or
 * 404 is the answer; the shell would turn a signed-out API path into a 200 page.
 *
 * `/release.json` is the other document nginx serves from the site root: a navigation to it must
 * return the JSON record, not the shell. Any future root-level file published beside `index.html`
 * that is *not* precached belongs here too — everything else the build emits is in the precache
 * list, and the precache route answers it before the navigation fallback.
 */
export const PWA_NAVIGATE_FALLBACK_DENYLIST: RegExp[] = [/^\/ctt-server(?:\/|$)/, /^\/api(?:\/|$)/, /^\/release\.json$/]

export interface PwaWorkboxOptions {
  globPatterns: string[]
  globIgnores: string[]
  navigateFallback: string
  navigateFallbackDenylist: RegExp[]
  /**
   * Empty on purpose, and the reason this object is exported at all.
   *
   * A runtime cache is a response the worker can replay without asking the server, and every
   * authenticated response here is the caller's own data — an answer replayed to the next person
   * on this device. There is no entry that is safe to add: cross-origin requests (Sentry, hCaptcha)
   * belong to the network too. The unit test below fails the moment this list stops being empty, so
   * adding one is a deliberate change with a reviewer attached, not a quiet optimisation.
   */
  runtimeCaching: never[]
  /** Removes precache entries a previous release left behind; the current list replaces them. */
  cleanupOutdatedCaches: boolean
  /**
   * Both stay off under `prompt`: the new worker waits until the person accepts the update, and it
   * does not take over open tabs behind their back.
   */
  skipWaiting: boolean
  clientsClaim: boolean
  sourcemap: boolean
}

export function createWorkboxOptions(): PwaWorkboxOptions {
  return {
    globPatterns: [...PWA_PRECACHE_GLOB_PATTERNS],
    globIgnores: [...PWA_PRECACHE_GLOB_IGNORES],
    navigateFallback: PWA_NAVIGATE_FALLBACK,
    navigateFallbackDenylist: [...PWA_NAVIGATE_FALLBACK_DENYLIST],
    runtimeCaching: [],
    cleanupOutdatedCaches: true,
    skipWaiting: false,
    clientsClaim: false,
    sourcemap: false,
  }
}
