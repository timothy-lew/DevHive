import { mkdir, writeFile, rm } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import type { ImplementedSubTask } from '../types.js'

export class WorktreeManager {
  private baseDir: string

  constructor(baseDir = '.devhive') {
    this.baseDir = join(baseDir, 'worktrees')
  }

  async createWorktree(runId: string, subtaskId: string): Promise<string> {
    const path = join(this.baseDir, runId, subtaskId)
    await mkdir(path, { recursive: true })
    return path
  }

  async mergeAll(runId: string, implementations: ImplementedSubTask[], projectRoot: string): Promise<void> {
    for (const impl of implementations) {
      for (const file of impl.files) {
        const dest = join(projectRoot, file.path)
        await mkdir(dirname(dest), { recursive: true })
        await writeFile(dest, file.content, 'utf8')
      }
    }
  }

  async cleanup(runId: string): Promise<void> {
    await rm(join(this.baseDir, runId), { recursive: true, force: true })
  }
}
