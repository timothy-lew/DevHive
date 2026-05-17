import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import yaml from 'js-yaml'
import { ConfigSchema, type Config } from './schema.js'

function resolveEnvVars(obj: unknown): unknown {
  if (typeof obj === 'string') {
    return obj.replace(/\$\{([^}]+)\}/g, (_, key: string) => process.env[key] ?? '')
  }
  if (Array.isArray(obj)) return obj.map(resolveEnvVars)
  if (obj !== null && typeof obj === 'object') {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [k, resolveEnvVars(v)])
    )
  }
  return obj
}

export async function loadConfig(baseDir = '.devhive'): Promise<Config> {
  let raw: unknown

  try {
    const content = await readFile(join(baseDir, 'config.yaml'), 'utf8')
    raw = yaml.load(content)
  } catch {
    raw = {
      providers: {
        default: {
          type: 'anthropic',
          apiKey: process.env.ANTHROPIC_API_KEY ?? '',
        },
      },
    }
  }

  return ConfigSchema.parse(resolveEnvVars(raw))
}
