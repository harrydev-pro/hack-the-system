import { useMemo, useState } from 'react'
import { canStep, cellAt, enterCost, nextOptimalStep, parseRoute } from '../../game/puzzles/route'
import type { Cell } from '../../game/puzzles/route'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

const SHOW: Record<string, string> = { '>': '→', '<': '←', '^': '↑', v: '↓', F: 'FW', S: 'S', E: 'E', '#': '', '.': '' }
const eq = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1]

/** Build a route by tapping adjacent cells. Reaching E within budget solves; over budget is a mistake. Strong hint shows the next optimal step. */
export function RoutePuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'route') throw new Error('wrong puzzle kind')
  const { grid, maxMoves } = def.config
  const p = useMemo(() => parseRoute(grid), [grid])
  const [path, setPath] = useState<Cell[]>([p.start])
  const [msg, setMsg] = useState<string | null>(null)
  const head = path[path.length - 1]
  const cost = path.slice(1).reduce((s, c) => s + enterCost(cellAt(p, c)), 0)
  const hint = api.hintLevel >= 3 && !eq(head, p.end) ? nextOptimalStep(p, head, path) : null

  const tap = (c: Cell) => {
    if (path.length > 1 && eq(c, head)) {
      setPath(path.slice(0, -1))
      return
    }
    if (path.some((x) => eq(x, c)) || !canStep(p, head, c)) {
      services.audio.playSfx('error')
      setMsg('<>^v'.includes(cellAt(p, head) ?? '.') ? 'One-way node: you can only leave in the arrow direction.' : 'Not a legal hop from the current node.')
      return
    }
    services.audio.playSfx('type')
    setMsg(null)
    const next = [...path, c]
    const nextCost = cost + enterCost(cellAt(p, c))
    if (!eq(c, p.end)) return setPath(next)
    if (nextCost <= maxMoves) {
      setPath(next)
      api.reportCorrect()
      api.solve()
    } else {
      setMsg(`Route cost ${nextCost} exceeds the ${maxMoves}-move budget. Trace reset.`)
      setPath([p.start])
      api.reportMistake()
    }
  }

  return (
    // Phones in landscape: grid on the left, sized from the screen height; status and buttons on the right.
    <div className="short:grid short:grid-cols-[minmax(0,1fr)_11rem] short:items-center short:gap-x-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs short:col-start-2 short:row-start-1 short:mb-1 short:flex-col short:items-start">
        <span className="font-mono">
          Cost <span className={cost > maxMoves ? 'text-neon-red' : 'text-neon-cyan'}>{cost}</span>
          <span className="text-white/40"> / {maxMoves}</span>
        </span>
        <span className="text-white/40">FW = firewall (2) · arrows = one-way exit</span>
      </div>
      <div
        className="mx-auto grid w-full gap-1 short:col-start-1 short:row-span-3 short:row-start-1 short:gap-0.5"
        style={{ gridTemplateColumns: `repeat(${p.cols}, minmax(0, 1fr))`, maxWidth: `min(${p.cols * 56}px, calc((100dvh - 130px) * ${p.cols} / ${p.cells.length}))` }}
      >
        {p.cells.flatMap((row, r) =>
          Array.from({ length: p.cols }, (_, c) => {
            const ch = row[c] ?? '#'
            const cell: Cell = [r, c]
            const inPath = path.findIndex((x) => eq(x, cell))
            const isHead = eq(cell, head)
            const isHint = hint && eq(hint, cell)
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => ch !== '#' && tap(cell)}
                disabled={ch === '#'}
                aria-label={`Row ${r + 1} column ${c + 1} ${ch === '#' ? 'blocked' : ch}`}
                className={`flex aspect-square min-h-[40px] items-center short:min-h-0 justify-center border font-display text-xs transition ${
                  ch === '#'
                    ? 'cursor-not-allowed border-transparent bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.10)_0_3px,transparent_3px_8px)] opacity-70'
                    : isHead
                      ? 'border-neon-cyan bg-neon-cyan/25 text-white shadow-neon'
                      : inPath >= 0
                        ? 'border-neon-cyan/60 bg-neon-cyan/10 text-neon-cyan'
                        : isHint
                          ? 'animate-pulse border-neon-amber bg-neon-amber/20 text-neon-amber'
                          : ch === 'F'
                            ? 'border-neon-red/50 bg-neon-red/10 text-neon-red'
                            : ch === 'E'
                              ? 'border-neon-green/60 text-neon-green'
                              : 'border-white/30 bg-white/[0.08] text-neon-magenta'
                }`}
              >
                {SHOW[ch] ?? ch}
              </button>
            )
          }),
        )}
      </div>
      {msg && <p className="mt-2 text-center text-xs text-neon-amber short:col-start-2 short:row-start-2 short:mt-1 short:text-left">{msg}</p>}
      <div className="mt-3 flex justify-center gap-2 short:col-start-2 short:row-start-3 short:mt-1 short:flex-col">
        <Button variant="ghost" className="px-3 text-xs" disabled={path.length < 2} onClick={() => setPath(path.slice(0, -1))}>
          Undo
        </Button>
        <Button variant="ghost" className="px-3 text-xs" disabled={path.length < 2} onClick={() => setPath([p.start])}>
          Reset
        </Button>
      </div>
    </div>
  )
}
