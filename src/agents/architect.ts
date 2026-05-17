import { z } from 'zod'
import { BaseAgent } from './base.js'
import type { ArchitectInput, ArchitectOutput } from '../types.js'

const FileEntrySchema = z.object({ path: z.string(), description: z.string() })

const OutputSchema = z.object({
  techStack: z.string(),
  fileManifest: z.array(FileEntrySchema),
  conventions: z.string(),
})

const SYSTEM_PROMPT = `You are the Architect agent in a multi-agent software development pipeline.
Given a PRD and a list of subtasks, design the system architecture.

Your output must include:
- techStack: concise description of language, frameworks, and key libraries
- fileManifest: complete list of ALL files the project will contain, each with a one-line description
- conventions: a concrete, specific string injected verbatim into every Implementer's prompt.
  Include: naming conventions, import style, error handling patterns, file structure rules.
  Be specific enough that multiple agents produce consistent, compatible code.

Respond with ONLY this JSON shape (no markdown, no explanation):
{
  "techStack": "...",
  "fileManifest": [{ "path": "...", "description": "..." }],
  "conventions": "..."
}`

export class ArchitectAgent extends BaseAgent {
  async run(input: ArchitectInput): Promise<ArchitectOutput> {
    const subtaskList = input.subtasks
      .map(s => `- ${s.id}: ${s.title}\n  Files: ${s.files.join(', ')}`)
      .join('\n')

    let content = `PRD:\n${input.prd}\n\nSubtasks:\n${subtaskList}`
    if (input.codebaseContext) {
      content = `Existing codebase:\n${input.codebaseContext}\n\n${content}`
    }

    const messages = [{ role: 'user' as const, content }]
    const raw = await this.callLLM(SYSTEM_PROMPT, messages)
    const result = await this.extractJSONWithRetry(raw, OutputSchema, SYSTEM_PROMPT, messages)
    return { architecture: result }
  }
}
