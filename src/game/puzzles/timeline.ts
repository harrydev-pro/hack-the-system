import { mulberry32 } from './symbolMatch'

/** Seeded Fisher–Yates shuffle that never returns the original (correct) order when ≥2 distinct items. */
export function shuffleEvents<T>(events: T[], seed: number): T[] {
  const out = [...events]
  const rng = mulberry32(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  if (out.length >= 2 && isOrdered(out, events)) out.push(out.shift()!)
  return out
}

/** Does `current` match `correct` element-for-element? */
export function isOrdered<T>(current: T[], correct: T[]): boolean {
  return current.length === correct.length && current.every((e, i) => e === correct[i])
}

/** How many items already sit in their correct slot. */
export function correctSlots<T>(current: T[], correct: T[]): number {
  return current.filter((e, i) => e === correct[i]).length
}
