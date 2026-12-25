import { useEffect, useMemo, useState } from 'react'
import { E, generatePipes, isConnected, N, openings, poweredTiles, S, tileCorrect, W } from '../../game/puzzles/pipes'
import type { PipeGrid } from '../../game/puzzles/pipes'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'

/** Rotate tiles to route power from the source (top-left, from the left) to the sink (bottom-right, to the right). Strong hint locks one correct tile. */
export function PipesPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'pipes') throw new Error('wrong puzzle kind')
  const { size, seed } = def.config
  const initial = useMemo(() => generatePipes(size, seed), [size, seed])
  const [grid, setGrid] = useState<PipeGrid>(() => ({ size: initial.size, tiles: initial.tiles.map((t) => ({ ...t })) }))
  const [locked, setLocked] = useState<Set<number>>(new Set())
  const [done, setDone] = useState(false)
  const powered = useMemo(() => poweredTiles(grid), [grid])
  const n = grid.size

  useEffect(() => {
    if (api.hintLevel < 3 || done) return
    const i = initial.path.find((k) => !locked.has(k) && !tileCorrect(grid.tiles[k])) ?? initial.path.find((k) => !locked.has(k))
    if (i === undefined) return
    setGrid((g) => ({ ...g, tiles: g.tiles.map((t, k) => (k === i ? { ...t, rot: 0 } : t)) }))
    setLocked((l) => new Set(l).add(i))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.hintLevel])

  useEffect(() => {
    if (done || !isConnected(grid)) return
    setDone(true)
    services.audio.playSfx('unlock')
    const t = window.setTimeout(() => api.solve(), 500)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid])

  const rotate = (i: number) => {
    if (done || locked.has(i)) return
    services.audio.playSfx('switch')
    setGrid((g) => ({ ...g, tiles: g.tiles.map((t, k) => (k === i ? { ...t, rot: (t.rot + 1) % 4 } : t)) }))
  }

  return (
    <div>
      <div className="mx-auto flex w-full items-center justify-center gap-1" style={{ maxWidth: `min(${n * 64 + 60}px, calc(100dvh - 116px + 60px))` }}>
        <span className="self-start pt-3 font-display text-[10px] text-neon-green short:pt-1">SRC▶</span>
        <div className="grid flex-1 gap-1 short:gap-0.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {grid.tiles.map((t, i) => {
            const on = powered.has(i)
            return (
              <button
                key={i}
                onClick={() => rotate(i)}
                aria-label={`Tile row ${Math.floor(i / n) + 1} column ${(i % n) + 1}${locked.has(i) ? ', locked' : ''}`}
                className={`aspect-square min-h-[40px] border short:min-h-0 transition ${locked.has(i) ? 'border-neon-amber/70 bg-neon-amber/10' : on ? 'border-neon-green/50 bg-neon-green/5' : 'border-white/15 bg-white/[0.03] hover:border-neon-cyan/50'}`}
              >
                <PipeGlyph mask={openings(t)} on={on} />
              </button>
            )
          })}
        </div>
        <span className="self-end pb-3 font-display text-[10px] text-neon-magenta short:pb-1">▶SINK</span>
      </div>
      <p className="mt-3 text-center text-xs text-white/50 short:hidden">{done ? 'Link established.' : 'Tap a tile to rotate it. Powered segments glow green.'}</p>
    </div>
  )
}

function PipeGlyph({ mask, on }: { mask: number; on: boolean }) {
  const c = on ? '#3dff9a' : '#22e4ff'
  const seg = (bit: number, x: number, y: number) => (mask & bit ? <line x1="50" y1="50" x2={x} y2={y} stroke={c} strokeWidth="16" strokeLinecap="square" /> : null)
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden>
      {seg(N, 50, 0)}
      {seg(E, 100, 50)}
      {seg(S, 50, 100)}
      {seg(W, 0, 50)}
      <circle cx="50" cy="50" r="11" fill={c} opacity={on ? 1 : 0.6} />
    </svg>
  )
}
