import { useCallback, useEffect, useRef, useState } from 'react'
import type { PuzzleApi, PuzzleDefinition, PuzzleKind, PuzzleResult } from '../../game/puzzles/types'
import { services } from '../../services'
import { useMission } from '../../state/missionStore'
import { Button } from '../common/Button'
import { fmtTime } from '../common/format'
import { AiPredictPuzzle } from './AiPredictPuzzle'
import { CipherPuzzle } from './CipherPuzzle'
import { DataAuditPuzzle } from './DataAuditPuzzle'
import { DeductionPuzzle } from './DeductionPuzzle'
import { LogicGatesPuzzle } from './LogicGatesPuzzle'
import { PasswordLogicPuzzle } from './PasswordLogicPuzzle'
import { PipesPuzzle } from './PipesPuzzle'
import { RecallPuzzle } from './RecallPuzzle'
import { RoutePuzzle } from './RoutePuzzle'
import { SequencePuzzle } from './SequencePuzzle'
import { SymbolMatchPuzzle } from './SymbolMatchPuzzle'
import { TimelinePuzzle } from './TimelinePuzzle'

/** Registry: puzzle kind → UI. Add a new category by adding its logic module + component here. */
const COMPONENTS: Record<PuzzleKind, (p: { def: PuzzleDefinition; api: PuzzleApi }) => JSX.Element> = {
  'symbol-match': SymbolMatchPuzzle,
  'password-logic': PasswordLogicPuzzle,
  cipher: CipherPuzzle,
  pipes: PipesPuzzle,
  route: RoutePuzzle,
  sequence: SequencePuzzle,
  recall: RecallPuzzle,
  deduction: DeductionPuzzle,
  timeline: TimelinePuzzle,
  'data-audit': DataAuditPuzzle,
  'ai-predict': AiPredictPuzzle,
  'logic-gates': LogicGatesPuzzle,
}

/**
 * Shared shell for every puzzle: instructions, timer, attempt limit, three-level hints,
 * success/failure screens and the result report back to the mission engine.
 */
export function PuzzleHost() {
  const active = useMission((s) => s.puzzle)
  const def = useMission((s) => (s.puzzle ? s.mission?.puzzles[s.puzzle.id] : undefined))
  if (!active || !def) return null
  return <PuzzleRun key={def.id + active.id} def={def} />
}

