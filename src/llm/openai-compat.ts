import OpenAI from 'openai'
import type { LLMProvider, Message } from './provider.js'

export class OpenAICompatProvider implements LLMProvider {
  private client: OpenAI
  readonly model: string

  constructor(baseURL: string, apiKey: string, model: string) {
    this.client = new OpenAI({ baseURL, apiKey })
    this.model = model
  }

  async complete(systemPrompt: string, messages: Message[]): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
      ],
    })

    const content = response.choices[0]?.message?.content
    if (!content) throw new Error('No content in OpenAI-compat response')
    return content
  }
}
