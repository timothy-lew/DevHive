// tests/agents/architect.test.ts
import { describe, it, expect, vi } from 'vitest'
import { ArchitectAgent } from '../../src/agents/architect.js'
import type { LLMProvider } from '../../src/llm/provider.js'
import type { ArchitectInput } from '../../src/types.js'

const mockArchDesign = {
  techStack: 'Node.js, TypeScript, Express',
  fileManifest: [{ path: 'src/index.ts', description: 'Entry point' }],
  conventions: 'Use ESM imports. No default exports.',
}

const baseInput: ArchitectInput = {
  prd: 'Build a REST API',
  subtasks: [
    { id: 'api', title: 'API', description: 'Routes', files: ['src/api.ts'] },
  ],
}

describe('ArchitectAgent', () => {
  it('returns parsed architecture from LLM response', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify(mockArchDesign)),
    }
    const agent = new ArchitectAgent(provider)
    const result = await agent.run(baseInput)
    expect(result.architecture.techStack).toBe('Node.js, TypeScript, Express')
    expect(result.architecture.conventions).toBe('Use ESM imports. No default exports.')
    expect(result.architecture.fileManifest).toHaveLength(1)
  })

  it('includes subtask list in the user message', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify(mockArchDesign)),
    }
    const agent = new ArchitectAgent(provider)
    await agent.run(baseInput)
    const call = (provider.complete as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(call[1][0].content).toContain('api')
    expect(call[1][0].content).toContain('src/api.ts')
  })
})
