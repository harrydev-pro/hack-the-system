import { checkHtml, guardLoops, syntaxError } from '../analysis'
import testkitSrc from '../sandbox/testkit.js?raw'
import jsSandboxSrc from '../sandbox/jsSandbox.js?raw'
import { buildWebDocument, SANDBOX_ATTR } from '../webBuild'
import type { CodeChallenge, ConsoleEntry, ProjectFiles, RunResult, SqlResultSet, TestResult } from '../types'

/**
 * Browser execution of challenge code. Nothing here runs player code in the game's own
 * context: JS/backend → a locked-down Worker; web → sandboxed opaque-origin iframes;
 * SQL → sql.js in a Worker. Each has a hard time budget and is torn down afterwards.
 */

export interface RunHooks {
  onConsole?: (e: ConsoleEntry) => void
  onTest?: (r: TestResult, index: number) => void
}

const HIDDEN_MSG = 'Hidden check failed — re-read the requirements and test your edge cases.'

/** Hidden tests never reveal expected values. Errors thrown by the player's own code stay visible. */
export function redact(r: TestResult & { assertion?: boolean }): TestResult {
  const { assertion, ...rest } = r
  if (!rest.hidden || rest.passed) return rest
  return { name: rest.name, passed: false, hidden: true, message: assertion ? HIDDEN_MSG : rest.message }
}

export const entryOf = (ch: CodeChallenge) => ch.entry ?? (ch.kind === 'web' ? 'index.html' : 'index.js')

/** Syntax errors in any .js file, reported before execution. */
export function syntaxCheck(files: ProjectFiles): ConsoleEntry[] {
  return Object.entries(files)
    .filter(([p]) => p.endsWith('.js'))
    .map(([p, c]) => syntaxError(p, c))
    .filter((e): e is ConsoleEntry => !!e)
}

function notRun(ch: CodeChallenge, why: string): TestResult[] {
  return ch.tests.map((t) => ({ name: t.name, passed: false, hidden: !!t.hidden, message: why }))
}

/* ─────────────────────────── JS / backend ─────────────────────────── */

let jsWorkerUrl: string | null = null

function runInWorker(payload: object, budgetMs: number, hooks: RunHooks, count: number): Promise<RunResult> {
  jsWorkerUrl ??= URL.createObjectURL(new Blob([testkitSrc, '\n', jsSandboxSrc], { type: 'text/javascript' }))
  const worker = new Worker(jsWorkerUrl)
  const started = performance.now()
  const consoleOut: ConsoleEntry[] = []
  const tests: TestResult[] = []
  let current = -1
  return new Promise((resolve) => {
    const finish = (timedOut: boolean) => {
      clearTimeout(timer)
      worker.terminate()
      if (timedOut) {
        const msg = 'Execution stopped — it ran longer than the sandbox allows (infinite loop or very slow code?)'
        consoleOut.push({ level: 'error', text: msg })
        hooks.onConsole?.(consoleOut[consoleOut.length - 1])
        for (let i = tests.length; i < count; i++) tests.push({ name: `#${i + 1}`, passed: false, hidden: false, message: i === current ? msg : 'Not run — the sandbox was stopped by an earlier test' })
      }
      resolve({ ok: !timedOut && tests.every((t) => t.passed) && !consoleOut.some((c) => c.level === 'error' && c.text.startsWith('Uncaught')), console: consoleOut, tests, timedOut, durationMs: performance.now() - started })
    }
    const timer = setTimeout(() => finish(true), budgetMs)
    worker.onmessage = (ev) => {
      const m = ev.data
      if (m.type === 'console') {
        consoleOut.push(m.entry)
        hooks.onConsole?.(m.entry)
      } else if (m.type === 'test-start') current = m.index
      else if (m.type === 'test-result') {
        const r = redact(m.result)
        tests[m.index] = r
        hooks.onTest?.(r, m.index)
      } else if (m.type === 'done') finish(false)
    }
    worker.onerror = (ev) => {
      ev.preventDefault()
      const e: ConsoleEntry = { level: 'error', text: ev.message || 'Worker error' }
      consoleOut.push(e)
      hooks.onConsole?.(e)
    }
    worker.postMessage(payload)
  })
}

function guarded(files: ProjectFiles): ProjectFiles {
  return Object.fromEntries(Object.entries(files).map(([p, c]) => [p, p.endsWith('.js') ? guardLoops(c) : c]))
}

