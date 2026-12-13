import * as Sentry from '@sentry/vue'
import type { Event as SentryEvent } from '@sentry/vue'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { createSentryOptions } from '../index'

const DSN = 'https://public@example.invalid/1'

afterEach(async () => {
  await Sentry.close(100)
})

describe('global error handlers', () => {
  it('captures a plain window error and only the app-owned rejection copy', async () => {
    const captured: SentryEvent[] = []
    const noopTransport = () => ({
      send: () => Promise.resolve({}),
      flush: () => Promise.resolve(true),
    })

    Sentry.init({
      ...createSentryOptions(DSN, Sentry),
      transport: noopTransport,
      beforeSend: (event) => {
        captured.push(event)
        return null
      },
    })

    // Not a Vue error and not a rejection: only the SDK's `onerror` listener can see this one.
    window.dispatchEvent(
      new ErrorEvent('error', { error: new Error('plain window failure'), message: 'plain window failure' }),
    )
    await Sentry.flush(200)

    expect(captured).toHaveLength(1)
    expect(captured[0]?.exception?.values?.[0]?.value).toBe('plain window failure')

    // `main.ts` owns `unhandledrejection` and calls `reportError`, which reaches `captureException`.
    // The SDK integration must not add a second copy of the same failure.
    const reportRejection = (event: Event): void => {
      Sentry.captureException((event as Event & { reason: unknown }).reason)
    }
    window.addEventListener('unhandledrejection', reportRejection)
    try {
      const rejection = new Event('unhandledrejection')
      Object.defineProperty(rejection, 'reason', { value: new Error('one rejection') })
      window.dispatchEvent(rejection)
      await Sentry.flush(200)
    } finally {
      window.removeEventListener('unhandledrejection', reportRejection)
    }

    expect(captured).toHaveLength(2)
    expect(captured[1]?.exception?.values?.[0]?.value).toBe('one rejection')
  })
})
