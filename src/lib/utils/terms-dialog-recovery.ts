/**
 * Recovery for the on-demand terms dialog. Its chunk can disappear between a tab's load and the
 * request that needs it: a deploy replaces the hashed files, and the old tab still references the
 * gone name. A plain module rather than an SFC export, so the browser bundle and the tests share
 * the same implementation.
 *
 * @param error - The loader failure, logged before the terminal action.
 * @param retry - Vue's loader retry; re-runs the same import.
 * @param fail - Vue's terminal failure; stops the async component from trying again.
 * @param attempts - Number of failed loads so far; the first failure is 1.
 * @param navigate - Reload seam for tests; production assigns the current location.
 */
export function recoverFailedTermsDialogChunk(
  error: unknown,
  retry: () => void,
  fail: () => void,
  attempts: number,
  navigate: (url: URL) => void = (url) => globalThis.location.assign(url),
): void {
  // One immediate retry covers a transient network failure.
  if (attempts <= 1) {
    retry()
    return
  }

  fail()
  console.error('[TermsDialog] Failed to load the terms dialog chunk:', error)

  const url = new URL(globalThis.location.href)
  if (!url.searchParams.has('retried')) {
    url.searchParams.set('retried', '1')
    navigate(url)
    return
  }

  // Already reloaded once: surface the manual-retry toast instead of reloading forever.
  globalThis.dispatchEvent(new CustomEvent('chunk-load-failed'))
}
