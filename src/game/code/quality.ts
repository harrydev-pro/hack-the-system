import { walkJs } from './analysis'
import type { CodeChallenge, ProjectFiles, QualityReport, QualityRule } from './types'

/**
 * Code quality review for advanced missions (PRD §9.4). Each rule is a static check on the
 * player's editable JavaScript. The score (0–100) feeds mission scoring; it never blocks completion.
 */

type Loc = { start: { line: number }; end: { line: number } }

const GENERIC = new Set(['x', 'y', 'z', 'a', 'b', 'c', 'd', 'e', 'foo', 'bar', 'baz', 'temp', 'tmp', 'data2', 'thing', 'stuff', 'obj', 'arr2', 'qq'])
/** Short names that are conventional and fine. */
const ALLOWED_SHORT = new Set(['i', 'j', 'k', 'n', 'id', 'el', 'db', 'fs', 'ok', 'req', 'res', 'err', 'app', 'acc', 'sum', 'key', 'row', 'url', 'api', 'msg', 'max', 'min', 'idx', 'len', '_'])

function check(rule: QualityRule, files: [string, string][]): { passed: boolean; detail?: string } {
  const all = files.map(([, c]) => c).join('\n')
  switch (rule.rule) {
    case 'no-var': {
      const hit = files.find(([, c]) => /(^|[^\w$.])var\s+[A-Za-z_$]/m.test(c))
      return hit ? { passed: false, detail: `${hit[0]} uses var — prefer const or let` } : { passed: true }
    }
    case 'no-inner-html': {
      const hit = files.find(([, c]) => /\.innerHTML\s*\+?=(?!=)/.test(c) || /insertAdjacentHTML\s*\(/.test(c))
      return hit ? { passed: false, detail: `${hit[0]} writes HTML strings into the page` } : { passed: true }
    }
    case 'no-eval': {
      const hit = files.find(([, c]) => /\beval\s*\(|new\s+Function\s*\(/.test(c))
      return hit ? { passed: false, detail: `${hit[0]} uses eval/new Function` } : { passed: true }
    }
    case 'strict-equality': {
      const hit = files.find(([, c]) => /[^=!<>]==[^=]|!=[^=]/.test(c.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""')))
      return hit ? { passed: false, detail: `${hit[0]} uses == or != — use === / !==` } : { passed: true }
    }
    case 'max-function-lines': {
      const max = rule.value ?? 30
      let worst = 0
      let where = ''
      for (const [f, c] of files) {
        walkJs(c, (n) => {
          if (!/Function/.test(n.type)) return
          const l = n.loc as unknown as Loc
          const len = l.end.line - l.start.line + 1
          if (len > worst) {
            worst = len
            where = `${f}:${l.start.line}`
          }
        })
      }
      return worst > max ? { passed: false, detail: `Function at ${where} is ${worst} lines (max ${max}) — split it up` } : { passed: true }
    }
    case 'no-duplicate-lines': {
      const lines = all
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 24 && !/^(\/\/|\*|import|const \w+ = require|}\)?;?$)/.test(l))
      const seen = new Map<string, number>()
      for (const l of lines) seen.set(l, (seen.get(l) ?? 0) + 1)
      const dup = [...seen.entries()].find(([, n]) => n >= (rule.value ?? 3))
      return dup ? { passed: false, detail: `Repeated ${dup[1]}×: "${dup[0].slice(0, 50)}" — extract a function` } : { passed: true }
    }
    case 'descriptive-names': {
      const bad: string[] = []
      for (const [, c] of files) {
        walkJs(c, (n) => {
          const names: string[] = []
          if (n.type === 'VariableDeclarator' && (n.id as { type: string; name?: string }).type === 'Identifier') names.push((n.id as { name: string }).name)
          if (n.type === 'FunctionDeclaration' && n.id) names.push((n.id as { name: string }).name)
          for (const name of names) if (GENERIC.has(name.toLowerCase()) || (name.length <= 2 && !ALLOWED_SHORT.has(name))) bad.push(name)
        })
      }
      return bad.length ? { passed: false, detail: `Unclear names: ${[...new Set(bad)].slice(0, 5).join(', ')}` } : { passed: true }
    }
    case 'has-functions': {
      let count = 0
      for (const [, c] of files) walkJs(c, (n) => { if (/Function/.test(n.type)) count++ })
      const need = rule.value ?? 2
      return count >= need ? { passed: true } : { passed: false, detail: `Only ${count} function(s) — break the logic into at least ${need} reusable functions` }
    }
    case 'handles-errors': {
      const ok = /\btry\s*{[\s\S]*?}\s*catch\b|\.catch\s*\(|throw\s+new\s+\w*Error|status\(\s*4\d\d\s*\)/.test(all)
      return ok ? { passed: true } : { passed: false, detail: 'No error handling found (try/catch, .catch, thrown errors or 4xx responses)' }
    }
  }
}

export function reviewQuality(ch: CodeChallenge, files: ProjectFiles): QualityReport | null {
  if (!ch.quality?.length) return null
  const ro = new Set(ch.readOnly ?? [])
  const editableJs = Object.entries(files).filter(([p]) => p.endsWith('.js') && !ro.has(p))
  const checks = ch.quality.map((rule) => {
    const scope = rule.files ? editableJs.filter(([p]) => rule.files!.includes(p)) : editableJs
    const r = check(rule, scope)
    return { id: rule.id, label: rule.label, passed: r.passed, detail: r.detail }
  })
  const score = Math.round((100 * checks.filter((c) => c.passed).length) / checks.length)
  return { score, checks }
}
