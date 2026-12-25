/**
 * Network maze routing. 'S' start, 'E' exit, '.' open, '#' blocked, 'F' firewall (costs 2),
 * '>' '<' '^' 'v' one-way cells that may only be LEFT in the arrow direction.
 */
export type Cell = [row: number, col: number]

export interface ParsedRoute {
  cells: string[][]
  rows: number
  cols: number
  start: Cell
  end: Cell
}

export function parseRoute(grid: string[]): ParsedRoute {
  const cells = grid.map((r) => r.split(''))
  const rows = cells.length
  const cols = Math.max(0, ...cells.map((r) => r.length))
  let start: Cell = [-1, -1]
  let end: Cell = [-1, -1]
  cells.forEach((row, r) =>
    row.forEach((ch, c) => {
      if (ch === 'S') start = [r, c]
      if (ch === 'E') end = [r, c]
    }),
  )
  return { cells, rows, cols, start, end }
}

const ARROWS: Record<string, [number, number]> = { '>': [0, 1], '<': [0, -1], '^': [-1, 0], v: [1, 0] }
const STEPS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
]

export const cellAt = (p: ParsedRoute, [r, c]: Cell) => p.cells[r]?.[c]
export const enterCost = (ch: string | undefined) => (ch === 'F' ? 2 : 1)

/** Can you legally step from `a` to `b` (adjacent, in bounds, not blocked, honours one-way)? */
export function canStep(p: ParsedRoute, a: Cell, b: Cell): boolean {
  const dr = b[0] - a[0]
  const dc = b[1] - a[1]
  if (Math.abs(dr) + Math.abs(dc) !== 1) return false
  const to = cellAt(p, b)
  if (to === undefined || to === '#' || to === ' ') return false
  const arrow = ARROWS[cellAt(p, a) ?? '']
  if (arrow && (arrow[0] !== dr || arrow[1] !== dc)) return false
  return true
}

/** Total cost of a path, or null if illegal (must start on S, end on E). */
export function pathCost(grid: string[] | ParsedRoute, path: Cell[]): number | null {
  const p = Array.isArray(grid) ? parseRoute(grid) : grid
  if (path.length < 2) return null
  if (cellAt(p, path[0]) !== 'S' || cellAt(p, path[path.length - 1]) !== 'E') return null
  let cost = 0
  for (let i = 1; i < path.length; i++) {
    if (!canStep(p, path[i - 1], path[i])) return null
    cost += enterCost(cellAt(p, path[i]))
  }
  return cost
}

function neighbours(p: ParsedRoute, a: Cell): Cell[] {
  return STEPS.map(([dr, dc]): Cell => [a[0] + dr, a[1] + dc]).filter((b) => canStep(p, a, b))
}

/** Generic Dijkstra (grids are tiny, so a linear-scan priority queue is fine). */
function dijkstra(p: ParsedRoute, from: Cell, edges: (c: Cell) => { to: Cell; cost: number }[]): number[][] {
  const dist = Array.from({ length: p.rows }, () => Array(p.cols).fill(Infinity) as number[])
  const done = new Set<string>()
  dist[from[0]][from[1]] = 0
  for (;;) {
    let best: Cell | null = null
    for (let r = 0; r < p.rows; r++)
      for (let c = 0; c < p.cols; c++)
        if (!done.has(`${r},${c}`) && dist[r][c] < Infinity && (!best || dist[r][c] < dist[best[0]][best[1]])) best = [r, c]
    if (!best) return dist
    done.add(`${best[0]},${best[1]}`)
    for (const { to, cost } of edges(best)) {
      const d = dist[best[0]][best[1]] + cost
      if (d < dist[to[0]][to[1]]) dist[to[0]][to[1]] = d
    }
  }
}

/** Cheapest S→E cost, or null when unreachable. */
export function bestRouteCost(grid: string[] | ParsedRoute): number | null {
  const p = Array.isArray(grid) ? parseRoute(grid) : grid
  if (p.start[0] < 0 || p.end[0] < 0) return null
  const dist = dijkstra(p, p.start, (c) => neighbours(p, c).map((to) => ({ to, cost: enterCost(cellAt(p, to)) })))
  const d = dist[p.end[0]][p.end[1]]
  return d === Infinity ? null : d
}

/** Remaining cost from every cell to E (reverse Dijkstra). Infinity = cannot reach E. */
export function distancesToExit(grid: string[] | ParsedRoute): number[][] {
  const p = Array.isArray(grid) ? parseRoute(grid) : grid
  return dijkstra(p, p.end, (v) =>
    STEPS.map(([dr, dc]): Cell => [v[0] + dr, v[1] + dc])
      .filter((u) => cellAt(p, u) !== undefined && canStep(p, u, v))
      .map((u) => ({ to: u, cost: enterCost(cellAt(p, v)) })),
  )
}

/** Best next cell from `at`, skipping cells in `avoid` (for the strong hint). */
export function nextOptimalStep(p: ParsedRoute, at: Cell, avoid: Cell[] = []): Cell | null {
  const toExit = distancesToExit(p)
  let best: Cell | null = null
  let bestCost = Infinity
  for (const n of neighbours(p, at)) {
    if (avoid.some((a) => a[0] === n[0] && a[1] === n[1])) continue
    const c = enterCost(cellAt(p, n)) + toExit[n[0]][n[1]]
    if (c < bestCost) {
      bestCost = c
      best = n
    }
  }
  return best
}
