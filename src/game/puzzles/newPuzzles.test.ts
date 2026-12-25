import { describe, expect, it } from 'vitest'
import { generateRound } from './aiPredict'
import { decodeCipher, decodeLayer, encodeCipher, encodeLayer, normalizeAnswer } from './cipher'
import { cellKey, valueMatches, wrongFlagCount, wrongMissing } from './dataAudit'
import { evaluateCircuit, solveCircuit } from './logicGates'
import { isConnected, solvedGrid, tileCorrect } from './pipes'
import { generatePipes } from './pipes'
import { checkRecall, recallSequence } from './recall'
import { bestRouteCost, distancesToExit, nextOptimalStep, parseRoute, pathCost } from './route'
import { mulberry32 } from './symbolMatch'
import { isOrdered, shuffleEvents } from './timeline'
import type { CipherLayer } from './types'

const SUB_KEY = 'QWERTYUIOPASDFGHJKLZXCVBNM'
const SINGLE: CipherLayer[] = [
  { method: 'caesar', shift: 3 },
  { method: 'caesar', shift: -7 },
  { method: 'atbash' },
  { method: 'reverse' },
  { method: 'binary' },
  { method: 'modular', multiplier: 5, offset: 8 },
  { method: 'substitution', key: SUB_KEY },
]

describe('cipher', () => {
  const plain = 'Meet at Node-7, 23:00!'
  it.each(SINGLE.map((l) => [l.method, l] as const))('round-trips %s', (_m, layer) => {
    const enc = encodeCipher(plain, [layer])
    expect(normalizeAnswer(decodeLayer(enc, layer))).toBe(normalizeAnswer(plain))
  })

  it('known vectors', () => {
    expect(encodeLayer('abc', { method: 'caesar', shift: 3 })).toBe('DEF')
    expect(encodeLayer('ABZ', { method: 'atbash' })).toBe('ZYA')
    expect(encodeLayer('Hi', { method: 'binary' })).toBe('01001000 01101001')
    expect(encodeLayer('AB', { method: 'modular', multiplier: 5, offset: 8 })).toBe('IN')
    expect(encodeLayer('ABC', { method: 'substitution', key: SUB_KEY })).toBe('QWE')
    expect(encodeLayer('A-1', { method: 'caesar', shift: 1 })).toBe('B-1')
  })

  it('stacked layers decode in reverse order', () => {
    const stacks: CipherLayer[][] = [
      [{ method: 'caesar', shift: 5 }, { method: 'reverse' }, { method: 'binary' }],
      [{ method: 'atbash' }, { method: 'modular', multiplier: 7, offset: 3 }, { method: 'substitution', key: SUB_KEY }],
      [{ method: 'binary' }, { method: 'reverse' }],
      SINGLE,
    ]
    for (const layers of stacks) {
      const enc = encodeCipher(plain, layers)
      expect(normalizeAnswer(decodeCipher(enc, layers))).toBe(normalizeAnswer(plain))
    }
  })

  it('normalizes answers', () => {
    expect(normalizeAnswer(' ghost-key 42! ')).toBe('GHOSTKEY42')
  })
})

describe('pipes', () => {
  it('is solvable and scrambled for many seeds and sizes 4–7', () => {
    for (let size = 4; size <= 7; size++)
      for (let seed = 1; seed <= 60; seed++) {
        const g = generatePipes(size, seed * 7919 + size)
        expect(g.tiles).toHaveLength(size * size)
        expect(isConnected(g)).toBe(false)
        const solved = solvedGrid(g)
        expect(solved.tiles.every(tileCorrect)).toBe(true)
        expect(isConnected(solved)).toBe(true)
      }
  })

  it('is deterministic per seed', () => {
    expect(generatePipes(5, 99)).toEqual(generatePipes(5, 99))
  })
})

describe('route', () => {
  //   0 1 2 3
  // 0 S . F .
  // 1 # > . .
  // 2 . v # E
  const grid = ['S.F.', '#>..', '.v#E']
  it('parses start and exit', () => {
    const p = parseRoute(grid)
    expect(p.start).toEqual([0, 0])
    expect(p.end).toEqual([2, 3])
  })
  it('costs paths and rejects illegal ones', () => {
    // Through the firewall: (0,1)=1 (0,2)=2 (0,3)=1 (1,3)=1 (2,3)=1 → 6
    expect(pathCost(grid, [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]])).toBe(6)
    // Down onto the one-way '>' then right: (0,1)=1 (1,1)=1 (1,2)=1 (1,3)=1 (2,3)=1 → 5
    expect(pathCost(grid, [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3]])).toBe(5)
    // Leaving '>' downward violates one-way.
    expect(pathCost(grid, [[0, 0], [0, 1], [1, 1], [2, 1]])).toBeNull()
    // Blocked / non-adjacent / wrong endpoints.
    expect(pathCost(grid, [[0, 0], [1, 0]])).toBeNull()
    expect(pathCost(grid, [[0, 0], [0, 2]])).toBeNull()
    expect(pathCost(grid, [[0, 1], [0, 2]])).toBeNull()
  })
  it('finds the best cost honouring one-way and firewalls', () => {
    expect(bestRouteCost(grid)).toBe(5)
    expect(bestRouteCost(['SF.E'])).toBe(4)
    expect(bestRouteCost(['S<E'])).toBeNull()
    expect(bestRouteCost(['S#E'])).toBeNull()
    const p = parseRoute(grid)
    expect(distancesToExit(p)[0][0]).toBe(5)
    expect(nextOptimalStep(p, [0, 0])).toEqual([0, 1])
    expect(nextOptimalStep(p, [0, 1])).toEqual([1, 1])
  })
})

