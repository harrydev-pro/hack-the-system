import { useState } from 'react'
import { rankForXp } from '../../game/progression/ranks'
import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'
import { ScreenFrame } from '../common/ScreenFrame'

export function ProfilesScreen() {
  const { profiles, save, go, loadProfile, deleteProfile } = useGame()
  const [confirmId, setConfirmId] = useState<string | null>(null)

  return (
    <ScreenFrame title="Local Profiles" kicker="Saved on this browser" onBack={() => go('menu')} actions={<Button onClick={() => go('new-profile')}>+ New</Button>}>
      {profiles.length === 0 && <p className="text-white/50">No saved operatives on this browser yet.</p>}
      <ul className="grid max-w-3xl gap-3">
        {profiles.map((p) => (
          <li key={p.profile.id} className="panel flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="font-display text-lg tracking-widest text-white">
                {p.profile.callsign}
                {save?.profile.id === p.profile.id && <span className="ml-3 text-[10px] text-neon-green">ACTIVE</span>}
              </div>
              <div className="text-xs text-white/50">
                {rankForXp(p.xp).rank.name} · {p.xp} XP · {p.completedMissions}/20 missions · last played {new Date(p.updatedAt).toLocaleString()}
              </div>
            </div>
            <div className="flex gap-2">
              {confirmId === p.profile.id ? (
                <>
                  <span className="self-center text-xs text-neon-red">Delete permanently?</span>
                  <Button variant="magenta" className="px-3 text-xs" onClick={() => void deleteProfile(p.profile.id).then(() => setConfirmId(null))}>
                    Delete
                  </Button>
                  <Button variant="ghost" className="px-3 text-xs" onClick={() => setConfirmId(null)}>
                    Keep
                  </Button>
                </>
              ) : (
                <>
                  <Button className="px-4 text-xs" onClick={() => void loadProfile(p.profile.id)}>
                    Load
                  </Button>
                  <Button variant="ghost" className="px-3 text-xs" onClick={() => setConfirmId(p.profile.id)}>
                    Delete
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </ScreenFrame>
  )
}
