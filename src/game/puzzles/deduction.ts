/** Investigation questions. */
export interface DeductionQuestion {
  prompt: string
  options: string[]
  answer: number
  explain?: string
}

export const isCorrectChoice = (q: DeductionQuestion, choice: number) => choice === q.answer

/** A wrong option index not yet eliminated (strong hint), or null. */
export function eliminateWrong(q: DeductionQuestion, eliminated: number[] = []): number | null {
  const i = q.options.findIndex((_, k) => k !== q.answer && !eliminated.includes(k))
  return i < 0 ? null : i
}
