import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { existsSync } from 'node:fs'
import { execSync } from 'node:child_process'
import pLimit from 'p-limit'
import { nanoid } from 'nanoid'
import type { Config } from '../config/schema.js'
import type { RunState, StageName, ImplementedSubTask } from '../types.js'
import { RunStore } from '../store/RunStore.js'
import { CheckpointManager } from './CheckpointManager.js'
import { WorktreeManager } from './WorktreeManager.js'
import { LiveDashboard } from '../ui/LiveDashboard.js'
import { providerForRole } from '../llm/factory.js'
import { QueenAgent } from '../agents/queen.js'
import { ArchitectAgent } from '../agents/architect.js'
import { ImplementerAgent } from '../agents/implementer.js'
import { ReviewerAgent } from '../agents/reviewer.js'
import { QAAgent } from '../agents/qa.js'

export class PipelineRunner {
  private store: RunStore
  private checkpoint: CheckpointManager
  private worktree: WorktreeManager
  private ui: LiveDashboard
  private projectRoot: string

  constructor(
    private config: Config,
    projectRoot = process.cwd(),
  ) {
    this.projectRoot = projectRoot
    this.store = new RunStore()
    this.checkpoint = new CheckpointManager(this.store)
    this.worktree = new WorktreeManager()
    this.ui = new LiveDashboard()
  }

