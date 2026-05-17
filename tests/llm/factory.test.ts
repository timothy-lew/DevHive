// tests/llm/factory.test.ts
import { describe, it, expect } from 'vitest'
import { providerForRole } from '../../src/llm/factory.js'
import { AnthropicProvider } from '../../src/llm/anthropic.js'
import { OpenAICompatProvider } from '../../src/llm/openai-compat.js'
import type { Config } from '../../src/config/schema.js'

const baseConfig: Config = {
  models: {
    queen: 'claude-opus-4-7',
    architect: 'claude-opus-4-7',
    implementer: 'claude-sonnet-4-6',
    reviewer: 'claude-sonnet-4-6',
    qa: 'claude-sonnet-4-6',
    default: 'claude-sonnet-4-6',
  },
  providers: {
    default: { type: 'anthropic', apiKey: 'sk-default' },
  },
  maxParallelImplementers: 4,
  git: { autoCommit: true },
}

describe('providerForRole', () => {
  it('returns AnthropicProvider for default config', () => {
    const p = providerForRole('queen', baseConfig)
    expect(p).toBeInstanceOf(AnthropicProvider)
    expect(p.model).toBe('claude-opus-4-7')
  })

  it('returns OpenAICompatProvider when role has openai-compat override', () => {
    const cfg: Config = {
      ...baseConfig,
      providers: {
        ...baseConfig.providers,
        implementer: {
          type: 'openai-compat',
          baseURL: 'https://api.groq.com/openai/v1',
          apiKey: 'gsk-test',
          model: 'llama-3.3-70b-versatile',
        },
      },
    }
    const p = providerForRole('implementer', cfg)
    expect(p).toBeInstanceOf(OpenAICompatProvider)
    expect(p.model).toBe('llama-3.3-70b-versatile')
  })

  it('falls back to default provider for roles without override', () => {
    const p = providerForRole('reviewer', baseConfig)
    expect(p).toBeInstanceOf(AnthropicProvider)
    expect(p.model).toBe('claude-sonnet-4-6')
  })
})
