import { useEffect, useMemo, useRef, useState } from 'react'
import { createDeck, isMatch, mulberry32 } from '../../game/puzzles/symbolMatch'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'

/** Memory pairs. Strong hint (level 3) flashes one unmatched pair. */
export function SymbolMatchPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  const pairs = def.config.kind === 'symbol-match' ? def.config.pairs : 6
  const deck = useMemo(() => createDeck(pairs, mulberry32(Date.now() & 0xffff)), [pairs])
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [open, setOpen] = useState<number[]>([])
  const [flash, setFlash] = useState<number[]>([])
  const lock = useRef(false)

  useEffect(() => {
    if (api.hintLevel < 3) return
    const i = deck.findIndex((_, k) => !matched.has(k))
    if (i < 0) return
    const j = deck.findIndex((c, k) => k !== i && c.glyph === deck[i].glyph)
    setFlash([i, j])
    const t = window.setTimeout(() => setFlash([]), 1600)
    return () => window.clearTimeout(t)
    // Only on reaching hint level 3.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.hintLevel])

  const flip = (i: number) => {
    if (lock.current || matched.has(i) || open.includes(i)) return
    services.audio.playSfx('type')
    const next = [...open, i]
    setOpen(next)
    if (next.length < 2) return
    lock.current = true
    const [a, b] = next
    if (isMatch(deck, a, b)) {
      window.setTimeout(() => {
        const m = new Set(matched)
        m.add(a)
        m.add(b)
        setMatched(m)
        setOpen([])
        lock.current = false
        api.reportCorrect()
        services.audio.playSfx('unlock')
        if (m.size === deck.length) api.solve()
      }, 250)
    } else {
      window.setTimeout(() => {
        setOpen([])
        lock.current = false
        api.reportMistake()
      }, 700)
    }
  }

  const cols = deck.length <= 12 ? 4 : 6
  return (
    <div>
      {/* Width is also capped by screen height so the whole board fits on a phone in landscape. */}
      <div
        className="mx-auto grid max-w-md gap-2 sm:gap-3 short:gap-1.5"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth: `min(28rem, calc((100dvh - 150px) * ${cols} / ${Math.ceil(deck.length / cols)}))` }}
      >
        {deck.map((c, i) => {
          const shown = matched.has(i) || open.includes(i) || flash.includes(i)
          return (
            <button
              key={c.id}
              onClick={() => flip(i)}
              aria-label={shown ? `Tile ${i + 1}: ${c.glyph}` : `Hidden tile ${i + 1}`}
              className={`flex aspect-square items-center justify-center border font-mono text-3xl transition sm:text-4xl short:text-2xl ${
                matched.has(i)
                  ? 'border-neon-green/60 bg-neon-green/10 text-neon-green'
                  : shown
                    ? 'border-neon-cyan bg-neon-cyan/15 text-neon-cyan shadow-neon'
                    : 'border-white/15 bg-white/[0.03] text-transparent hover:border-neon-cyan/50 hover:bg-neon-cyan/5'
              }`}
            >
              {shown ? c.glyph : '·'}
            </button>
          )
        })}
      </div>
      <p className="mt-4 text-center text-xs text-white/50 short:mt-1">
        {matched.size / 2} / {pairs} pairs verified
      </p>
    </div>
  )
}
