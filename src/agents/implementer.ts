import { z } from 'zod'
import { BaseAgent } from './base.js'
import type { ImplementerInput, ImplementedSubTask } from '../types.js'

const WrittenFileSchema = z.object({ path: z.string(), content: z.string() })
const OutputSchema = z.object({
  subtaskId: z.string(),
  files: z.array(WrittenFileSchema),
})

function buildSystemPrompt(conventions: string): string {
  return `You are an Implementer agent in a multi-agent software development pipeline.
You implement ONE subtask by writing complete file contents.

Project conventions (follow exactly):
${conventions}

Rules:
- Write COMPLETE file contents — not diffs, not partial code, not pseudocode
- Only write the files listed in your subtask's "files" array
- All imports and exports must be present and correct

Respond with ONLY this JSON shape (no markdown, no explanation):
{
  "subtaskId": "the-subtask-id",
  "files": [
    { "path": "src/path.ts", "content": "complete file content" }
  ]
}`
}

export class ImplementerAgent extends BaseAgent {
  async run(input: ImplementerInput): Promise<ImplementedSubTask> {
    const systemPrompt = buildSystemPrompt(input.architecture.conventions)

    const manifestLines = input.architecture.fileManifest
      .map(f => `  ${f.path}: ${f.description}`)
      .join('\n')

    const content = `Tech stack: ${input.architecture.techStack}

Full file manifest (for context — you only write your assigned files):
${manifestLines}

Your subtask:
  ID:          ${input.subtask.id}
  Title:       ${input.subtask.title}
  Description: ${input.subtask.description}
  Files:       ${input.subtask.files.join(', ')}`

    const messages = [{ role: 'user' as const, content }]
    const raw = await this.callLLM(systemPrompt, messages)
    return this.extractJSONWithRetry(raw, OutputSchema, systemPrompt, messages)
  }
}
