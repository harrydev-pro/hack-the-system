import { useState } from 'react'
import { validateCallsign } from '../../game/progression/saveSchema'
import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'
import { ScreenFrame } from '../common/ScreenFrame'

export function NewProfile() {
  const { go, createProfile } = useGame()
  const [name, setName] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const error = validateCallsign(name)

  const submit = async () => {
    setTouched(true)
    if (error || busy) return
    setBusy(true)
    await createProfile(name)
  }

  return (
    <ScreenFrame title="New Operative" kicker="Phantom Network intake" onBack={() => go('menu')}>
      <form
        className="panel rise mx-auto mt-8 max-w-lg p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <p className="text-sm text-white/70">
          Every operative works under a callsign. Director Elias will only ever know you by this name.
        </p>
        <label className="label mt-6 block" htmlFor="callsign">
          Callsign
        </label>
        <input
          id="callsign"
          autoFocus
          maxLength={16}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="e.g. NIGHTSHADE"
          className="mt-2 w-full border border-neon-cyan/40 bg-black/50 px-4 py-3 font-display text-xl uppercase tracking-[0.2em] text-neon-cyan outline-none placeholder:text-white/20 focus:border-neon-cyan focus:shadow-neon"
          aria-invalid={touched && !!error}
          aria-describedby="callsign-help"
        />
        <p id="callsign-help" className={`mt-2 text-xs ${touched && error ? 'text-neon-red' : 'text-white/40'}`}>
          {touched && error ? error : '2–16 characters: letters, numbers, spaces, - or _'}
        </p>
        <div className="mt-6 border-l-2 border-neon-amber/60 bg-neon-amber/5 p-3 text-xs text-neon-amber/90">
          Your progress is saved only in this browser on this device. Clearing browser data, using a private window or switching
          devices will lose it.
        </div>
        <Button type="submit" className="mt-6 w-full" disabled={busy}>
          {busy ? 'Establishing link…' : 'Begin Mission 1'}
        </Button>
      </form>
    </ScreenFrame>
  )
}
