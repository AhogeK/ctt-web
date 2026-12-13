import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { buildRelease } from '../release'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('buildRelease', () => {
  it('names the version and the commit that produced the build', () => {
    vi.stubEnv('VITE_APP_VERSION', '0.78.3')
    vi.stubEnv('VITE_COMMIT_SHA', '124ad95')

    expect(buildRelease()).toBe('0.78.3+124ad95')
  })

  it('falls back to the version alone when Git was unavailable at build time', () => {
    vi.stubEnv('VITE_APP_VERSION', '0.78.3')
    vi.stubEnv('VITE_COMMIT_SHA', '')

    expect(buildRelease()).toBe('0.78.3')
  })
})