  async run(prdPath: string, options: { noGit?: boolean } = {}): Promise<string> {
    const prd = await readFile(prdPath, 'utf8')
    const prdTitle = prd.split('\n')[0].replace(/^#+\s*/, '').slice(0, 80)
    const runId = nanoid(8)
    const codebaseContext = await this.loadCodebaseContext()

    const run: RunState = {
      id: runId,
      status: 'running',
      checkpoint: null,
      createdAt: new Date().toISOString(),
      prd,
      prdTitle,
      codebaseContext,
    }
    await this.store.save(run)

    if (!options.noGit && this.isGitRepo()) {
      execSync(`git checkout -b devhive/${runId}`, { cwd: this.projectRoot, stdio: 'pipe' })
    }

    await this.executePipeline(runId, null, options)
    return runId
  }

  async resume(runId: string, options: { noGit?: boolean } = {}): Promise<void> {
    const run = await this.store.load(runId)
    await this.store.save({ ...run, status: 'resumed' })
    await this.executePipeline(runId, run.checkpoint, options)
  }

  private async executePipeline(
    runId: string,
    fromCheckpoint: RunState['checkpoint'],
    options: { noGit?: boolean },
  ): Promise<void> {
    const stages = this.checkpoint.stagesAfter(fromCheckpoint)

    for (const stage of stages) {
      this.ui.setStage(stage)
      const run = await this.store.load(runId)

      try {
        await this.executeStage(stage, runId, run)
      } catch (err) {
        if (stage === 'implementer') {
          // Non-fatal: partial results were already saved in executeStage
          this.ui.log(`Warning: some implementers failed — continuing with partial results`)
        } else {
          const failed = await this.store.load(runId)
          await this.store.save({ ...failed, status: 'failed' })
          await this.worktree.cleanup(runId)
          throw err
        }
      }
    }

    await this.finalise(runId, options)
  }

  private async executeStage(stage: StageName, runId: string, run: RunState): Promise<void> {
    switch (stage) {
      case 'queen': {
        const agent = new QueenAgent(providerForRole('queen', this.config))
        const output = await agent.run({ prd: run.prd, codebaseContext: run.codebaseContext })
        await this.checkpoint.save(runId, 'queen', output)
        this.ui.log(`Queen: ${output.subtasks.length} subtasks`)
        break
      }

      case 'architect': {
        const agent = new ArchitectAgent(providerForRole('architect', this.config))
        const output = await agent.run({
          prd: run.prd,
          codebaseContext: run.codebaseContext,
          subtasks: run.subtasks!,
        })
        await this.checkpoint.save(runId, 'architect', output)
        this.ui.log(`Architect: ${output.architecture.fileManifest.length} files planned`)
        break
      }

      case 'implementer': {
        const agent = new ImplementerAgent(providerForRole('implementer', this.config))
        const limit = pLimit(this.config.maxParallelImplementers)
        const total = run.subtasks!.length
        let doneCount = 0

        const results = await Promise.allSettled(
          run.subtasks!.map(subtask =>
            limit(async () => {
              this.ui.log(`Implementing: ${subtask.id}`)
              const result = await agent.run({
                prd: run.prd,
                codebaseContext: run.codebaseContext,
                subtasks: run.subtasks!,
                architecture: run.architecture!,
                subtask,
              })
              doneCount++
              this.ui.setImplementerProgress(doneCount, total)
              this.ui.log(`Done: ${subtask.id}`)
              return result
            })
          )
        )

        const implementations: ImplementedSubTask[] = results
          .filter((r): r is PromiseFulfilledResult<ImplementedSubTask> => r.status === 'fulfilled')
          .map(r => r.value)

        results
          .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
          .forEach(r => this.ui.log(`Implementer failed: ${String(r.reason)}`))

        await this.checkpoint.save(runId, 'implementer', { implementations })
        break
      }

      case 'reviewer': {
        const agent = new ReviewerAgent(providerForRole('reviewer', this.config))
        const output = await agent.run({
          architecture: run.architecture!,
          implementations: run.implementations!,
        })
        await this.checkpoint.save(runId, 'reviewer', output)
        this.ui.log(`Reviewer: ${output.review.passed ? 'passed' : 'issues found'}`)
        break
      }

      case 'qa': {
        const agent = new QAAgent(providerForRole('qa', this.config))
        const output = await agent.run({
          architecture: run.architecture!,
          implementations: run.implementations!,
          review: run.review!,
        })
        await this.checkpoint.save(runId, 'qa', output)
        this.ui.log(`QA: ${output.tests.files.length} test file(s) written`)
        break
      }

      default: {
        const _exhaustive: never = stage
        throw new Error(`Unknown stage: ${String(_exhaustive)}`)
      }
    }
  }

  private async finalise(runId: string, options: { noGit?: boolean }): Promise<void> {
    const run = await this.store.load(runId)

    const outputDir = join(this.projectRoot, 'run', runId)
    await mkdir(outputDir, { recursive: true })

    await this.worktree.mergeAll(runId, run.implementations ?? [], outputDir)

    if (run.tests) {
      for (const file of run.tests.files) {
        const dest = join(outputDir, file.path)
        await mkdir(dirname(dest), { recursive: true })
        await writeFile(dest, file.content, 'utf8')
      }
    }

    await this.worktree.cleanup(runId)

    if (!options.noGit && this.isGitRepo()) {
      execSync(`git add -A`, { cwd: this.projectRoot, stdio: 'pipe' })
      execSync(
        `git commit -m "devhive(${runId}): implement ${run.prdTitle}"`,
        { cwd: this.projectRoot, stdio: 'pipe' }
      )
    }

    await this.store.save({ ...run, status: 'completed' })

    this.ui.complete({
      id: runId,
      status: 'completed',
      checkpoint: 'qa',
      createdAt: run.createdAt,
      prdTitle: run.prdTitle,
    })
  }

  private async loadCodebaseContext(): Promise<string | undefined> {
    if (!this.isGitRepo()) return undefined

    const agentsPath = join(this.projectRoot, 'AGENTS.md')
    if (!existsSync(agentsPath)) {
      this.ui.log('No AGENTS.md found — running without codebase context')
      return undefined
    }

    const agentsMd = await readFile(agentsPath, 'utf8')
    let fileList = ''
    try {
      fileList = execSync('git ls-files', { cwd: this.projectRoot }).toString()
    } catch {
      // not tracking files yet
    }

    return `AGENTS.md:\n${agentsMd}\n\nTracked files:\n${fileList}`
  }

  private isGitRepo(): boolean {
    try {
      execSync('git rev-parse --git-dir', { cwd: this.projectRoot, stdio: 'pipe' })
      return true
    } catch {
      return false
    }
  }
}
