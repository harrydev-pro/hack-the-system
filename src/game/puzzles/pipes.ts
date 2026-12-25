import { mulberry32 } from './symbolMatch'

/**
 * Pipe-rotation network puzzle. Openings are a bitmask: N=1, E=2, S=4, W=8.
 * Power enters tile (0,0) from the West and must leave tile (n-1,n-1) to the East.
 */
export const N = 1
export const E = 2
export const S = 4
export const W = 8

export interface PipeTile {
  /** Openings in the solved orientation. */
  mask: number
  /** Current clockwise quarter turns applied to `mask`. Solved when the effective openings equal `mask`. */
  rot: number
}

export interface PipeGrid {
  size: number
  tiles: PipeTile[]
}

/** Rotate an opening mask clockwise by `turns` quarter turns. */
export function rotateMask(mask: number, turns: number): number {
  let m = mask
  for (let i = 0; i < mod4(turns); i++) m = ((m << 1) | (m >> 3)) & 15
  return m
}
const mod4 = (n: number) => ((n % 4) + 4) % 4

export const openings = (t: PipeTile) => rotateMask(t.mask, t.rot)

const DIRS: { bit: number; opp: number; dr: number; dc: number }[] = [
  { bit: N, opp: S, dr: -1, dc: 0 },
  { bit: E, opp: W, dr: 0, dc: 1 },
  { bit: S, opp: N, dr: 1, dc: 0 },
  { bit: W, opp: E, dr: 0, dc: -1 },
]

/** Indices of tiles powered from the source (flood fill through matching openings). */
export function poweredTiles(grid: PipeGrid): Set<number> {
  const { size, tiles } = grid
  const seen = new Set<number>()
  if (!(openings(tiles[0]) & W)) return seen
  const stack = [0]
  seen.add(0)
  while (stack.length) {
    const i = stack.pop()!
    const r = Math.floor(i / size)
    const c = i % size
    const o = openings(tiles[i])
    for (const d of DIRS) {
      if (!(o & d.bit)) continue
      const nr = r + d.dr
      const nc = c + d.dc
      if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue
      const j = nr * size + nc
      if (seen.has(j) || !(openings(tiles[j]) & d.opp)) continue
      seen.add(j)
      stack.push(j)
    }
  }
  return seen
}

export function isConnected(grid: PipeGrid): boolean {
  const last = grid.size * grid.size - 1
  return poweredTiles(grid).has(last) && (openings(grid.tiles[last]) & E) !== 0
}

/** Is this tile in a correct orientation (symmetric pieces have two)? */
export const tileCorrect = (t: PipeTile) => openings(t) === t.mask

/** Return the grid with every tile turned back to its solved orientation. */
export function solvedGrid(grid: PipeGrid): PipeGrid {
  return { size: grid.size, tiles: grid.tiles.map((t) => ({ ...t, rot: 0 })) }
}

const FILLERS = [N | S, N | E, N | E | S, N | E, N | S]

/** Seeded, always-solvable scrambled board: random self-avoiding source→sink path, random fillers, random rotations. */
export function generatePipes(size: number, seed: number): PipeGrid & { path: number[] } {
  const n = Math.max(2, Math.floor(size))
  const rng = mulberry32(seed)
  const path = randomPath(n, rng)
  const masks = Array.from({ length: n * n }, () => rotateMask(FILLERS[Math.floor(rng() * FILLERS.length)], Math.floor(rng() * 4)))
  path.forEach((cell, k) => {
    const dirTo = (other: number) => {
      const dr = Math.floor(other / n) - Math.floor(cell / n)
      const dc = (other % n) - (cell % n)
      return DIRS.find((d) => d.dr === dr && d.dc === dc)!.bit
    }
    const prev = k === 0 ? W : dirTo(path[k - 1])
    const next = k === path.length - 1 ? E : dirTo(path[k + 1])
    masks[cell] = prev | next
  })
  const tiles = masks.map((mask) => ({ mask, rot: 0 }))
  for (let tries = 0; tries < 50; tries++) {
    tiles.forEach((t) => (t.rot = Math.floor(rng() * 4)))
    if (!isConnected({ size: n, tiles })) break
  }
  if (isConnected({ size: n, tiles })) tiles[0].rot = tiles[0].mask === (W | E) ? 1 : 2
  return { size: n, tiles, path }
}

/** Randomised DFS from (0,0) to (n-1,n-1); always succeeds on an open grid. */
function randomPath(n: number, rng: () => number): number[] {
  const goal = n * n - 1
  const visited = new Set<number>([0])
  const path = [0]
  const dfs = (cell: number): boolean => {
    if (cell === goal) return true
    const r = Math.floor(cell / n)
    const c = cell % n
    const order = [...DIRS]
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    // Bias toward the goal (E/S first) most of the time so paths stay reasonably compact.
    if (rng() < 0.6) order.sort((a, b) => b.dr + b.dc - (a.dr + a.dc))
    for (const d of order) {
      const nr = r + d.dr
      const nc = c + d.dc
      if (nr < 0 || nc < 0 || nr >= n || nc >= n) continue
      const j = nr * n + nc
      if (visited.has(j)) continue
      visited.add(j)
      path.push(j)
      if (dfs(j)) return true
      path.pop()
    }
    return false
  }
  dfs(0)
  return path
}
