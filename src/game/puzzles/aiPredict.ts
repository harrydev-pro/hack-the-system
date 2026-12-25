/** AURA sequence prediction. Families get harder with level; every answer is an integer. */
export interface PredictRound {
  seq: number[]
  answer: number
  family: string
}

export const FAMILIES = [
  'Linear step (+k)',
  'Geometric growth (×k)',
  'Alternating operators',
  'Polynomial (squares / triangular)',
  'Recursive sum (Fibonacci-like)',
  'Interleaved streams',
  'Second-order differences',
] as const

const int = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))

/** Build `len` terms then split off the last as the answer. */
function fromTerms(terms: number[], family: string): PredictRound {
  return { seq: terms.slice(0, -1), answer: terms[terms.length - 1], family }
}

export function generateRound(level: number, rng: () => number): PredictRound {
  const lv = Math.max(0, Math.min(FAMILIES.length - 1, Math.floor(level)))
  const family = FAMILIES[lv]
  const t: number[] = []
  switch (lv) {
    case 0: {
      const k = int(rng, 2, 9) * (rng() < 0.25 ? -1 : 1)
      let x = int(rng, 1, 30) + (k < 0 ? 60 : 0)
      for (let i = 0; i < 6; i++, x += k) t.push(x)
      break
    }
    case 1: {
      const k = int(rng, 2, 3)
      let x = int(rng, 1, 5)
      for (let i = 0; i < 6; i++, x *= k) t.push(x)
      break
    }
    case 2: {
      const a = int(rng, 2, 7)
      const b = int(rng, 2, 3)
      let x = int(rng, 1, 5)
      const mulFirst = rng() < 0.5
      for (let i = 0; i < 7; i++) {
        t.push(x)
        x = (i % 2 === 0) === mulFirst ? x * b : x + a
      }
      break
    }
    case 3: {
      const tri = rng() < 0.5
      const c = int(rng, -3, 6)
      const s = int(rng, 1, 4)
      for (let n = s; n < s + 6; n++) t.push((tri ? (n * (n + 1)) / 2 : n * n) + c)
      return fromTerms(t, family)
    }
    case 4: {
      let a = int(rng, 1, 6)
      let b = int(rng, 1, 7)
      for (let i = 0; i < 7; i++) {
        t.push(a)
        ;[a, b] = [b, a + b]
      }
      break
    }
    case 5: {
      let a = int(rng, 1, 20)
      let b = int(rng, 30, 60)
      const da = int(rng, 2, 6)
      const db = -int(rng, 1, 5)
      for (let i = 0; i < 8; i++) {
        if (i % 2 === 0) {
          t.push(a)
          a += da
        } else {
          t.push(b)
          b += db
        }
      }
      break
    }
    default: {
      let x = int(rng, 1, 10)
      let d = int(rng, 1, 5)
      const dd = int(rng, 2, 4)
      for (let i = 0; i < 7; i++) {
        t.push(x)
        x += d
        d += dd
      }
    }
  }
  return fromTerms(t, family)
}

export function checkPrediction(round: PredictRound, input: string): boolean {
  const n = Number(input.trim())
  return input.trim() !== '' && Number.isFinite(n) && n === round.answer
}
