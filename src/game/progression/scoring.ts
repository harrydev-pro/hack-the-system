import type { Rewards } from '../../core/types'

export interface MissionPerformance {
  timeMs: number
  parTimeMs: number
  mistakes: number
  correctActions: number
  /** Hint levels used, e.g. [1, 2] = a general and a specific hint. */
  hintLevels: number[]
  optionalCompleted: number
  /** Test runs that had failures, beyond the free ones (iterating is normal; each challenge gets 2 free). */
  failedRuns?: number
  /** Average code-quality score (0–100) for missions that review quality. */
  quality?: number
}

export const HINT_PENALTY: Record<number, number> = { 1: 50, 2: 100, 3: 200 }

export interface MissionScore {
  score: number
  accuracy: number
  stars: 1 | 2 | 3
  xp: number
  credits: number
  bonuses: string[]
}

/**
 * Score out of 1000. Mistakes, failed test runs, weak code quality and hints cost points;
 * finishing over par time costs up to 200.
 * Hints never cause failure on their own.
 */
export function scoreMission(perf: MissionPerformance, base: Rewards, firstClear: boolean): MissionScore {
  const hintCost = perf.hintLevels.reduce((s, l) => s + (HINT_PENALTY[l] ?? 0), 0)
  const overPar = Math.max(0, perf.timeMs - perf.parTimeMs)
  const timeCost = Math.min(200, Math.round((overPar / perf.parTimeMs) * 200))
  const runCost = Math.min(300, (perf.failedRuns ?? 0) * 35)
  const qualityCost = perf.quality === undefined ? 0 : Math.round((100 - perf.quality) * 1.5)
  const score = Math.max(100, 1000 - perf.mistakes * 60 - runCost - qualityCost - hintCost - timeCost + perf.optionalCompleted * 50)
  const total = perf.correctActions + perf.mistakes
  const accuracy = total === 0 ? 1 : perf.correctActions / total
  const capped = Math.min(1000, score)
  const stars: 1 | 2 | 3 = capped >= 850 ? 3 : capped >= 600 ? 2 : 1

  const bonuses: string[] = []
  let mult = firstClear ? 1 : 0.2
  if (perf.hintLevels.length === 0) {
    mult += 0.1
    bonuses.push('No-hint bonus +10%')
  }
  if (accuracy >= 0.9) {
    mult += 0.1
    bonuses.push('High accuracy +10%')
  }
  if (perf.quality === 100) {
    mult += 0.1
    bonuses.push('Clean code +10%')
  }
  if (!firstClear) bonuses.unshift('Replay rewards (20%)')
  return {
    score: capped,
    accuracy,
    stars,
    xp: Math.round(base.xp * mult),
    credits: Math.round(base.credits * mult),
    bonuses,
  }
}