async function runJsLike(ch: CodeChallenge, files: ProjectFiles, mode: 'run' | 'test', hooks: RunHooks): Promise<RunResult> {
  const syntax = syntaxCheck(files)
  if (syntax.length) {
    syntax.forEach((e) => hooks.onConsole?.(e))
    const tests = mode === 'test' ? notRun(ch, `Not run — fix the syntax error first (${syntax[0].file}:${syntax[0].line ?? '?'})`) : []
    tests.forEach((t, i) => hooks.onTest?.(t, i))
    return { ok: false, console: syntax, tests, durationMs: 0 }
  }
  const tests = mode === 'test' ? ch.tests.map((t) => ({ name: t.name, code: t.code ?? '', hidden: !!t.hidden })) : []
  const res = await runInWorker(
    { mode, files: guarded(files), entry: entryOf(ch), tests, dbSeed: ch.dbSeed ?? {}, testTimeoutMs: 2000 },
    mode === 'run' ? 4000 : 4000 + tests.length * 2500,
    hooks,
    tests.length,
  )
  res.tests = res.tests.map((t, i) => ({ ...t, name: tests[i]?.name ?? t.name, hidden: tests[i]?.hidden ?? t.hidden }))
  return res
}

/* ─────────────────────────── web ─────────────────────────── */

let tokenSeq = 0
const newToken = () => `t${Date.now().toString(36)}${(tokenSeq++).toString(36)}${Math.random().toString(36).slice(2, 8)}`

/** HTML structure warnings for the entry page and any other .html files. */
export function htmlWarnings(files: ProjectFiles): ConsoleEntry[] {
  return Object.entries(files)
    .filter(([p]) => p.endsWith('.html'))
    .flatMap(([p, c]) => checkHtml(c).map((i) => ({ level: 'warn' as const, text: `HTML: ${i.message}`, file: p, line: i.line })))
}

/** Document for the visible preview iframe. Messages carry `token` so the IDE can match them. */
export function previewDocument(ch: CodeChallenge, files: ProjectFiles, storage: Record<string, string>, token: string): string {
  return buildWebDocument(files, entryOf(ch), { token, mode: 'preview', storage, mockApi: ch.mockApi })
}

function runOneWebTest(ch: CodeChallenge, files: ProjectFiles, index: number, onConsole: (e: ConsoleEntry) => void): Promise<TestResult> {
  const t = ch.tests[index]
  const token = newToken()
  const doc = buildWebDocument(files, entryOf(ch), { token, mode: 'test', storage: t.storage, mockApi: ch.mockApi, scenario: t.scenario, testName: t.name, hidden: !!t.hidden }, t.code ?? '')
  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', SANDBOX_ATTR)
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  // Off-screen but laid out (tests may read computed layout).
  Object.assign(frame.style, { position: 'fixed', left: '-12000px', top: '0', width: '1024px', height: '720px', border: '0', visibility: 'hidden', pointerEvents: 'none' })
  return new Promise((resolve) => {
    const done = (r: TestResult) => {
      clearTimeout(timer)
      window.removeEventListener('message', onMsg)
      frame.remove()
      resolve(redact(r))
    }
    const onMsg = (ev: MessageEvent) => {
      if (ev.source !== frame.contentWindow || ev.data?.token !== token) return
      if (ev.data.type === 'console' && ev.data.entry.level === 'error') onConsole(ev.data.entry)
      if (ev.data.type === 'test-result') done(ev.data.result)
    }
    const timeout = (message: string) => () => done({ name: t.name, passed: false, hidden: !!t.hidden, message })
    // Loading time depends on the machine, not the player's code, so it gets a generous cap;
    // the 6 s budget for the test itself starts once the page has loaded.
    let timer = setTimeout(timeout('Timed out — the page never finished loading'), 20000)
    frame.addEventListener('load', () => {
      clearTimeout(timer)
      timer = setTimeout(timeout('Timed out — the page froze (an infinite loop or a promise that never settles?)'), 6000)
    })
    window.addEventListener('message', onMsg)
    frame.srcdoc = doc
    document.body.appendChild(frame)
  })
}

