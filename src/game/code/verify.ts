/**
 * TEST-ONLY: runs challenges outside the browser so the suite can prove that every reference
 * solution passes all tests and every starter project fails at least one. Never imported by
 * the game (it evaluates code without a sandbox).
 */
import { JSDOM } from 'jsdom'
import initSqlJs from 'sql.js'
import { guardLoops, syntaxError } from './analysis'
import testkitSrc from './sandbox/testkit.js?raw'
import jsSandboxSrc from './sandbox/jsSandbox.js?raw'
import { runSqlTests, type SqlLib } from './sqlCore'
import type { CodeChallenge, ConsoleEntry, ProjectFiles, TestResult } from './types'
import { buildWebDocument } from './webBuild'

type JsRunner = (payload: object, post: (m: { type: string; index?: number; result?: TestResult; entry?: ConsoleEntry }) => void) => Promise<void>
let jsRunner: JsRunner | null = null
function getJsRunner(): JsRunner {
  if (!jsRunner) jsRunner = new Function(`${testkitSrc}\n${jsSandboxSrc}\nreturn globalThis.__htsRunJs`)() as JsRunner
  return jsRunner
}

let sql: SqlLib | null = null

export interface VerifyResult {
  tests: TestResult[]
  console: ConsoleEntry[]
}

export async function verifyChallenge(ch: CodeChallenge, files: ProjectFiles): Promise<VerifyResult> {
  const syntax = Object.entries(files)
    .filter(([p]) => p.endsWith('.js'))
    .map(([p, c]) => syntaxError(p, c))
    .filter((e): e is ConsoleEntry => !!e)
  if (syntax.length) return { tests: ch.tests.map((t) => ({ name: t.name, passed: false, hidden: !!t.hidden, message: syntax[0].text })), console: syntax }

  if (ch.kind === 'sql') {
    sql ??= (await initSqlJs()) as unknown as SqlLib
    return { tests: runSqlTests(sql, ch.schema ?? '', files, ch.tests), console: [] }
  }

  if (ch.kind === 'js' || ch.kind === 'backend') {
    const out: VerifyResult = { tests: [], console: [] }
    const guardedFiles = Object.fromEntries(Object.entries(files).map(([p, c]) => [p, p.endsWith('.js') ? guardLoops(c) : c]))
    await getJsRunner()(
      { mode: 'test', files: guardedFiles, entry: ch.entry ?? 'index.js', tests: ch.tests.map((t) => ({ name: t.name, code: t.code ?? '', hidden: !!t.hidden })), dbSeed: ch.dbSeed ?? {}, testTimeoutMs: 2000 },
      (m) => {
        if (m.type === 'test-result' && m.result) out.tests[m.index!] = m.result
        if (m.type === 'console' && m.entry) out.console.push(m.entry)
      },
    )
    return out
  }

  // web: one jsdom page per test, like one iframe per test in the game.
  const out: VerifyResult = { tests: [], console: [] }
  for (const t of ch.tests) {
    const html = buildWebDocument(files, ch.entry ?? 'index.html', { token: 'v', mode: 'test', storage: t.storage, mockApi: ch.mockApi, scenario: t.scenario, testName: t.name, hidden: !!t.hidden }, t.code ?? '')
    const result = await new Promise<TestResult>((resolve) => {
      let dom: JSDOM | null = null
      const timer = setTimeout(() => resolve({ name: t.name, passed: false, hidden: !!t.hidden, message: 'Timed out (verify)' }), 6000)
      dom = new JSDOM(html, {
        runScripts: 'dangerously',
        pretendToBeVisual: true,
        beforeParse(w) {
          ;(w as unknown as { __htsPost: (m: { type: string; result?: TestResult; entry?: ConsoleEntry }) => void }).__htsPost = (m) => {
            if (m.type === 'console' && m.entry && m.entry.level === 'error') out.console.push(m.entry)
            if (m.type === 'test-result' && m.result) {
              clearTimeout(timer)
              resolve(m.result)
              setTimeout(() => dom?.window.close(), 0)
            }
          }
        },
      })
    })
    out.tests.push(result)
  }
  return out
}
