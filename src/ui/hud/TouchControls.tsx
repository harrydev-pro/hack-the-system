import { useEffect, useRef, type PointerEvent as RPointerEvent } from 'react'
import { resetTouchInput, touchInput } from '../../engine/touchInput'
import { services } from '../../services'
import { isUiBlocking, useMission } from '../../state/missionStore'

const RADIUS = 56

/** Keep receiving moves when the finger slides off the zone. Some browsers throw here; controls still work without it. */
function capture(e: RPointerEvent<HTMLDivElement>) {
  try {
    e.currentTarget.setPointerCapture(e.pointerId)
  } catch {
    /* not supported for this pointer */
  }
}

/**
 * On-screen controls for phones and tablets (rendered only on touch-first devices).
 *   Left half:  floating joystick — touch anywhere, drag to walk.
 *   Right half: drag to look around.
 *   Buttons:    USE (interact), JUMP, and pause (top centre).
 * Positions are applied through refs so dragging never re-renders React.
 */
export function TouchControls() {
  const blocking = useMission(isUiBlocking)
  const focus = useMission((s) => s.focus)
  const interact = useMission((s) => s.interact)
  const setPaused = useMission((s) => s.setPaused)

  const stick = useRef<{ id: number; ox: number; oy: number } | null>(null)
  const lookPtr = useRef<{ id: number; x: number; y: number } | null>(null)
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)

  // Stop walking the moment an overlay (dialogue, puzzle, pause…) opens.
  useEffect(() => {
    if (blocking) {
      resetTouchInput()
      stick.current = null
      lookPtr.current = null
      if (base.current) base.current.style.opacity = '0'
    }
  }, [blocking])
  useEffect(() => () => resetTouchInput(), [])

  const placeStick = (x: number, y: number, kx: number, ky: number, visible: boolean) => {
    if (base.current) {
      base.current.style.opacity = visible ? '1' : '0'
      base.current.style.transform = `translate(${x - RADIUS}px, ${y - RADIUS}px)`
    }
    if (knob.current) knob.current.style.transform = `translate(${kx}px, ${ky}px)`
  }

  const onStickDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (stick.current) return
    capture(e)
    stick.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY }
    placeStick(e.clientX, e.clientY, 0, 0, true)
  }
  const onStickMove = (e: RPointerEvent<HTMLDivElement>) => {
    const s = stick.current
    if (!s || s.id !== e.pointerId) return
    let dx = e.clientX - s.ox
    let dy = e.clientY - s.oy
    const d = Math.hypot(dx, dy)
    if (d > RADIUS) {
      dx = (dx / d) * RADIUS
      dy = (dy / d) * RADIUS
    }
    touchInput.move.x = dx / RADIUS
    touchInput.move.y = dy / RADIUS
    placeStick(s.ox, s.oy, dx, dy, true)
  }
  const onStickUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (stick.current?.id !== e.pointerId) return
    stick.current = null
    touchInput.move.x = 0
    touchInput.move.y = 0
    placeStick(0, 0, 0, 0, false)
  }

  const onLookDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (lookPtr.current) return
    capture(e)
    lookPtr.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  const onLookMove = (e: RPointerEvent<HTMLDivElement>) => {
    const l = lookPtr.current
    if (!l || l.id !== e.pointerId) return
    touchInput.look.dx += e.clientX - l.x
    touchInput.look.dy += e.clientY - l.y
    l.x = e.clientX
    l.y = e.clientY
  }
  const onLookUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (lookPtr.current?.id === e.pointerId) lookPtr.current = null
  }

  if (blocking) return null

  return (
    <div className="absolute inset-0 z-10 select-none" style={{ touchAction: 'none' }}>
      {/* Joystick zone (left half) */}
      <div
        className="absolute inset-y-0 left-0 w-1/2"
        onPointerDown={onStickDown}
        onPointerMove={onStickMove}
        onPointerUp={onStickUp}
        onPointerCancel={onStickUp}
        aria-label="Movement joystick"
      >
        <div ref={base} className="pointer-events-none absolute left-0 top-0 h-28 w-28 rounded-full border-2 border-neon-cyan/40 bg-neon-cyan/5 opacity-0 transition-opacity" style={{ width: RADIUS * 2, height: RADIUS * 2 }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <div ref={knob} className="h-12 w-12 rounded-full border-2 border-neon-cyan bg-neon-cyan/30 shadow-neon" />
          </div>
        </div>
        {/* Resting hint so players know where to touch */}
        <div className="pointer-events-none absolute bottom-8 left-8 flex h-24 w-24 items-center justify-center rounded-full border border-white/15 text-[10px] tracking-widest text-white/35">
          MOVE
        </div>
      </div>

      {/* Look zone (right half) */}
      <div
        className="absolute inset-y-0 right-0 w-1/2"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
        aria-label="Drag to look around"
      />

      {/* Buttons */}
      <div className="absolute bottom-6 right-6 flex items-end gap-4">
        <button
          className="h-16 w-16 rounded-full border-2 border-white/30 bg-black/40 font-display text-[11px] tracking-widest text-white/80 active:bg-white/20"
          onPointerDown={(e) => {
            e.stopPropagation()
            touchInput.jump = true
          }}
          onPointerUp={() => (touchInput.jump = false)}
          onPointerCancel={() => (touchInput.jump = false)}
          onPointerLeave={() => (touchInput.jump = false)}
        >
          JUMP
        </button>
        <button
          disabled={!focus}
          className={`h-20 w-20 rounded-full border-2 font-display text-sm tracking-widest transition ${
            focus ? 'border-neon-cyan bg-neon-cyan/25 text-neon-cyan shadow-neon active:bg-neon-cyan/40' : 'border-white/15 bg-black/30 text-white/25'
          }`}
          onPointerDown={(e) => {
            e.stopPropagation()
            if (!focus) return
            services.audio.playSfx('click')
            interact(focus.id)
          }}
        >
          USE
        </button>
      </div>

      <button
        className="absolute left-1/2 top-3 h-10 w-10 -translate-x-1/2 rounded-full border border-white/30 bg-black/50 text-lg text-white/80 active:bg-white/20"
        aria-label="Pause"
        onPointerDown={(e) => {
          e.stopPropagation()
          setPaused(true)
        }}
      >
        ❚❚
      </button>
    </div>
  )
}
