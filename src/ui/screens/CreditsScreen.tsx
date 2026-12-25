import { useGame } from '../../state/gameStore'
import { ScreenFrame } from '../common/ScreenFrame'

export function CreditsScreen() {
  const go = useGame((s) => s.go)
  return (
    <ScreenFrame title="Credits" onBack={() => go('menu')}>
      <div className="panel mx-auto max-w-xl space-y-6 p-8 text-center">
        <div>
          <div className="label">A game by</div>
          <div className="mt-1 font-display text-xl text-white">CodeRise Academy</div>
        </div>
        <div>
          <div className="label">Built with</div>
          <p className="mt-1 text-sm text-white/70">React · TypeScript · Vite · Three.js · React Three Fiber · Drei · Zustand · Tailwind CSS</p>
        </div>
        <div>
          <div className="label">Audio</div>
          <p className="mt-1 text-sm text-white/70">Procedurally synthesised with the Web Audio API</p>
        </div>
        <p className="text-xs text-white/40">
          HACK THE SYSTEM is fiction. NOVACORE, AURA and the Phantom Network are invented. Every hacking mechanic is a puzzle simulation
          and never accesses real networks, accounts or devices.
        </p>
      </div>
    </ScreenFrame>
  )
}
