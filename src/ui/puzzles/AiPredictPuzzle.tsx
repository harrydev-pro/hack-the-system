import { useMemo, useRef, useState } from 'react'
import { checkPrediction, generateRound } from '../../game/puzzles/aiPredict'
import type { PredictRound } from '../../game/puzzles/aiPredict'
import { mulberry32 } from '../../game/puzzles/symbolMatch'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

/** Predict AURA's next number. Correct answers raise the rule level; wrong ones show the answer and generate a fresh round. Strong hint names the rule family. */
export function AiPredictPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'ai-predict') throw new Error('wrong puzzle kind')
  const { rounds, seed } = def.config
  const rng = useRef(mulberry32(seed))
  const first = useMemo(() => generateRound(0, rng.current), [])
  const [round, setRound] = useState<PredictRound>(first)
  const [level, setLevel] = useState(0)
  const [solved, setSolved] = useState(0)
  const [typed, setTyped] = useState('')
  const [log, setLog] = useState<string | null>(null)

  const submit = () => {
    if (!typed.trim()) return
    if (checkPrediction(round, typed)) {
      services.audio.playSfx('unlock')
      api.reportCorrect()
      const n = solved + 1
      setSolved(n)
      setLog(`Correct — ${round.answer}. AURA escalates.`)
      if (n >= rounds) return api.solve()
      setLevel(level + 1)
      setRound(generateRound(level + 1, rng.current))
    } else {
      setLog(`Wrong — AURA expected ${round.answer}. New sequence generated.`)
      api.reportMistake()
      setRound(generateRound(level, rng.current))
    }
    setTyped('')
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="label">
          Prediction {solved + 1} / {rounds}
        </span>
        <span className="font-display text-neon-magenta">AURA · rule level {level + 1}</span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 border border-neon-magenta/30 bg-neon-magenta/5 p-4 short:p-2">
        {round.seq.map((x, i) => (
          <span key={i} className="min-w-[3rem] border border-neon-magenta/40 px-2 py-2 text-center font-mono text-lg text-white short:py-1">
            {x}
          </span>
        ))}
        <span className="min-w-[3rem] animate-pulse border border-neon-cyan px-2 py-2 text-center font-mono text-lg text-neon-cyan short:py-1">?</span>
      </div>
      {api.hintLevel >= 3 && <p className="mt-2 text-center text-xs text-neon-amber">Rule family: {round.family}</p>}
      <div className="mt-4 flex gap-2">
        <input
          value={typed}
          inputMode="numeric"
          onChange={(e) => setTyped(e.target.value.replace(/[^\d-]/g, ''))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          aria-label="Next number"
          placeholder="Next number"
          className="min-h-[44px] min-w-0 flex-1 border border-neon-cyan/40 bg-black/50 px-3 font-mono text-white outline-none focus:border-neon-cyan"
        />
        <Button onClick={submit} disabled={!typed.trim()}>
          Predict
        </Button>
      </div>
      {log && <p className="mt-2 text-xs text-white/60">{log}</p>}
    </div>
  )
}
