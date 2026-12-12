import { describe, expect, it } from 'vitest'
import { splitListedName, storageKeysWritten } from '../../../../../scripts/privacy-keys'
import { privacyContent as en } from '../privacy-en'
import { privacyContent as zh } from '../privacy-zh'

/**
 * Source files, as the bundler sees them.
 *
 * Reading through Vite rather than the filesystem keeps this test looking at exactly the files the
 * build compiles — a `process.cwd()` walk drifts the moment the test runner's root changes.
 */
const SOURCES = import.meta.glob('/src/**/*.{ts,vue}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/**
 * Keys the code can write: a literal in a storage call, or one held in a constant passed to it.
 *
 * `scripts/privacy-keys.ts` is the extractor; `scripts/check-privacy-parity.mjs` feeds it the same
 * text from a filesystem walk, so a heuristic fix lands once for both entry points.
 */
function writtenKeys(): Set<string> {
  return storageKeysWritten(Object.entries(SOURCES).map(([path, text]) => ({ path, text })))
}

/**
 * The two catalogues are edited by hand, in different languages, and a notice that lists storage in
 * one language but not the other is wrong for half its readers. These are the invariants that keep
 * them telling the same story.
 */
describe('privacy notice parity', () => {
  it('lists the same storage keys in both languages', () => {
    expect(zh.storage.map((item) => item.name)).toEqual(en.storage.map((item) => item.name))
  })

  it('agrees on which entries need consent', () => {
    expect(zh.storage.map((item) => item.essential)).toEqual(en.storage.map((item) => item.essential))
  })

  it('carries the same sections, in the same order', () => {
    expect(zh.sections.map((section) => section.id)).toEqual(en.sections.map((section) => section.id))
  })

  it('lists every key the source can write', () => {
    const keys = writtenKeys()
    // A scan that reads nothing would make the next assertion trivially true.
    expect(keys.size).toBeGreaterThan(5)

    // A key that exists in code but not on this page makes the notice wrong for every reader, in
    // whichever language they read it. Rows like `ctt_user_id, ctt_session` cover two keys, so the
    // comparison is per token.
    const listedEn = new Set(en.storage.flatMap((item) => splitListedName(item.name)))
    const listedZh = new Set(zh.storage.flatMap((item) => splitListedName(item.name)))
    expect([...keys].filter((key) => !listedEn.has(key))).toEqual([])
    expect([...keys].filter((key) => !listedZh.has(key))).toEqual([])
  })

  it('only lists browser-storage keys the source can write', () => {
    const keys = writtenKeys()
    // Cookie rows may describe server-set cookies (`XSRF-TOKEN`, the refresh token), which no
    // frontend file writes. Everything stored through localStorage/sessionStorage must have a
    // write site, or the notice is describing behaviour that no longer exists.
    const unbacked = en.storage
      .filter((item) => item.kind !== 'cookie')
      .flatMap((item) => splitListedName(item.name))
      .filter((key) => !keys.has(key))

    expect(unbacked).toEqual([])
  })

  it('states that consent is not asked for, and why', () => {
    const copy = en.sections.find((section) => section.id === 'no-tracking')?.paragraphs.join(' ') ?? ''
    expect(copy).toMatch(/consent banner/)
    expect(copy).toMatch(/opt-in|switched off/i)
  })
})
