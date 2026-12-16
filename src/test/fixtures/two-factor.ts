import type { TwoFactorStatus } from '@/lib/schemas/two-factor.schema'

/** Builds the 2FA status payload used by CreateApiKeyDialog tests. */
export function twoFactorStatus(enabled: boolean): TwoFactorStatus {
  return {
    enabled,
    confirmedAt: enabled ? '2026-11-01T10:00:00Z' : null,
    recoveryCodesRemaining: enabled ? 10 : 0,
    hasPassword: true,
    recentAuthentication: true,
  }
}
