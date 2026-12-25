import type { DialogueLine, Difficulty, SpeakerId } from '../../core/types'
import type { PuzzleCategory, PuzzleConfig, PuzzleDefinition } from '../puzzles/types'
import type { Effect, InteractionScript } from './types'

/*
 * Small helpers that keep mission data readable. They only build plain data —
 * the mission engine (state/missionStore.ts) is still the single interpreter.
 */

export const say = (speaker: SpeakerId, text: string): DialogueLine => ({ speaker, text })

export const talk = (...lines: DialogueLine[]): Effect => ({ type: 'dialogue', lines })

export const solved = (terminal: number): Effect => ({ type: 'setFlag', flag: `solved-terminal-${terminal}` })

/** Read a document; optionally counts towards a counted objective and sets a flag. */
export function read(doc: string, opts: { objective?: string; key?: string; flag?: string; label?: string } = {}): InteractionScript[] {
  const effects: Effect[] = [{ type: 'document', doc }]
  if (opts.objective) effects.push({ type: 'progress', objective: opts.objective, key: opts.key ?? doc })
  if (opts.flag) effects.push({ type: 'setFlag', flag: opts.flag })
  return [{ label: opts.label ?? 'Examine', effects }]
}

/** An evidence-N pickup: opens its document, counts towards `objective`, dims the item. */
export function evidence(n: number, doc: string, objective: string, label = 'Examine evidence'): InteractionScript[] {
  return read(doc, { objective, key: `e${n}`, flag: `read-evidence-${n}`, label })
}

/**
 * A station that opens a puzzle for `objective` once `requires` are done.
 * Before that it explains it is locked; after, it reports it is secured.
 */
export function puzzleStation(o: {
  label: string
  puzzle: string
  objective: string
  requires?: string[]
  locked?: string
  done?: string
}): InteractionScript[] {
  const scripts: InteractionScript[] = [
    { label: o.label, when: { done: o.requires ?? [], notDone: [o.objective] }, effects: [{ type: 'puzzle', puzzleId: o.puzzle, objective: o.objective }] },
  ]
  if (o.requires?.length) {
    scripts.push({
      label: 'Locked',
      when: { notDone: [o.objective] },
      effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: o.locked ?? 'Not yet. Follow the current objective first.' }],
    })
  }
  scripts.push({ label: 'Secured', when: { done: [o.objective] }, effects: [{ type: 'toast', text: o.done ?? 'Already secured.' }] })
  return scripts
}

/**
 * The coding workstation for a mission step: opens challenge `challenge` for `objective` once `requires` are done.
 * Before that it says it is locked; afterwards it lets the player reopen the solved project read-only.
 */
export function codeStation(o: { label: string; challenge: string; objective: string; requires?: string[]; locked?: string; onSolved?: Effect[] }): InteractionScript[] {
  const scripts: InteractionScript[] = [
    { label: o.label, when: { done: o.requires ?? [], notDone: [o.objective] }, effects: [{ type: 'code', challenge: o.challenge, objective: o.objective, onSolved: o.onSolved }] },
  ]
  if (o.requires?.length) {
    scripts.push({ label: 'Locked', when: { notDone: [o.objective] }, effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: o.locked ?? 'Not yet. Follow the current objective first.' }] })
  }
  scripts.push({ label: 'Review your code', when: { done: [o.objective] }, effects: [{ type: 'code', challenge: o.challenge }] })
  return scripts
}

/** Talk-and-complete station (comm hub, a character, a console). */
export function action(o: { label: string; objective: string; requires?: string[]; effects?: Effect[]; locked?: string }): InteractionScript[] {
  const scripts: InteractionScript[] = [
    { label: o.label, when: { done: o.requires ?? [], notDone: [o.objective] }, effects: [...(o.effects ?? []), { type: 'complete', objective: o.objective }] },
  ]
  if (o.requires?.length && o.locked) {
    scripts.push({ label: 'Not yet', when: { notDone: [o.objective] }, effects: [{ type: 'toast', text: o.locked }] })
  }
  return scripts
}

/** Exit that completes `objective` once `requires` are done (pair with setting 'exit-open' in the last objective's onComplete). */
export function exitStation(objective: string, requires: string[], label = 'Leave'): InteractionScript[] {
  return [
    { label, when: { done: requires, notDone: [objective] }, effects: [{ type: 'sfx', id: 'door' }, { type: 'complete', objective }] },
    { label: 'Sealed', when: { notDone: [objective] }, effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: 'Sealed. Finish the operation first.' }] },
  ]
}

export const opened: Effect[] = [
  { type: 'setFlag', flag: 'exit-open' },
  { type: 'sfx', id: 'unlock' },
]

export function puzzle(
  id: string,
  category: PuzzleCategory,
  title: string,
  difficulty: Difficulty,
  instructions: string,
  hints: [string, string, string],
  config: PuzzleConfig,
  limits: { timeLimitSec?: number; maxAttempts?: number } = {},
): PuzzleDefinition {
  return { id, category, title, difficulty, instructions, hints, config, ...limits }
}

/** Keyword substitution alphabet: keyword letters first (deduplicated), then the unused letters A–Z. */
export function keywordAlphabet(keyword: string): string {
  const seen = new Set<string>()
  for (const ch of (keyword + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').toUpperCase()) if (/[A-Z]/.test(ch)) seen.add(ch)
  return [...seen].join('')
}
