import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'

export function MainMenu() {
  const { save, profiles, go, openSub, continueGame } = useGame()
  const canContinue = !!save || profiles.length > 0

  return (
    <div className="flex h-full w-full overflow-y-auto overscroll-contain px-6 py-6 sm:px-16 short:py-3">
      {/* Phones in landscape: title and menu side by side so everything fits on one short screen. */}
      <div className="rise my-auto w-full max-w-md short:grid short:max-w-3xl short:grid-cols-2 short:items-center short:gap-8">
        <div>
          <div className="label mb-2 short:mb-1">Neo-Lattice · 2089</div>
          <h1 className="glitch font-display text-5xl font-black leading-none tracking-[0.12em] text-white sm:text-7xl short:text-4xl">
            HACK
            <br />
            THE <span className="text-neon-cyan">SYSTEM</span>
          </h1>
          <p className="mt-4 max-w-sm text-sm text-white/60 short:mt-2 short:text-xs">
            NOVACORE controls the grid. Its AI, AURA, controls NOVACORE. The Phantom Network needs a ghost.
          </p>
        </div>
        <nav className="mt-10 flex flex-col gap-3 short:mt-0 short:gap-2" aria-label="Main menu">
          <Button className="short:py-2" onClick={() => go('new-profile')}>
            New Game
          </Button>
          <Button className="short:py-2" onClick={() => void continueGame()} disabled={!canContinue}>
            Continue{save ? ` — ${save.profile.callsign}` : ''}
          </Button>
          <Button className="short:py-2" onClick={() => (save ? go('missions') : go('profiles'))} disabled={!canContinue}>
            Mission Select
          </Button>
          <div className="mt-2 grid grid-cols-3 gap-3 short:mt-0 short:gap-2 [&>button]:short:tracking-[0.08em]">
            <Button variant="ghost" className="px-2 text-xs short:py-2" onClick={() => openSub('settings')}>
              Settings
            </Button>
            <Button variant="ghost" className="px-2 text-xs short:py-2" onClick={() => go('achievements')}>
              Awards
            </Button>
            <Button variant="ghost" className="px-2 text-xs short:py-2" onClick={() => go('credits')}>
              Credits
            </Button>
          </div>
          {profiles.length > 0 && (
            <button className="mt-1 text-left text-xs text-white/40 underline-offset-4 hover:text-neon-cyan hover:underline" onClick={() => go('profiles')}>
              Switch profile ({profiles.length} saved on this browser)
            </button>
          )}
        </nav>
      </div>
    </div>
  )
}
