import { useEffect } from 'react'
import { useMission } from '../../state/missionStore'

/** Phones in portrait: first-person play needs landscape. Pauses the mission until rotated. */
export function RotatePrompt() {
  const setPaused = useMission((s) => s.setPaused)
  const status = useMission((s) => s.status)

  useEffect(() => {
    if (status === 'active') setPaused(true)
  }, [status, setPaused])

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-void/95 px-8 text-center">
      <div className="relative h-24 w-14 animate-[spin_2.5s_ease-in-out_infinite] rounded-xl border-2 border-neon-cyan shadow-neon" style={{ animationName: 'tilt' }}>
        <div className="absolute bottom-1.5 left-1/2 h-1 w-4 -translate-x-1/2 rounded bg-neon-cyan/60" />
      </div>
      <div>
        <div className="font-display text-lg tracking-[0.25em] text-white">ROTATE YOUR PHONE</div>
        <p className="mt-2 text-sm text-white/60">Missions play in landscape. The game is paused until you turn your device.</p>
      </div>
      <style>{`@keyframes tilt { 0%, 30% { transform: rotate(0deg) } 60%, 100% { transform: rotate(-90deg) } }`}</style>
    </div>
  )
}
