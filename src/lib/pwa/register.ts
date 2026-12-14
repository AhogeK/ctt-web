import { toast } from 'vue-sonner'
import { i18n } from '@/i18n'

/**
 * Registration of the built service worker, and the one thing it asks of the person using the app.
 *
 * Two halves, on purpose. The decision and the prompt are plain functions taking their collaborators
 * as arguments, so a unit test drives them without a browser; `index.ts` is the thin piece that
 * imports the generated module and is therefore only ever loaded in a production build.
 */

/** The build-time flags the registration decision reads. Structural, so a test can pass a literal. */
export interface ServiceWorkerEnvironment {
  readonly PROD: boolean
  readonly VITE_DISABLE_PWA?: string
}

/**
 * Production only.
 *
 * A development server has no `sw.js` to register — the worker is a build artifact — and a preview
 * deployment can opt out with `VITE_DISABLE_PWA=1` at build time when the worker itself is what is
 * being investigated.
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
 * How often a long-lived tab asks whether a newer release exists.
 *
 * The browser checks on its own, but only on a navigation — a dashboard left open all day would
 * never hear about a release until the next reload, which is exactly the tab that most needs the
 * prompt. An hour is frequent enough to catch a deploy and cheap enough to forget about.
 */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000

/**
 * Registers the worker and wires the update prompt.
 *
 * @param register - `registerSW` from `virtual:pwa-register`
 */
export function startServiceWorker(register: RegisterServiceWorker): void {
  const updateServiceWorker = register({
    immediate: true,
    onRegisteredSW: (_scriptUrl, registration) => {
      if (!registration) return
      globalThis.setInterval(() => {
        // A failed check is not worth reporting: the next one, or the next navigation, will retry.
        void registration.update().catch(() => undefined)
      }, UPDATE_CHECK_INTERVAL_MS)
    },
    onNeedRefresh: () => announceUpdate(updateServiceWorker),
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
 * @param updateServiceWorker - Reloads once the waiting worker has taken over
 */
function announceUpdate(updateServiceWorker: UpdateServiceWorker): void {
  toast.info(i18n.global.t('pwa.updateAvailable'), {
    description: i18n.global.t('pwa.updateAvailableBody'),
    duration: Number.POSITIVE_INFINITY,
    action: {
      label: i18n.global.t('pwa.reload'),
      onClick: () => void updateServiceWorker(true),
    },
  })
}
