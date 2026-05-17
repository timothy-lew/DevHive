export interface Message {
  role: 'user' | 'assistant'
  content: string
}

export interface LLMProvider {
  complete(systemPrompt: string, messages: Message[]): Promise<string>
  readonly model: string
}
