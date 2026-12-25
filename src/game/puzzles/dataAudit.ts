import type { PuzzleConfig } from './types'

export type DataAuditConfig = Extract<PuzzleConfig, { kind: 'data-audit' }>

export const cellKey = (row: number, col: number) => `${row}:${col}`

/** Number of wrong flags: altered cells not flagged + flagged cells that were fine. 0 = perfect. */
export function wrongFlagCount(cfg: Pick<DataAuditConfig, 'altered'>, flags: Iterable<string>): number {
  const truth = new Set(cfg.altered.map((a) => cellKey(a.row, a.col)))
  const given = new Set(flags)
  let wrong = 0
  given.forEach((k) => !truth.has(k) && wrong++)
  truth.forEach((k) => !given.has(k) && wrong++)
  return wrong
}

/** Compare typed answers: trims, case-insensitive, numeric values compared as numbers. */
export function valueMatches(input: string, answer: number | string): boolean {
  const a = input.trim()
  if (a === '') return false
  const n = Number(a.replace(/,/g, ''))
  if (typeof answer === 'number' || /^-?\d+(\.\d+)?$/.test(String(answer))) return Number.isFinite(n) && Math.abs(n - Number(answer)) < 1e-9
  return a.toLowerCase() === String(answer).trim().toLowerCase()
}

/** Keys of missing cells whose typed value is wrong or empty. */
export function wrongMissing(cfg: Pick<DataAuditConfig, 'missing'>, answers: Record<string, string>): string[] {
  return cfg.missing.filter((m) => !valueMatches(answers[cellKey(m.row, m.col)] ?? '', m.answer)).map((m) => cellKey(m.row, m.col))
}
