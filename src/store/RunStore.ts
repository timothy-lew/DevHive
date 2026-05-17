import { writeFile, readFile, readdir, mkdir, rename } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { RunState, RunSummary, StageName } from '../types.js'

export class RunStore {
  private dir: string

  constructor(baseDir = '.devhive') {
    this.dir = join(baseDir, 'runs')
  }

  private filePath(runId: string): string {
    return join(this.dir, `${runId}.json`)
  }

  async save(run: RunState): Promise<void> {
    await mkdir(this.dir, { recursive: true })
    const tmp = this.filePath(run.id) + '.tmp'
    await writeFile(tmp, JSON.stringify(run, null, 2), 'utf8')
    await rename(tmp, this.filePath(run.id))
  }

  async load(runId: string): Promise<RunState> {
    const raw = await readFile(this.filePath(runId), 'utf8')
    return JSON.parse(raw) as RunState
  }

  async saveCheckpoint(runId: string, stage: StageName, output: Partial<RunState>): Promise<void> {
    const run = await this.load(runId)
    await this.save({ ...run, ...output, checkpoint: stage })
  }

  async list(): Promise<RunSummary[]> {
    if (!existsSync(this.dir)) return []
    const files = await readdir(this.dir)
    const summaries = await Promise.all(
      files
        .filter(f => f.endsWith('.json') && !f.endsWith('.tmp.json'))
        .map(async f => {
          const run = await this.load(f.slice(0, -5))
          return {
            id: run.id,
            status: run.status,
            checkpoint: run.checkpoint,
            createdAt: run.createdAt,
            prdTitle: run.prdTitle,
          } satisfies RunSummary
        })
    )
    return summaries.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }
}
