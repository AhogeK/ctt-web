import { afterEach, describe, expect, it, vi, type Mock } from 'vite-plus/test'

import {
  UPDATE_CHECK_INTERVAL_MS,
  shouldRegisterServiceWorker,
  startServiceWorker,
  type RegisterServiceWorker,
  type UpdateServiceWorker,
} from '../register'

/**
 * Registration is a build-time decision and one prompt; both are asserted here without a browser.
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

afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('shouldRegisterServiceWorker', () => {
  it('registers in a production build', () => {
    expect(shouldRegisterServiceWorker({ PROD: true })).toBe(true)
  })

  it('never registers against a development server', () => {
    // `pnpm dev` translates modules on demand; there is no built worker, and a stale one would make
    // the running code a guess.
    expect(shouldRegisterServiceWorker({ PROD: false })).toBe(false)
  })

  it('lets a deployment turn the worker off with VITE_DISABLE_PWA=1', () => {
    expect(shouldRegisterServiceWorker({ PROD: true, VITE_DISABLE_PWA: '1' })).toBe(false)
    expect(shouldRegisterServiceWorker({ PROD: true, VITE_DISABLE_PWA: '0' })).toBe(true)
  })
})

describe('startServiceWorker', () => {
  it('registers immediately, without waiting for a first navigation', () => {
    const { register } = createRegistrar()

    startServiceWorker(register)

    expect(register).toHaveBeenCalledTimes(1)
    expect(optionsOf(register).immediate).toBe(true)
  })

  it('asks a long-lived tab for a new release once an hour', async () => {
    vi.useFakeTimers()
    const { register } = createRegistrar()
    const update = vi.fn<() => Promise<unknown>>().mockResolvedValue(undefined)

    startServiceWorker(register)
    optionsOf(register).onRegisteredSW?.('/sw.js', { update })

    expect(update).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(UPDATE_CHECK_INTERVAL_MS)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('shows a prompt that reloads into the waiting release when it is accepted', () => {
    const { register, updateServiceWorker } = createRegistrar()

    startServiceWorker(register)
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
  })

  it('reports a failed registration as a warning, not as an app failure', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { register } = createRegistrar()

    startServiceWorker(register)
    const failure = new Error('registration blocked')
    optionsOf(register).onRegisterError?.(failure)

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[pwa]'), failure)
  })
})
