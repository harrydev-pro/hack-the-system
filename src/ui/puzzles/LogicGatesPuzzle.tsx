import { useMemo, useState } from 'react'
import { evaluateAll, evaluateCircuit, solveCircuit } from '../../game/puzzles/logicGates'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

const bit = (v: boolean) => (v ? '1' : '0')

/** Toggle inputs so the output matches the target, then transmit. Intermediate gates show live values; the output stays hidden until transmit. Strong hint reveals one correct input. */
export function LogicGatesPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'logic-gates') throw new Error('wrong puzzle kind')
  const cfg = def.config
  const [vals, setVals] = useState<Record<string, boolean>>(() => Object.fromEntries(cfg.inputs.map((n) => [n, false])))
  const [msg, setMsg] = useState<string | null>(null)
  const live = useMemo(() => evaluateAll(cfg, vals), [cfg, vals])
  const solution = useMemo(() => (api.hintLevel >= 3 ? solveCircuit(cfg) : null), [cfg, api.hintLevel])
  const hintInput = solution ? cfg.inputs[0] : null

  const transmit = () => {
    if (evaluateCircuit(cfg, vals) === cfg.target) {
      api.reportCorrect()
      api.solve()
      return
    }
    setMsg(`Output was ${bit(!cfg.target)} — target ${bit(cfg.target)}. Signal rejected.`)
    api.reportMistake()
  }

  return (
    // Phones in landscape: inputs and Transmit on the left, the circuit on the right.
    <div className="short:grid short:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] short:items-start short:gap-x-5">
      <div className="label mb-2 short:col-start-1 short:row-start-1 short:mb-1">Inputs</div>
      <div className="flex flex-wrap gap-2 short:col-start-1 short:row-start-2">
        {cfg.inputs.map((n) => (
          <button
            key={n}
            onClick={() => {
              services.audio.playSfx('switch')
              setVals((v) => ({ ...v, [n]: !v[n] }))
              setMsg(null)
            }}
            aria-pressed={vals[n]}
            className={`min-h-[44px] min-w-[64px] border px-3 font-display text-sm transition ${vals[n] ? 'border-neon-green bg-neon-green/15 text-neon-green shadow-neon' : 'border-white/20 text-white/60'} ${hintInput === n ? 'outline outline-2 outline-offset-2 outline-neon-amber' : ''}`}
          >
            {n} = {bit(vals[n])}
          </button>
        ))}
      </div>
      {hintInput && solution && (
        <p className="mt-2 text-xs text-neon-amber short:col-start-1 short:row-start-3">
          Hint: input {hintInput} should be {bit(solution[hintInput])}.
        </p>
      )}

      <div className="label mb-2 mt-4 short:col-start-2 short:row-start-1 short:mb-1 short:mt-0">Circuit</div>
      <ul className="space-y-1 font-mono text-sm short:col-start-2 short:row-span-5 short:row-start-2 short:space-y-0.5 short:text-xs">
        {cfg.gates.map((g) => {
          const isOut = g.id === cfg.output
          return (
            <li key={g.id} className={`flex flex-wrap items-center gap-2 border-l-2 pl-2 ${isOut ? 'border-neon-magenta' : 'border-neon-cyan/40'}`}>
              <span className={isOut ? 'text-neon-magenta' : 'text-white'}>{g.id}</span>
              <span className="text-white/40">=</span>
              <span className="text-neon-cyan">{g.op}</span>
              <span className="text-white/70">({g.in.join(', ')})</span>
              <span className="ml-auto pr-2">{isOut ? <span className="text-white/40">→ ?</span> : <span className={live[g.id] ? 'text-neon-green' : 'text-white/40'}>→ {bit(live[g.id])}</span>}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-white/60 short:col-start-1 short:row-start-4 short:mt-2">
        Required output <span className="font-mono text-neon-magenta">{cfg.output}</span> = <span className="font-display text-neon-magenta">{bit(cfg.target)}</span>
      </p>
      {msg && <p className="mt-2 text-xs text-neon-red/80 short:col-start-1 short:row-start-5">{msg}</p>}
      <Button className="mt-4 short:col-start-1 short:row-start-6 short:mt-2 short:justify-self-start" onClick={transmit}>
        Transmit
      </Button>
    </div>
  )
}
