import { afterEach, describe, expect, it, vi, type Mock } from 'vite-plus/test'

import {
  UPDATE_CHECK_INTERVAL_MS,
  acceptServiceWorkerUpdate,
  shouldRegisterServiceWorker,
  startServiceWorker,
  type RegisterServiceWorker,
  type ServiceWorkerContainerLike,
  type UpdateServiceWorker,
} from '../register'

/**
 * Registration is a build-time decision, one prompt, and a reload that has to work on a page the
 * worker does not control yet. All three are asserted here without a browser.
 *
 * The worker module itself (`virtual:pwa-register`) is injected by the plugin and only exists in a
 * Vite build, so this test drives the same callbacks with a stand-in registrar — the contract the
 * real one has to satisfy.
 */

interface ToastOptions {
  description?: string
  duration?: number
  action?: { label: string; onClick: () => void }
}

const infoToast = vi.hoisted(() => vi.fn<(message: string, options?: ToastOptions) => void>())

vi.mock('vue-sonner', () => ({ toast: { info: infoToast } }))
vi.mock('@/i18n', () => ({
  i18n: { global: { t: (key: string) => key } },
}))

/** A registrar that records its options and returns an `updateServiceWorker` spy. */
function createRegistrar() {
  const updateServiceWorker = vi.fn<UpdateServiceWorker>().mockResolvedValue(undefined)
  const register = vi.fn<RegisterServiceWorker>().mockReturnValue(updateServiceWorker)

  return { register, updateServiceWorker }
}

/** The options `startServiceWorker` handed to the registrar. */
function optionsOf(register: Mock<RegisterServiceWorker>) {
  const options = register.mock.calls[0]?.[0]
  if (!options) throw new Error('registerSW was never called')
  return options
}

/** A worker container whose registration is read from a queue of snapshots. */
function createContainer(snapshots: { waiting: unknown; active: unknown }[], controllingWorker: unknown = null) {
  const registration = vi.fn<ServiceWorkerContainerLike['registration']>()
  for (const [index, snapshot] of snapshots.entries()) {
    if (index === snapshots.length - 1) registration.mockResolvedValue(snapshot)
    else registration.mockResolvedValueOnce(snapshot)
  }
  if (snapshots.length === 0) registration.mockResolvedValue(undefined)

  return { controllingWorker, registration, reload: vi.fn<() => void>() }
}

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('shouldRegisterServiceWorker', () => {
  it('registers in a production build — which is also what `vite preview` serves', () => {
    expect(shouldRegisterServiceWorker({ PROD: true })).toBe(true)
  })

  it('never registers against the development server', () => {
    // `pnpm dev` translates modules on demand; there is no built worker to register.
    expect(shouldRegisterServiceWorker({ PROD: false })).toBe(false)
  })

  it('lets a build turn registration off with VITE_DISABLE_PWA=1', () => {
    expect(shouldRegisterServiceWorker({ PROD: true, VITE_DISABLE_PWA: '1' })).toBe(false)
    expect(shouldRegisterServiceWorker({ PROD: true, VITE_DISABLE_PWA: '0' })).toBe(true)
  })
})

describe('startServiceWorker', () => {
  it('registers immediately, without waiting for a first navigation', () => {
    const { register } = createRegistrar()

    startServiceWorker(register, createContainer([]))

    expect(register).toHaveBeenCalledTimes(1)
    expect(optionsOf(register).immediate).toBe(true)
  })

  it('asks a long-lived tab for a new release once an hour', async () => {
    vi.useFakeTimers()
    const { register } = createRegistrar()
    const update = vi.fn<() => Promise<unknown>>().mockResolvedValue(undefined)

    startServiceWorker(register, createContainer([]))
    optionsOf(register).onRegisteredSW?.('/sw.js', { update })

    expect(update).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(UPDATE_CHECK_INTERVAL_MS)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('shows a prompt whose action takes a waiting release on a controlled page', () => {
    const { register, updateServiceWorker } = createRegistrar()
    const container = createContainer([], {})

    startServiceWorker(register, container)
    optionsOf(register).onNeedRefresh?.()

    expect(infoToast).toHaveBeenCalledTimes(1)
    const [message, toastOptions] = infoToast.mock.calls[0] ?? []
    expect(message).toBe('pwa.updateAvailable')
    expect(toastOptions?.description).toBe('pwa.updateAvailableBody')
    // The prompt stays until it is answered: reloading on its own would discard the current work.
    expect(toastOptions?.duration).toBe(Number.POSITIVE_INFINITY)
    expect(toastOptions?.action?.label).toBe('pwa.reload')

    toastOptions?.action?.onClick()
    expect(updateServiceWorker).toHaveBeenCalledWith(true)
    expect(container.reload).not.toHaveBeenCalled()
  })

  it('reports a failed registration as a warning, not as an app failure', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { register } = createRegistrar()

    startServiceWorker(register, createContainer([]))
    const failure = new Error('registration blocked')
    optionsOf(register).onRegisterError?.(failure)

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[pwa]'), failure)
  })
})

describe('acceptServiceWorkerUpdate', () => {
  it('lets workbox reload a page the worker already controls', async () => {
    const updateServiceWorker = vi.fn<UpdateServiceWorker>().mockResolvedValue(undefined)
    const container = createContainer([{ waiting: {}, active: {} }], {})

    await acceptServiceWorkerUpdate(updateServiceWorker, container)

    expect(updateServiceWorker).toHaveBeenCalledExactlyOnceWith(true)
    expect(container.registration).not.toHaveBeenCalled()
    expect(container.reload).not.toHaveBeenCalled()
  })

  it('activates and reloads itself when the page has no controller yet', async () => {
    vi.useFakeTimers()
    const updateServiceWorker = vi.fn<UpdateServiceWorker>().mockResolvedValue(undefined)
    // The waiting worker becomes the active one after the skip-waiting message.
    const container = createContainer([
      { waiting: {}, active: {} },
      { waiting: null, active: {} },
    ])

    const accepted = acceptServiceWorkerUpdate(updateServiceWorker, container)
    await vi.runAllTimersAsync()
    await accepted

    expect(updateServiceWorker).toHaveBeenCalledExactlyOnceWith(false)
    expect(container.reload).toHaveBeenCalledTimes(1)
  })

  it('reloads even if the waiting worker never leaves the registration', async () => {
    vi.useFakeTimers()
    const updateServiceWorker = vi.fn<UpdateServiceWorker>().mockResolvedValue(undefined)
    const container = createContainer([{ waiting: {}, active: {} }])

    const accepted = acceptServiceWorkerUpdate(updateServiceWorker, container)
    await vi.runAllTimersAsync()
    await accepted

    // Staying on a page the person asked to leave is the worse outcome; the ceiling is a guard.
    expect(container.reload).toHaveBeenCalledTimes(1)
  })
})
