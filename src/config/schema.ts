import { z } from 'zod'

const AnthropicProviderSchema = z.object({
  type: z.literal('anthropic'),
  apiKey: z.string(),
})

const OpenAICompatProviderSchema = z.object({
  type: z.literal('openai-compat'),
  baseURL: z.string(),
  apiKey: z.string(),
  model: z.string(),
})

const ProviderSchema = z.discriminatedUnion('type', [
  AnthropicProviderSchema,
  OpenAICompatProviderSchema,
])

const ModelConfigSchema = z.object({
  queen:       z.string().default('claude-opus-4-7'),
  architect:   z.string().default('claude-opus-4-7'),
  implementer: z.string().default('claude-sonnet-4-6'),
  reviewer:    z.string().default('claude-sonnet-4-6'),
  qa:          z.string().default('claude-sonnet-4-6'),
  default:     z.string().default('claude-sonnet-4-6'),
})

export const ConfigSchema = z.object({
  models: ModelConfigSchema.default({}),
  providers: z.object({
    default:     ProviderSchema,
    queen:       ProviderSchema.optional(),
    architect:   ProviderSchema.optional(),
    implementer: ProviderSchema.optional(),
    reviewer:    ProviderSchema.optional(),
    qa:          ProviderSchema.optional(),
  }),
  maxParallelImplementers: z.number().int().positive().default(4),
  git: z.object({
    autoCommit: z.boolean().default(true),
  }).default({}),
})

export type Config = z.infer<typeof ConfigSchema>
