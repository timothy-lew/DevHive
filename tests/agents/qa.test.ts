// tests/agents/qa.test.ts
import { describe, it, expect, vi } from 'vitest'
import { QAAgent } from '../../src/agents/qa.js'
import type { LLMProvider } from '../../src/llm/provider.js'
import type { QAInput } from '../../src/types.js'

const input: QAInput = {
  architecture: {
    techStack: 'TypeScript, vitest',
    fileManifest: [{ path: 'src/add.ts', description: 'Add function' }],
    conventions: 'Named exports.',
  },
  implementations: [{
    subtaskId: 'add',
    files: [{ path: 'src/add.ts', content: 'export function add(a: number, b: number) { return a + b }' }],
  }],
  review: { passed: true, feedback: 'Looks good.', fileSuggestions: [] },
}

describe('QAAgent', () => {
  it('returns a TestSuite with files', async () => {
    const mockSuite = {
      files: [{ path: 'tests/add.test.ts', content: 'import { add } from "../src/add.js"\n...' }],
    }
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify(mockSuite)),
    }
    const agent = new QAAgent(provider)
    const result = await agent.run(input)
    expect(result.tests.files).toHaveLength(1)
    expect(result.tests.files[0].path).toBe('tests/add.test.ts')
  })

  it('includes review feedback in the user message', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify({ files: [] })),
    }
    const agent = new QAAgent(provider)
    await agent.run(input)
    const userMsg = (provider.complete as ReturnType<typeof vi.fn>).mock.calls[0][1][0].content
    expect(userMsg).toContain('Looks good.')
  })
})
