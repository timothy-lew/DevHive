import type { Config } from '../config/schema.js'
import type { StageName } from '../types.js'
import type { LLMProvider } from './provider.js'
import { AnthropicProvider } from './anthropic.js'
import { OpenAICompatProvider } from './openai-compat.js'

type ProviderMap = Config['providers']
type AnyProvider = ProviderMap['default']

export function providerForRole(role: StageName, config: Config): LLMProvider {
  const providers = config.providers as Record<string, AnyProvider | undefined>
  const providerCfg = providers[role] ?? config.providers.default
  const model = config.models[role]

  if (providerCfg.type === 'anthropic') {
    return new AnthropicProvider(providerCfg.apiKey, model)
  }

  // openai-compat: model comes from the provider config (not models section)
  return new OpenAICompatProvider(providerCfg.baseURL, providerCfg.apiKey, providerCfg.model)
}
