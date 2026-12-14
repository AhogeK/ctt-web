import './assets/main.css'
import 'vue-sonner/style.css'

import { createApp, nextTick } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'

import App from './App.vue'
import router from './router'
import { i18n, initI18n, syncLocaleAcrossTabs } from './i18n'
import { Toaster } from '@/components/ui/sonner'
import { UNAUTHORIZED_EVENT } from '@/lib/api/instance'
import { vueQueryOptions } from '@/lib/query'
import { reportOperationFailure } from '@/lib/utils/operation-failure'
import { installObservability, reportError } from '@/lib/observability'
import { registerPwa } from '@/lib/pwa'
import { useAuthStore } from '@/stores/auth'
import { RouteNames } from '@/router/route-names'

/**
 * Global error handler for Vue component errors.
 * Catches errors from component lifecycle hooks, event handlers, and watchers
 * that are not caught by ErrorBoundary components.
 *
 * @param err - The error object
 * @param instance - The Vue component instance where the error occurred
 * @param info - Vue-specific error info (e.g., which lifecycle hook)
 */
function handleVueError(err: unknown, instance: unknown, info: string): void {
  console.error('[Vue Global Error]', {
    error: err,
    component: instance,
    info,
  })
  reportError(err, { route: String(router.currentRoute.value.name ?? '/'), source: 'vue' })
}

/**
 * Global handler for unhandled Promise rejections.
 * Catches async errors that escape try-catch blocks and Promise chains.
 *
 * @param event - The unhandledrejection event containing the rejection reason
 */
function handleUnhandledRejection(event: PromiseRejectionEvent): void {
  console.error('[Unhandled Promise Rejection]', event.reason)
  reportError(event.reason, { route: String(router.currentRoute.value.name ?? '/'), source: 'unhandledrejection' })
  // Last resort: a click that fired a request whose promise nobody awaited must not end in silence.
  // The reporter itself stays quiet for cancellations and for errors some site already explained.
  reportOperationFailure(event.reason)
  event.preventDefault()
}

/**
 * Global handler for API 401 unauthorized events.
 * Catches custom events dispatched by API instance when it receives 401 responses.
 * Clears authentication state and redirects to login page with current path as redirect target.
 *
 * Routes that handle 401 locally (skip redirect):
 * - VERIFY_EMAIL: Invalid/expired tokens legitimately return 401
 * - RESET_PASSWORD: Invalid/expired tokens legitimately return 401
 *
 * @param _event - The CustomEvent dispatched by API instance (no detail payload)
 */
function handleUnauthorized(_event: Event): void {
  const authStore = useAuthStore()
  authStore.clearAuth()

  const currentRoute = router.currentRoute.value
  const routesWithLocalErrorHandling: (typeof RouteNames)[keyof typeof RouteNames][] = [
    RouteNames.VERIFY_EMAIL,
    RouteNames.RESET_PASSWORD,
  ]

  if (routesWithLocalErrorHandling.includes(currentRoute.name as (typeof RouteNames)[keyof typeof RouteNames])) {
    return
  }

  void router.push({
    name: RouteNames.LOGIN,
    query: { redirect: currentRoute.fullPath },
  })
}

/**
 * Refuses to run inside someone else's frame.
 *
 * The header that forbids framing belongs to the origin serving the build, and a deployment that
 * forgets it would let another page place these controls — delete account, revoke every session —
 * under a decoy. This check costs one comparison and closes that gap wherever the header is absent.
 *
 * @returns whether the page is framed, in which case the app must not start
 */
function isFramed(): boolean {
  try {
    return globalThis.self !== globalThis.top
  } catch {
    // A cross-origin parent makes `top` throw; reaching for it was already the answer.
    return true
  }
}

if (isFramed()) {
  document.body.textContent = i18n.global.t('app.framedWarning')
  throw new Error('Refusing to render inside a frame')
}

const app = createApp(App)

app.config.errorHandler = handleVueError

// The catalogue for the resolved locale must be in place before the first
// mount: a visitor whose preference is Chinese would otherwise see one frame of
// English. `initI18n` awaits the lazily loaded chunk itself.
await initI18n()
syncLocaleAcrossTabs()

app.use(createPinia())
app.use(i18n)
app.use(router)
app.use(VueQueryPlugin, vueQueryOptions)
app.component('Toaster', Toaster)

globalThis.addEventListener('unhandledrejection', handleUnhandledRejection)
globalThis.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)

const authStore = useAuthStore()
const authenticated = await authStore.initializeAuth()
if (authenticated) {
  void nextTick().then(() => authStore.fetchUserProfile())
}

app.mount('#app')

// Deliberately after mount: error reporting is useful evidence, never a first-paint dependency.
// With no DSN configured this returns before importing the SDK.
void installObservability()

// Same rule, for the same reason: offline support is an improvement on a page that already works.
// A development server has no built worker to register, so this returns before importing anything.
void registerPwa()
