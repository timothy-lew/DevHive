import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { writeFile, rm, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { loadConfig } from '../../src/config/loader.js'

describe('loadConfig', () => {
  let dir: string

  beforeEach(async () => {
    dir = join(tmpdir(), `devhive-cfg-${Date.now()}`)
    await mkdir(dir, { recursive: true })
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('loads a valid config.yaml', async () => {
    await writeFile(join(dir, 'config.yaml'), `
providers:
  default:
    type: anthropic
    apiKey: sk-test-key
maxParallelImplementers: 2
`, 'utf8')
    const cfg = await loadConfig(dir)
    expect(cfg.providers.default.type).toBe('anthropic')
    expect(cfg.maxParallelImplementers).toBe(2)
  })

  it('resolves ${ENV_VAR} placeholders', async () => {
    process.env.TEST_API_KEY = 'resolved-key'
    await writeFile(join(dir, 'config.yaml'), `
providers:
  default:
    type: anthropic
    apiKey: \${TEST_API_KEY}
`, 'utf8')
    const cfg = await loadConfig(dir)
    expect((cfg.providers.default as { apiKey: string }).apiKey).toBe('resolved-key')
    delete process.env.TEST_API_KEY
  })

  it('falls back to defaults when config.yaml is absent', async () => {
    process.env.ANTHROPIC_API_KEY = 'env-key'
    const cfg = await loadConfig(join(dir, 'nonexistent'))
    expect(cfg.maxParallelImplementers).toBe(4)
    delete process.env.ANTHROPIC_API_KEY
  })
})
