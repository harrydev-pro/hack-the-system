/**
 * Password-logic puzzles: a code of N digits constrained by declarative rules.
 * Rules are data, so missions define them and the engine can prove a puzzle is solvable
 * (and uniquely so) before shipping — see passwordLogic.test.ts.
 */
export type PasswordRule = {
  text: string
  /** Document that reveals this rule; the terminal only lists rules whose document was read. */
  doc?: string
} & (
  | { kind: 'gt'; index: number; value: number }
  | { kind: 'lt'; index: number; value: number }
  | { kind: 'even'; index: number }
  | { kind: 'odd'; index: number }
  | { kind: 'equals'; index: number; value: number }
  | { kind: 'sumMod'; index: number; of: number[]; mod: number }
  | { kind: 'offset'; index: number; of: number; delta: number }
)

export function checkRule(digits: number[], r: PasswordRule): boolean {
  const d = digits[r.index]
  if (d === undefined) return false
  switch (r.kind) {
    case 'gt':
      return d > r.value
    case 'lt':
      return d < r.value
    case 'even':
      return d % 2 === 0
    case 'odd':
      return d % 2 === 1
    case 'equals':
      return d === r.value
    case 'sumMod':
      return d === r.of.reduce((s, i) => s + (digits[i] ?? 0), 0) % r.mod
    case 'offset':
      return d === (digits[r.of] ?? NaN) + r.delta
  }
}

export function toDigits(code: string): number[] | null {
  if (!/^\d+$/.test(code)) return null
  return code.split('').map(Number)
}

/** Indices of the rules the code breaks (empty = valid). */
export function failedRules(code: string, length: number, rules: PasswordRule[]): number[] {
  const digits = toDigits(code)
  if (!digits || digits.length !== length) return rules.map((_, i) => i)
  return rules.flatMap((r, i) => (checkRule(digits, r) ? [] : [i]))
}

export function isValidCode(code: string, length: number, rules: PasswordRule[]): boolean {
  return failedRules(code, length, rules).length === 0
}

/** Brute-force every code of the given length (fine up to 6 digits). */
export function allSolutions(length: number, rules: PasswordRule[]): string[] {
  const out: string[] = []
  const max = 10 ** length
  for (let n = 0; n < max; n++) {
    const code = String(n).padStart(length, '0')
    if (isValidCode(code, length, rules)) out.push(code)
  }
  return out
}
