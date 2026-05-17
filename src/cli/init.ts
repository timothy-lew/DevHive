import type { Command } from 'commander'
import { writeFile, mkdir } from 'node:fs/promises'
import * as readline from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'

export function registerInit(program: Command): void {
  program
    .command('init')
    .description('Set up DevHive in the current project')
    .action(async () => {
      const rl = readline.createInterface({ input, output })

      console.log('\nDevHive setup\n')
      const maxImpl = await rl.question('Max parallel implementers [4]: ')
      const autoCommit = await rl.question('Auto-commit output to git branch? [Y/n]: ')
      rl.close()

      const config = `# DevHive configuration
# Docs: https://github.com/your-repo/devhive

models:
  queen:       claude-opus-4-7
  architect:   claude-opus-4-7
  implementer: claude-sonnet-4-6
  reviewer:    claude-sonnet-4-6
  qa:          claude-sonnet-4-6
  default:     claude-sonnet-4-6

providers:
  default:
    type: anthropic
    apiKey: \${ANTHROPIC_API_KEY}
  # Uncomment to use a cheaper model for parallel Implementers:
  # implementer:
  #   type: openai-compat
  #   baseURL: https://api.groq.com/openai/v1
  #   apiKey: \${GROQ_API_KEY}
  #   model: llama-3.3-70b-versatile

maxParallelImplementers: ${maxImpl.trim() || 4}

git:
  autoCommit: ${autoCommit.trim().toLowerCase() === 'n' ? 'false' : 'true'}
`

      await mkdir('.devhive', { recursive: true })
      await writeFile('.devhive/config.yaml', config, 'utf8')
      console.log('\n✓ Created .devhive/config.yaml')
      console.log('  Set ANTHROPIC_API_KEY in your environment, then run:')
      console.log('  devhive run <prd-file.md>\n')
    })
}
