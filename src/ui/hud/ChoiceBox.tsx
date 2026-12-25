import { useEffect, useState } from 'react'
import { useMission } from '../../state/missionStore'

/**
 * Story decision overlay. Appears once any queued dialogue has finished.
 * Tap/click an option to select it, then confirm, so a stray tap never commits a story choice.
 * Keyboard: 1–9 selects, Enter confirms.
 */
export function ChoiceBox() {
  const choice = useMission((s) => s.choice)
  const talking = useMission((s) => s.dialogue.length > 0)
  const choose = useMission((s) => s.choose)
  const [picked, setPicked] = useState<string | null>(null)

  useEffect(() => setPicked(null), [choice])

  useEffect(() => {
    if (!choice || talking) return
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key)
      if (n >= 1 && n <= choice.options.length) setPicked(choice.options[n - 1].id)
      if (e.key === 'Enter' && picked) choose(picked)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choice, talking, picked, choose])

  if (!choice || talking) return null

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-md short:p-2">
      <div className="panel rise w-full max-w-2xl p-5 sm:p-6 short:p-3">
        <div className="label">Decision · this changes the story</div>
        <h2 className="mt-1 font-display text-lg font-bold leading-snug tracking-wider text-white sm:text-xl short:text-base">{choice.prompt}</h2>
        <div className="mt-4 grid gap-2 short:mt-2">
          {choice.options.map((o, i) => {
            const on = picked === o.id
            return (
              <button
                key={o.id}
                onClick={() => setPicked(o.id)}
                className={`min-h-[44px] border px-4 py-3 text-left transition short:py-2 ${on ? 'border-neon-magenta bg-neon-magenta/10 shadow-[0_0_18px_rgba(255,43,214,0.35)]' : 'border-white/15 bg-black/40 hover:border-neon-cyan/60'}`}
              >
                <div className={`font-display text-sm tracking-widest ${on ? 'text-neon-magenta' : 'text-neon-cyan'}`}>
                  <span className="mr-2 text-white/40">{i + 1}</span>
                  {o.label}
                </div>
                <div className="mt-1 text-xs leading-relaxed text-white/65">{o.description}</div>
              </button>
            )
          })}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 short:mt-2">
          <span className="text-[11px] text-white/40">Decisions are saved to your profile and cannot be undone in this playthrough.</span>
          <button
            disabled={!picked}
            onClick={() => picked && choose(picked)}
            className="min-h-[44px] shrink-0 border border-neon-magenta px-5 font-display text-sm tracking-widest text-neon-magenta transition enabled:hover:bg-neon-magenta/15 disabled:opacity-30"
          >
            CONFIRM
          </button>
        </div>
      </div>
    </div>
  )
}
