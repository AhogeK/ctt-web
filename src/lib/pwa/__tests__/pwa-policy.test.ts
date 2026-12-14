import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vite-plus/test'

import {
  PWA_MANIFEST,
  PWA_NAME,
  PWA_NAVIGATE_FALLBACK,
  PWA_REGISTER_TYPE,
  PWA_THEME_COLOR,
  createWorkboxOptions,
} from '../pwa-policy'

/**
 * `public/` as the browser sees it: the build copies this directory to the site root verbatim.
 * Vitest's root is the repository root, so the cwd is the directory `vite.config.ts` builds from.
 */
const PUBLIC_DIR = resolve(process.cwd(), 'public')

describe('web app manifest', () => {
  it('names the product once, in the browser and on the launcher', () => {
    expect(PWA_MANIFEST.name).toBe('Code Time Tracker')
    expect(PWA_MANIFEST.name).toBe(PWA_NAME)
    expect(PWA_MANIFEST.short_name).toBe(PWA_NAME)
  })

  it('installs as a standalone app rooted at the site', () => {
    expect(PWA_MANIFEST.display).toBe('standalone')
    expect(PWA_MANIFEST.start_url).toBe('/')
    expect(PWA_MANIFEST.scope).toBe('/')
    expect(PWA_MANIFEST.lang).toBe('en')
  })

  it('paints both the splash screen and the browser chrome in the canvas colour', () => {
    // `--background` from DESIGN.md; a mismatch shows as a lighter rectangle behind the first frame.
    expect(PWA_THEME_COLOR).toBe('#08090a')
    expect(PWA_MANIFEST.theme_color).toBe(PWA_THEME_COLOR)
    expect(PWA_MANIFEST.background_color).toBe(PWA_THEME_COLOR)
  })

  it('ships every icon it advertises', () => {
    expect(PWA_MANIFEST.icons).toHaveLength(3)

    for (const icon of PWA_MANIFEST.icons) {
      expect(icon.type).toBe('image/png')
      expect(icon.src.startsWith('/')).toBe(true)
      expect(existsSync(join(PUBLIC_DIR, icon.src))).toBe(true)
    }

    expect(PWA_MANIFEST.icons.map((icon) => `${icon.sizes} ${icon.purpose}`)).toEqual([
      '192x192 any',
      '512x512 any',
      '512x512 maskable',
    ])
  })
})

describe('service worker policy', () => {
  it('asks before replacing a running release', () => {
    // `autoUpdate` would swap the worker under an open tab and reload it into a release whose API
    // it did not ship with. The prompt keeps that decision, and its timing, with the person.
    expect(PWA_REGISTER_TYPE).toBe('prompt')
  })

  it('keeps the shell for every route the router knows and for the ones it does not', () => {
    expect(PWA_NAVIGATE_FALLBACK).toBe('/index.html')
  })

  it.each([
    '/ctt-server/api/v1/users/me',
    '/ctt-server',
    '/api/v1/auth/login',
    '/api',
    // A document nginx serves from the site root, not a build artifact: the shell would turn the
    // release record into `200 text/html`.
    '/release.json',
  ])('sends %s to the server instead of answering it from the cache', (path) => {
    const { navigateFallbackDenylist } = createWorkboxOptions()

    expect(navigateFallbackDenylist.some((pattern) => pattern.test(path))).toBe(true)
  })

  it('denies the three root paths that are not the app, and nothing else', () => {
    // Adding a fourth means another non-precached document is published beside index.html; adding
    // an app path here would make that navigation fall through to the network and 404 offline.
    expect(createWorkboxOptions().navigateFallbackDenylist.map(String)).toEqual([
      '/^\\/ctt-server(?:\\/|$)/',
      '/^\\/api(?:\\/|$)/',
      '/^\\/release\\.json$/',
    ])
  })

  it.each(['/', '/dashboard', '/settings/security'])('serves %s from the precached shell', (path) => {
    const { navigateFallbackDenylist } = createWorkboxOptions()

    expect(navigateFallbackDenylist.some((pattern) => pattern.test(path))).toBe(false)
  })

  it('precaches build output only — never a data document', () => {
    const { globPatterns } = createWorkboxOptions()

    expect(globPatterns).toEqual(['**/*.{js,css,html,svg,png,ico,woff,woff2,webmanifest}'])
    expect(globPatterns.some((pattern) => pattern.includes('json') || pattern.includes('map'))).toBe(false)
  })

  it('declares no runtime cache at all', () => {
    // Every authenticated response is the caller's own data. A runtime cache is a response replayed
    // without asking the server, so there is no safe entry: this list stays empty, and a change to
    // it has to explain itself in review.
    expect(createWorkboxOptions().runtimeCaching).toHaveLength(0)
  })

  it('lets a waiting worker wait for the prompt and does not claim open tabs', () => {
    const options = createWorkboxOptions()

    expect(options.skipWaiting).toBe(false)
    expect(options.clientsClaim).toBe(false)
    expect(options.cleanupOutdatedCaches).toBe(true)
    expect(options.sourcemap).toBe(false)
  })
})
