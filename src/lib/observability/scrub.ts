import type { Event } from '@sentry/vue'

/**
 * Removes session material from an event before it leaves the browser.
 *
 * Error reporting is only useful when the error itself reaches a third party, and only safe when
 * nothing else does. The event still names the page and the failure; everything that could act as
 * the reader — an Authorization header, a cookie, a stored access token, a challenge from the
 * second step of sign-in — is replaced before the SDK writes anything to its transport.
 *
 * Redaction works on values, not just field names: an error message that embeds a Bearer token or
 * an address, and a URL whose query carries `challengeToken`, are both scrubbed here.
 *
 * @param event - The event Sentry is about to send
 * @returns A copy that carries no session material
 */
export function scrubEvent<T extends Event>(event: T): T {
  return scrubPayload(event)
}

/**
 * Scrubs any payload with the same rules, including the span JSON `beforeSendSpan` receives.
 *
 * @param payload - A Sentry event, span or context object
 * @returns A copy that carries no session material
 */
export function scrubPayload<T>(payload: T): T {
  return scrubValue(payload, 'event') as T
}

/** Text substituted for every value that must not leave the browser. */
export const REDACTED = '[Filtered]'

const LOCAL_CHAR = /[A-Za-z0-9._%+-]/
const LABEL_CHAR = /[A-Za-z0-9-]/
const LETTER = /[A-Za-z]/

/**
 * Replaces email addresses in arbitrary text with {@link REDACTED}.
 *
 * Matching with `[A-Za-z0-9._%+-]+` before an `@` or `%40` separator is quadratic on long
 * non-matching runs because the engine retries the same tail from every start position. This
 * scanner visits every character a bounded number of times, so its cost stays linear.
 *
 * An address is `local@domain.tld` or `local%40domain.tld`, with local characters in
 * `[A-Za-z0-9._%+-]`, domain labels in `[A-Za-z0-9-]`, and a final label of at least two ASCII
 * letters.
 *
 * @param value - Text that may embed addresses
 * @returns The text with every address replaced
 */
export function redactEmailAddresses(value: string): string {
  const length = value.length
  let result = ''
  let copied = 0
  let localStart = -1
  let index = 0

  while (index < length) {
    const char = value[index]
    if (LOCAL_CHAR.test(char!)) {
      if (localStart === -1) localStart = index
      // `%40` itself only uses local characters, so it can be the separator as well as payload.
      if (
        char === '%' &&
        value[index + 1] === '4' &&
        value[index + 2] === '0' &&
        localStart !== -1 &&
        localStart < index &&
        localStart >= copied
      ) {
        const end = matchDomainEnd(value, index + 3)
        if (end !== -1) {
          result += value.slice(copied, localStart) + REDACTED
          copied = end
          index = end
          localStart = -1
          continue
        }
      }
      index += 1
      continue
    }
    if (char === '@' && localStart !== -1 && localStart < index && localStart >= copied) {
      const end = matchDomainEnd(value, index + 1)
      if (end !== -1) {
        result += value.slice(copied, localStart) + REDACTED
        copied = end
        index = end
        localStart = -1
        continue
      }
    }
    localStart = -1
    index += 1
  }

  return copied === 0 ? value : result + value.slice(copied)
}

/**
 * Finds the end of the greedy domain match starting at `start`, or `-1` when there is none.
 *
 * A full match ends at the last `.`-separated label whose leading letters number at least two,
 * mirroring a greedy label chain followed by `\.[A-Za-z]{2,}`.
 */
function matchDomainEnd(value: string, start: number): number {
  const length = value.length
  let index = start
  if (index >= length || !LABEL_CHAR.test(value[index]!)) return -1
  while (index < length && LABEL_CHAR.test(value[index]!)) index += 1

  let end = -1
  while (index < length && value[index] === '.') {
    index += 1
    if (index >= length || !LABEL_CHAR.test(value[index]!)) break
    const labelStart = index
    let lettersEnd = index
    while (lettersEnd < length && LETTER.test(value[lettersEnd]!)) lettersEnd += 1
    if (lettersEnd - labelStart >= 2) end = lettersEnd
    while (index < length && LABEL_CHAR.test(value[index]!)) index += 1
  }
  return end
}

/** Header names whose value is a credential or a session. */
const HEADER_KEY = /^(?:authorization|proxy-authorization|cookie|set-cookie|x-api-key|x-auth-token)$/i

