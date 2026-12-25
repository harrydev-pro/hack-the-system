import { parse, type Node } from 'acorn'
import type { ConsoleEntry } from './types'

/**
 * Static analysis on player JavaScript, done before anything runs:
 * - syntaxErrors(): precise file:line:column for syntax errors (browsers often omit them)
 * - guardLoops(): inserts an infinite-loop guard into every loop body without changing line numbers
 */

type AnyNode = Node & Record<string, unknown>

export function parseJs(code: string) {
  return parse(code, {
    ecmaVersion: 'latest',
    sourceType: 'script',
    allowReturnOutsideFunction: true,
    allowAwaitOutsideFunction: true,
    allowHashBang: true,
    locations: true,
  })
}

export function syntaxError(file: string, code: string): ConsoleEntry | null {
  try {
    parseJs(code)
    return null
  } catch (e) {
    const err = e as SyntaxError & { loc?: { line: number; column: number } }
    const msg = err.message.replace(/\s*\(\d+:\d+\)$/, '')
    return {
      level: 'error',
      text: `SyntaxError: ${msg}${err.loc ? ` (${file}:${err.loc.line}:${err.loc.column + 1})` : ''}`,
      file,
      line: err.loc?.line,
    }
  }
}

function walk(node: unknown, visit: (n: AnyNode) => void) {
  if (!node || typeof node !== 'object') return
  const n = node as AnyNode
  if (typeof n.type === 'string') visit(n)
  for (const key of Object.keys(n)) {
    if (key === 'loc') continue
    const v = n[key]
    if (Array.isArray(v)) v.forEach((c) => walk(c, visit))
    else if (v && typeof v === 'object' && typeof (v as AnyNode).type === 'string') walk(v, visit)
  }
}

export function walkJs(code: string, visit: (n: AnyNode) => void): boolean {
  try {
    walk(parseJs(code), visit)
    return true
  } catch {
    return false
  }
}

const LOOPS = new Set(['ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement'])
let loopSeq = 0

/** Returns the code with `__htsLoop(id, line);` at the top of every loop body. Unparseable code is returned unchanged. */
export function guardLoops(code: string): string {
  const edits: { at: number; text: string }[] = []
  const ok = walkJs(code, (n) => {
    if (!LOOPS.has(n.type)) return
    const body = n.body as AnyNode
    const line = (n.loc as { start: { line: number } }).start.line
    const guard = `__htsLoop(${++loopSeq},${line});`
    if (body.type === 'BlockStatement') edits.push({ at: (body.start as number) + 1, text: guard })
    else {
      edits.push({ at: body.start as number, text: `{${guard}` })
      edits.push({ at: body.end as number, text: '}' })
    }
  })
  if (!ok || !edits.length) return code
  edits.sort((a, b) => b.at - a.at)
  let out = code
  for (const e of edits) out = out.slice(0, e.at) + e.text + out.slice(e.at)
  return out
}

/* ─────────────── HTML structure check (nesting / unclosed tags) ─────────────── */

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
/** Elements the HTML parser closes implicitly; mismatches on these are not reported. */
const OPTIONAL_CLOSE = new Set(['p', 'li', 'dt', 'dd', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot', 'option', 'html', 'head', 'body', 'colgroup', 'caption', 'optgroup', 'rb', 'rt', 'rp'])

export interface HtmlIssue {
  line: number
  message: string
}

/** Lightweight structural validator: reports unclosed, unexpected and mis-nested tags with line numbers. */
export function checkHtml(html: string): HtmlIssue[] {
  const issues: HtmlIssue[] = []
  const stack: { tag: string; line: number }[] = []
  const src = html.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, (m) => {
    const open = /^<(script|style)\b[^>]*>/i.exec(m)![0]
    const close = /<\/(script|style)\s*>$/i.exec(m)![0]
    return open + m.slice(open.length, m.length - close.length).replace(/[^\n]/g, ' ') + close
  })
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g
  let m: RegExpExecArray | null
  const lineAt = (i: number) => src.slice(0, i).split('\n').length
  while ((m = re.exec(src))) {
    const tag = m[1].toLowerCase()
    const closing = m[0][1] === '/'
    const line = lineAt(m.index)
    if (VOID.has(tag)) {
      if (closing) issues.push({ line, message: `</${tag}> is not needed — <${tag}> is a void element` })
      continue
    }
    if (!closing) {
      if (m[2] !== '/') stack.push({ tag, line })
      continue
    }
    const idx = stack.map((s) => s.tag).lastIndexOf(tag)
    if (idx === -1) {
      if (!OPTIONAL_CLOSE.has(tag)) issues.push({ line, message: `Unexpected closing tag </${tag}> — no matching <${tag}> is open` })
      continue
    }
    for (let j = stack.length - 1; j > idx; j--) {
      const s = stack[j]
      if (!OPTIONAL_CLOSE.has(s.tag)) issues.push({ line: s.line, message: `<${s.tag}> opened on line ${s.line} is not closed before </${tag}> on line ${line} (incorrect nesting)` })
    }
    stack.length = idx
  }
  for (const s of stack) if (!OPTIONAL_CLOSE.has(s.tag)) issues.push({ line: s.line, message: `<${s.tag}> opened on line ${s.line} is never closed` })
  return issues
}
