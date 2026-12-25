import { describe, expect, it } from 'vitest'
import { MISSIONS } from '../missions/catalog'
import { allSolutions, failedRules, isValidCode } from './passwordLogic'
import { createDeck, isMatch, mulberry32 } from './symbolMatch'

describe('password logic', () => {
  const m2 = MISSIONS.find((m) => m.id === 'm02')!
  const def = Object.values(m2.puzzles).find((p) => p.config.kind === 'password-logic')!
  if (def.config.kind !== 'password-logic') throw new Error('unreachable')
  const { length, rules } = def.config

  it('Mission 2 has exactly one solution', () => {
    expect(allSolutions(length, rules)).toEqual(['5493'])
  })

  it('reports which rules a wrong code breaks', () => {
    expect(isValidCode('5493', length, rules)).toBe(true)
    expect(failedRules('5271', length, rules).length).toBeGreaterThan(0)
    expect(failedRules('12', length, rules).length).toBe(rules.length)
  })
})

describe('symbol match', () => {
  it('builds a reproducible shuffled deck of pairs', () => {
    const a = createDeck(6, mulberry32(42))
    const b = createDeck(6, mulberry32(42))
    expect(a).toEqual(b)
    expect(a).toHaveLength(12)
    const counts = new Map<string, number>()
    a.forEach((c) => counts.set(c.glyph, (counts.get(c.glyph) ?? 0) + 1))
    expect([...counts.values()].every((n) => n === 2)).toBe(true)
  })

  it('matches only distinct cards with the same glyph', () => {
    const deck = createDeck(6, mulberry32(1))
    const partner = deck.findIndex((c, i) => i !== 0 && c.glyph === deck[0].glyph)
    expect(isMatch(deck, 0, partner)).toBe(true)
    expect(isMatch(deck, 0, 0)).toBe(false)
  })
})

describe('mission catalog', () => {
  it('has 20 missions with the PRD reward totals', () => {
    expect(MISSIONS).toHaveLength(20)
    expect(MISSIONS.reduce((s, m) => s + m.rewards.xp, 0)).toBe(8925)
  })

  it('every playable mission references puzzles and objectives that exist', () => {
    for (const m of MISSIONS.filter((x) => x.playable)) {
      const objIds = new Set(m.objectives.map((o) => o.id))
      for (const o of m.objectives) for (const r of o.requires ?? []) expect(objIds.has(r)).toBe(true)
      for (const s of Object.values(m.interactions).flat()) {
        for (const r of [...(s.when?.done ?? []), ...(s.when?.notDone ?? [])]) expect(objIds.has(r)).toBe(true)
        for (const e of [...s.effects, ...m.objectives.flatMap((o) => o.onComplete ?? [])]) {
          if ('objective' in e && e.objective) expect(objIds.has(e.objective)).toBe(true)
          if (e.type === 'puzzle') expect(m.puzzles[e.puzzleId]).toBeDefined()
        }
      }
    }
  })
})
