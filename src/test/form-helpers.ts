import { flushPromises } from '@vue/test-utils'

interface FormHost {
  vm: unknown
}

/**
 * Returns the component's exposed form state (values and validation errors).
 *
 * Real-form integration tests treat `wrapper.vm.form` as the bridge to vee-validate's reactive
 * state; centralising the single read keeps the assertion sites readable.
 */
export function exposedForm<T>(wrapper: FormHost): T {
  const vm = wrapper.vm
  if (vm && typeof vm === 'object' && 'form' in vm) {
    // The test's T names the form shape the component under test exposes.
    return vm.form as T
  }
  throw new Error('Component does not expose form state')
}

/**
 * Invokes a dialog/form's `onSubmit` handler from setup state.
 *
 * jsdom does not propagate `submit` through vee-validate's handleSubmit, so tests call the real
 * handler through setup state and let the normal validation path run.
 */
export async function submitViaSetupState(wrapper: FormHost): Promise<void> {
  const vm = wrapper.vm
  if (!vm || typeof vm !== 'object' || !('$' in vm)) {
    throw new Error('Component VM does not expose setup state')
  }
  const root = vm.$
  if (!root || typeof root !== 'object' || !('setupState' in root)) {
    throw new Error('Component VM does not expose setup state')
  }
  const { setupState } = root
  if (
    !setupState ||
    typeof setupState !== 'object' ||
    !('onSubmit' in setupState) ||
    typeof setupState.onSubmit !== 'function'
  ) {
    throw new Error('Component setup state does not expose onSubmit')
  }
  await setupState.onSubmit()
  await flushPromises()
}
