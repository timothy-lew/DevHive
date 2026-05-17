// tests/agents/implementer.test.ts
import { describe, it, expect, vi } from 'vitest'
import { ImplementerAgent } from '../../src/agents/implementer.js'
import type { LLMProvider } from '../../src/llm/provider.js'
import type { ImplementerInput } from '../../src/types.js'

const baseInput: ImplementerInput = {
  prd: 'Build a REST API',
  subtasks: [
    { id: 'api', title: 'API routes', description: 'REST handlers', files: ['src/api.ts'] },
  ],
  architecture: {
    techStack: 'Node.js TypeScript',
    fileManifest: [{ path: 'src/api.ts', description: 'API handlers' }],
    conventions: 'Use named exports. No semicolons.',
  },
  subtask: { id: 'api', title: 'API routes', description: 'REST handlers', files: ['src/api.ts'] },
}

describe('ImplementerAgent', () => {
  it('returns implemented subtask with files', async () => {
    const mockOutput = {
      subtaskId: 'api',
      files: [{ path: 'src/api.ts', content: 'export const handler = () => {}' }],
    }
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify(mockOutput)),
    }
    const agent = new ImplementerAgent(provider)
    const result = await agent.run(baseInput)
    expect(result.subtaskId).toBe('api')
    expect(result.files).toHaveLength(1)
    expect(result.files[0].path).toBe('src/api.ts')
  })

  it('injects conventions into the system prompt', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(
        JSON.stringify({ subtaskId: 'api', files: [{ path: 'src/api.ts', content: 'x' }] })
      ),
    }
    const agent = new ImplementerAgent(provider)
    await agent.run(baseInput)
    const systemPrompt = (provider.complete as ReturnType<typeof vi.fn>).mock.calls[0][0]
    expect(systemPrompt).toContain('Use named exports. No semicolons.')
  })
})
