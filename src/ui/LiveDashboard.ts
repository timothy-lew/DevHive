import logUpdate from 'log-update'
import boxen from 'boxen'
import type { StageName, RunSummary } from '../types.js'

const STAGE_LABELS: Record<StageName, string> = {
  queen:       '  Queen       — breaking down PRD into subtasks',
  architect:   '  Architect   — designing system architecture',
  implementer: '  Implementers — writing code in parallel',
  reviewer:    '  Reviewer    — validating against conventions',
  qa:          '  QA          — writing runnable tests',
}

export class LiveDashboard {
  private currentStage: StageName | null = null
  private implementerProgress = { done: 0, total: 0 }
  private logs: string[] = []
  private readonly startTime = Date.now()

  setStage(name: StageName): void {
    this.currentStage = name
    if (name === 'implementer') {
      this.implementerProgress = { done: 0, total: 0 }
    }
    this.render()
  }

  setImplementerProgress(done: number, total: number): void {
    this.implementerProgress = { done, total }
    this.render()
  }

  log(message: string): void {
    this.logs.push(`  ${message}`)
    if (this.logs.length > 6) this.logs.shift()
    this.render()
  }

  complete(summary: RunSummary): void {
    logUpdate.clear()
    const elapsed = Math.round((Date.now() - this.startTime) / 1000)
    console.log(
      boxen(
        [
          `DevHive complete`,
          ``,
          `Run:    ${summary.id}`,
          `PRD:    ${summary.prdTitle}`,
          `Status: ${summary.status}`,
          `Time:   ${elapsed}s`,
        ].join('\n'),
        { padding: 1, borderStyle: 'round', borderColor: 'green' }
      )
    )
  }

  private elapsed(): string {
    return `${Math.round((Date.now() - this.startTime) / 1000)}s`
  }

  private render(): void {
    if (!this.currentStage) return

    const progress =
      this.currentStage === 'implementer' && this.implementerProgress.total > 0
        ? ` [${this.implementerProgress.done}/${this.implementerProgress.total}]`
        : ''

    const lines = [
      `\nDevHive  ${this.elapsed()}`,
      STAGE_LABELS[this.currentStage] + progress,
      '',
      ...this.logs,
    ]

    logUpdate(lines.join('\n'))
  }
}
