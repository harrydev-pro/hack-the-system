import { describe, expect, it } from 'vitest'
import { guardLoops, checkHtml } from './analysis'
import { m01Page } from './challenges/m01'
import { m01Solutions } from './challenges/m01.solutions'
import type { CodeChallenge } from './types'
import { verifyChallenge } from './verify'

const base: Omit<CodeChallenge, 'kind' | 'files' | 'tests'> = {
  id: 'x',
  title: 'x',
  tracks: ['backend'],
  brief: '',
  requirements: [],
  hints: ['', '', ''],
  portfolio: { name: '', technologies: [] },
}

describe('code pipeline', () => {
  it('web: starter fails, solution passes', async () => {
    const starter = await verifyChallenge(m01Page, m01Page.files)
    expect(starter.tests.some((t) => !t.passed)).toBe(true)
    const sol = await verifyChallenge(m01Page, { ...m01Page.files, ...m01Solutions['m01-page'] })
    expect(sol.tests.filter((t) => !t.passed)).toEqual([])
  })

  it('backend: routes, db, loop guard, assertion diffs', async () => {
    const ch: CodeChallenge = {
      ...base,
      kind: 'backend',
      files: {
        'index.js':
          "const { createServer } = require('phantom-server')\nconst db = require('phantom-db')\nconst app = createServer()\napp.get('/agents/:id', (req, res) => {\n  const a = db.table('agents').find(req.params.id)\n  if (!a) return res.status(404).json({ error: 'nope' })\n  res.json(a)\n})\nmodule.exports = app\n",
        'loop.js': 'module.exports = () => { while (true) {} }',
      },
      dbSeed: { agents: [{ id: 1, name: 'Nyx' }] },
      tests: [
        { name: 'found', code: "const r = await request(require('./index'), 'GET', '/agents/1')\nexpect(r.status).toBe(200)\nexpect(r.body.name).toBe('Nyx')" },
        { name: 'missing', code: "const r = await request(require('./index'), 'GET', '/agents/9')\nexpect(r.status).toBe(404)" },
        { name: 'loop', code: "require('./loop')()" },
        { name: 'diff', code: 'expect(1 + 1).toBe(3)' },
      ],
    }
    const r = await verifyChallenge(ch, ch.files)
    expect(r.tests.map((t) => t.passed)).toEqual([true, true, false, false])
    expect(r.tests[2].message).toContain('infinite loop on line 1')
    expect(r.tests[3].expected).toBe('3')
  })

  it('sql: compares with the hidden reference', async () => {
    const ch: CodeChallenge = {
      ...base,
      kind: 'sql',
      schema: "CREATE TABLE a(id INTEGER PRIMARY KEY, n TEXT); INSERT INTO a VALUES (1,'x'),(2,'y');",
      files: { 'q.sql': 'SELECT n FROM a WHERE id = 2;' },
      tests: [
        { name: 'q', file: 'q.sql', reference: "SELECT 'y';" },
        { name: 'bad', file: 'q.sql', reference: "SELECT 'x';" },
      ],
    }
    const s = await verifyChallenge(ch, ch.files)
    expect(s.tests.map((t) => t.passed)).toEqual([true, false])
  })

  it('loop guard keeps line numbers', () => {
    const src = 'let i = 0\nwhile (i < 3) i++\nfor (;;) { break }\n'
    const out = guardLoops(src)
    expect(out.split('\n').length).toBe(src.split('\n').length)
    expect(out).toContain('__htsLoop')
  })

  it('html checker finds bad nesting', () => {
    expect(checkHtml('<div><span></div></span>').length).toBeGreaterThan(0)
    expect(checkHtml('<ul><li>a<li>b</ul><img src="x">')).toEqual([])
  })
})
