import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../puzzles/symbolMatch'
import { allSolutions } from '../puzzles/passwordLogic'
import { decodeCipher, encodeCipher, normalizeAnswer } from '../puzzles/cipher'
import { bestRouteCost } from '../puzzles/route'
import { solveCircuit } from '../puzzles/logicGates'
import { generateRound } from '../puzzles/aiPredict'
import { MISSIONS } from './catalog'
import { DOCUMENTS } from './documents'
import { ENVIRONMENT_DEFAULTS } from './environmentDefaults'
import type { Condition, Effect, InteractionScript, MissionDefinition } from './types'

/** Every effect in a mission, including nested ones (onComplete, onSolved, choice options). */
function allEffects(m: MissionDefinition): Effect[] {
  const out: Effect[] = []
  const walk = (list: Effect[]) => {
    for (const e of list) {
      out.push(e)
      if (e.type === 'puzzle' && e.onSolved) walk(e.onSolved)
      if (e.type === 'choice') for (const o of e.options) walk(o.effects)
    }
  }
  for (const scripts of Object.values(m.interactions)) for (const s of scripts) walk(s.effects)
  for (const o of m.objectives) walk(o.onComplete ?? [])
  return out
}

const conditionsOf = (m: MissionDefinition): Condition[] => [
  ...Object.values(m.interactions).flatMap((ss) => ss.map((s) => s.when).filter((c): c is Condition => !!c)),
  ...(m.debriefVariants ?? []).map((v) => v.when),
]

/** Station ids each environment actually renders. */
const HIDEOUT_IDS = [
  'door', 'workstation', 'comm-device', 'laptop', 'mission-board', 'city-window', 'records-shelf', 'storage-locker',
  'power-switch-1', 'power-switch-2', 'power-switch-3', 'elevator', 'access-card', 'note-1', 'note-2', 'note-3', 'note-4', 'note-5',
]
const FACILITY_IDS = ['terminal-1', 'terminal-2', 'terminal-3', 'terminal-4', 'centerpiece', 'archive', 'comm', 'exit', ...[1, 2, 3, 4, 5, 6].map((n) => `evidence-${n}`)]

/**
 * Plays a mission with the engine's rules (first matching script wins, mission scripts before
 * environment defaults) by repeatedly interacting with every station. Puzzles are treated as solved;
 * each choice picks option `choiceIndex`. Returns true if every required objective completes.
 */
function playthrough(m: MissionDefinition, choiceIndex: number, decisions: Record<string, string> = {}): boolean {
  const done = new Set<string>()
  const keys: Record<string, Set<string>> = {}
  const flags = new Set<string>([...(m.spawns.includes('power-on') ? ['sw1', 'sw2', 'sw3', 'ws-emergency'] : []), ...(m.initialFlags ?? [])])
  const matches = (c?: Condition) =>
    !c ||
    ((c.done ?? []).every((d) => done.has(d)) &&
      (c.notDone ?? []).every((d) => !done.has(d)) &&
      (c.flags ?? []).every((f) => flags.has(f)) &&
      (c.notFlags ?? []).every((f) => !flags.has(f)) &&
      Object.entries(c.decisions ?? {}).every(([k, v]) => decisions[k] === v))
  const complete = (id: string) => {
    if (done.has(id)) return
    done.add(id)
    run(m.objectives.find((o) => o.id === id)?.onComplete ?? [])
  }
  const run = (effects: Effect[]) => {
    for (const e of effects) {
      if (e.type === 'complete') complete(e.objective)
      else if (e.type === 'progress') {
        const set = (keys[e.objective] ??= new Set())
        set.add(e.key)
        const target = m.objectives.find((o) => o.id === e.objective)?.target ?? 1
        if (set.size >= target) complete(e.objective)
      } else if (e.type === 'setFlag') flags.add(e.flag)
      else if (e.type === 'toggleFlag') flags.has(e.flag) ? flags.delete(e.flag) : flags.add(e.flag)
      else if (e.type === 'puzzle') {
        if (e.objective) complete(e.objective)
        run(e.onSolved ?? [])
      } else if (e.type === 'choice') {
        const opt = e.options[Math.min(choiceIndex, e.options.length - 1)]
        decisions[e.decision] = opt.id
        run(opt.effects)
      }
    }
  }
  const stations = [...new Set([...Object.keys(m.interactions), ...Object.keys(ENVIRONMENT_DEFAULTS[m.environment])])]
  const required = m.objectives.filter((o) => !o.optional).map((o) => o.id)
  for (let pass = 0; pass < 60 && !required.every((r) => done.has(r)); pass++) {
    for (const id of stations) {
      if (id === 'door' || id === 'storage-locker') continue // toggles, irrelevant to completion
      const script: InteractionScript | undefined = [...(m.interactions[id] ?? []), ...(ENVIRONMENT_DEFAULTS[m.environment][id] ?? [])].find((s) => matches(s.when))
      if (script) run(script.effects)
    }
  }
  return required.every((r) => done.has(r))
}

