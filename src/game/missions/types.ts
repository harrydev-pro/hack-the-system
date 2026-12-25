import type { ChapterId, DialogueLine, Difficulty, EnvironmentId, Rewards } from '../../core/types'
import type { SfxId } from '../../services/interfaces'
import type { CodeChallenge, CodeTrack } from '../code/types'
import type { PuzzleDefinition } from '../puzzles/types'

/**
 * Missions are pure data. The mission engine (state/missionStore.ts) interprets them;
 * environments only report "the player interacted with object X".
 */

export interface ObjectiveDef {
  id: string
  text: string
  /** For counted objectives ("0/3"). Progress counts unique keys. */
  target?: number
  /** Objectives that must be complete before this one shows as active. */
  requires?: string[]
  optional?: boolean
  onComplete?: Effect[]
}

export type Effect =
  | { type: 'complete'; objective: string }
  | { type: 'progress'; objective: string; key: string }
  | { type: 'dialogue'; lines: DialogueLine[] }
  | { type: 'document'; doc: string }
  /** Opens a puzzle. On success: completes `objective` (if any), then runs `onSolved`. */
  | { type: 'puzzle'; puzzleId: string; objective?: string; onSolved?: Effect[] }
  /** Sits the player at the workstation and opens a coding challenge in the IDE. When every test passes and the player submits: completes `objective` (if any), then runs `onSolved`. */
  | { type: 'code'; challenge: string; objective?: string; onSolved?: Effect[] }
  | { type: 'toast'; text: string }
  | { type: 'workstation' }
  | { type: 'setFlag'; flag: string }
  | { type: 'toggleFlag'; flag: string }
  | { type: 'sfx'; id: SfxId }
  /** Story decision overlay. The chosen option is saved to save.decisions[decision] and its effects run. */
  | { type: 'choice'; decision: string; prompt: string; options: ChoiceOption[] }

export interface ChoiceOption {
  id: string
  label: string
  description: string
  effects: Effect[]
}

export interface Condition {
  done?: string[]
  notDone?: string[]
  flags?: string[]
  notFlags?: string[]
  /** Saved story decisions that must match, e.g. { 'm13.trust': 'nyx' }. */
  decisions?: Record<string, string>
  /** Failed test runs so far in this mission attempt (all of them, including free ones). Lets AURA adapt difficulty. */
  failedRuns?: { min?: number; max?: number }
}

export interface InteractionScript {
  label: string
  when?: Condition
  effects: Effect[]
}

export interface MissionDefinition {
  id: string
  number: number
  chapter: ChapterId
  title: string
  environment: EnvironmentId
  difficulty: Difficulty
  summary: string
  rewards: Rewards
  /** Target completion time used for score and the Fast Fingers achievement. */
  parTimeSec: number
  /** Mission fails when this runs out. Omitted = untimed. */
  timeLimitSec?: number
  /** False = defined in the catalog but its gameplay ships in a later build. */
  playable: boolean
  /** Coding tracks this mission trains (drives achievements and the mission card). */
  tracks: CodeTrack[]
  /** In-world location shown on the mission card, e.g. "NOVACORE Archives". Defaults to the environment name. */
  location?: string
  briefing: DialogueLine[]
  debrief: DialogueLine[]
  /** Extra debrief lines chosen by saved decisions; every variant whose condition matches is appended in order. */
  debriefVariants?: { when: Condition; lines: DialogueLine[] }[]
  /** Background music profile; defaults to 'explore'. */
  music?: 'explore' | 'tension'
  /** Flags set when the mission starts (e.g. 'lockdown', 'power-on'). */
  initialFlags?: string[]
  /** Final mission only: maps the 'ending' decision to an ending shown on the results screen. */
  endings?: Record<string, { title: string; epilogue: string[] }>
  objectives: ObjectiveDef[]
  /** Keyed by environment object id. The first script whose `when` matches runs. */
  interactions: Record<string, InteractionScript[]>
  /** Mission-only props the environment should spawn (clue notes, evidence-1..6, 'firewall'). */
  spawns: string[]
  /** Coding assignments — the core of every mission. */
  challenges: Record<string, CodeChallenge>
  /** Optional secondary puzzles (never the main requirement). */
  puzzles: Record<string, PuzzleDefinition>
  /** Missions unlocked on completion. */
  unlocks: string[]
}
