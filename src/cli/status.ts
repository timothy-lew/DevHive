import type { Command } from 'commander'
import { RunStore } from '../store/RunStore.js'

export function registerStatus(program: Command): void {
  program
    .command('status [run-id]')
    .description('Show run status. Omit run-id for a table of all runs.')
    .action(async (runId?: string) => {
      const store = new RunStore()
      if (runId) {
        try {
          const run = await store.load(runId)
          console.log(JSON.stringify(run, null, 2))
        } catch {
          console.error(`Run not found: ${runId}`)
          process.exit(1)
        }
        return
      }

      const runs = await store.list()
      if (runs.length === 0) {
        console.log('No runs yet. Run: devhive run <prd-file>')
        return
      }

      const header = `${'ID'.padEnd(10)}  ${'STATUS'.padEnd(10)}  ${'CHECKPOINT'.padEnd(12)}  CREATED`
      const divider = '-'.repeat(header.length)
      console.log(header)
      console.log(divider)
      for (const r of runs) {
        console.log(
          `${r.id.padEnd(10)}  ${r.status.padEnd(10)}  ${(r.checkpoint ?? '-').padEnd(12)}  ${r.createdAt}`
        )
      }
    })
}