/** Keys that name a stored session value, a secret, or a password. */
const CREDENTIAL_KEY = /(?:token|secret|password|passwd|api[_-]?key|credential)/i

/** Keys whose value is only sensitive inside a request body or query string. */
const BODY_KEY = /^(?:challengeToken|code)$/i

/** Storage keys this app writes; their values are the reader's session. */
const STORAGE_KEY = /^ctt[_-]/i

/** Query and body fields that carry a credential, including the second sign-in step. */
const SECRET_FIELD =
  '(?:challengeToken|challenge_token|code|access_token|refresh_token|id_token|token|secret|password|passwd|api[_-]?key|client_secret)'

/** `?code=123456`, `#challengeToken=…` and their `&`-joined continuations. */
const QUERY_FIELD = new RegExp(`([?&#;]|^)(${SECRET_FIELD})=([^&#\\s"']*)`, 'gi')

/** `"challengeToken":"…"` inside a serialized body. */
const JSON_FIELD = new RegExp(`("(?:${SECRET_FIELD})"\\s*:\\s*)(?:"(?:[^"\\\\]|\\\\.)*"|[^,}\\s]+)`, 'gi')

/** `Bearer eyJ…` or `Basic QWxh…` wherever it appears, including in a message. */
const AUTH_SCHEME = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi

/** `Authorization: …` as text, such as a console breadcrumb. */
const AUTH_HEADER_TEXT = /\b(Authorization)\s*[:=]\s*[^,;\s}"']+/gi

/** `ctt_access_token=…` inside a cookie string or a captured storage dump. */
const STORAGE_ASSIGNMENT = /(\bctt[_-][A-Za-z0-9_]+)\s*[:=]\s*"?[^"'\s,}&]+/gi

/**
 * Modes that decide which keys count as secret.
 *
 * `code` is an API error code in most objects and a one-time credential in a sign-in body, so it
 * is only redacted where it is a request field.
 */
type ScrubMode = 'event' | 'request' | 'body' | 'query'

function isSecretKey(key: string, mode: ScrubMode): boolean {
  if (HEADER_KEY.test(key) || STORAGE_KEY.test(key) || CREDENTIAL_KEY.test(key)) return true
  return (mode === 'body' || mode === 'query') && BODY_KEY.test(key)
}

/**
 * Scrubs every string in an event, then replaces secret fields by name.
 *
 * @param value - Any serializable part of the event
 * @param mode - The shape the value is part of
 * @returns The scrubbed value
 */
function scrubValue(value: unknown, mode: ScrubMode): unknown {
  if (typeof value === 'string') return scrubString(value)
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, mode))
  if (value === null || typeof value !== 'object') return value

  const out: Record<string, unknown> = {}
  for (const [childKey, childValue] of Object.entries(value)) {
    // A key can itself be an address: `{ 'jane@example.com': { attempts: 3 } }` is a real shape
    // in error context objects, and only the value path would miss it.
    const key = redactEmailAddresses(childKey)
    if (isSecretKey(key, mode)) {
      out[key] = REDACTED
      continue
    }
    // A request's cookie jar has no safe subset: the names alone reveal which sessions exist.
    if (key === 'cookies') {
      out[key] = REDACTED
      continue
    }

    const childMode = nextMode(key, mode)
    out[key] = scrubValue(childValue, childMode)
  }
  return out
}

function nextMode(key: string, mode: ScrubMode): ScrubMode {
  if (key === 'request' && mode === 'event') return 'request'
  if (key === 'data') return 'body'
  if (key === 'query_string') return 'query'
  return mode
}

/**
 * Scrubs one string in place.
 *
 * @param value - Text from a URL, header, body, breadcrumb or error message
 * @returns Text with credentials and addresses replaced
 */
function scrubString(value: string): string {
  return redactEmailAddresses(value)
    .replace(STORAGE_ASSIGNMENT, (_match, key: string) => `${key}=${REDACTED}`)
    .replace(AUTH_SCHEME, (_match, scheme: string) => `${scheme} ${REDACTED}`)
    .replace(AUTH_HEADER_TEXT, (_match, key: string) => `${key}: ${REDACTED}`)
    .replace(JSON_FIELD, (_match, prefix: string) => `${prefix}"${REDACTED}"`)
    .replace(QUERY_FIELD, (_match, prefix: string, key: string) => `${prefix}${key}=${REDACTED}`)
}
