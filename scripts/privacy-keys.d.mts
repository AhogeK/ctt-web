/**
 * Types for the plain-ESM extractor beside this file.
 *
 * `scripts/privacy-keys.mjs` stays JavaScript so the parity script needs neither type stripping nor
 * a loader hook; the unit test imports it through Vite and still gets the same shapes checked.
 */
export interface SourceFile {
  /** Repository-relative path, `/`-separated (`src/stores/auth.ts`). */
  path: string
  text: string
}

/** Cookies the server sets, so no frontend file writes them. */
export const SERVER_SET_COOKIES: Record<string, true>

/** The set of keys application code can write. */
export function storageKeysWritten(files: readonly SourceFile[]): Set<string>

/** One notice row may name several keys: `ctt_user_id, ctt_session`. */
export function splitListedName(name: string): string[]

/** Keys the notice lists that no frontend file writes and that are not server-set cookies. */
export function unbackedStorageKeys(items: readonly { name: string }[], written: ReadonlySet<string>): string[]
