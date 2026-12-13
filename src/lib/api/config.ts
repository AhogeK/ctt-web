import { z } from 'zod'
import { RestApiResponseSchema } from '@/lib/schemas/api.schema'
import { apiFetch } from './instance'

export const PublicConfigSchema = z.object({
  termsVersion: z.string(),
  captchaSiteKey: z.string().nullable(),
})

export type PublicConfig = z.infer<typeof PublicConfigSchema>

export async function getPublicConfig(): Promise<PublicConfig> {
  const response = await apiFetch('/api/v1/config/public')
  const wrapped = RestApiResponseSchema.parse(response)
  return PublicConfigSchema.parse(wrapped.data)
}
