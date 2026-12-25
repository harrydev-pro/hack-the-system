import { useCallback, useEffect, useState } from 'react'
import { failedRules } from '../../game/puzzles/passwordLogic'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { useGame } from '../../state/gameStore'

/** Keypad terminal. Lists only rules whose clue document the player has read. */
export function PasswordLogicPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'password-logic') throw new Error('wrong puzzle kind')
  const { length, rules } = def.config
  const docs = useGame((s) => s.save?.documents ?? [])
  const [code, setCode] = useState('')
  const [log, setLog] = useState<{ code: string; broken: number }[]>([])
  const [shake, setShake] = useState(false)

  const press = useCallback(
    (d: string) => {
      services.audio.playSfx('type')
      setCode((c) => (c.length < length ? c + d : c))
    },
    [length],
  )

  const submit = useCallback(() => {
    if (code.length !== length) return
    const broken = failedRules(code, length, rules)
    if (broken.length === 0) {
      api.reportCorrect()
      api.solve()
      return
    }
    setLog((l) => [{ code, broken: broken.length }, ...l].slice(0, 5))
    setShake(true)
    window.setTimeout(() => setShake(false), 400)
    setCode('')
    api.reportMistake()
  }, [code, length, rules, api])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') setCode((c) => c.slice(0, -1))
      else if (e.key === 'Enter') submit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, submit])

  const known = rules.filter((r) => !r.doc || docs.includes(r.doc))

  return (
    <div className="grid gap-6 sm:grid-cols-2 short:gap-4">
      <div>
        <div className="label mb-2">Recovered rules</div>
        <ol className="space-y-1.5 text-sm">
          {known.map((r, i) => (
            <li key={i} className="border-l-2 border-neon-cyan/40 pl-2 text-white/80">
              {r.text}
            </li>
          ))}
          {known.length < rules.length && <li className="text-xs text-neon-amber">{rules.length - known.length} rule(s) not yet found.</li>}
        </ol>
        {log.length > 0 && (
          <>
            <div className="label mb-1 mt-5">Rejected</div>
            <ul className="space-y-0.5 font-mono text-xs text-neon-red/80">
              {log.map((l, i) => (
                <li key={i}>
                  {l.code} — breaks {l.broken} rule{l.broken > 1 ? 's' : ''}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div className="mx-auto w-full max-w-[240px]">
        <div className={`mb-3 flex justify-center gap-2 short:mb-1.5 ${shake ? 'animate-[shake_0.4s]' : ''}`} aria-label={`Entered ${code.length} of ${length} digits`}>
          {Array.from({ length }, (_, i) => (
            <div key={i} className={`flex h-14 w-11 items-center justify-center border font-display text-2xl short:h-10 short:text-xl ${code[i] ? 'border-neon-cyan text-neon-cyan shadow-neon' : 'border-white/20 text-white/20'}`}>
              {code[i] ?? '_'}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 short:gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <Key key={d} onClick={() => press(d)}>
              {d}
            </Key>
          ))}
          <Key onClick={() => setCode((c) => c.slice(0, -1))} muted>
            ⌫
          </Key>
          <Key onClick={() => press('0')}>0</Key>
          <Key onClick={submit} accent disabled={code.length !== length}>
            ⏎
          </Key>
        </div>
        <p className="mt-2 text-center text-[10px] text-white/40 short:hidden">Keyboard: digits · Backspace · Enter</p>
      </div>
      <style>{`@keyframes shake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}`}</style>
    </div>
  )
}

function Key({ children, onClick, accent, muted, disabled }: { children: React.ReactNode; onClick: () => void; accent?: boolean; muted?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`h-12 border font-display text-lg short:h-9 transition disabled:opacity-30 ${
        accent ? 'border-neon-green/60 text-neon-green hover:bg-neon-green/10' : muted ? 'border-white/15 text-white/50 hover:bg-white/5' : 'border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/10'
      }`}
    >
      {children}
    </button>
  )
}
