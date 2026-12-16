import { ref } from 'vue'
import { vi } from 'vite-plus/test'

/**
 * Shared Vitest module factories for specs that render the resend-verification hCaptcha flow.
 *
 * Keeps the mock shape in one place so each spec only wires the module factories it needs.
 */
export function themeStoreMock() {
  return {
    useThemeStore: vi.fn<() => { isDark: boolean }>(() => ({
      isDark: false,
    })),
  }
}

export function hcaptchaStubMock() {
  return {
    default: {
      name: 'VueHcaptchaStub',
      props: ['sitekey', 'theme', 'size', 'language'],
      expose: ['reset'],
      methods: {
        reset: vi.fn<() => void>(),
      },
      template: '<div class="hcaptcha-stub" />',
    },
  }
}

export function publicConfigMock<T>(read: () => T) {
  return {
    usePublicConfig: () => ({
      data: ref(read()),
    }),
  }
}
