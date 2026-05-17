import { z } from 'zod'
import { BaseAgent } from './base.js'
import type { QueenInput, QueenOutput } from '../types.js'

const SubTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  files: z.array(z.string()),
})

const OutputSchema = z.object({ subtasks: z.array(SubTaskSchema) })

const SYSTEM_PROMPT = `You are the Queen agent in a multi-agent software development pipeline.
Your job: decompose a PRD into a list of implementation subtasks.

Rules:
- Each subtask must declare the exact file paths it will create or modify in "files"
- File ownership is non-overlapping: each file appears in exactly one subtask's "files" array
- Aim for 3–6 subtasks of roughly equal scope
- IDs must be short kebab-case slugs like "auth-handler" or "user-model"

Respond with ONLY this JSON shape (no markdown, no explanation):
{
  "subtasks": [
    { "id": "slug", "title": "Short title", "description": "What this implements", "files": ["src/path.ts"] }
  ]
}`

export class QueenAgent extends BaseAgent {
  async run(input: QueenInput): Promise<QueenOutput> {
    let content = `PRD:\n${input.prd}`
    if (input.codebaseContext) {
      content = `Existing codebase context:\n${input.codebaseContext}\n\n${content}`
    }

    const messages = [{ role: 'user' as const, content }]
    const raw = await this.callLLM(SYSTEM_PROMPT, messages)
    return this.extractJSONWithRetry(raw, OutputSchema, SYSTEM_PROMPT, messages)
  }
}