async function runWebTests(ch: CodeChallenge, files: ProjectFiles, hooks: RunHooks): Promise<RunResult> {
  const started = performance.now()
  const consoleOut: ConsoleEntry[] = [...syntaxCheck(files), ...htmlWarnings(files)]
  consoleOut.forEach((e) => hooks.onConsole?.(e))
  const seen = new Set(consoleOut.map((e) => e.text))
  const tests: TestResult[] = new Array(ch.tests.length)
  // Each test gets its own fresh page; run a few at once to keep the wait short.
  let next = 0
  const worker = async () => {
    while (next < ch.tests.length) {
      const i = next++
      const r = await runOneWebTest(ch, files, i, (e) => {
        if (seen.has(e.text)) return
        seen.add(e.text)
        consoleOut.push(e)
        hooks.onConsole?.(e)
      })
      tests[i] = r
      hooks.onTest?.(r, i)
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, ch.tests.length) }, worker))
  return { ok: tests.every((t) => t.passed), console: consoleOut, tests, durationMs: performance.now() - started }
}

/* ─────────────────────────── SQL ─────────────────────────── */

let sqlWorker: Worker | null = null
let sqlSeq = 0

function sqlCall(msg: object, budgetMs: number): Promise<{ run?: { sets: SqlResultSet[]; error?: string } | null; results?: TestResult[]; fatal?: string; timedOut?: boolean }> {
  sqlWorker ??= new Worker(new URL('./sqlWorker.ts', import.meta.url), { type: 'module' })
  const w = sqlWorker
  const id = ++sqlSeq
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      w.terminate()
      if (sqlWorker === w) sqlWorker = null
      resolve({ timedOut: true })
    }, budgetMs)
    const onMsg = (ev: MessageEvent) => {
      if (ev.data?.id !== id) return
      clearTimeout(timer)
      w.removeEventListener('message', onMsg)
      resolve(ev.data)
    }
    w.addEventListener('message', onMsg)
    w.postMessage({ id, ...msg })
  })
}

async function runSql(ch: CodeChallenge, files: ProjectFiles, mode: 'run' | 'test', currentFile: string | undefined, hooks: RunHooks): Promise<RunResult> {
  const started = performance.now()
  const consoleOut: ConsoleEntry[] = []
  const log = (e: ConsoleEntry) => {
    consoleOut.push(e)
    hooks.onConsole?.(e)
  }
  const file = mode === 'run' ? (currentFile?.endsWith('.sql') && currentFile !== 'schema.sql' ? currentFile : ch.open) : undefined
  const r = await sqlCall({ schema: ch.schema ?? '', files, file, tests: mode === 'test' ? ch.tests : null }, 8000)
  if (r.timedOut) log({ level: 'error', text: 'Query stopped — it ran longer than 8 seconds.' })
  if (r.fatal) log({ level: 'error', text: `SQL engine error: ${r.fatal}` })
  if (r.run?.error) log({ level: 'error', text: `SQL error in ${file}: ${r.run.error}`, file })
  else if (r.run) log({ level: 'system', text: `${file}: ${r.run.sets.length} result set(s)` })
  const tests = (r.results ?? (mode === 'test' ? notRun(ch, 'Not run') : [])).map((t) => redact(t))
  tests.forEach((t, i) => hooks.onTest?.(t, i))
  return { ok: tests.length > 0 && tests.every((t) => t.passed), console: consoleOut, tests, sql: r.run?.sets, timedOut: r.timedOut, durationMs: performance.now() - started }
}

/* ─────────────────────────── entry ─────────────────────────── */

/**
 * mode 'run'  — execute (js/backend: run entry file; sql: run current file; web: checks only — the IDE renders the preview).
 * mode 'test' — run the challenge's automated tests.
 */
export function runChallenge(ch: CodeChallenge, files: ProjectFiles, mode: 'run' | 'test', hooks: RunHooks = {}, currentFile?: string): Promise<RunResult> {
  switch (ch.kind) {
    case 'web':
      if (mode === 'test') return runWebTests(ch, files, hooks)
      {
        const c = [...syntaxCheck(files), ...htmlWarnings(files)]
        c.forEach((e) => hooks.onConsole?.(e))
        return Promise.resolve({ ok: true, console: c, tests: [], durationMs: 0 })
      }
    case 'sql':
      return runSql(ch, files, mode, currentFile, hooks)
    default:
      return runJsLike(ch, files, mode, hooks)
  }
}
