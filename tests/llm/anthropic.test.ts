// tests/llm/anthropic.test.ts
import { describe, it, expect, vi } from 'vitest'
import { AnthropicProvider } from '../../src/llm/anthropic.js'

vi.mock('@anthropic-ai/sdk', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [{ type: 'text', text: '{"answer": 42}' }],
        }),
      },
    })),
  }
})

describe('AnthropicProvider', () => {
  it('returns text content from the first content block', async () => {
    const provider = new AnthropicProvider('sk-test', 'claude-sonnet-4-6')
    const result = await provider.complete('You are helpful.', [
      { role: 'user', content: 'What is 6*7?' },
    ])
    expect(result).toBe('{"answer": 42}')
  })

  it('exposes the model name', () => {
    const provider = new AnthropicProvider('sk-test', 'claude-opus-4-7')
    expect(provider.model).toBe('claude-opus-4-7')
  })

  it('throws when response has no text block', async () => {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    ;(Anthropic as ReturnType<typeof vi.fn>).mockImplementationOnce(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({ content: [{ type: 'image' }] }),
      },
    }))
    const provider = new AnthropicProvider('sk-test', 'claude-sonnet-4-6')
    await expect(
      provider.complete('sys', [{ role: 'user', content: 'hi' }])
    ).rejects.toThrow('Unexpected non-text response from Anthropic')
  })

  it('throws when response has empty content array', async () => {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    ;(Anthropic as ReturnType<typeof vi.fn>).mockImplementationOnce(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({ content: [] }),
      },
    }))
    const provider = new AnthropicProvider('sk-test', 'claude-sonnet-4-6')
    await expect(
      provider.complete('sys', [{ role: 'user', content: 'hi' }])
    ).rejects.toThrow('Unexpected non-text response from Anthropic')
  })
})