function PuzzleRun({ def }: { def: PuzzleDefinition }) {
  const finishPuzzle = useMission((s) => s.finishPuzzle)
  const [phase, setPhase] = useState<'intro' | 'play' | 'won' | 'lost'>('intro')
  const [mistakes, setMistakes] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [hintLevel, setHintLevel] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [lostReason, setLostReason] = useState<PuzzleResult['failReason']>()
  const startedAt = useRef(0)

  const result = useCallback(
    (success: boolean, failReason?: PuzzleResult['failReason']): PuzzleResult => ({
      puzzleId: def.id,
      success,
      mistakes,
      correct,
      hintLevels: Array.from({ length: hintLevel }, (_, i) => i + 1),
      timeMs: Date.now() - startedAt.current,
      failReason,
    }),
    [def.id, mistakes, correct, hintLevel],
  )

  useEffect(() => {
    if (phase !== 'play') return
    const t = window.setInterval(() => {
      const e = Date.now() - startedAt.current
      setElapsed(e)
      if (def.timeLimitSec && e >= def.timeLimitSec * 1000) {
        setLostReason('timer')
        setPhase('lost')
        services.audio.playSfx('alarm')
      }
    }, 200)
    return () => window.clearInterval(t)
  }, [phase, def.timeLimitSec])

  const api: PuzzleApi = {
    hintLevel,
    mistakes,
    reportMistake: () => {
      services.audio.playSfx('error')
      setMistakes((m) => {
        const n = m + 1
        if (def.maxAttempts && n >= def.maxAttempts) {
          setLostReason('attempts')
          setPhase('lost')
          services.audio.playSfx('alarm')
        }
        return n
      })
    },
    reportCorrect: () => setCorrect((c) => c + 1),
    solve: () => {
      services.audio.playSfx('success')
      setPhase('won')
    },
  }

  const Comp = COMPONENTS[def.config.kind]
  const timeLeft = def.timeLimitSec ? def.timeLimitSec * 1000 - elapsed : null

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-black/75 p-3 backdrop-blur-md sm:p-6 short:items-start short:p-1">
      <div className="panel rise flex w-full max-w-3xl flex-col p-5 sm:p-6 short:px-3 short:py-2">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-neon-cyan/20 pb-3 short:items-center short:pb-1">
          <div>
            <div className="label short:hidden">
              {def.category} · {def.difficulty}
            </div>
            <h2 className="font-display text-xl font-bold tracking-widest text-white short:text-sm">{def.title}</h2>
          </div>
          {phase === 'play' && (
            <div className="flex gap-5 text-right text-xs">
              {timeLeft !== null && (
                <div>
                  <div className="label short:hidden">Time</div>
                  <div className={`font-display text-lg tabular-nums short:text-sm ${timeLeft < 20000 ? 'animate-pulse text-neon-red' : 'text-white'}`}>{fmtTime(timeLeft)}</div>
                </div>
              )}
              <div>
                <div className="label">{def.maxAttempts ? 'Errors' : 'Mistakes'}</div>
                <div className={`font-display text-lg ${mistakes ? 'text-neon-amber' : 'text-white'}`}>
                  {mistakes}
                  {def.maxAttempts ? <span className="text-white/40">/{def.maxAttempts}</span> : null}
                </div>
              </div>
            </div>
          )}
        </header>

        {phase === 'intro' && (
          <div className="py-6">
            <p className="text-sm leading-relaxed text-white/80">{def.instructions}</p>
            <ul className="mt-4 space-y-1 text-xs text-white/50">
              {def.timeLimitSec && <li>⏱ Time limit: {fmtTime(def.timeLimitSec * 1000)}</li>}
              {def.maxAttempts && <li>⚠ Fails after {def.maxAttempts} errors — and so does the mission.</li>}
              <li>? Three hints available. Each costs score, never the mission.</li>
            </ul>
            <div className="mt-6 flex gap-3">
              <Button
                onClick={() => {
                  startedAt.current = Date.now()
                  setPhase('play')
                }}
              >
                Begin
              </Button>
              <Button variant="ghost" onClick={() => finishPuzzle(result(false, 'abandoned'))}>
                Not yet
              </Button>
            </div>
          </div>
        )}

        {phase === 'play' && (
          <>
            <div className="py-5 short:py-2">
              <Comp def={def} api={api} />
            </div>
            <footer className="border-t border-neon-cyan/20 pt-3 short:pt-1.5">
              {hintLevel > 0 && (
                <ol className="mb-3 space-y-1 text-xs">
                  {def.hints.slice(0, hintLevel).map((h, i) => (
                    <li key={i} className="text-neon-amber/90">
                      <span className="text-white/40">{['General', 'Specific', 'Strong'][i]} hint · </span>
                      {h}
                    </li>
                  ))}
                </ol>
              )}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="ghost"
                  className="px-3 text-xs short:py-1.5"
                  disabled={hintLevel >= 3}
                  onClick={() => {
                    services.audio.playSfx('notify')
                    setHintLevel((h) => Math.min(3, h + 1))
                  }}
                >
                  {hintLevel >= 3 ? 'No more hints' : `Hint ${hintLevel + 1}/3 (−${[50, 100, 200][hintLevel]} score)`}
                </Button>
                <Button variant="ghost" className="ml-auto px-3 text-xs short:py-1.5" onClick={() => finishPuzzle(result(false, 'abandoned'))}>
                  Disconnect
                </Button>
              </div>
            </footer>
          </>
        )}

        {phase === 'won' && (
          <div className="py-8 text-center">
            <div className="glitch font-display text-3xl font-black tracking-[0.2em] text-neon-green">ACCESS GRANTED</div>
            <p className="mt-2 text-sm text-white/60">
              {fmtTime(Date.now() - startedAt.current)} · {mistakes} mistake{mistakes === 1 ? '' : 's'} · {hintLevel} hint{hintLevel === 1 ? '' : 's'}
            </p>
            <Button className="mt-6" onClick={() => finishPuzzle(result(true))}>
              Continue
            </Button>
          </div>
        )}

        {phase === 'lost' && (
          <div className="py-8 text-center">
            <div className="glitch font-display text-3xl font-black tracking-[0.2em] text-neon-red">LOCKED OUT</div>
            <p className="mt-2 text-sm text-white/60">{lostReason === 'timer' ? 'The puzzle timer expired.' : 'Too many errors. Security has flagged the intrusion.'}</p>
            <Button variant="magenta" className="mt-6" onClick={() => finishPuzzle(result(false, lostReason))}>
              Continue
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
