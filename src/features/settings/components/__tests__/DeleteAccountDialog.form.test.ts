import { beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { flushPromises, mount } from '@vue/test-utils'
import { submitViaSetupState } from '@/test/form-helpers'
import DeleteAccountDialog from '../DeleteAccountDialog.vue'

const mockDeleteAccount = vi.hoisted(() => vi.fn<(password: string | null) => Promise<unknown>>())

vi.mock('../../composables/useDeleteAccount', () => ({
  useDeleteAccount: () => ({
    mutation: { mutate: mockDeleteAccount, isPending: { value: false } },
  }),
}))

/**
 * Both branches of the confirmation ask for something before the account can be deleted. An
 * untouched field must say which thing in the catalogue's words — Zod's own wording about the
 * runtime type has no place on a destructive dialog.
 */
function mountDialog(hasPassword: boolean) {
  return mount(DeleteAccountDialog, {
    props: { open: true, email: 'me@example.com', hasPassword },
    attachTo: document.body,
  })
}

function labelAssociation(selector: string): { inputPresent: boolean; hasLabelText: boolean } {
  const input = document.body.querySelector(selector)
  const label = document.body.querySelector(`label[for="${selector.slice(1)}"]`)
  return { inputPresent: input !== null, hasLabelText: (label?.textContent?.trim().length ?? 0) > 0 }
}

describe('DeleteAccountDialog - empty submit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('asks for the password when the account has one', async () => {
    const wrapper = mountDialog(true)
    await flushPromises()

    await submitViaSetupState(wrapper)

    expect(mockDeleteAccount).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Enter your password to confirm')
    expect(document.body.textContent).not.toContain('Invalid input')
    wrapper.unmount()
  })

  it('associates the password input with its visible label', async () => {
    const wrapper = mountDialog(true)
    await flushPromises()

    expect(labelAssociation('#delete-account-password')).toEqual({ inputPresent: true, hasLabelText: true })
    wrapper.unmount()
  })

  it('associates the email confirmation input with its visible label', async () => {
    const wrapper = mountDialog(false)
    await flushPromises()

    expect(labelAssociation('#delete-account-email')).toEqual({ inputPresent: true, hasLabelText: true })
    wrapper.unmount()
  })

  it('asks for the typed email when the account has no password', async () => {
    const wrapper = mountDialog(false)
    await flushPromises()

    await submitViaSetupState(wrapper)

    expect(mockDeleteAccount).not.toHaveBeenCalled()
    expect(document.body.textContent).toContain('Type your email to confirm')
    expect(document.body.textContent).not.toContain('Invalid input')
    wrapper.unmount()
  })

  it('names the password visibility toggle and keeps it keyboard reachable', async () => {
    const wrapper = mountDialog(true)
    await flushPromises()

    const toggle = document.body.querySelector<HTMLButtonElement>('button[aria-label="Show password"]')
    expect(toggle).not.toBeNull()
    expect(toggle!.getAttribute('tabindex')).toBeNull()

    toggle!.click()
    await flushPromises()

    expect(document.body.querySelector('button[aria-label="Hide password"]')).not.toBeNull()
    wrapper.unmount()
  })
})
