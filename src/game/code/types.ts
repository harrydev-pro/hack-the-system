import type { DialogueLine } from '../../core/types'

/**
 * Coding challenges are pure data, like missions. The IDE (ui/ide) edits a challenge's
 * project; the runners (game/code/runners) execute it in a sandbox and run its tests.
 *
 * Solutions never live in these definitions: reference solutions sit in *.solutions.ts
 * files that only the test suite imports, so they never ship in the game bundle.
 */

export type CodeTrack = 'frontend' | 'javascript' | 'backend' | 'database' | 'debugging'

/**
 * web     — HTML/CSS/JS project rendered in a sandboxed iframe; tests run against the live DOM.
 * js      — JavaScript modules (CommonJS style: require / module.exports) run in a locked-down Worker.
 * backend — like js, plus the built-in `phantom-server`, `phantom-db` and `phantom-crypto` modules.
 * sql     — SQLite (sql.js, WebAssembly) in a Worker; tests compare query results with a hidden reference.
 */
export type ChallengeKind = 'web' | 'js' | 'backend' | 'sql'

export type ProjectFiles = Record<string, string>

export interface TestDef {
  name: string
  /**
   * web/js/backend: JavaScript test body. Async allowed. Uses expect(); see harness.ts for helpers.
   * Not used by sql tests.
   */
  code?: string
  /** Hidden tests show their name and pass/fail, never the expected value. */
  hidden?: boolean
  /** web only: mock API scenario for this test's page load (see MockApi). */
  scenario?: string
  /** web only: initial localStorage contents for this test's page load. */
  storage?: Record<string, string>
  /** sql only: the player's file to run. */
  file?: string
  /** sql only: reference SQL run on a fresh database for the expected result. Never shown. */
  reference?: string
  /** sql only: query run after the player's file (and after the reference) to compare database state. */
  check?: string
  /** sql only: compare row order too. */
  ordered?: boolean
}

export interface MockRoute {
  status: number
  body: unknown
  delayMs?: number
}

/** web only: fake HTTP API answered inside the sandbox. Real network access is blocked by CSP. */
export interface MockApi {
  /** Default scenario. Keys like 'GET /api/agents'. */
  routes: Record<string, MockRoute>
  /** Named scenarios override routes, e.g. { error: { 'GET /api/agents': { status: 503, body: {...} } } }. */
  scenarios?: Record<string, Record<string, MockRoute>>
}

/** Simulated git history for code-investigation missions. */
export interface CommitDef {
  hash: string
  author: string
  date: string
  message: string
  /** Full contents of every file changed in this commit. */
  files: ProjectFiles
}

export interface QualityRule {
  id: string
  label: string
  /** Built-in rule names; see quality.ts. */
  rule:
    | 'no-var'
    | 'no-inner-html'
    | 'no-eval'
    | 'max-function-lines'
    | 'no-duplicate-lines'
    | 'descriptive-names'
    | 'has-functions'
    | 'handles-errors'
    | 'strict-equality'
  /** Rule parameter, e.g. max lines. */
  value?: number
  /** Only check these files (default: every editable .js file). */
  files?: string[]
}

export interface ChallengeMessage {
  /** When to deliver: on open, after the first failing run, when all tests pass, or N seconds in. */
  trigger: 'open' | 'first-fail' | 'pass' | `after:${number}`
  line: DialogueLine
}

export interface CodeChallenge {
  id: string
  title: string
  kind: ChallengeKind
  tracks: CodeTrack[]
  /** Short markdown-ish brief: paragraphs, "- " bullet lines and `code`. */
  brief: string
  /** Bullet requirements shown in the Mission panel. */
  requirements: string[]
  /** Starter project. Paths use forward slashes, e.g. "components/navbar.js". */
  files: ProjectFiles
  /** Files the player can read but not edit or delete (schemas, fixtures, tests to read). */
  readOnly?: string[]
  /** File opened first. */
  open?: string
  /** web: entry HTML (default index.html). js/backend: file run by "Run" / `npm start` (default index.js). */
  entry?: string
  tests: TestDef[]
  /** Three hints, general → specific. Never the full solution. */
  hints: [string, string, string]
  quality?: QualityRule[]
  mockApi?: MockApi
  /** sql: schema + seed data, run before every query. Shown read-only as schema.sql. */
  schema?: string
  /** backend: seed tables for phantom-db. */
  dbSeed?: Record<string, Record<string, unknown>[]>
  history?: CommitDef[]
  messages?: ChallengeMessage[]
  /** Portfolio card. */
  portfolio: { name: string; technologies: string[] }
}

/* ─────────────── Run results ─────────────── */

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error' | 'system'

export interface ConsoleEntry {
  level: ConsoleLevel
  text: string
  /** Where it came from, when known: lets the console link to the editor. */
  file?: string
  line?: number
  stack?: string
}

export interface TestResult {
  name: string
  passed: boolean
  hidden: boolean
  /** Failure explanation. Hidden tests get a generic message. */
  message?: string
  expected?: string
  actual?: string
}

export interface SqlResultSet {
  columns: string[]
  values: unknown[][]
}

export interface RunResult {
  ok: boolean
  console: ConsoleEntry[]
  tests: TestResult[]
  /** True when the sandbox was killed for running too long. */
  timedOut?: boolean
  /** sql: result sets from running the current file. */
  sql?: SqlResultSet[]
  durationMs: number
}

export interface QualityReport {
  score: number
  checks: { id: string; label: string; passed: boolean; detail?: string }[]
}
