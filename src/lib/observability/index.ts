import type * as SentryModule from '@sentry/vue'
import { buildRelease } from './release'
import { scrubEvent, scrubPayload } from './scrub'

/**
 * Error reporting, off unless a deployment configures it.
 *
 * The SDK is imported dynamically and only after the app has mounted, so neither a slow download
 * nor a blocked one can move the first paint. Reporting needs two conditions: a configured
 * `VITE_SENTRY_DSN` and an origin that is not the local machine. Either one missing stops before
 * the import: local development and previews send nothing and load nothing.
 *
 * A DSN is a public client key; the auth token used to upload source maps is a separate secret
 * and never reaches the bundle.
 */

/**
 * Hostnames that mean the page is served from the machine that built it.
 *
 * A production bundle still runs on `localhost` during a local preview or an end-to-end run, and
 * with a DSN in the environment that build would report into the deployed project: localhost
 * noise in its issues and its quota spent. The check is about locality, not about a particular
 * deployment, so every real origin — production included — keeps reporting.
 */
const LOCAL_HOSTNAMES: Record<string, true> = {
  localhost: true,
  '127.0.0.1': true,
  '::1': true,
  '0.0.0.0': true,
}

/**
 * Whether an origin is the local machine rather than a deployment.
 *
 * @param hostname - `location.hostname`; IPv6 literals arrive bracketed (`[::1]`)
 * @returns True when reporting must stay off because the page is served locally
 */
export function isLocalHostname(hostname: string | undefined): boolean {
  const normalised = (hostname ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
  return LOCAL_HOSTNAMES[normalised] === true
}

type State = 'idle' | 'loading' | 'ready' | 'disabled'

/** A failure seen before the SDK finished loading. */
type PendingReport = { error: unknown; tags?: Record<string, string> }

/** Loading the SDK is one request; more than this is a broken connection, not a backlog. */
const MAX_PENDING_REPORTS = 10

let state: State = 'idle'
let sdk: typeof SentryModule | null = null
const pending: PendingReport[] = []

/**
 * Builds the options handed to `sentry.init`.
 *
 * Kept separate from the initialiser so the integration list can be exercised against the real SDK
 * in a test. `main.ts` reports Vue errors and unhandled rejections itself; the SDK still needs its
 * `onerror` listener because a plain window error never passes through either handler.
 *
 * @param dsn - The deployment's public client key
 * @param sentry - The dynamically imported SDK, for its integration factories
 * @returns Options for `sentry.init`
 */
export function createSentryOptions(
  dsn: string,
  sentry: Pick<typeof SentryModule, 'globalHandlersIntegration'>,
): NonNullable<Parameters<typeof SentryModule.init>[0]> {
  return {
    dsn,
    release: buildRelease(),
    environment: import.meta.env.MODE,
    // Sentry 11 collects user info, cookies, headers, bodies and query parameters by default.
    // Turn that off at the source; `beforeSend` is the second line of defence for free text.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    beforeSend: scrubEvent,
    // Spans carry their own URLs and attributes and never pass through `beforeSend`.
    beforeSendSpan: scrubPayload,
    // Keep the `onerror` branch: `main.ts` listens to `unhandledrejection` and Vue errors, but an
    // exception thrown from a timer or a listener never reaches either. Disable only the
    // rejection branch so a failure the app already reported is not sent twice.
    integrations: (defaults) =>
      defaults
        // Sentry's Vue SDK always appends its integration, and that integration warns when `init`
        // has no app. This app reports Vue errors itself, so the unused integration is dropped.
        .filter((integration) => integration.name !== 'Vue')
        .map((integration) =>
          integration.name === 'GlobalHandlers'
            ? sentry.globalHandlersIntegration({ onerror: true, onunhandledrejection: false })
            : integration,
        ),
  }
}

/**
 * Initialises error reporting once the app is on screen.
 *
 * Safe to call without a DSN and safe to call when the SDK fails to load: neither case throws,
 * logs, or sends anything. Reports that arrive while the SDK is loading are delivered in order
 * after it starts.
 */
export async function installObservability(): Promise<void> {
  const dsn = (import.meta.env.VITE_SENTRY_DSN ?? '').trim()
  // A configured DSN is not enough: a preview or end-to-end build serving the production bundle
  // from the local machine must not load the SDK or reach the deployed project's issues.
  if (!dsn || isLocalHostname(globalThis.location?.hostname)) {
    state = 'disabled'
    pending.length = 0
    return
  }
  if (state === 'loading' || state === 'ready') return

  state = 'loading'
  try {
    // Static import would make the SDK part of the first-paint payload; the checks above — a
    // configured DSN and a deployed origin — are what keep it from loading otherwise.
    const sentry = await import('@sentry/vue')
    sentry.init(createSentryOptions(dsn, sentry))
    sdk = sentry
    state = 'ready'

    for (const report of pending.splice(0)) {
      sentry.captureException(report.error, report.tags ? { tags: report.tags } : undefined)
    }
  } catch {
    // An error-reporting SDK that cannot load must stay an implementation detail of the deployment.
    state = 'disabled'
    pending.length = 0
  }
}

/**
 * Reports one failure, if a DSN is configured.
 *
 * @param error - The value thrown or rejected
 * @param tags - Searchable context such as the route and where the error was caught
 */
export function reportError(error: unknown, tags?: Record<string, string>): void {
  if (!(import.meta.env.VITE_SENTRY_DSN ?? '').trim() || state === 'disabled') return
  if (state === 'ready' && sdk) {
    sdk.captureException(error, tags ? { tags } : undefined)
    return
  }
  if (pending.length < MAX_PENDING_REPORTS) pending.push({ error, tags })
}
