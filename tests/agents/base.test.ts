// tests/agents/base.test.ts
import { describe, it, expect, vi } from 'vitest'
import { z } from 'zod'
import { BaseAgent } from '../../src/agents/base.js'
import type { LLMProvider, Message } from '../../src/llm/provider.js'

// Concrete subclass for testing
class TestAgent extends BaseAgent {
  callLLMPublic(sys: string, msgs: Message[]) {
    return this.callLLM(sys, msgs)
  }
  extractJSONPublic<T>(raw: string, schema: z.ZodType<T>) {
    return this.extractJSON(raw, schema)
  }
  extractJSONWithRetryPublic<T>(raw: string, schema: z.ZodType<T>, sys: string, msgs: Message[]) {
    return this.extractJSONWithRetry(raw, schema, sys, msgs)
  }
}

const ValueSchema = z.object({ value: z.string() })

describe('BaseAgent.extractJSON', () => {
  const provider: LLMProvider = { complete: vi.fn(), model: 'test' }

  it('parses plain JSON', () => {
    const agent = new TestAgent(provider)
    expect(agent.extractJSONPublic('{"value":"hello"}', ValueSchema)).toEqual({ value: 'hello' })
  })

  it('strips markdown code fences', () => {
    const agent = new TestAgent(provider)
    expect(agent.extractJSONPublic('```json\n{"value":"hi"}\n```', ValueSchema)).toEqual({ value: 'hi' })
  })

  it('strips code fences without language tag', () => {
    const agent = new TestAgent(provider)
    expect(agent.extractJSONPublic('```\n{"value":"ok"}\n```', ValueSchema)).toEqual({ value: 'ok' })
  })

  it('throws on invalid JSON', () => {
    const agent = new TestAgent(provider)
    expect(() => agent.extractJSONPublic('not json', ValueSchema)).toThrow()
  })

  it('throws on JSON that fails schema validation', () => {
    const agent = new TestAgent(provider)
    expect(() => agent.extractJSONPublic('{"wrong":"field"}', ValueSchema)).toThrow()
  })
})

describe('BaseAgent.extractJSONWithRetry', () => {
  it('retries once on bad JSON and succeeds', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn()
        .mockResolvedValueOnce('{"value":"retry-success"}'),
    }
    const agent = new TestAgent(provider)
    const msgs: Message[] = [{ role: 'user', content: 'go' }]
    // Pass bad JSON as the initial raw — triggers retry
    const result = await agent.extractJSONWithRetryPublic('bad json', ValueSchema, 'sys', msgs)
    expect(result).toEqual({ value: 'retry-success' })
    expect(provider.complete).toHaveBeenCalledTimes(1)
  })

  it('throws if retry also returns bad JSON', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue('still bad'),
    }
    const agent = new TestAgent(provider)
    await expect(
      agent.extractJSONWithRetryPublic('bad', ValueSchema, 'sys', [{ role: 'user', content: 'x' }])
    ).rejects.toThrow()
  })
})
