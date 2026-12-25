import { GLYPHS, mulberry32 } from './symbolMatch'

/** Deterministic symbol indices 0..symbols-1. Prefix-stable: longer sequences extend shorter ones. */
export function recallSequence(seed: number, length: number, symbols: number): number[] {
  const rng = mulberry32(seed)
  const n = Math.max(2, symbols)
  return Array.from({ length }, () => Math.floor(rng() * n))
}

export function recallGlyphs(symbols: number): string[] {
  return GLYPHS.slice(0, Math.max(2, Math.min(symbols, GLYPHS.length)))
}

/** 'wrong' at the first mismatch, 'done' when the whole sequence is entered, else 'partial'. */
export function checkRecall(seq: number[], input: number[]): 'wrong' | 'partial' | 'done' {
  for (let i = 0; i < input.length; i++) if (input[i] !== seq[i]) return 'wrong'
  return input.length >= seq.length ? 'done' : 'partial'
}
