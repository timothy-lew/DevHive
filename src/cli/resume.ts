import type { Command } from 'commander'
import { loadConfig } from '../config/loader.js'
import { PipelineRunner } from '../engine/PipelineRunner.js'

export function registerResume(program: Command): void {
  program
    .command('resume <run-id>')
    .description('Resume a failed or interrupted run from its last checkpoint')
    .option('--no-git', 'Skip git operations')
    .action(async (runId: string, options: { git: boolean }) => {
      const config = await loadConfig()
      const runner = new PipelineRunner(config)
      try {
        await runner.resume(runId, { noGit: !options.git })
        console.log(`\nResumed and completed: ${runId}`)
      } catch (err) {
        console.error(`\nFailed: ${(err as Error).message}`)
        process.exit(1)
      }
    })
}