describe('campaign', () => {
  it('has 20 playable missions in order, each unlocking the next', () => {
    expect(MISSIONS.map((m) => m.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    for (const m of MISSIONS) {
      expect(m.playable).toBe(true)
      expect(m.briefing.length).toBeGreaterThan(0)
      if (m.number < 20) expect(m.unlocks).toContain(MISSIONS[m.number].id)
    }
    expect(MISSIONS[19].endings && Object.keys(MISSIONS[19].endings)).toEqual(['liberation', 'shadow', 'rebirth'])
  })

  it('uses all eight puzzle categories', () => {
    const cats = new Set(MISSIONS.flatMap((m) => Object.values(m.puzzles).map((p) => p.category)))
    expect([...cats].sort()).toEqual(['ai-simulation', 'cryptography', 'data', 'investigation', 'memory', 'network', 'password', 'pattern'])
  })
})

describe.each(MISSIONS.map((m) => [m.id, m] as const))('%s', (_id, m) => {
  it('only references objectives, puzzles, documents and stations that exist', () => {
    const objIds = new Set(m.objectives.map((o) => o.id))
    for (const o of m.objectives) for (const r of o.requires ?? []) expect(objIds, `${o.id} requires ${r}`).toContain(r)
    for (const c of conditionsOf(m)) for (const r of [...(c.done ?? []), ...(c.notDone ?? [])]) expect(objIds, `condition ${r}`).toContain(r)
    for (const e of allEffects(m)) {
      if ((e.type === 'complete' || e.type === 'progress') && e.objective) expect(objIds, `effect → ${e.objective}`).toContain(e.objective)
      if (e.type === 'puzzle') {
        expect(m.puzzles[e.puzzleId], e.puzzleId).toBeDefined()
        if (e.objective) expect(objIds).toContain(e.objective)
      }
      if (e.type === 'document') expect(DOCUMENTS[e.doc], e.doc).toBeDefined()
    }
    const valid = m.environment === 'hideout' ? HIDEOUT_IDS : FACILITY_IDS
    for (const id of Object.keys(m.interactions)) {
      expect(valid, `station ${id}`).toContain(id)
      if (id.startsWith('evidence-')) expect(m.spawns, `${id} must be spawned`).toContain(id)
    }
  })

  it('can be completed, whichever story choice is made', () => {
    const choices = Math.max(1, ...allEffects(m).map((e) => (e.type === 'choice' ? e.options.length : 1)))
    for (let c = 0; c < choices; c++) expect(playthrough(m, c, {}), `choice ${c}`).toBe(true)
  })

  it('has puzzles with exactly the intended answers', () => {
    for (const p of Object.values(m.puzzles)) {
      const cfg = p.config
      switch (cfg.kind) {
        case 'password-logic':
          expect(allSolutions(cfg.length, cfg.rules), p.id).toHaveLength(1)
          break
        case 'cipher': {
          const cipher = encodeCipher(cfg.plaintext, cfg.layers)
          expect(normalizeAnswer(cipher), p.id).not.toBe(normalizeAnswer(cfg.plaintext))
          expect(normalizeAnswer(decodeCipher(cipher, cfg.layers)), p.id).toBe(normalizeAnswer(cfg.plaintext))
          break
        }
        case 'route': {
          const best = bestRouteCost(cfg.grid)
          expect(best, p.id).not.toBeNull()
          expect(cfg.maxMoves, `${p.id} budget vs best ${best}`).toBeGreaterThanOrEqual(best!)
          expect(cfg.maxMoves - best!, `${p.id} budget too loose`).toBeLessThanOrEqual(2)
          break
        }
        case 'logic-gates':
          expect(solveCircuit(cfg), p.id).not.toBeNull()
          break
        case 'deduction':
          for (const q of cfg.questions) expect(q.answer).toBeLessThan(q.options.length)
          break
        case 'sequence':
          for (const it of cfg.items) if (it.options) expect(it.options, p.id).toContain(it.answer)
          break
        case 'data-audit':
          for (const a of cfg.altered) expect(cfg.rows[a.row][a.col], p.id).not.toBe(a.trueValue)
          for (const x of cfg.missing) expect(cfg.rows[x.row][x.col], p.id).toBeNull()
          break
        case 'ai-predict': {
          const rng = mulberry32(cfg.seed)
          for (let l = 0; l < cfg.rounds; l++) expect(Number.isInteger(generateRound(l, rng).answer)).toBe(true)
          break
        }
        default:
          break
      }
    }
  })
})

describe('data-audit puzzles are internally consistent', () => {
  it('Mission 6 signal log follows its rules once repaired', () => {
    const p = MISSIONS[5].puzzles['m06-noise'].config
    if (p.kind !== 'data-audit') throw new Error()
    const rows = p.rows.map((r) => [...r])
    for (const a of p.altered) rows[a.row][a.col] = a.trueValue
    for (const x of p.missing) rows[x.row][x.col] = x.answer
    rows.forEach((r, i) => {
      expect(r[1]).toBe(10 + 3 * i)
      expect(r[2]).toBe(40)
      expect(r[3]).toBe((r[1] as number) + (r[2] as number))
    })
  })

  it('Mission 11 billing and blackout logs follow their rules once repaired', () => {
    const bill = MISSIONS[10].puzzles['m11-billing'].config
    const outs = MISSIONS[10].puzzles['m11-blackouts'].config
    if (bill.kind !== 'data-audit' || outs.kind !== 'data-audit') throw new Error()
    const b = bill.rows.map((r) => [...r])
    for (const a of bill.altered) b[a.row][a.col] = a.trueValue
    for (const r of b) {
      expect(r[2]).toBe(r[1])
      expect(r[3]).toBe(12)
      expect(r[4]).toBe((r[2] as number) * 12)
    }
    const o = outs.rows.map((r) => [...r])
    for (const x of outs.missing) o[x.row][x.col] = x.answer
    for (const r of o) expect((r[2] as number) - (r[1] as number)).toBe(r[3])
  })
})
