import type { Difficulty } from '../../core/types'
import type { PasswordRule } from './passwordLogic'

/** The eight PRD puzzle categories. */
export type PuzzleCategory =
  | 'password'
  | 'cryptography'
  | 'network'
  | 'pattern'
  | 'memory'
  | 'investigation'
  | 'data'
  | 'ai-simulation'

export type PuzzleConfig =
  | { kind: 'symbol-match'; pairs: number }
  | { kind: 'password-logic'; length: number; rules: PasswordRule[] }

export type PuzzleKind = PuzzleConfig['kind']

export interface PuzzleDefinition {
  id: string
  category: PuzzleCategory
  title: string
  instructions: string
  difficulty: Difficulty
  /** Seconds; omitted = untimed. */
  timeLimitSec?: number
  /** Wrong answers / mismatches allowed before the puzzle fails; omitted = unlimited. */
  maxAttempts?: number
  /** General → specific → strong. */
  hints: [string, string, string]
  config: PuzzleConfig
}

export interface PuzzleResult {
  puzzleId: string
  success: boolean
  mistakes: number
  correct: number
  hintLevels: number[]
  timeMs: number
  failReason?: 'attempts' | 'timer' | 'abandoned'
}

/** What a puzzle UI receives from the shared PuzzleHost. */
export interface PuzzleApi {
  hintLevel: number
  mistakes: number
  reportMistake: () => void
  reportCorrect: () => void
  solve: () => void
}
