// tests/agents/queen.test.ts
import { describe, it, expect, vi } from 'vitest'
import { QueenAgent } from '../../src/agents/queen.js'
import type { LLMProvider } from '../../src/llm/provider.js'

const mockSubtasks = [
  { id: 'api', title: 'API routes', description: 'REST handlers', files: ['src/api.ts'] },
  { id: 'db', title: 'DB layer', description: 'Data access', files: ['src/db.ts'] },
]

describe('QueenAgent', () => {
  it('returns parsed subtasks from LLM response', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify({ subtasks: mockSubtasks })),
    }
    const agent = new QueenAgent(provider)
    const result = await agent.run({ prd: 'Build a REST API' })
    expect(result.subtasks).toHaveLength(2)
    expect(result.subtasks[0].id).toBe('api')
    expect(result.subtasks[1].files).toContain('src/db.ts')
  })

  it('includes codebaseContext in the user message when provided', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify({ subtasks: mockSubtasks })),
    }
    const agent = new QueenAgent(provider)
    await agent.run({ prd: 'Add feature', codebaseContext: 'AGENTS.md: use TypeScript' })
    const call = (provider.complete as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(call[1][0].content).toContain('AGENTS.md: use TypeScript')
  })
})
