import { describe, expect, it } from 'vitest'
import { termsContent as en } from '../terms-en'
import { termsContent as zh } from '../terms-zh'

type AnyTerms = {
  sections: {
    id: string
    content: string
    subsections?: { id: string; content: string }[]
  }[]
}

const section = (content: AnyTerms, id: string) => {
  const found = content.sections.find((entry) => entry.id === id)
  if (!found) throw new Error(`missing section: ${id}`)
  return found
}

// Terms 1.1.0 is server-owned (`publicConfig.termsVersion`); the legal copy must mirror that
// version and define one shared "Editor Plugin" while keeping third-party terms provider-specific.
describe('terms of service mirror version 1.1.0 editor clients', () => {
  it('both languages carry version 1.1.0', () => {
    expect(en.version).toBe('1.1.0')
    expect(zh.version).toBe('1.1.0')
  })

  it('the service description defines the Editor Plugin as both JetBrains and VS Code clients', () => {
    const enService = section(en, 'description-of-service').content
    expect(enService).toContain('Editor Plugin')
    expect(enService).toContain('JetBrains IDE plugin')
    expect(enService).toContain('VS Code extension')

    const zhService = section(zh, 'description-of-service').content
    expect(zhService).toContain('编辑器插件')
    expect(zhService).toContain('JetBrains IDE 插件')
    expect(zhService).toContain('VS Code 扩展')
  })

  it('user responsibility refers to the Editor Plugin rather than a JetBrains-only plugin', () => {
    const enSub = section(en, 'acceptable-use').subsections?.find((entry) => entry.id === 'user-responsibility')
    expect(enSub?.content).toContain('Editor Plugin')
    expect(enSub?.content).not.toContain('JetBrains IDE plugin')

    const zhSub = section(zh, 'acceptable-use').subsections?.find((entry) => entry.id === 'user-responsibility')
    expect(zhSub?.content).toContain('编辑器插件')
    expect(zhSub?.content).not.toContain('JetBrains IDE 插件')
  })

  it('keeps third-party terms provider-specific for each client', () => {
    const enThirdParty = section(en, 'third-party-services').content
    expect(enThirdParty).toContain('JetBrains')
    expect(enThirdParty).toMatch(/JetBrains' terms of service and privacy policy/)
    expect(enThirdParty).toContain('VS Code extension')
    expect(enThirdParty).toContain('Microsoft')
    expect(enThirdParty).toContain('Visual Studio Marketplace')

    const zhThirdParty = section(zh, 'third-party-services').content
    expect(zhThirdParty).toContain('JetBrains')
    expect(zhThirdParty).toContain('JetBrains 的服务条款和隐私政策')
    expect(zhThirdParty).toContain('VS Code 扩展')
    expect(zhThirdParty).toContain('Microsoft')
    expect(zhThirdParty).toContain('Visual Studio Marketplace')
  })
})
