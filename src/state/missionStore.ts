import { create } from 'zustand'
import type { DialogueLine } from '../core/types'
import { getMission } from '../game/missions/catalog'
import { ENVIRONMENT_DEFAULTS } from '../game/missions/environmentDefaults'
import type { ChoiceOption, Condition, Effect, InteractionScript, MissionDefinition } from '../game/missions/types'
import { scoreMission } from '../game/progression/scoring'
import type { PuzzleResult } from '../game/puzzles/types'
import { services } from '../services'
import { useGame } from './gameStore'
import { useUi } from './uiStore'

/**
 * Mission engine: interprets MissionDefinition data at runtime.
 * Environments call `interact(objectId)`; everything else (objectives, dialogue, puzzles,
 * success/failure, scoring) is decided here.
 */

export type MissionStatus = 'briefing' | 'active' | 'complete' | 'failed'

interface ObjectiveState {
  done: boolean
  keys: string[]
}

interface MissionState {
  mission: MissionDefinition | null
  status: MissionStatus
  objectives: Record<string, ObjectiveState>
  flags: string[]
  elapsedMs: number
  paused: boolean
  dialogue: DialogueLine[]
  document: string | null
  puzzle: { id: string; objective?: string; onSolved?: Effect[] } | null
  /** Open coding challenge (the player is seated at the workstation). `review` = already solved, reopened to read. */
  code: { challengeId: string; objective?: string; onSolved?: Effect[]; review: boolean } | null
  /** Failed test runs beyond the free ones, summed over challenges. */
  failedRuns: number
  /** Every failed test run this attempt, including free ones (for adaptive difficulty). */
  rawFailedRuns: number
  qualityScores: number[]
  /** Challenges solved in this attempt (for the portfolio and achievements). */
  solvedChallenges: string[]
  workstationOpen: boolean
  focus: { id: string; label: string } | null
  /** Open story decision, shown once dialogue has finished. */
  choice: { decision: string; prompt: string; options: ChoiceOption[] } | null
  mistakes: number
  correct: number
  hintLevels: number[]
  pendingComplete: boolean

  start: (missionId: string) => void
  beginPlay: () => void
  tick: (dtMs: number) => void
  setPaused: (p: boolean) => void
  setFocus: (id: string | null) => void
  labelFor: (id: string) => string | null
  interact: (objectId: string) => void
  advanceDialogue: () => void
  closeDocument: () => void
  choose: (optionId: string) => void
  closeWorkstation: () => void
  openPuzzle: (puzzleId: string, objective?: string, onSolved?: Effect[]) => void
  finishPuzzle: (r: PuzzleResult) => void
  openCode: (challengeId: string, objective?: string, onSolved?: Effect[]) => void
  /** Player left the workstation without solving. */
  closeCode: () => void
  /** All tests passed and the player submitted. */
  finishCode: (r: { failedRuns: number; hintLevels: number[]; quality: number | null }) => void
  fail: (reason: 'timer' | 'attempts' | 'abandoned' | 'objective') => void
  isAvailable: (objectiveId: string) => boolean
}

const initial = {
  mission: null,
  status: 'briefing' as MissionStatus,
  objectives: {},
  flags: [],
  elapsedMs: 0,
  paused: false,
  dialogue: [],
  document: null,
  puzzle: null,
  code: null,
  failedRuns: 0,
  rawFailedRuns: 0,
  qualityScores: [] as number[],
  solvedChallenges: [] as string[],
  workstationOpen: false,
  focus: null,
  choice: null,
  mistakes: 0,
  correct: 0,
  hintLevels: [],
  pendingComplete: false,
}

/** True while any overlay owns the mouse (pointer lock released, movement frozen). */
export function isUiBlocking(s: MissionState): boolean {
  return s.status !== 'active' || s.paused || s.dialogue.length > 0 || !!s.document || !!s.puzzle || !!s.code || s.workstationOpen || !!s.choice
}

