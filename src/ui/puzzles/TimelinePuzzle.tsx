import { useEffect, useMemo, useState } from 'react'
import { correctSlots, isOrdered, shuffleEvents } from '../../game/puzzles/timeline'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'
import { Mini } from './CipherPuzzle'

/** Order events chronologically: tap one event then another to swap, or use ↑/↓. Strong hint locks the first event. */
export function TimelinePuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'timeline') throw new Error('wrong puzzle kind')
  const { prompt, events, seed } = def.config
  const correct = useMemo(() => events.map((_, i) => i), [events])
  const [order, setOrder] = useState<number[]>(() => shuffleEvents(correct, seed))
  const [sel, setSel] = useState<number | null>(null)
  const [lockFirst, setLockFirst] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    if (api.hintLevel < 3) return
    setOrder((o) => [0, ...o.filter((x) => x !== 0)])
    setLockFirst(true)
    setSel(null)
  }, [api.hintLevel])

  const locked = (slot: number) => lockFirst && slot === 0
  const swap = (a: number, b: number) => {
    if (locked(a) || locked(b) || b < 0 || b >= order.length) return
    services.audio.playSfx('switch')
    setOrder((o) => {
      const n = [...o]
      ;[n[a], n[b]] = [n[b], n[a]]
      return n
    })
    setFeedback(null)
  }
  const tap = (slot: number) => {
    if (locked(slot)) return
    if (sel === null) return setSel(slot)
    if (sel !== slot) swap(sel, slot)
    setSel(null)
  }
  const verify = () => {
    if (isOrdered(order, correct)) {
      api.reportCorrect()
      api.solve()
      return
    }
    setFeedback(`${correctSlots(order, correct)} of ${order.length} events are in the right position.`)
    api.reportMistake()
  }

  return (
    <div>
      <p className="mb-3 text-sm text-white/80 short:mb-1 short:text-xs">{prompt}</p>
      <ol className="space-y-1.5 short:space-y-1">
        {order.map((e, slot) => (
          <li key={e} className="flex items-stretch gap-1.5">
            <span className="flex w-7 items-center justify-center font-display text-xs text-white/40">{slot + 1}</span>
            <button
              onClick={() => tap(slot)}
              className={`min-h-[44px] flex-1 border px-3 py-1.5 text-left text-sm transition short:min-h-[32px] short:py-0.5 short:text-xs ${
                locked(slot) ? 'border-neon-amber/60 bg-neon-amber/10 text-neon-amber' : sel === slot ? 'border-neon-magenta bg-neon-magenta/15 text-white' : 'border-neon-cyan/30 text-white/90 hover:bg-neon-cyan/5'
              }`}
            >
              {locked(slot) && '🔒 '}
              {events[e]}
            </button>
            <Mini onClick={() => swap(slot, slot - 1)} disabled={slot === 0 || locked(slot) || locked(slot - 1)} label="Move earlier">↑</Mini>
            <Mini onClick={() => swap(slot, slot + 1)} disabled={slot === order.length - 1 || locked(slot)} label="Move later">↓</Mini>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-white/40 short:hidden">{sel !== null ? 'Now tap the slot to swap with.' : 'Tap two events to swap them, or use the arrows.'}</p>
      {feedback && <p className="mt-2 text-xs text-neon-amber">{feedback}</p>}
      <Button className="mt-4 short:mt-2" onClick={verify}>
        Verify order
      </Button>
    </div>
  )
}
