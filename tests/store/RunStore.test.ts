import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { rm, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { RunStore } from '../../src/store/RunStore.js'
import type { RunState } from '../../src/types.js'

const makeRun = (id: string, createdAt: string): RunState => ({
  id,
  status: 'running',
  checkpoint: null,
  createdAt,
  prd: 'Build a todo app',
  prdTitle: 'Build a todo app',
})

describe('RunStore', () => {
  let dir: string
  let store: RunStore

  beforeEach(async () => {
    dir = join(tmpdir(), `devhive-store-${Date.now()}`)
    await mkdir(dir, { recursive: true })
    store = new RunStore(dir)
  })

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it('save and load round-trips correctly', async () => {
    const run = makeRun('abc123', '2026-01-01T00:00:00.000Z')
    await store.save(run)
    const loaded = await store.load('abc123')
    expect(loaded).toEqual(run)
  })

  it('saveCheckpoint updates checkpoint field and merges output', async () => {
    await store.save(makeRun('r1', '2026-01-01T00:00:00.000Z'))
    await store.saveCheckpoint('r1', 'queen', {
      subtasks: [{ id: 'st1', title: 'T', description: 'D', files: ['src/a.ts'] }],
    })
    const loaded = await store.load('r1')
    expect(loaded.checkpoint).toBe('queen')
    expect(loaded.subtasks).toHaveLength(1)
    expect(loaded.subtasks![0].id).toBe('st1')
  })

  it('list returns runs sorted newest-first', async () => {
    await store.save(makeRun('old', '2026-01-01T00:00:00.000Z'))
    await store.save(makeRun('new', '2026-06-01T00:00:00.000Z'))
    const list = await store.list()
    expect(list[0].id).toBe('new')
    expect(list[1].id).toBe('old')
  })

  it('list returns empty array when no runs exist', async () => {
    const list = await store.list()
    expect(list).toEqual([])
  })

  it('load throws when run does not exist', async () => {
    await expect(store.load('nonexistent')).rejects.toThrow()
  })
})
