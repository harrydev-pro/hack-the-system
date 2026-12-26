import { useEffect, useState } from 'react'
import { useIsTouch } from '../../engine/device'
import { services } from '../../services'
import { useMission } from '../../state/missionStore'
import { SPEAKERS } from '../common/speakers'

/** Typewriter dialogue. Click / Enter / Space / E: finish the line, then advance. */
export function DialogueBox() {
  const line = useMission((s) => s.dialogue[0])
  const remaining = useMission((s) => s.dialogue.length)
  const isBriefing = useMission((s) => s.status === 'briefing')
  const advance = useMission((s) => s.advanceDialogue)
  const [chars, setChars] = useState(0)
  const touch = useIsTouch()

  useEffect(() => setChars(0), [line])

  useEffect(() => {
    if (!line || chars >= line.text.length) return
    const t = window.setTimeout(() => {
      setChars((c) => Math.min(line.text.length, c + 2))
      if (chars % 6 === 0) services.audio.playSfx('type')
    }, 18)
    return () => window.clearTimeout(t)
  }, [line, chars])

  useEffect(() => {
    if (!line) return
    const onKey = (e: KeyboardEvent) => {
      if (['Enter', 'Space', 'KeyE'].includes(e.code)) {
        e.preventDefault()
        step()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!line) return null
  const sp = SPEAKERS[line.speaker]
  const typing = chars < line.text.length
  const step = () => {
    if (typing) setChars(line.text.length)
    else {
      services.audio.playSfx('click')
      advance()
    }
  }

  return (
    <div className={`absolute inset-0 z-30 flex items-end justify-center p-4 sm:p-8 ${isBriefing ? 'bg-gradient-to-t from-black/90 via-black/60 to-black/80' : ''}`} onClick={step}>
      {isBriefing && (
        <div className="absolute left-1/2 top-[18%] -translate-x-1/2 text-center">
          <div className="label">Incoming briefing</div>
          <div className="glitch mt-2 font-display text-3xl font-black tracking-[0.2em] text-white sm:text-5xl">{useMission.getState().mission?.title}</div>
        </div>
      )}
      <div className="panel rise max-h-full w-full max-w-3xl cursor-pointer overflow-y-auto overscroll-contain p-5 short:p-3" style={{ borderColor: `${sp.color}66` }} role="dialog" aria-live="polite">
        <div className="mb-2 flex items-baseline gap-3">
          <span className="font-display text-sm font-bold tracking-[0.2em]" style={{ color: sp.color }}>
            {sp.name}
          </span>
          {sp.role && <span className="text-[10px] uppercase tracking-widest text-white/40">{sp.role}</span>}
          <span className="ml-auto text-[10px] text-white/30">{remaining > 1 ? `${remaining - 1} more` : ''}</span>
        </div>
        <p className="min-h-[3rem] text-base leading-relaxed text-white/90">
          {line.text.slice(0, chars)}
          {typing && <span className="animate-pulse">▌</span>}
        </p>
        <div className="mt-2 text-right text-[10px] tracking-widest text-white/40">
          {touch ? (typing ? 'TAP TO SKIP' : 'TAP ▸') : typing ? 'CLICK TO SKIP' : 'CLICK / ENTER ▸'}
        </div>
      </div>
    </div>
  )
}
