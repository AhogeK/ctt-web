import { describe, it, expect, vi, beforeEach } from 'vite-plus/test'
import * as apiKeysApi from '@/lib/api/api-keys'
import { apiFetch } from '@/lib/api/instance'

vi.mock('../instance', () => ({
  apiFetch: vi.fn<() => Promise<unknown>>(),
}))

describe('api-keys API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('listApiKeys', () => {
    it('sends GET request to /api/v1/auth/api-keys and returns parsed keys', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-07-09T10:30:00Z',
        data: {
          keys: [
            {
              id: 'key-1',
              name: 'Test Key',
              keyPrefix: 'cttak_a1b2c3d4',
              scopes: ['READ'],
              lastUsedAt: null,
              expiresAt: null,
              revokedAt: null,
              createdAt: '2026-07-01T00:00:00Z',
              status: 'ACTIVE',
            },
          ],
        },
      })

      const result = await apiKeysApi.listApiKeys()

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys', { method: 'GET' })
      expect(result).toHaveLength(1)
      expect(result[0]!.id).toBe('key-1')
    })
  })

  describe('createApiKey', () => {
    it('sends POST request with the create payload and returns the parsed response', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-07-09T10:31:00Z',
        data: {
          rawKey: 'cttak_raw_secret_once',
          apiKey: {
            id: 'key-2',
            name: 'New Key',
            keyPrefix: 'cttak_ef012345',
            scopes: ['READ', 'WRITE'],
            lastUsedAt: null,
            expiresAt: null,
            revokedAt: null,
            createdAt: '2026-07-09T10:31:00Z',
            status: 'ACTIVE',
          },
        },
      })

      const result = await apiKeysApi.createApiKey({
        name: 'New Key',
        scopes: ['READ', 'WRITE'],
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys', {
        method: 'POST',
        body: { name: 'New Key', scopes: ['READ', 'WRITE'] },
      })
      expect(result.rawKey).toBe('cttak_raw_secret_once')
      expect(result.apiKey.id).toBe('key-2')
    })

    it('includes the optional expiresAt in the request body when provided', async () => {
      const expiresAt = '2030-01-01T00:00:00Z'
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-07-09T10:31:00Z',
        data: {
          rawKey: 'cttak_raw_secret_once',
          apiKey: {
            id: 'key-3',
            name: 'Expiring Key',
            keyPrefix: 'cttak_12345678',
            scopes: ['READ'],
            lastUsedAt: null,
            expiresAt,
            revokedAt: null,
            createdAt: '2026-07-09T10:31:00Z',
            status: 'ACTIVE',
          },
        },
      })

      await apiKeysApi.createApiKey({
        name: 'Expiring Key',
        scopes: ['READ'],
        expiresAt,
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys', {
        method: 'POST',
        body: { name: 'Expiring Key', scopes: ['READ'], expiresAt },
      })
    })

    it('includes the two-factor code in the request body when provided', async () => {
      vi.mocked(apiFetch).mockResolvedValue({
        success: true,
        message: 'OK',
        timestamp: '2026-07-09T10:31:00Z',
        data: {
          rawKey: 'cttak_raw_secret_once',
          apiKey: {
            id: 'key-4',
            name: 'Protected Key',
            keyPrefix: 'cttak_abcdef12',
            scopes: ['READ'],
            lastUsedAt: null,
            expiresAt: null,
            revokedAt: null,
            createdAt: '2026-07-09T10:31:00Z',
            status: 'ACTIVE',
          },
        },
      })

      await apiKeysApi.createApiKey({
        name: 'Protected Key',
        scopes: ['READ'],
        code: '123456',
      })

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys', {
        method: 'POST',
        body: { name: 'Protected Key', scopes: ['READ'], code: '123456' },
      })
    })

    it('propagates 403 AUTH_030 and 401 AUTH_027 from ofetch without catching', async () => {
      vi.mocked(apiFetch).mockRejectedValueOnce({
        statusCode: 403,
        data: { code: 'AUTH_030', message: 'Two-factor verification is required for this action' },
      })
      await expect(apiKeysApi.createApiKey({ name: 'X', scopes: ['READ'] })).rejects.toMatchObject({
        statusCode: 403,
        data: { code: 'AUTH_030' },
      })

      vi.mocked(apiFetch).mockRejectedValueOnce({
        statusCode: 401,
        data: { code: 'AUTH_027', message: 'Invalid two-factor code' },
      })
      await expect(
        apiKeysApi.createApiKey({ name: 'X', scopes: ['READ'], code: '000000' }),
      ).rejects.toMatchObject({
        statusCode: 401,
        data: { code: 'AUTH_027' },
      })
    })

    it('propagates AUTH_024 (key limit) error from ofetch without catching', async () => {
      const limitError = {
        statusCode: 409,
        data: { code: 'AUTH_024', message: 'API key limit reached' },
      }
      vi.mocked(apiFetch).mockRejectedValue(limitError)

      await expect(apiKeysApi.createApiKey({ name: 'X', scopes: ['READ'] })).rejects.toEqual(limitError)
    })
  })

  describe('revokeApiKey', () => {
    it('sends DELETE request to /api/v1/auth/api-keys/{id}', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      await apiKeysApi.revokeApiKey('key-uuid-123')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys/key-uuid-123', {
        method: 'DELETE',
      })
    })

    it('resolves void on 204 No Content (empty body)', async () => {
      // 204 responses have no body - ofetch resolves with null/undefined.
      // revokeApiKey must NOT attempt to parse this with RestApiResponseSchema.
      vi.mocked(apiFetch).mockResolvedValue(null)

      const result = await apiKeysApi.revokeApiKey('key-uuid-123')

      expect(result).toBeUndefined()
    })

    it('resolves void when ofetch returns undefined (204 empty body)', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      const result = await apiKeysApi.revokeApiKey('key-uuid-456')

      expect(result).toBeUndefined()
    })

    it('does not attempt envelope parsing on the response', async () => {
      // The 204 response has no body. If revokeApiKey tried to parse it
      // with RestApiResponseSchema, it would throw a ZodError on null.
      // We verify by passing null (the real 204 shape) and asserting
      // no throw - the function returns void cleanly.
      vi.mocked(apiFetch).mockResolvedValue(null)

      await expect(apiKeysApi.revokeApiKey('key-uuid-789')).resolves.toBeUndefined()
    })

    it('propagates AUTH_010 error from ofetch without catching', async () => {
      const auth010Error = {
        statusCode: 401,
        data: { code: 'AUTH_010', message: 'API key invalid' },
      }
      vi.mocked(apiFetch).mockRejectedValue(auth010Error)

      await expect(apiKeysApi.revokeApiKey('nonexistent-or-foreign-key')).rejects.toEqual(auth010Error)
    })

    it('encodes the key id into the URL path without query params', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      await apiKeysApi.revokeApiKey('a1b2c3d4-e5f6-7890-abcd-ef1234567890')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys/a1b2c3d4-e5f6-7890-abcd-ef1234567890', {
        method: 'DELETE',
      })
    })
  })

  describe('deleteApiKey', () => {
    it('sends DELETE request to /api/v1/auth/api-keys/{id}/delete', async () => {
      vi.mocked(apiFetch).mockResolvedValue(undefined)

      await apiKeysApi.deleteApiKey('key-uuid-123')

      expect(apiFetch).toHaveBeenCalledWith('/api/v1/auth/api-keys/key-uuid-123/delete', {
        method: 'DELETE',
      })
    })

    it('resolves void on 204 No Content (empty body, no envelope parse)', async () => {
      // 204 has no body — ofetch resolves with null/undefined. deleteApiKey
      // must NOT attempt RestApiResponseSchema parsing (same as revokeApiKey).
      vi.mocked(apiFetch).mockResolvedValue(null)

      await expect(apiKeysApi.deleteApiKey('key-uuid-456')).resolves.toBeUndefined()
    })

    it('propagates AUTH_010 (BOLA) and AUTH_023 (still active) errors from ofetch', async () => {
      vi.mocked(apiFetch).mockRejectedValueOnce({
        statusCode: 401,
        data: { code: 'AUTH_010', message: 'API key invalid' },
      })
      await expect(apiKeysApi.deleteApiKey('missing-or-foreign-key')).rejects.toMatchObject({
        statusCode: 401,
        data: { code: 'AUTH_010' },
      })

      vi.mocked(apiFetch).mockRejectedValueOnce({
        statusCode: 409,
        data: { code: 'AUTH_023', message: 'Active API keys must be revoked before they can be deleted' },
      })
      await expect(apiKeysApi.deleteApiKey('active-key')).rejects.toMatchObject({
        statusCode: 409,
        data: { code: 'AUTH_023' },
      })
    })
  })
})
