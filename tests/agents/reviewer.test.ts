// tests/agents/reviewer.test.ts
import { describe, it, expect, vi } from 'vitest'
import { ReviewerAgent } from '../../src/agents/reviewer.js'
import type { LLMProvider } from '../../src/llm/provider.js'
import type { ReviewerInput } from '../../src/types.js'

const input: ReviewerInput = {
  architecture: {
    techStack: 'TypeScript',
    fileManifest: [{ path: 'src/api.ts', description: 'API' }],
    conventions: 'Named exports only.',
  },
  implementations: [{
    subtaskId: 'api',
    files: [{ path: 'src/api.ts', content: 'export default function handler() {}' }],
  }],
}

describe('ReviewerAgent', () => {
  it('returns a review report with passed field', async () => {
    const mockReport = {
      passed: false,
      feedback: 'Uses default export, violating conventions.',
      fileSuggestions: [{ path: 'src/api.ts', suggestion: 'Change to named export' }],
    }
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(JSON.stringify(mockReport)),
    }
    const agent = new ReviewerAgent(provider)
    const result = await agent.run(input)
    expect(result.review.passed).toBe(false)
    expect(result.review.fileSuggestions).toHaveLength(1)
  })

  it('includes all implemented file contents in user message', async () => {
    const provider: LLMProvider = {
      model: 'test',
      complete: vi.fn().mockResolvedValue(
        JSON.stringify({ passed: true, feedback: 'ok', fileSuggestions: [] })
      ),
    }
    const agent = new ReviewerAgent(provider)
    await agent.run(input)
    const userMsg = (provider.complete as ReturnType<typeof vi.fn>).mock.calls[0][1][0].content
    expect(userMsg).toContain('export default function handler()')
    expect(userMsg).toContain('Named exports only.')
  })
})
