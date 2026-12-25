import { useState } from 'react'
import { eliminateWrong, isCorrectChoice } from '../../game/puzzles/deduction'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

/** Answer each question from gathered evidence. Strong hint eliminates one wrong option per question. */
export function DeductionPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'deduction') throw new Error('wrong puzzle kind')
  const { questions } = def.config
  const [idx, setIdx] = useState(0)
  const [wrong, setWrong] = useState<number[]>([])
  const [answered, setAnswered] = useState(false)
  const q = questions[idx]
  if (!q) return <div />
  const hinted = api.hintLevel >= 3 && !answered ? eliminateWrong(q, wrong) : null

  const choose = (i: number) => {
    if (answered) return
    if (isCorrectChoice(q, i)) {
      services.audio.playSfx('unlock')
      api.reportCorrect()
      setAnswered(true)
      if (!q.explain) window.setTimeout(next, 450)
    } else {
      setWrong((w) => [...w, i])
      api.reportMistake()
    }
  }
  const next = () => {
    if (idx + 1 >= questions.length) return api.solve()
    setIdx(idx + 1)
    setWrong([])
    setAnswered(false)
  }

  return (
    <div>
      <div className="label mb-2">
        Question {idx + 1} / {questions.length}
      </div>
      <p className="mb-4 text-sm leading-relaxed text-white short:mb-2">{q.prompt}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.options.map((o, i) => {
          const out = wrong.includes(i) || hinted === i
          const right = answered && i === q.answer
          return (
            <button
              key={i}
              disabled={out || answered}
              onClick={() => choose(i)}
              className={`min-h-[44px] border px-3 py-2 text-left text-sm transition ${right ? 'border-neon-green bg-neon-green/10 text-neon-green' : out ? 'border-white/10 text-white/25 line-through' : 'border-neon-cyan/40 text-white/90 hover:bg-neon-cyan/10 disabled:opacity-50'}`}
            >
              <span className="mr-2 font-display text-xs text-neon-cyan/70">{String.fromCharCode(65 + i)}</span>
              {o}
            </button>
          )
        })}
      </div>
      {answered && q.explain && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="flex-1 border-l-2 border-neon-green/60 pl-2 text-xs text-white/70">{q.explain}</p>
          <Button onClick={next}>{idx + 1 >= questions.length ? 'Conclude' : 'Next'}</Button>
        </div>
      )}
    </div>
  )
}
