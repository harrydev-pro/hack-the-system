import type { ChapterId, DialogueLine, Difficulty, EnvironmentId, Rewards } from '../../core/types'
import type { SfxId } from '../../services/interfaces'
import type { PuzzleCategory, PuzzleDefinition } from '../puzzles/types'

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
  | { type: 'puzzle'; puzzleId: string; objective?: string }
  | { type: 'toast'; text: string }
  | { type: 'workstation' }
  | { type: 'setFlag'; flag: string }
  | { type: 'toggleFlag'; flag: string }
  | { type: 'sfx'; id: SfxId }

export interface Condition {
  done?: string[]
  notDone?: string[]
  flags?: string[]
  notFlags?: string[]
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
  categories: PuzzleCategory[]
  briefing: DialogueLine[]
  debrief: DialogueLine[]
  objectives: ObjectiveDef[]
  /** Keyed by environment object id. The first script whose `when` matches runs. */
  interactions: Record<string, InteractionScript[]>
  /** Mission-only props the environment should spawn (e.g. clue notes). */
  spawns: string[]
  puzzles: Record<string, PuzzleDefinition>
  /** Missions unlocked on completion. */
  unlocks: string[]
}
