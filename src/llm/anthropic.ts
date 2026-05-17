import Anthropic from '@anthropic-ai/sdk'
import type { LLMProvider, Message } from './provider.js'

export class AnthropicProvider implements LLMProvider {
  private client: Anthropic
  readonly model: string

  constructor(apiKey: string, model: string) {
    this.client = new Anthropic({ apiKey })
    this.model = model
  }

  async complete(systemPrompt: string, messages: Message[]): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 8192,
      system: [
        {
          type: 'text',
          text: systemPrompt,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: messages.map(m => ({ role: m.role, content: m.content })),
    })

    const block = response.content[0]
    if (!block || block.type !== 'text') {
      throw new Error('Unexpected non-text response from Anthropic')
    }
    return block.text
  }
}
