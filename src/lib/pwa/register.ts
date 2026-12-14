import { toast } from 'vue-sonner'
import { i18n } from '@/i18n'

/**
 * Registration of the built service worker, and the one thing it asks of the person using the app.
 *
 * Two halves, on purpose. The decision, the prompt and the reload path are plain functions taking
 * their collaborators as arguments, so a unit test drives them without a browser; `index.ts` is the
 * thin piece that imports the generated module and is therefore only ever loaded in a production
 * build.
 */

/** The build-time flags the registration decision reads. Structural, so a test can pass a literal. */
export interface ServiceWorkerEnvironment {
  readonly PROD: boolean
  readonly VITE_DISABLE_PWA?: string
}

/**
 * Production only.
 *
 * `vite` (the development server) has no `sw.js` to register — the worker is a build artifact — so
 * it never registers, and there is nothing to disable there. `vite preview` serves the production
 * bundle and therefore does register: that is the same code path a deployment runs, and it is how
 * the e2e suite reaches the worker. `VITE_DISABLE_PWA=1` is a build-time switch, for a deployment
 * that needs the app without a worker; it does not remove one that is already installed — that is
 * what `VITE_PWA_SELF_DESTROY=1` is for (see `docs/operations.md` §2.4).
 *
 * @param env - `import.meta.env`, or a literal in a test
 * @returns whether this page load should register the worker
 */
export function shouldRegisterServiceWorker(env: ServiceWorkerEnvironment): boolean {
  return env.PROD && env.VITE_DISABLE_PWA !== '1'
}

/** The only part of a registration this module uses. */
export interface ServiceWorkerRegistrationLike {
  update: () => Promise<unknown>
}

/** A subset of `RegisterSWOptions` that this app fills in. */
export interface ServiceWorkerRegistrationOptions {
  immediate?: boolean
  onNeedRefresh?: () => void
  onRegisteredSW?: (scriptUrl: string, registration: ServiceWorkerRegistrationLike | undefined) => void
  onRegisterError?: (error: unknown) => void
}

export type UpdateServiceWorker = (reloadPage?: boolean) => Promise<void>

/** The shape of `registerSW` from `virtual:pwa-register`. */
export type RegisterServiceWorker = (options: ServiceWorkerRegistrationOptions) => UpdateServiceWorker

/**
 * The page's view of its worker, reduced to what accepting an update needs.
 *
 * Structural, so a test can hand over a literal instead of faking `ServiceWorkerContainer`.
 */
export interface ServiceWorkerContainerLike {
  /** The worker serving this page, or null when the page was loaded before one controlled it. */
  readonly controllingWorker: unknown
  /** The registration this page is under, read again on every poll. */
  registration: () => Promise<{ readonly waiting: unknown; readonly active: unknown } | undefined>
  reload: () => void
}

/**
 * How often a long-lived tab asks whether a newer release exists.
 *
 * The browser checks on its own, but only on a navigation — a dashboard left open all day would
 * never hear about a release until the next reload, which is exactly the tab that most needs the
 * prompt. An hour is frequent enough to catch a deploy and cheap enough to forget about.
 */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

/** `SKIP_WAITING` is a message, not a promise; the waiting worker needs a moment to become active. */
const ACTIVATION_POLL_INTERVAL_MS = 100
const ACTIVATION_POLL_ATTEMPTS = 50

/**
 * Registers the worker and wires the update prompt.
 *
 * @param register - `registerSW` from `virtual:pwa-register`
 * @param container - The page's worker container; the browser's own unless a test supplies one
 */
export function startServiceWorker(register: RegisterServiceWorker, container?: ServiceWorkerContainerLike): void {
  const updateServiceWorker = register({
    immediate: true,
    onRegisteredSW: (_scriptUrl, registration) => {
      if (!registration) return
      globalThis.setInterval(() => {
        // A failed check is not worth reporting: the next one, or the next navigation, will retry.
        void registration.update().catch(() => undefined)
      }, UPDATE_CHECK_INTERVAL_MS)
    },
    onNeedRefresh: () => announceUpdate(updateServiceWorker, container),
    onRegisterError: (error) => {
      // No worker means no offline support, not a broken app — every request already goes to the
      // network. Logged rather than reported so a blocked registration cannot become an error card.
      console.warn('[pwa] Service worker registration failed; the app runs without offline support.', error)
    },
  })
}

