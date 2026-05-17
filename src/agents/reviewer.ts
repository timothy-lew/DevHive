import { z } from 'zod'
import { BaseAgent } from './base.js'
import type { ReviewerInput, ReviewerOutput } from '../types.js'

const FileSuggestionSchema = z.object({ path: z.string(), suggestion: z.string() })
const OutputSchema = z.object({
  passed: z.boolean(),
  feedback: z.string(),
  fileSuggestions: z.array(FileSuggestionSchema),
})

const SYSTEM_PROMPT = `You are the Reviewer agent in a multi-agent software development pipeline.
Review all implemented code against the project architecture and conventions.

Focus on:
- Adherence to declared project conventions (this is the primary criterion)
- Correctness relative to each subtask's description
- Missing imports or broken cross-file references
- Security issues (injection, unvalidated input at system boundaries)

Do NOT flag style preferences beyond what the conventions specify.

Respond with ONLY this JSON shape (no markdown, no explanation):
{
  "passed": true,
  "feedback": "Overall assessment...",
  "fileSuggestions": [
    { "path": "src/file.ts", "suggestion": "Specific fix needed" }
  ]
}`

export class ReviewerAgent extends BaseAgent {
  async run(input: ReviewerInput): Promise<ReviewerOutput> {
    const codeSection = input.implementations
      .flatMap(impl => impl.files)
      .map(f => `=== ${f.path} ===\n${f.content}`)
      .join('\n\n')

    const content = `Tech stack: ${input.architecture.techStack}
Conventions: ${input.architecture.conventions}

Implemented code:
${codeSection}`

    const messages = [{ role: 'user' as const, content }]
    const raw = await this.callLLM(SYSTEM_PROMPT, messages)
    const result = await this.extractJSONWithRetry(raw, OutputSchema, SYSTEM_PROMPT, messages)
    return { review: result }
  }
}
