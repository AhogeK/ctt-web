import type { Event as SentryEvent } from '@sentry/vue'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'

const sdk = vi.hoisted(() => ({
  loaded: vi.fn<() => void>(),
  init: vi.fn<(options: Record<string, unknown>) => void>(),
  captureException: vi.fn<(error: unknown, hint?: unknown) => void>(),
}))

vi.mock('@sentry/vue', () => {
  sdk.loaded()
  return { init: sdk.init, captureException: sdk.captureException }
})

/**
 * Swaps the hostname the module under test sees.
 *
 * jsdom serves every test from `http://localhost:3000`, so a test about a deployed host must
 * replace the location rather than rely on the environment's default.
 */
function stubHostname(hostname: string): void {
  vi.stubGlobal('location', { hostname })
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
  vi.restoreAllMocks()
  sdk.loaded.mockClear()
  sdk.init.mockClear()
  sdk.captureException.mockClear()
})

describe('observability without a DSN', () => {
  it('imports nothing and sends nothing', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', '')
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network disabled'))
    const { installObservability, reportError } = await import('../index')

    await installObservability()
    reportError(new Error('boom'))

    expect(sdk.loaded).not.toHaveBeenCalled()
    expect(sdk.init).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('observability with a DSN', () => {
  it('initialises with a release and a scrubber', async () => {
    const dsn = 'https://public@example.invalid/1'
    vi.stubEnv('VITE_SENTRY_DSN', dsn)
    stubHostname('ctt.ahogek.com')
    vi.stubEnv('VITE_APP_VERSION', '1.2.3')
    vi.stubEnv('VITE_COMMIT_SHA', 'abc1234')
    const { installObservability } = await import('../index')

    await installObservability()

    expect(sdk.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn,
        release: '1.2.3+abc1234',
        dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      }),
    )
    const options = sdk.init.mock.calls[0]?.[0] as { beforeSend: (event: SentryEvent) => SentryEvent }
    const scrubbed = options.beforeSend({
      request: { headers: { Authorization: 'Bearer abcdefghijklmnop' } },
      tags: { code: 'AUTH_003' },
    })
    expect(JSON.stringify(scrubbed)).not.toContain('abcdefghijklmnop')
    expect(JSON.stringify(scrubbed)).toContain('"code":"AUTH_003"')
  })

  it('scrubs spans through beforeSendSpan', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.invalid/1')
    stubHostname('ctt.ahogek.com')
    vi.stubEnv('VITE_APP_VERSION', '1.2.3')
    vi.stubEnv('VITE_COMMIT_SHA', 'abc1234')
    const { installObservability } = await import('../index')

    await installObservability()

    const options = sdk.init.mock.calls[0]?.[0] as {
      beforeSendSpan: (span: Record<string, unknown>) => Record<string, unknown>
    }
    const span = options.beforeSendSpan({
      description: 'POST /auth/2fa?challengeToken=challenge-value',
      data: {
        'url.query': 'challengeToken=challenge-value&code=123456',
        body: '{"challengeToken":"challenge-value","code":"123456"}',
      },
    })

    expect(JSON.stringify(span)).not.toContain('challenge-value')
    expect(JSON.stringify(span)).not.toContain('123456')
  })

  it('delivers a thrown error with its release once the SDK is ready', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.invalid/1')
    stubHostname('ctt.ahogek.com')
    vi.stubEnv('VITE_APP_VERSION', '1.2.3')
    vi.stubEnv('VITE_COMMIT_SHA', 'abc1234')
    const { installObservability, reportError } = await import('../index')
    const failure = new Error('component exploded')

    // Thrown before the dynamically imported SDK has finished loading: the report waits instead
    // of disappearing or racing the initialiser.
    reportError(failure, { route: '/dashboard', source: 'vue' })
    await installObservability()

    expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({ release: '1.2.3+abc1234' }))
    expect(sdk.captureException).toHaveBeenCalledWith(failure, {
      tags: { route: '/dashboard', source: 'vue' },
    })
  })
})

describe('observability on a production host', () => {
  it('initialises with a DSN because a deployed host is not local', async () => {
    const dsn = 'https://public@example.invalid/1'
    vi.stubEnv('VITE_SENTRY_DSN', dsn)
    stubHostname('ctt.ahogek.com')
    const { installObservability } = await import('../index')

    await installObservability()

    expect(sdk.init).toHaveBeenCalledWith(expect.objectContaining({ dsn }))
  })
})