/**
 * Tells the person a newer release is waiting, with the one action that takes it.
 *
 * The toast stays until it is answered: reloading on its own would discard whatever they were
 * doing, and dismissing the prompt is not a way to get the new version either.
 *
 * @param updateServiceWorker - Activates the waiting worker
 * @param container - The page's worker container, resolved when the action is clicked
 */
function announceUpdate(updateServiceWorker: UpdateServiceWorker, container?: ServiceWorkerContainerLike): void {
  toast.info(i18n.global.t('pwa.updateAvailable'), {
    description: i18n.global.t('pwa.updateAvailableBody'),
    duration: Number.POSITIVE_INFINITY,
    action: {
      label: i18n.global.t('pwa.reload'),
      onClick: () => void acceptServiceWorkerUpdate(updateServiceWorker, container),
    },
  })
}

/**
 * Takes the waiting release, on a controlled page or on one the worker has not claimed yet.
 *
 * A page that is already controlled reloads through workbox: activating the waiting worker swaps the
 * controller, the `controlling` listener registered with the prompt fires, and the page reloads.
 *
 * A page with **no** controller gets none of that. `skipWaiting` makes the waiting worker active,
 * but `clientsClaim` is off by design — an open tab keeps the release it loaded — so no controller
 * change happens for this document and nothing reloads on its own. The update would be accepted on
 * paper and the person would keep looking at the old page, which is exactly the bug this branch
 * replaces: activate, wait for the waiting worker to leave the registration, then reload ourselves.
 *
 * @param updateServiceWorker - Activates the waiting worker
 * @param container - The page's worker container; read at call time unless a test supplies one
 */
export async function acceptServiceWorkerUpdate(
  updateServiceWorker: UpdateServiceWorker,
  container: ServiceWorkerContainerLike = browserServiceWorkerContainer(),
): Promise<void> {
  if (container.controllingWorker) {
    await updateServiceWorker(true)
    return
  }

  // `false` because workbox must not arrange a reload it cannot deliver on this page; we do it.
  await updateServiceWorker(false)
  await waitForWaitingWorkerToActivate(container)
  container.reload()
}

/**
 * Waits until the registration no longer has a waiting worker.
 *
 * A registration with no waiting worker after the skip-waiting message means the new worker is the
 * active one. The ceiling is a guard, not an expectation: when it runs out the reload happens
 * anyway, because staying on a page the person asked to leave is the worse outcome.
 *
 * @param container - The page's worker container
 */
async function waitForWaitingWorkerToActivate(container: ServiceWorkerContainerLike): Promise<void> {
  for (let attempt = 0; attempt < ACTIVATION_POLL_ATTEMPTS; attempt += 1) {
    const registration = await container.registration()
    if (!registration || !registration.waiting) return
    await pause(ACTIVATION_POLL_INTERVAL_MS)
  }
}

/**
 * Waits one poll interval.
 *
 * `Promise.withResolvers` would read better; the app's TypeScript lib target predates it.
 *
 * @param milliseconds - How long to wait
 */
async function pause(milliseconds: number): Promise<void> {
  await new Promise<void>((resolve) => {
    globalThis.setTimeout(() => {
      resolve()
    }, milliseconds)
  })
}

/**
 * The browser's own container, narrowed to what accepting an update needs.
 *
 * `navigator.serviceWorker` is absent in jsdom and would be absent in any browser that disabled
 * workers, so it is read defensively rather than assumed.
 *
 * @returns the container, or an inert one that still reloads the page
 */
function browserServiceWorkerContainer(): ServiceWorkerContainerLike {
  const container: ServiceWorkerContainer | undefined = globalThis.navigator?.serviceWorker

  return {
    controllingWorker: container?.controller ?? null,
    registration: async () => (container ? container.getRegistration() : undefined),
    reload: () => globalThis.location.reload(),
  }
}
