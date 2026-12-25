import { useState } from 'react'
import { checkSequenceAnswer, wrongOptionIndex } from '../../game/puzzles/sequence'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

/** Complete each sequence (multiple choice or typed). Strong hint eliminates one wrong option. */
export function SequencePuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'sequence') throw new Error('wrong puzzle kind')
  const { items } = def.config
  const [idx, setIdx] = useState(0)
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState<number[]>([])
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null)
  const item = items[idx]
  if (!item) return <div />
  const hinted = api.hintLevel >= 3 && item.options ? wrongOptionIndex(item.options, item.answer, wrong) : null

  const answer = (given: string, optionIndex?: number) => {
    if (!given.trim()) return
    if (checkSequenceAnswer(item, given)) {
      services.audio.playSfx('unlock')
      api.reportCorrect()
      setFlash('ok')
      window.setTimeout(() => {
        setFlash(null)
        if (idx + 1 >= items.length) api.solve()
        else {
          setIdx(idx + 1)
          setTyped('')
          setWrong([])
        }
      }, 450)
    } else {
      if (optionIndex !== undefined) setWrong((w) => [...w, optionIndex])
      setTyped('')
      setFlash('bad')
      window.setTimeout(() => setFlash(null), 450)
      api.reportMistake()
    }
  }

  return (
    <div>
      <div className="label mb-2">
        Sequence {idx + 1} / {items.length}
      </div>
      {item.prompt && <p className="mb-3 text-sm text-white/80">{item.prompt}</p>}
      <div className={`flex flex-wrap items-center justify-center gap-2 border p-4 transition short:p-2 ${flash === 'ok' ? 'border-neon-green' : flash === 'bad' ? 'border-neon-red' : 'border-neon-cyan/20'}`}>
        {item.seq.map((s, i) => (
          <span key={i} className="min-w-[2.75rem] border border-neon-cyan/40 bg-neon-cyan/5 px-2 py-2 text-center font-mono text-lg text-neon-cyan short:py-1">
            {s}
          </span>
        ))}
        <span className="min-w-[2.75rem] animate-pulse border border-neon-magenta/60 px-2 py-2 text-center font-mono text-lg text-neon-magenta short:py-1">?</span>
      </div>
      {item.options ? (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {item.options.map((o, i) => {
            const out = wrong.includes(i) || hinted === i
            return (
              <button key={i} disabled={out} onClick={() => answer(o, i)} className="min-h-[44px] border border-neon-cyan/40 font-mono text-neon-cyan transition hover:bg-neon-cyan/10 disabled:border-white/10 disabled:text-white/20 disabled:line-through">
                {o}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="mt-4 flex gap-2">
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && answer(typed)}
            aria-label="Next element"
            placeholder="Next element"
            className="min-h-[44px] min-w-0 flex-1 border border-neon-cyan/40 bg-black/50 px-3 font-mono text-white outline-none focus:border-neon-cyan"
          />
          <Button onClick={() => answer(typed)} disabled={!typed.trim()}>
            Submit
          </Button>
        </div>
      )}
    </div>
  )
}