describe('logic gates', () => {
  const cfg = {
    inputs: ['A', 'B', 'C'],
    gates: [
      { id: 'G1', op: 'AND' as const, in: ['A', 'B'] },
      { id: 'G2', op: 'NOT' as const, in: ['C'] },
      { id: 'G3', op: 'XOR' as const, in: ['G1', 'G2'] },
      { id: 'OUT', op: 'NOR' as const, in: ['G3', 'C'] },
    ],
    output: 'OUT',
    target: true,
  }
  it('evaluates', () => {
    // A=B=1, C=0 → G1=1, G2=1, G3=0, OUT=NOR(0,0)=1
    expect(evaluateCircuit(cfg, { A: true, B: true, C: false })).toBe(true)
    expect(evaluateCircuit(cfg, { A: false, B: false, C: false })).toBe(false)
  })
  it('solves by brute force', () => {
    const s = solveCircuit(cfg)!
    expect(s).toEqual({ A: true, B: true, C: false })
    expect(evaluateCircuit(cfg, s)).toBe(true)
    expect(solveCircuit({ inputs: ['A'], gates: [{ id: 'X', op: 'AND', in: ['A', 'Y'] }, { id: 'Y', op: 'NOT', in: ['A'] }], output: 'X', target: true })).toBeNull()
  })
})

describe('ai predict', () => {
  it('answers are integers, deterministic per seed, and families change with level', () => {
    for (let level = 0; level < 8; level++)
      for (let seed = 1; seed < 40; seed++) {
        const a = generateRound(level, mulberry32(seed))
        const b = generateRound(level, mulberry32(seed))
        expect(a).toEqual(b)
        expect(Number.isInteger(a.answer)).toBe(true)
        expect(a.seq.every(Number.isInteger)).toBe(true)
        expect(a.seq.length).toBeGreaterThanOrEqual(5)
      }
    const fams = new Set(Array.from({ length: 7 }, (_, l) => generateRound(l, mulberry32(1)).family))
    expect(fams.size).toBe(7)
  })
})

describe('timeline', () => {
  it('shuffle never returns the correct order', () => {
    for (let n = 2; n <= 8; n++) {
      const events = Array.from({ length: n }, (_, i) => `E${i}`)
      for (let seed = 0; seed < 200; seed++) {
        const s = shuffleEvents(events, seed)
        expect([...s].sort()).toEqual([...events].sort())
        expect(isOrdered(s, events)).toBe(false)
      }
    }
    expect(shuffleEvents(['a', 'b', 'c'], 5)).toEqual(shuffleEvents(['a', 'b', 'c'], 5))
  })
})

describe('data audit / recall', () => {
  it('counts wrong flags and checks missing values', () => {
    const cfg = { altered: [{ row: 0, col: 2, trueValue: 10 }, { row: 2, col: 1, trueValue: 4 }], missing: [{ row: 1, col: 2, answer: 36 }, { row: 3, col: 0, answer: 'Vega' }] }
    expect(wrongFlagCount(cfg, [cellKey(0, 2), cellKey(2, 1)])).toBe(0)
    expect(wrongFlagCount(cfg, [cellKey(0, 2), cellKey(1, 1)])).toBe(2)
    expect(wrongMissing(cfg, { [cellKey(1, 2)]: ' 36 ', [cellKey(3, 0)]: 'vega' })).toEqual([])
    expect(wrongMissing(cfg, { [cellKey(1, 2)]: '35' })).toHaveLength(2)
    expect(valueMatches('1,200', 1200)).toBe(true)
  })
  it('recall sequences are prefix-stable', () => {
    const long = recallSequence(7, 10, 4)
    expect(recallSequence(7, 4, 4)).toEqual(long.slice(0, 4))
    expect(long.every((x) => x >= 0 && x < 4)).toBe(true)
    expect(checkRecall(long, long.slice(0, 3))).toBe('partial')
    expect(checkRecall(long, long)).toBe('done')
    expect(checkRecall([0, 1], [1])).toBe('wrong')
  })
})
