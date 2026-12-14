import { shouldRegisterServiceWorker, startServiceWorker } from './register'

export { shouldRegisterServiceWorker } from './register'

/**
 * Registers the built service worker, in a production build only.
 *
 * The worker is a build artifact: a development server has none to give, so nothing is attempted
 * there. `virtual:pwa-register` (and `workbox-window` with it) is imported on demand, after mount —
 * a session that never becomes an installed app pays neither the request nor the parse, and the
 * first-paint budget is untouched.
 *
 * Failures are contained twice over: an unbuilt or blocked module is caught here, and an
 * unsuccessful registration is logged by `startServiceWorker`. Offline support is an improvement,
 * never a precondition for using the app.
 */
export async function registerPwa(): Promise<void> {
  if (!shouldRegisterServiceWorker(import.meta.env)) return

  try {
    const { registerSW } = await import('virtual:pwa-register')
    startServiceWorker(registerSW)
  } catch (error) {
    console.warn('[pwa] The service worker module could not be loaded.', error)
  }
}
