import type { Event } from '@sentry/vue'
import { describe, expect, it } from 'vite-plus/test'
import { REDACTED, scrubEvent } from '../scrub'

/** Serialized form, because "nowhere in the event" is the assertion that matters. */
function serialized(event: Event): string {
  return JSON.stringify(scrubEvent(event))
}

describe('scrubEvent', () => {
  it('removes credential headers, the cookie jar and stored session tokens', () => {
    const event: Event = {
      request: {
        url: 'https://app.example.com/dashboard',
        headers: {
          Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.signature',
          Cookie: 'ctt_refresh_token=refresh-value; ctt_session=session-value',
          'X-Request-Id': 'req-1',
        },
        cookies: { ctt_refresh_token: 'refresh-value', ctt_session: 'session-value' },
      },
      extra: { ctt_access_token: 'access-value', answer: 42 },
    }

    const json = serialized(event)

    expect(json).not.toContain('eyJhbGciOiJIUzI1NiJ9')
    expect(json).not.toContain('refresh-value')
    expect(json).not.toContain('session-value')
    expect(json).not.toContain('access-value')
    expect(json).toContain(REDACTED)
    // The parts that make the event useful survive.
    expect(json).toContain('"X-Request-Id":"req-1"')
    expect(json).toContain('"answer":42')
  })

  it('removes email addresses from messages, URLs and breadcrumbs', () => {
    const event: Event = {
      message: 'Reset failed for jane.doe+test@example.com',
      request: {
        url: 'https://app.example.com/reset?email=jane.doe%40example.com',
      },
      breadcrumbs: [{ category: 'console', message: 'contact support@example.org for help' }],
      extra: {
        contact: 'jane.doe@example.com',
        short: 'a@b.com',
        subdomain: 'foo.bar+baz@sub.example.co.uk',
        encoded: 'user%40example.com',
      },
    }

    const json = serialized(event)

    expect(json).not.toContain('jane.doe')
    expect(json).not.toContain('support@example.org')
    expect(json).not.toContain('a@b.com')
    expect(json).not.toContain('foo.bar+baz')
    expect(json).not.toContain('user%40example.com')
    expect(json).toContain(REDACTED)
    expect(json).toContain('Reset failed for')
  })

  it('removes the second sign-in step from query strings, serialized bodies and body fields', () => {
    const event: Event = {
      request: {
        url: 'https://app.example.com/auth/2fa?challengeToken=challenge-value&code=123456#challengeToken=challenge-value',
        query_string: { challengeToken: 'challenge-value', code: '123456', next: '/dashboard' },
        data: { challengeToken: 'challenge-value', code: '123456', credential: 'credential-value', next: '/dashboard' },
      },
      breadcrumbs: [{ category: 'fetch', data: { data: '{"challengeToken":"challenge-value","code":"123456"}' } }],
    }

    const json = serialized(event)

    expect(json).not.toContain('challenge-value')
    expect(json).not.toContain('123456')
    expect(json).not.toContain('credential-value')
    expect(json).toContain('"/dashboard"')
    expect(json).toContain(REDACTED)
  })

  it('removes scheme credentials and token assignments embedded in free text', () => {
    const event: Event = {
      message: 'fetch failed: Authorization: Bearer abcdefghijklmnopqrstuvwxyz',
      extra: { log: 'ctt_access_token=eyJhbGciOiJIUzI1NiJ9; retry=1' },
    }

    const json = serialized(event)

    expect(json).not.toContain('abcdefghijklmnopqrstuvwxyz')
    expect(json).not.toContain('eyJhbGciOiJIUzI1NiJ9')
    expect(json).toContain('retry=1')
  })

  it('handles a long pathological non-email string in linear time', { timeout: 2_000 }, () => {
    // The old `[local]+(?:@|%40)` regex took tens of seconds on this input, so the test times out
    // there; the linear scanner redacts nothing and finishes in milliseconds.
    const text = `a@${'a.'.repeat(50_000)}!`

    const json = serialized({ message: text })

    expect(json).toContain(text)
  })

  it('removes an email address used as an object key', () => {
    const event: Event = {
      extra: { 'jane.doe+test@example.com': { attempts: 3 } },
    }

    const json = serialized(event)

    expect(json).not.toContain('jane.doe')
    expect(json).toContain(`"${REDACTED}":{"attempts":3}`)
  })

  it('keeps a non-secret API error code so the failure stays diagnosable', () => {
    const event: Event = {
      tags: { code: 'AUTH_003' },
      extra: { status_code: 409 },
    }

    expect(serialized(event)).toContain('"code":"AUTH_003"')
    expect(serialized(event)).toContain('"status_code":409')
  })
})
