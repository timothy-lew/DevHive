import { z } from 'zod'
import type { LLMProvider, Message } from '../llm/provider.js'

export abstract class BaseAgent {
  constructor(protected provider: LLMProvider) {}

  protected async callLLM(systemPrompt: string, messages: Message[]): Promise<string> {
    return this.provider.complete(systemPrompt, messages)
  }

  protected extractJSON<T>(raw: string, schema: z.ZodType<T>): T {
    const codeBlockMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
    const jsonStr = codeBlockMatch ? codeBlockMatch[1].trim() : raw.trim()
    const parsed: unknown = JSON.parse(jsonStr)
    return schema.parse(parsed)
  }

  protected async extractJSONWithRetry<T>(
    raw: string,
    schema: z.ZodType<T>,
    systemPrompt: string,
    messages: Message[],
  ): Promise<T> {
    try {
      return this.extractJSON(raw, schema)
    } catch {
      const correctionMessages: Message[] = [
        ...messages,
        { role: 'assistant', content: raw },
        {
          role: 'user',
          content:
            'Your response was not valid JSON. Reply with only a valid JSON object — no markdown, no explanation.',
        },
      ]
      const retryRaw = await this.callLLM(systemPrompt, correctionMessages)
      return this.extractJSON(retryRaw, schema)
    }
  }
}
