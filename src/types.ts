export type StageName = 'queen' | 'architect' | 'implementer' | 'reviewer' | 'qa'

export interface SubTask {
  id: string
  title: string
  description: string
  files: string[]
}

export interface FileEntry {
  path: string
  description: string
}

export interface FileSuggestion {
  path: string
  suggestion: string
}

export interface ArchDesign {
  techStack: string
  fileManifest: FileEntry[]
  conventions: string
}

export interface WrittenFile {
  path: string
  content: string
}

export interface ImplementedSubTask {
  subtaskId: string
  files: WrittenFile[]
}

export interface ReviewReport {
  passed: boolean
  feedback: string
  fileSuggestions: FileSuggestion[]
}

export interface TestSuite {
  files: WrittenFile[]
}

export interface RunState {
  id: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'resumed'
  checkpoint: StageName | null
  createdAt: string
  prd: string
  prdTitle: string
  codebaseContext?: string
  subtasks?: SubTask[]
  architecture?: ArchDesign
  implementations?: ImplementedSubTask[]
  review?: ReviewReport
  tests?: TestSuite
}

export interface RunSummary {
  id: string
  status: RunState['status']
  checkpoint: StageName | null
  createdAt: string
  prdTitle: string
}

// Staged agent I/O — each agent sees only what it needs
export interface QueenInput {
  prd: string
  codebaseContext?: string
}
export interface QueenOutput {
  subtasks: SubTask[]
}

export interface ArchitectInput {
  prd: string
  codebaseContext?: string
  subtasks: SubTask[]
}
export interface ArchitectOutput {
  architecture: ArchDesign
}

export interface ImplementerInput {
  prd: string
  codebaseContext?: string
  subtasks: SubTask[]      // all subtasks (context for what others are building)
  architecture: ArchDesign
  subtask: SubTask         // the one this agent is responsible for
}

export interface ReviewerInput {
  architecture: ArchDesign
  implementations: ImplementedSubTask[]
}
export interface ReviewerOutput {
  review: ReviewReport
}

export interface QAInput {
  architecture: ArchDesign
  implementations: ImplementedSubTask[]
  review: ReviewReport
}
export interface QAOutput {
  tests: TestSuite
}
