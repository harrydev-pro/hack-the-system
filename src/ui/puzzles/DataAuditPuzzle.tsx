import { useState } from 'react'
import { cellKey, wrongFlagCount, wrongMissing } from '../../game/puzzles/dataAudit'
import type { PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

/**
 * Phase 1: flag every altered cell. Phase 2: type each missing value.
 * A phase with nothing to do is skipped. Strong hint highlights one row containing an altered cell.
 */
export function DataAuditPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'data-audit') throw new Error('wrong puzzle kind')
  const cfg = def.config
  const { columns, rows, ruleText, altered, missing } = cfg
  const [phase, setPhase] = useState<'flag' | 'fill'>(altered.length ? 'flag' : 'fill')
  const [flags, setFlags] = useState<Set<string>>(new Set())
  const [values, setValues] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState<string | null>(null)
  const hintRow = api.hintLevel >= 3 && phase === 'flag' ? (altered.find((a) => !flags.has(cellKey(a.row, a.col))) ?? altered[0])?.row : undefined
  const alteredAt = (r: number, c: number) => altered.find((a) => a.row === r && a.col === c)
  const isMissing = (r: number, c: number) => missing.some((m) => m.row === r && m.col === c)

  const toggle = (k: string) => {
    services.audio.playSfx('type')
    setFlags((f) => {
      const n = new Set(f)
      if (n.has(k)) n.delete(k)
      else n.add(k)
      return n
    })
  }
  const finish = () => {
    api.solve()
  }
  const submitFlags = () => {
    const wrong = wrongFlagCount(cfg, flags)
    if (wrong) {
      setMsg(`${wrong} flag${wrong === 1 ? ' is' : 's are'} wrong (missed or false positives).`)
      return api.reportMistake()
    }
    services.audio.playSfx('unlock')
    api.reportCorrect()
    setMsg(null)
    if (missing.length === 0) return finish()
    setPhase('fill')
  }
  const submitValues = () => {
    const wrong = wrongMissing(cfg, values)
    if (wrong.length) {
      setMsg(`${wrong.length} value${wrong.length === 1 ? ' does' : 's do'} not satisfy the rule.`)
      return api.reportMistake()
    }
    api.reportCorrect()
    finish()
  }

  return (
    <div>
      <p className="mb-2 border-l-2 border-neon-magenta/60 pl-2 text-sm text-white/80">
        Invariant: <span className="font-mono text-neon-magenta">{ruleText}</span>
      </p>
      <p className="mb-3 text-xs text-white/50 short:mb-1">
        {phase === 'flag' ? `Phase 1 — tap every cell that was tampered with (${flags.size} flagged).` : 'Phase 2 — restore each missing value.'}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-mono text-sm short:text-xs">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c} className="border-b border-neon-cyan/30 px-2 py-1.5 text-left text-[11px] short:py-0.5 uppercase tracking-wider text-neon-cyan/70">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r} className={hintRow === r ? 'bg-neon-amber/10 outline outline-1 outline-neon-amber/60' : ''}>
                {row.map((v, c) => {
                  const k = cellKey(r, c)
                  const fixed = phase === 'fill' ? alteredAt(r, c) : undefined
                  if (v === null || isMissing(r, c)) {
                    return (
                      <td key={c} className="px-1 py-1 short:py-0.5">
                        {phase === 'fill' ? (
                          <input
                            value={values[k] ?? ''}
                            onChange={(e) => setValues((s) => ({ ...s, [k]: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && submitValues()}
                            aria-label={`${columns[c]} row ${r + 1}`}
                            className="h-10 w-full min-w-[4.5rem] short:h-8 border border-neon-amber/60 bg-black/50 px-2 text-white outline-none focus:border-neon-amber"
                          />
                        ) : (
                          <span className="text-white/30">—</span>
                        )}
                      </td>
                    )
                  }
                  const flagged = flags.has(k)
                  return (
                    <td key={c} className="px-1 py-1 short:py-0.5">
                      <button
                        disabled={phase !== 'flag'}
                        onClick={() => toggle(k)}
                        aria-pressed={flagged}
                        className={`h-10 w-full min-w-[3rem] short:h-8 border px-2 text-left transition ${
                          fixed ? 'border-neon-green/50 text-neon-green' : flagged ? 'border-neon-red bg-neon-red/15 text-neon-red' : 'border-white/10 text-white/85 enabled:hover:border-neon-cyan/50'
                        }`}
                      >
                        {fixed ? String(fixed.trueValue) : String(v)}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {msg && <p className="mt-2 text-xs text-neon-amber">{msg}</p>}
      <div className="mt-4 flex gap-2 short:mt-2">
        {phase === 'flag' ? (
          <Button onClick={submitFlags} disabled={flags.size === 0}>
            Submit flags
          </Button>
        ) : (
          <Button onClick={submitValues}>Submit values</Button>
        )}
      </div>
    </div>
  )
}
