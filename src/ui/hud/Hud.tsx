import { useEffect, useState } from 'react'
import { useIsTouch } from '../../engine/device'
import { isLockUnsupported, onLockSupportChange } from '../../engine/pointerLock'
import { rankForXp } from '../../game/progression/ranks'
import { useGame } from '../../state/gameStore'
import { isUiBlocking, useMission } from '../../state/missionStore'
import { fmtTime } from '../common/format'

const keyName = (code: string) => code.replace(/^Key/, '')

export function Hud() {
  const s = useMission()
  const save = useGame((g) => g.save)
  const interactKey = useGame((g) => keyName(g.settings.keybindings.interact))
  const m = s.mission!
  const blocking = isUiBlocking(s)
  const active = m.objectives.find((o) => !s.objectives[o.id]?.done && s.isAvailable(o.id))
  const doneCount = m.objectives.filter((o) => s.objectives[o.id]?.done).length
  const remaining = m.timeLimitSec ? m.timeLimitSec * 1000 - s.elapsedMs : null
  const lowTime = remaining !== null && remaining < 60_000
  // Phones: compact objectives; the bottom corners belong to the touch controls.
  const touch = useIsTouch()

  return (
    <div className="pointer-events-none absolute inset-0 select-none font-mono">
      {/* Top left: mission + objectives */}
      <div className="absolute left-4 top-4 max-w-[min(80vw,340px)] sm:left-6 sm:top-6">
        <div className="label">
          Mission {String(m.number).padStart(2, '0')}
        </div>
        <div className="font-display text-lg font-bold tracking-widest text-white drop-shadow">{m.title}</div>
        {active && (
          <div className="mt-2 border-l-2 border-neon-cyan bg-black/50 px-3 py-1.5 text-sm text-neon-cyan">
            ▸ {active.text}
            {active.target && ` (${s.objectives[active.id].keys.length}/${active.target})`}
          </div>
        )}
        <ul className={`mt-2 space-y-0.5 text-xs ${touch ? 'hidden' : ''}`}>
          {m.objectives.map((o) => {
            const st = s.objectives[o.id]
            const avail = s.isAvailable(o.id)
            if (!avail && !st?.done) return null
            return (
              <li key={o.id} className={st?.done ? 'text-neon-green/80 line-through decoration-neon-green/40' : 'text-white/60'}>
                {st?.done ? '✓' : '○'} {o.text}
                {o.target && !st?.done && ` ${st.keys.length}/${o.target}`}
              </li>
            )
          })}
        </ul>
        <div className="mt-2 h-1 w-40 bg-white/10">
          <div className="h-full bg-neon-green" style={{ width: `${(doneCount / m.objectives.length) * 100}%` }} />
        </div>
      </div>

      {/* Top right: timer, status */}
      <div className="absolute right-4 top-4 text-right sm:right-6 sm:top-6">
        <div className="label">{remaining !== null ? 'Time remaining' : 'Elapsed'}</div>
        <div className={`font-display text-2xl tabular-nums ${lowTime ? 'animate-pulse text-neon-red' : 'text-white'}`}>
          {fmtTime(remaining ?? s.elapsedMs)}
        </div>
        <div className="mt-1 text-xs">
          <span className={s.mistakes ? 'text-neon-amber' : 'text-neon-green'}>● {s.mistakes ? `${s.mistakes} security alert${s.mistakes > 1 ? 's' : ''}` : 'Undetected'}</span>
        </div>
        <div className="text-[11px] text-white/40">{s.status === 'briefing' ? 'BRIEFING' : s.paused ? 'PAUSED' : 'ACTIVE'}</div>
      </div>

      {/* Centre: reticle + interaction prompt */}
      {!blocking && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className={`h-1.5 w-1.5 rounded-full transition ${s.focus ? 'scale-150 bg-neon-cyan shadow-neon' : 'bg-white/70'}`} />
          {s.focus && (
            <div className="absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap">
              <div className="flex items-center gap-2 border border-neon-cyan/50 bg-black/70 px-3 py-1.5 text-xs text-white backdrop-blur">
                <kbd className="border border-neon-cyan px-1.5 font-display text-neon-cyan">{touch ? 'USE' : interactKey}</kbd>
                {s.focus.label}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom left: player status */}
      {save && !touch && (
        <div className="absolute bottom-4 left-4 text-xs sm:bottom-6 sm:left-6">
          <div className="font-display text-sm tracking-widest text-white">{save.profile.callsign}</div>
          <div className="text-white/50">
            {rankForXp(save.xp).rank.name} · {save.xp} XP · ¢{save.credits}
          </div>
          <div className="mt-1 text-white/30">WASD move · Mouse look · Space jump · Esc pause</div>
        </div>
      )}

      {/* Bottom right: equipment (moved under the timer on phones, where the touch buttons sit bottom-right) */}
      <div className={`absolute flex gap-2 ${touch ? 'right-4 top-[7.5rem] origin-top-right scale-90' : 'bottom-4 right-4 sm:bottom-6 sm:right-6'}`}>
        {[
          { k: '1', name: 'Deck', on: true },
          { k: '2', name: 'Card', on: s.flags.includes('card-taken') || m.number > 1 },
          { k: '3', name: 'Comm', on: true },
        ].map((t, i) => (
          <div key={t.k} className={`w-16 border px-2 py-1.5 text-center text-[10px] ${i === 0 ? 'border-neon-cyan text-neon-cyan shadow-neon' : t.on ? 'border-white/30 text-white/70' : 'border-white/10 text-white/20'}`}>
            <div className="text-white/40">{t.k}</div>
            {t.name}
          </div>
        ))}
      </div>

      {/* Click to play */}
      {!blocking && !touch && <ClickToPlay />}
    </div>
  )
}

function ClickToPlay() {
  // Shown until the pointer is locked (first entry and after closing an overlay).
  // If the browser refuses mouse capture, switch to drag-to-look instructions, hidden after the first drag.
  const [locked, setLocked] = useState(() => !!document.pointerLockElement)
  const [unsupported, setUnsupported] = useState(isLockUnsupported)
  const [dragged, setDragged] = useState(false)
  useEffect(() => {
    const on = () => setLocked(!!document.pointerLockElement)
    document.addEventListener('pointerlockchange', on)
    const offSupport = onLockSupportChange(setUnsupported)
    return () => {
      document.removeEventListener('pointerlockchange', on)
      offSupport()
    }
  }, [])
  useEffect(() => {
    if (!unsupported || dragged) return
    const onMove = (e: MouseEvent) => {
      if ((e.buttons & 1) === 1 && e.target instanceof HTMLCanvasElement) setDragged(true)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [unsupported, dragged])

  if (locked || (unsupported && dragged)) return null
  return (
    <div className="absolute inset-x-0 top-[62%] flex justify-center">
      {unsupported ? (
        <div className="border border-neon-amber/50 bg-black/70 px-4 py-2 text-center text-xs text-neon-amber">
          <div className="font-display tracking-[0.25em]">HOLD LEFT MOUSE &amp; DRAG TO LOOK</div>
          <div className="mt-1 text-[10px] text-white/50">This browser view can't capture the mouse. WASD still moves you.</div>
        </div>
      ) : (
        <div className="animate-pulse border border-neon-cyan/40 bg-black/60 px-4 py-2 font-display text-xs tracking-[0.3em] text-neon-cyan">CLICK TO TAKE CONTROL</div>
      )}
    </div>
  )
}
