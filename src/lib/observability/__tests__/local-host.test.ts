import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

const sdk = vi.hoisted(() => ({
  loaded: vi.fn<() => void>(),
  init: vi.fn<(options: Record<string, unknown>) => void>(),
  captureException: vi.fn<(error: unknown, hint?: unknown) => void>(),
}))

/**
 * The module factory is the import detector: it runs only if the module under test actually
 * imports `@sentry/vue`. Every test in this file asserts it stays untouched, so a single import
 * anywhere in the file fails the suite.
 */
vi.mock('@sentry/vue', () => {
  sdk.loaded()
  return { init: sdk.init, captureException: sdk.captureException }
})

/** jsdom serves from `localhost`; a stubbed host keeps each case explicit. */
function stubHostname(hostname: string): void {
  vi.stubGlobal('location', { hostname })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
  vi.restoreAllMocks()
  sdk.init.mockClear()
  sdk.captureException.mockClear()
})

const dsn = 'https://public@example.invalid/1'

describe('observability on a local host', () => {
  it('never imports the SDK even though a DSN is configured', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', dsn)
    stubHostname('localhost')
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network disabled'))
    const { installObservability, reportError } = await import('../index')

    // The queue is filled before the guard runs, so a disabled install must also drain it.
    reportError(new Error('queued before install'))
    await installObservability()
    reportError(new Error('after install'))

    expect(sdk.loaded).not.toHaveBeenCalled()
    expect(sdk.init).not.toHaveBeenCalled()
    expect(sdk.captureException).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it.each(['localhost', '127.0.0.1', '[::1]', '0.0.0.0'])('treats %s as local even with a DSN', async (hostname) => {
    vi.stubEnv('VITE_SENTRY_DSN', dsn)
    stubHostname(hostname)
    const { installObservability } = await import('../index')

    await installObservability()

    expect(sdk.loaded).not.toHaveBeenCalled()
    expect(sdk.init).not.toHaveBeenCalled()
  })
})
