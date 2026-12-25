import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { checkRecall, recallGlyphs, recallSequence } from '../../game/puzzles/recall'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

/** Watch the symbols flash, then tap them back in order. Each round adds one. Strong hint offers one replay. */
export function RecallPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'recall') throw new Error('wrong puzzle kind')
  const { rounds, startLength, symbols, seed } = def.config
  const glyphs = useMemo(() => recallGlyphs(symbols), [symbols])
  const full = useMemo(() => recallSequence(seed, startLength + rounds - 1, glyphs.length), [seed, startLength, rounds, glyphs.length])
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState<'show' | 'input' | 'between'>('show')
  const [lit, setLit] = useState<number | null>(null)
  const [input, setInput] = useState<number[]>([])
  const [replayUsed, setReplayUsed] = useState(false)
  const [showId, setShowId] = useState(0)
  const timers = useRef<number[]>([])
  const seq = full.slice(0, startLength + round)

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }

  const play = useCallback(() => {
    clear()
    setPhase('show')
    setInput([])
    setLit(null)
    const on = 650
    const off = 220
    seq.forEach((s, i) => {
      timers.current.push(window.setTimeout(() => (setLit(s), services.audio.playSfx('type')), 500 + i * (on + off)))
      timers.current.push(window.setTimeout(() => setLit(null), 500 + i * (on + off) + on))
    })
    timers.current.push(window.setTimeout(() => setPhase('input'), 500 + seq.length * (on + off)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seq.join(',')])

  useEffect(() => {
    play()
    return clear
  }, [play, showId])

  const tap = (g: number) => {
    if (phase !== 'input') return
    const next = [...input, g]
    const r = checkRecall(seq, next)
    setLit(g)
    timers.current.push(window.setTimeout(() => setLit(null), 180))
    if (r === 'wrong') {
      api.reportMistake()
      setPhase('between')
      timers.current.push(window.setTimeout(() => setShowId((x) => x + 1), 900))
      return
    }
    services.audio.playSfx('type')
    setInput(next)
    if (r === 'done') {
      api.reportCorrect()
      services.audio.playSfx('unlock')
      setPhase('between')
      if (round + 1 >= rounds) timers.current.push(window.setTimeout(() => api.solve(), 500))
      else timers.current.push(window.setTimeout(() => setRound((x) => x + 1), 700))
    }
  }

  const cols = glyphs.length <= 4 ? 2 : glyphs.length <= 9 ? 3 : 4
  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="label">
          Round {round + 1} / {rounds} · {seq.length} symbols
        </span>
        <span className={phase === 'input' ? 'text-neon-green' : 'text-neon-amber'}>{phase === 'show' ? 'Watch…' : phase === 'input' ? `Repeat (${input.length}/${seq.length})` : '…'}</span>
      </div>
      <div className="mx-auto grid max-w-xs gap-2 short:max-w-[220px]" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {glyphs.map((g, i) => (
          <button
            key={i}
            onClick={() => tap(i)}
            disabled={phase !== 'input'}
            aria-label={`Symbol ${i + 1}`}
            className={`flex aspect-square min-h-[44px] items-center justify-center border font-mono text-3xl transition short:text-2xl ${lit === i ? 'border-neon-magenta bg-neon-magenta/25 text-white shadow-magenta' : 'border-neon-cyan/30 bg-white/[0.03] text-neon-cyan/70'}`}
          >
            {g}
          </button>
        ))}
      </div>
      {api.hintLevel >= 3 && !replayUsed && phase === 'input' && (
        <div className="mt-3 text-center">
          <Button
            variant="ghost"
            className="px-3 text-xs"
            onClick={() => {
              setReplayUsed(true)
              play()
            }}
          >
            Replay sequence (hint)
          </Button>
        </div>
      )}
    </div>
  )
}
