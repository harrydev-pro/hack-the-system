import { useEffect, useMemo, useState } from 'react'
import { useIsTouch } from '../../engine/device'
import { services } from '../../services'
import { useGame } from '../../state/gameStore'

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const LINES = [
  'PHANTOM BIOS v8.9.2 — 2089',
  'verifying neural link ........ OK',
  'routing through 14 proxies ... OK',
  'masking signature ............ OK',
  'NOVACORE watchlist ........... NOT FOUND',
]

/** First screen. Checks WebGL, and the click that leaves it unlocks browser audio. */
export function BootScreen() {
  const go = useGame((s) => s.go)
  const webgl = useMemo(hasWebGL, [])
  const [shown, setShown] = useState(0)
  const touch = useIsTouch()

  useEffect(() => {
    if (shown >= LINES.length) return
    const t = window.setTimeout(() => setShown((n) => n + 1), 260)
    return () => window.clearTimeout(t)
  }, [shown])

  useEffect(() => {
    if (!webgl || shown < LINES.length) return
    const enter = () => {
      services.audio.unlock()
      services.audio.playSfx('success')
      services.audio.startMusic('menu')
      go('menu')
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Enter' && enter()
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', enter)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', enter)
    }
  }, [webgl, shown, go])

  return (
    // Scrolls rather than clipping the top on short screens; auto margins centre the column when it fits.
    <div className="flex h-full w-full flex-col items-center overflow-y-auto px-6 py-4">
      <div className="mt-auto w-full max-w-xl font-mono text-xs text-neon-green/80 sm:text-sm short:text-[10px] short:leading-tight">
        {LINES.slice(0, shown).map((l) => (
          <div key={l}>{l}</div>
        ))}
      </div>
      <h1 className="glitch flicker mt-10 text-center font-display text-4xl font-black tracking-[0.18em] text-white sm:text-6xl short:mt-4 short:text-4xl">
        HACK THE <span className="text-neon-cyan">SYSTEM</span>
      </h1>
      <p className="mt-3 label">A Phantom Network operation</p>
      {!webgl ? (
        <div className="panel mt-10 max-w-md border-neon-red/50 p-5 text-center text-sm text-neon-red">
          Your browser or device does not support WebGL, which this game needs for 3D. Try a recent Chrome, Edge, Firefox or Safari
          with hardware acceleration turned on.
        </div>
      ) : (
        shown >= LINES.length && (
          <p className="rise mt-12 animate-pulse font-display text-sm tracking-[0.35em] text-neon-cyan short:mt-5">{touch ? 'TAP TO START' : 'CLICK OR PRESS ENTER'}</p>
        )
      )}
      <p className="mt-auto shrink-0 px-4 pt-6 text-center text-[10px] text-white/30 short:pt-3">
        All hacking in this game is fictional simulation. It never touches real networks, accounts or devices.
      </p>
    </div>
  )
}
