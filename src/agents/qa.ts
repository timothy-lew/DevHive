import { z } from 'zod'
import { BaseAgent } from './base.js'
import type { QAInput, QAOutput } from '../types.js'

const WrittenFileSchema = z.object({ path: z.string(), content: z.string() })
const OutputSchema = z.object({ files: z.array(WrittenFileSchema) })

function buildSystemPrompt(techStack: string): string {
  return `You are the QA agent in a multi-agent software development pipeline.
Write tests for the implemented code.

Tech stack: ${techStack}

Rules:
- Tests must be runnable without modification
- Use the appropriate test framework for the tech stack
- Cover happy path and key error cases
- Test file paths follow the project convention (e.g. src/foo.ts → tests/foo.test.ts)
- Import from source files using relative paths

Respond with ONLY this JSON shape (no markdown, no explanation):
{
  "files": [
    { "path": "tests/path.test.ts", "content": "complete test file content" }
  ]
}`
}

export class QAAgent extends BaseAgent {
  async run(input: QAInput): Promise<QAOutput> {
    const systemPrompt = buildSystemPrompt(input.architecture.techStack)

    const codeSection = input.implementations
      .flatMap(impl => impl.files)
      .map(f => `=== ${f.path} ===\n${f.content}`)
      .join('\n\n')

    const suggestions = input.review.fileSuggestions.length > 0
      ? `\nFile-level suggestions from review:\n${input.review.fileSuggestions.map(s => `  ${s.path}: ${s.suggestion}`).join('\n')}`
      : ''

    const content = `Review feedback: ${input.review.feedback}${suggestions}

Code to test:
${codeSection}`

    const messages = [{ role: 'user' as const, content }]
    const raw = await this.callLLM(systemPrompt, messages)
    const result = await this.extractJSONWithRetry(raw, OutputSchema, systemPrompt, messages)
    return { tests: result }
  }
}
