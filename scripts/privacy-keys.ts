/**
 * Shared storage-key extraction for the privacy-notice checks.
 *
 * Two runtimes enforce the same invariant: the unit test reads sources through Vite
 * (`import.meta.glob`) and `scripts/check-privacy-parity.mjs` walks `src/` with Node's filesystem.
 * Both hand raw file text to `storageKeysWritten`, so a heuristic fix lands in one place instead of
 * drifting between two implementations. The module is deliberately pure string work — no
 * filesystem, no bundler — which is what lets both callers share it.
 */
export interface SourceFile {
  /** Repository-relative path, `/`-separated (`src/stores/auth.ts`). */
  path: string
  text: string
}

/**
 * `ctt`-prefixed literals that are not storage.
 *
 * The scan errs on the side of reporting too much: a missing key makes the notice wrong, a spurious
 * one is a one-line fix here. The cross-tab refresh lock is the only name in this shape today.
 */
const NOT_STORAGE: Record<string, true> = { 'ctt-refresh': true }

/** A file is storage-relevant only if it mentions one of these; other files are full of literals. */
const STORAGE_USE = /localStorage|sessionStorage|useStorage|useSessionStorage|document\.cookie/

/** Keys passed as a literal to the call itself. */
const CALL_SITE_KEY = /(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*'([^']+)'/g

/** A key held in a constant (`const FOO_KEY = '...'`) and handed to a storage call elsewhere. */
const KEY_CONSTANT = /(?:const|let)\s+\w*(?:_KEY|_COOKIE_NAME|_STORAGE_KEY)\s*=\s*'([^']+)'/g

/** Any quoted literal in a storage-aware file, filtered by shape below. */
const QUOTED = /'([A-Za-z0-9][\w.:-]{2,})'/g

/**
 * This project's storage keys carry the `ctt` prefix, joined by a dot, dash or underscore — the
 * hyphen last, or the character class turns into a range that excludes it. Cookie names and the two
 * names vueuse manages are the known exceptions.
 */
const KEY_SHAPE = /^(?:ctt[._-]|vueuse-color-scheme$|theme-appearance$|XSRF-TOKEN$)/

/** Files whose literals are not evidence of what the browser stores. */
function excluded(path: string): boolean {
  const normalized = `/${path.replaceAll('\\', '/').replace(/^\/+/, '')}`
  return (
    normalized.includes('/__tests__/') ||
    normalized.includes('/i18n/locales/') ||
    normalized.includes('/legal/content/')
  )
}

/**
 * The set of keys application code can write.
 *
 * `files` is every `src` module the build compiles (tests and the notice's own copy excluded here),
 * in any order.
 */
export function storageKeysWritten(files: readonly SourceFile[]): Set<string> {
  const keys = new Set<string>()

  for (const { path, text } of files) {
    if (excluded(path)) continue
    // A key constant is often declared where the write site only imports it (`sidebar_state`), so
    // declarations are read even from files that never touch storage themselves.
    for (const match of text.matchAll(KEY_CONSTANT)) keys.add(match[1]!)
    if (!STORAGE_USE.test(text)) continue
    for (const match of text.matchAll(CALL_SITE_KEY)) keys.add(match[1]!)
    for (const match of text.matchAll(QUOTED)) {
      const value = match[1]!
      if (KEY_SHAPE.test(value)) keys.add(value)
    }
  }

  return new Set([...keys].filter((key) => !NOT_STORAGE[key]))
}

/** One notice row may name several keys: `ctt_user_id, ctt_session`. */
export function splitListedName(name: string): string[] {
  return name
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}
