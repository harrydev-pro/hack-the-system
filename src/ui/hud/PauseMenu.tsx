import { useState } from 'react'
import { isTouchDevice } from '../../engine/device'
import { requestLock } from '../../engine/pointerLock'
import { useGame } from '../../state/gameStore'
import { useMission } from '../../state/missionStore'
import { Button } from '../common/Button'

export function PauseMenu() {
  const paused = useMission((s) => s.paused)
  const setPaused = useMission((s) => s.setPaused)
  const fail = useMission((s) => s.fail)
  const mission = useMission((s) => s.mission)
  const openSub = useGame((s) => s.openSub)
  const startMission = useGame((s) => s.startMission)
  const go = useGame((s) => s.go)
  const [confirm, setConfirm] = useState<null | 'abandon' | 'restart'>(null)

  if (!paused || !mission) return null

  const resume = () => {
    setPaused(false)
    setConfirm(null)
    if (!isTouchDevice()) requestLock(document.querySelector('canvas'))
  }

  return (
    <div className="absolute inset-0 z-30 flex overflow-y-auto overscroll-contain bg-black/70 p-4 backdrop-blur-sm short:p-2">
      <div className="panel rise m-auto w-full max-w-sm p-6 short:p-4">
        <div className="label">Mission {mission.number} · paused</div>
        <h2 className="glitch mt-1 font-display text-3xl font-black tracking-[0.2em] text-white">PAUSED</h2>
        {confirm ? (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-white/70">
              {confirm === 'abandon'
                ? 'Abandon this mission? It will count as a failed attempt. Completed missions stay completed.'
                : 'Restart from the briefing? Progress in this attempt will be lost.'}
            </p>
            <div className="flex gap-3">
              <Button
                variant="magenta"
                className="flex-1"
                onClick={() => {
                  if (confirm === 'abandon') fail('abandoned')
                  else {
                    go('command')
                    window.setTimeout(() => startMission(mission.id), 0)
                  }
                }}
              >
                {confirm === 'abandon' ? 'Abandon' : 'Restart'}
              </Button>
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <nav className="mt-6 flex flex-col gap-3">
            <Button onClick={resume}>Resume</Button>
            <Button variant="ghost" onClick={() => setConfirm('restart')}>
              Restart mission
            </Button>
            <Button variant="ghost" onClick={() => openSub('settings')}>
              Settings
            </Button>
            <Button variant="magenta" onClick={() => setConfirm('abandon')}>
              Abandon mission
            </Button>
          </nav>
        )}
      </div>
    </div>
  )
}
