// tests/engine/WorktreeManager.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { rm, mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WorktreeManager } from '../../src/engine/WorktreeManager.js'
import type { ImplementedSubTask } from '../../src/types.js'

describe('WorktreeManager', () => {
  let baseDir: string
  let projectRoot: string
  let wm: WorktreeManager

  beforeEach(async () => {
    baseDir = join(tmpdir(), `devhive-wm-${Date.now()}`)
    projectRoot = join(tmpdir(), `devhive-proj-${Date.now()}`)
    await mkdir(baseDir, { recursive: true })
    await mkdir(projectRoot, { recursive: true })
    wm = new WorktreeManager(baseDir)
  })

  afterEach(async () => {
    await rm(baseDir, { recursive: true, force: true })
    await rm(projectRoot, { recursive: true, force: true })
  })

  it('createWorktree returns a path and creates the directory', async () => {
    const path = await wm.createWorktree('run1', 'sub1')
    const s = await stat(path)
    expect(s.isDirectory()).toBe(true)
  })

  it('mergeAll writes all files to the project root', async () => {
    const impls: ImplementedSubTask[] = [
      {
        subtaskId: 'sub1',
        files: [
          { path: 'src/a.ts', content: 'export const a = 1' },
          { path: 'src/b.ts', content: 'export const b = 2' },
        ],
      },
      {
        subtaskId: 'sub2',
        files: [{ path: 'src/c.ts', content: 'export const c = 3' }],
      },
    ]
    await wm.mergeAll('run1', impls, projectRoot)

    const a = await readFile(join(projectRoot, 'src/a.ts'), 'utf8')
    const c = await readFile(join(projectRoot, 'src/c.ts'), 'utf8')
    expect(a).toBe('export const a = 1')
    expect(c).toBe('export const c = 3')
  })

  it('cleanup removes the run directory', async () => {
    await wm.createWorktree('run1', 'sub1')
    await wm.cleanup('run1')
    const { existsSync } = await import('node:fs')
    expect(existsSync(join(baseDir, 'run1'))).toBe(false)
  })
})
