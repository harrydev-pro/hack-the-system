export const GLYPHS = ['⌬', '⏣', '⎔', '⟁', '⌖', '⍟', '⎊', '⏚', '⌘', '⍝', '⎈', '⌿']

export interface Card {
  id: number
  glyph: string
}

/** Deterministic PRNG so a seed reproduces the same board (useful for tests and replays). */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createDeck(pairs: number, rng: () => number): Card[] {
  const glyphs = GLYPHS.slice(0, Math.min(pairs, GLYPHS.length))
  const cards = [...glyphs, ...glyphs].map((glyph, id) => ({ id, glyph }))
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards.map((c, id) => ({ ...c, id }))
}

export function isMatch(deck: Card[], a: number, b: number): boolean {
  return a !== b && deck[a]?.glyph === deck[b]?.glyph
}
