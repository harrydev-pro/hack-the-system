import { describe, expect, it } from 'vitest'
import { MISSIONS } from '../missions/catalog'
import { SOLUTIONS } from './challenges/solutions'
import type { CodeChallenge } from './types'
import { verifyChallenge } from './verify'

/**
 * Every coding challenge must be solvable and must actually require work:
 * the reference solution passes every test, and the starter project fails at least one.
 */

const all: [string, CodeChallenge][] = MISSIONS.flatMap((m) => Object.values(m.challenges).map((c) => [`${m.id} ${c.id}`, c] as [string, CodeChallenge]))

describe('challenge catalogue', () => {
  it('has unique challenge ids and a reference solution for each', () => {
    const ids = all.map(([, c]) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(SOLUTIONS[id], `solution for ${id}`).toBeDefined()
  })
})

describe.each(all)('%s', (_label, ch) => {
  it('is well formed', () => {
    expect(ch.tests.length, 'at least 3 tests').toBeGreaterThanOrEqual(3)
    expect(ch.hints).toHaveLength(3)
    expect(ch.requirements.length).toBeGreaterThan(0)
    expect(ch.tracks.length).toBeGreaterThan(0)
    for (const p of ch.readOnly ?? []) expect(ch.files[p] ?? (p === 'schema.sql' ? ch.schema : undefined), `read-only ${p} exists`).toBeDefined()
    if (ch.open) expect(ch.files[ch.open], `open ${ch.open}`).toBeDefined()
    if (ch.kind === 'web') expect(ch.files[ch.entry ?? 'index.html']).toBeDefined()
    if (ch.kind === 'sql') {
      expect(ch.schema).toBeTruthy()
      for (const t of ch.tests) {
        expect(ch.files[t.file ?? ''], `${t.name}: file ${t.file}`).toBeDefined()
        expect(t.reference, `${t.name}: reference`).toBeTruthy()
      }
    } else for (const t of ch.tests) expect(t.code, t.name).toBeTruthy()
    // Solutions only change editable files.
    for (const p of Object.keys(SOLUTIONS[ch.id] ?? {})) expect(ch.readOnly ?? [], `solution edits read-only ${p}`).not.toContain(p)
  })

  it('starter project fails at least one test', async () => {
    const r = await verifyChallenge(ch, ch.files)
    expect(r.tests.some((t) => !t.passed), 'starter already passes everything').toBe(true)
  }, 60000)

  it('reference solution passes every test', async () => {
    const r = await verifyChallenge(ch, { ...ch.files, ...SOLUTIONS[ch.id] })
    const failed = r.tests.filter((t) => !t.passed).map((t) => `${t.name}: ${t.message ?? ''} ${t.expected ? `(expected ${t.expected}, got ${t.actual})` : ''}`)
    expect(failed, JSON.stringify(r.console.slice(0, 5))).toEqual([])
    expect(r.tests).toHaveLength(ch.tests.length)
  }, 60000)
})
