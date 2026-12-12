import { describe, it, expect, vi, afterEach } from 'vite-plus/test'
import { recoverFailedTermsDialogChunk } from '../terms-dialog-recovery'

/**
 * The terms dialog is loaded on demand, so a deploy that removes its hashed chunk must not leave a
 * long-lived tab with a dialog that never opens and queued requests that never settle.
 */
describe('recoverFailedTermsDialogChunk', () => {
  const createCallbacks = () => ({
    retry: vi.fn<() => void>(),
    fail: vi.fn<() => void>(),
    navigate: vi.fn<(url: URL) => void>(),
  })

  afterEach(() => {
    globalThis.history.replaceState({}, '', '/')
    vi.restoreAllMocks()
  })

  it('retries the load once before doing anything else', () => {
    const { retry, fail, navigate } = createCallbacks()

    recoverFailedTermsDialogChunk(new Error('chunk missing'), retry, fail, 1, navigate)

    expect(retry).toHaveBeenCalledTimes(1)
    expect(fail).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('reloads once with the retry marker when the retry also fails', () => {
    const { retry, fail, navigate } = createCallbacks()
    vi.spyOn(console, 'error').mockImplementation(() => {})

    recoverFailedTermsDialogChunk(new Error('chunk missing'), retry, fail, 2, navigate)

    expect(fail).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledTimes(1)
    const target = navigate.mock.calls[0]?.[0] as URL
    expect(target).toBeInstanceOf(URL)
    expect(target.searchParams.get('retried')).toBe('1')
  })

  it('surfaces the manual-retry path when the tab already reloaded once', () => {
    globalThis.history.replaceState({}, '', '/?retried=1')
    const { retry, fail, navigate } = createCallbacks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const chunkLoadFailed = vi.fn<() => void>()
    globalThis.addEventListener('chunk-load-failed', chunkLoadFailed)

    try {
      recoverFailedTermsDialogChunk(new Error('chunk missing'), retry, fail, 2, navigate)

      expect(fail).toHaveBeenCalledTimes(1)
      expect(navigate).not.toHaveBeenCalled()
      expect(chunkLoadFailed).toHaveBeenCalledTimes(1)
    } finally {
      globalThis.removeEventListener('chunk-load-failed', chunkLoadFailed)
    }
  })
})
