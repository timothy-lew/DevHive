import type { RunStore } from '../store/RunStore.js'
import type { RunState, StageName } from '../types.js'

const STAGE_ORDER: StageName[] = ['queen', 'architect', 'implementer', 'reviewer', 'qa']

export class CheckpointManager {
  constructor(private store: RunStore) {}

  stagesAfter(checkpoint: StageName | null): StageName[] {
    if (checkpoint === null) return [...STAGE_ORDER]
    const idx = STAGE_ORDER.indexOf(checkpoint)
    return STAGE_ORDER.slice(idx + 1)
  }

  async save(runId: string, stage: StageName, output: Partial<RunState>): Promise<void> {
    await this.store.saveCheckpoint(runId, stage, output)
  }
}