export const useMission = create<MissionState>((set, get) => {
  /** Exact elapsed time; state.elapsedMs is a throttled copy for display. */
  let precise = 0

  const matches = (c: Condition | undefined): boolean => {
    if (!c) return true
    const { objectives, flags } = get()
    const done = (id: string) => objectives[id]?.done === true
    return (
      (c.done ?? []).every(done) &&
      (c.notDone ?? []).every((id) => !done(id)) &&
      (c.flags ?? []).every((f) => flags.includes(f)) &&
      (c.notFlags ?? []).every((f) => !flags.includes(f)) &&
      decisionsMatch(c.decisions) &&
      (c.failedRuns?.min === undefined || get().rawFailedRuns >= c.failedRuns.min) &&
      (c.failedRuns?.max === undefined || get().rawFailedRuns <= c.failedRuns.max)
    )
  }

  const decisionsMatch = (want: Record<string, string> | undefined): boolean => {
    if (!want) return true
    const saved = useGame.getState().save?.decisions ?? {}
    return Object.entries(want).every(([k, v]) => saved[k] === v)
  }

  const scriptFor = (objectId: string): InteractionScript | null => {
    const m = get().mission
    if (!m) return null
    const own = m.interactions[objectId] ?? []
    const defaults = ENVIRONMENT_DEFAULTS[m.environment][objectId] ?? []
    return [...own, ...defaults].find((s) => matches(s.when)) ?? null
  }

  const checkComplete = () => {
    const m = get().mission
    if (!m || get().pendingComplete) return
    const allDone = m.objectives.filter((o) => !o.optional).every((o) => get().objectives[o.id]?.done)
    if (!allDone) return
    set({ pendingComplete: true })
    services.audio.playSfx('success')
    const debrief = [...m.debrief, ...(m.debriefVariants ?? []).filter((v) => matches(v.when)).flatMap((v) => v.lines)]
    if (debrief.length) set({ dialogue: [...get().dialogue, ...debrief] })
    else finish(true)
  }

  const completeObjective = (id: string) => {
    const m = get().mission
    const def = m?.objectives.find((o) => o.id === id)
    if (!m || !def || get().objectives[id]?.done) return
    set({ objectives: { ...get().objectives, [id]: { ...get().objectives[id], done: true } }, correct: get().correct + 1 })
    useUi.getState().pushToast(`Objective complete — ${def.text}`, 'success')
    services.audio.playSfx('notify')
    if (def.onComplete) run(def.onComplete)
    checkComplete()
  }

  const run = (effects: Effect[]) => {
    for (const e of effects) {
      switch (e.type) {
        case 'complete':
          completeObjective(e.objective)
          break
        case 'progress': {
          const def = get().mission?.objectives.find((o) => o.id === e.objective)
          const cur = get().objectives[e.objective]
          if (!def || cur.done || cur.keys.includes(e.key)) break
          const keys = [...cur.keys, e.key]
          set({ objectives: { ...get().objectives, [e.objective]: { ...cur, keys } } })
          if (keys.length >= (def.target ?? 1)) completeObjective(e.objective)
          else useUi.getState().pushToast(`${def.text} (${keys.length}/${def.target})`)
          break
        }
        case 'dialogue':
          set({ dialogue: [...get().dialogue, ...e.lines] })
          break
        case 'document':
          set({ document: e.doc })
          useGame.getState().recordDocument(e.doc)
          services.audio.playSfx('interact')
          break
        case 'puzzle':
          get().openPuzzle(e.puzzleId, e.objective, e.onSolved)
          break
        case 'code':
          get().openCode(e.challenge, e.objective, e.onSolved)
          break
        case 'toast':
          useUi.getState().pushToast(e.text)
          break
        case 'workstation':
          set({ workstationOpen: true })
          services.audio.playSfx('interact')
          break
        case 'setFlag':
          if (!get().flags.includes(e.flag)) set({ flags: [...get().flags, e.flag] })
          break
        case 'toggleFlag':
          set({ flags: get().flags.includes(e.flag) ? get().flags.filter((f) => f !== e.flag) : [...get().flags, e.flag] })
          break
        case 'sfx':
          services.audio.playSfx(e.id)
          break
        case 'choice':
          set({ choice: { decision: e.decision, prompt: e.prompt, options: e.options } })
          services.audio.playSfx('notify')
          break
      }
    }
  }

  const finish = (success: boolean, failReason?: string) => {
    set({ elapsedMs: precise })
    const s = get()
    const m = s.mission
    if (!m || s.status === 'complete' || s.status === 'failed') return
    const score = success
      ? scoreMission(
          {
            timeMs: s.elapsedMs,
            parTimeMs: m.parTimeSec * 1000,
            mistakes: s.mistakes,
            correctActions: s.correct,
            hintLevels: s.hintLevels,
            optionalCompleted: m.objectives.filter((o) => o.optional && s.objectives[o.id]?.done).length,
            failedRuns: s.failedRuns,
            quality: s.qualityScores.length ? Math.round(s.qualityScores.reduce((a, b) => a + b, 0) / s.qualityScores.length) : undefined,
          },
          m.rewards,
          !useGame.getState().save?.missions[m.id]?.completed,
        )
      : null
    set({ status: success ? 'complete' : 'failed', puzzle: null, code: null, workstationOpen: false, document: null, dialogue: [], choice: null })
    if (!success) services.audio.playSfx('alarm')
    useGame.getState().applyOutcome(
      { missionId: m.id, success, failReason, timeMs: s.elapsedMs, mistakes: s.mistakes, hintsUsed: s.hintLevels.length, score, failedRuns: s.failedRuns, solvedChallenges: s.solvedChallenges },
      m.tracks,
      m.parTimeSec * 1000,
    )
    document.exitPointerLock?.()
    useGame.getState().go('results')
  }

  return {
    ...initial,

    start: (missionId) => {
      const mission = getMission(missionId) ?? null
      if (!mission) return
      const objectives: Record<string, ObjectiveState> = {}
      for (const o of mission.objectives) objectives[o.id] = { done: false, keys: [] }
      const flags = [...(mission.spawns.includes('power-on') ? ['sw1', 'sw2', 'sw3', 'ws-emergency'] : []), ...(mission.initialFlags ?? [])]
      precise = 0
      set({ ...initial, mission, objectives, flags, status: 'briefing', dialogue: [...mission.briefing] })
      services.audio.playSfx('comm')
    },

    beginPlay: () => set({ status: 'active' }),

    tick: (dt) => {
      const s = get()
      if (s.status !== 'active' || s.paused || s.dialogue.length) return
      precise += dt
      // Publish to React at 4 Hz so the HUD does not re-render every frame.
      if (Math.floor(precise / 250) !== Math.floor(s.elapsedMs / 250)) set({ elapsedMs: precise })
      const limit = s.mission?.timeLimitSec
      if (limit && precise >= limit * 1000) finish(false, 'timer')
    },

    setPaused: (paused) => set({ paused }),

    setFocus: (id) => {
      const cur = get().focus
      if ((cur?.id ?? null) === id) return
      if (!id) return set({ focus: null })
      const label = get().labelFor(id)
      set({ focus: label ? { id, label } : null })
    },

    labelFor: (id) => scriptFor(id)?.label ?? null,

    interact: (objectId) => {
      if (isUiBlocking(get())) return
      const script = scriptFor(objectId)
      if (!script) return
      run(script.effects)
      // Refresh the prompt label — the matching script may have changed.
      set({ focus: null })
      get().setFocus(objectId)
    },

    advanceDialogue: () => {
      const rest = get().dialogue.slice(1)
      set({ dialogue: rest })
      if (rest.length === 0) {
        if (get().status === 'briefing') set({ status: 'active' })
        if (get().pendingComplete && get().status === 'active') finish(true)
      }
    },

    closeDocument: () => set({ document: null }),

    choose: (optionId) => {
      const c = get().choice
      const opt = c?.options.find((o) => o.id === optionId)
      if (!c || !opt) return
      useGame.getState().recordDecision(c.decision, opt.id)
      set({ choice: null })
      services.audio.playSfx('success')
      run(opt.effects)
    },
    closeWorkstation: () => set({ workstationOpen: false }),

    openPuzzle: (puzzleId, objective, onSolved) => {
      if (!get().mission?.puzzles[puzzleId]) return
      set({ puzzle: { id: puzzleId, objective, onSolved }, workstationOpen: false })
      services.audio.playSfx('interact')
    },

    finishPuzzle: (r) => {
      const p = get().puzzle
      set({
        puzzle: null,
        mistakes: get().mistakes + r.mistakes,
        hintLevels: [...get().hintLevels, ...r.hintLevels],
      })
      if (r.success) {
        const save = useGame.getState().save
        if (save) useGame.setState({ save: { ...save, stats: { ...save.stats, puzzlesSolved: save.stats.puzzlesSolved + 1 } } })
        if (p?.objective) completeObjective(p.objective)
        if (p?.onSolved) run(p.onSolved)
      } else if (r.failReason === 'abandoned') {
        useUi.getState().pushToast('Puzzle closed. Progress on it was discarded.', 'warn')
      } else {
        finish(false, r.failReason)
      }
    },

    openCode: (challengeId, objective, onSolved) => {
      if (!get().mission?.challenges[challengeId]) return
      const review = !objective && !onSolved
      set({ code: { challengeId, objective, onSolved, review }, workstationOpen: false, focus: null })
      services.audio.playSfx('interact')
    },

    closeCode: () => set({ code: null }),

    finishCode: (r) => {
      const c = get().code
      if (!c) return
      set({
        code: null,
        failedRuns: get().failedRuns + Math.max(0, r.failedRuns - 2),
        rawFailedRuns: get().rawFailedRuns + r.failedRuns,
        hintLevels: [...get().hintLevels, ...r.hintLevels],
        qualityScores: r.quality === null ? get().qualityScores : [...get().qualityScores, r.quality],
        solvedChallenges: get().solvedChallenges.includes(c.challengeId) ? get().solvedChallenges : [...get().solvedChallenges, c.challengeId],
      })
      if (c.review) return
      if (c.objective) completeObjective(c.objective)
      if (c.onSolved) run(c.onSolved)
    },

    fail: (reason) => finish(false, reason),

    isAvailable: (id) => {
      const def = get().mission?.objectives.find((o) => o.id === id)
      return !!def && (def.requires ?? []).every((r) => get().objectives[r]?.done)
    },
  }
})
