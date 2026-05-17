import type { Command } from 'commander'
import { loadConfig } from '../config/loader.js'
import { PipelineRunner } from '../engine/PipelineRunner.js'

export function registerRun(program: Command): void {
  program
    .command('run <prd-file>')
    .description('Run the DevHive pipeline on a PRD markdown file')
    .option('--no-git', 'Skip git branch creation and commit')
    .option('--max-implementers <n>', 'Max parallel implementers (overrides config)', parseInt)
    .action(async (prdFile: string, options: { git: boolean; maxImplementers?: number }) => {
      const config = await loadConfig()
      if (options.maxImplementers) {
        config.maxParallelImplementers = options.maxImplementers
      }

      const runner = new PipelineRunner(config)
      try {
        const runId = await runner.run(prdFile, { noGit: !options.git })
        console.log(`\nRun ID: ${runId}`)
      } catch (err) {
        console.error(`\nFailed: ${(err as Error).message}`)
        process.exit(1)
      }
    })
}
