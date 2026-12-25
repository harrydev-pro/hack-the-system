/** Pattern completion helpers. */
export interface SequenceItem {
  prompt?: string
  seq: string[]
  answer: string
  options?: string[]
}

export const sameAnswer = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export function checkSequenceAnswer(item: SequenceItem, given: string): boolean {
  return given.trim() !== '' && sameAnswer(given, item.answer)
}

/** Index of a wrong option to remove (strong hint), avoiding ones already removed. */
export function wrongOptionIndex(options: string[], answer: string, exclude: number[] = []): number | null {
  const i = options.findIndex((o, k) => !sameAnswer(o, answer) && !exclude.includes(k))
  return i < 0 ? null : i
}
