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

/** One encryption step. Ciphertext = plaintext encoded through `layers` in order. */
export type CipherLayer =
  | { method: 'caesar'; shift: number }
  | { method: 'atbash' }
  | { method: 'reverse' }
  | { method: 'binary' }
  /** Affine "modular" cipher: E(x) = (multiplier·x + offset) mod 26. multiplier must be coprime with 26. */
  | { method: 'modular'; multiplier: number; offset: number }
  /** 26-letter substitution alphabet: key[i] replaces the i-th letter A..Z. */
  | { method: 'substitution'; key: string }

export type CipherMethod = CipherLayer['method']

/** Logic gate circuit node. Inputs reference input names or other gate ids. */
export interface GateDef {
  id: string
  op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'NAND' | 'NOR'
  in: string[]
}

export type PuzzleConfig =
  | { kind: 'symbol-match'; pairs: number }
  | { kind: 'password-logic'; length: number; rules: PasswordRule[] }
  /**
   * Cryptography workbench. The player stacks decode tools and submits the plaintext.
   * `clue` is shown above the ciphertext. Comparison ignores case, spaces and punctuation.
   */
  | { kind: 'cipher'; plaintext: string; layers: CipherLayer[]; clue?: string }
  /** Network: rotate pipe tiles on a size×size grid to connect source (top-left) to sink (bottom-right). Seeded, always solvable. */
  | { kind: 'pipes'; size: number; seed: number }
  /**
   * Network maze route. Grid rows use: 'S' start, 'E' exit, '.' open, '#' blocked,
   * 'F' firewall node (costs 2 moves), '>' '<' '^' 'v' one-way cells (may only be left in that direction).
   * Player builds a path of orthogonal steps; total cost must be ≤ maxMoves.
   */
  | { kind: 'route'; grid: string[]; maxMoves: number }
  /** Pattern: complete each sequence. `options` = multiple choice, otherwise typed. Answer compared case-insensitively. */
  | { kind: 'sequence'; items: { prompt?: string; seq: string[]; answer: string; options?: string[] }[] }
  /** Memory: watch a symbol sequence flash, then reproduce it. Each round adds one symbol. */
  | { kind: 'recall'; rounds: number; startLength: number; symbols: number; seed: number }
  /** Investigation: answer each question from the evidence gathered in the world. */
  | { kind: 'deduction'; questions: { prompt: string; options: string[]; answer: number; explain?: string }[] }
  /** Investigation: put events in chronological order. `events` is the CORRECT order; shown shuffled with `seed`. */
  | { kind: 'timeline'; prompt: string; events: string[]; seed: number }
  /**
   * Data: a table where some cells were altered and some are missing (null).
   * Phase 1: flag every altered cell. Phase 2: type each missing value.
   * `ruleText` tells the player the invariant (e.g. "Total = Qty × Price").
   */
  | {
      kind: 'data-audit'
      columns: string[]
      rows: (number | string | null)[][]
      ruleText: string
      altered: { row: number; col: number; trueValue: number | string }[]
      missing: { row: number; col: number; answer: number | string }[]
    }
  /** AI-simulation: predict the next number of AURA-generated sequences. Rules get harder after correct answers. */
  | { kind: 'ai-predict'; rounds: number; seed: number }
  /** Logic gates: toggle inputs so `output` evaluates to `target`, then transmit. */
  | { kind: 'logic-gates'; inputs: string[]; gates: GateDef[]; output: string; target: boolean }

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
