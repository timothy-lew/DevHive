// tests/engine/CheckpointManager.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { rm, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { CheckpointManager } from '../../src/engine/CheckpointManager.js'
import { RunStore } from '../../src/store/RunStore.js'
import type { RunState } from '../../src/types.js'

const makeRun = (id: string): RunState => ({
  id,
  status: 'running',
  checkpoint: null,
  createdAt: new Date().toISOString(),
  prd: 'test prd',
  prdTitle: 'test',
})

describe('CheckpointManager', () => {
  let dir: string
  let store: RunStore
  let cm: CheckpointManager

  beforeEach(async () => {
    dir = join(tmpdir(), `devhive-cp-${Date.now()}`)
    await mkdir(dir, { recursive: true })
    store = new RunStore(dir)
    cm = new CheckpointManager(store)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('stagesAfter(null) returns all stages', () => {
    expect(cm.stagesAfter(null)).toEqual(['queen', 'architect', 'implementer', 'reviewer', 'qa'])
  })

  it('stagesAfter("queen") returns stages after queen', () => {
    expect(cm.stagesAfter('queen')).toEqual(['architect', 'implementer', 'reviewer', 'qa'])
  })

  it('stagesAfter("qa") returns empty array', () => {
    expect(cm.stagesAfter('qa')).toEqual([])
  })

  it('save persists checkpoint to store', async () => {
    await store.save(makeRun('r1'))
    await cm.save('r1', 'queen', { subtasks: [{ id: 'x', title: 'X', description: 'D', files: [] }] })
    const run = await store.load('r1')
    expect(run.checkpoint).toBe('queen')
    expect(run.subtasks).toHaveLength(1)
  })
})
