import { useState } from 'react'
import { ACHIEVEMENTS } from '../../game/progression/achievements'
import { MISSIONS } from '../../game/missions/catalog'
import { rankForXp } from '../../game/progression/ranks'
import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'
import { Stars } from '../common/format'
import { ScreenFrame } from '../common/ScreenFrame'

const EQUIPMENT = [
  { id: 'deck', name: 'Phantom Deck', note: 'Workstation uplink' },
  { id: 'card', name: 'Access Card', note: 'Phantom clearance L1' },
  { id: 'comm', name: 'Comm Device', note: 'Encrypted voice channel' },
]

export function CommandCentre() {
  const { save, go, openSub, startMission, resetProgress } = useGame()
  const [confirmReset, setConfirmReset] = useState(false)
  if (!save) return null
  const { rank, next, progress } = rankForXp(save.xp)
  const completed = MISSIONS.filter((m) => save.missions[m.id]?.completed)
  const nextMission = MISSIONS.find((m) => save.unlockedMissions.includes(m.id) && !save.missions[m.id]?.completed) ?? null

  return (
    <ScreenFrame
      title="Command Centre"
      kicker={`Operative ${save.profile.callsign}`}
      onBack={() => go('menu')}
      actions={
        <Button variant="ghost" onClick={() => openSub('settings')}>
          Settings
        </Button>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="panel p-5 lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="label">Callsign</div>
              <div className="font-display text-3xl font-black tracking-widest text-white">{save.profile.callsign}</div>
              <div className="mt-1 text-sm text-neon-cyan">{rank.name}</div>
            </div>
            <div className="flex gap-8 text-right">
              <Stat label="XP" value={save.xp.toLocaleString()} />
              <Stat label="Credits" value={`¢ ${save.credits.toLocaleString()}`} />
              <Stat label="Campaign" value={`${Math.round((completed.length / MISSIONS.length) * 100)}%`} />
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-1 flex justify-between text-[11px] text-white/50">
              <span>{rank.name}</span>
              <span>{next ? `${next.name} at ${next.minXp.toLocaleString()} XP` : 'Max rank'}</span>
            </div>
            <div className="h-2 bg-white/10">
              <div className="h-full bg-gradient-to-r from-neon-cyan to-neon-magenta" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </section>

        <section className="panel flex flex-col justify-between p-5">
          <div>
            <div className="label">Next operation</div>
            {nextMission ? (
              <>
                <div className="mt-2 font-display text-xl text-white">
                  {String(nextMission.number).padStart(2, '0')} · {nextMission.title}
                </div>
                <p className="mt-2 text-sm text-white/60">{nextMission.summary}</p>
                {!nextMission.playable && <p className="mt-2 text-xs text-neon-amber">This mission arrives in an upcoming build.</p>}
              </>
            ) : (
              <p className="mt-2 text-sm text-white/60">Campaign complete.</p>
            )}
          </div>
          <div className="mt-4 flex gap-3">
            <Button className="flex-1" disabled={!nextMission?.playable} onClick={() => nextMission && startMission(nextMission.id)}>
              Deploy
            </Button>
            <Button variant="ghost" onClick={() => go('missions')}>
              All
            </Button>
          </div>
        </section>

        <section className="panel p-5">
          <div className="label mb-3">Current objectives</div>
          {nextMission ? (
            <ul className="space-y-1.5 text-sm text-white/70">
              {nextMission.objectives.map((o) => (
                <li key={o.id}>▸ {o.text}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-white/50">None.</p>
          )}
        </section>

        <section className="panel p-5">
          <div className="label mb-3">Completed missions ({completed.length}/20)</div>
          {completed.length === 0 && <p className="text-sm text-white/50">None yet.</p>}
          <ul className="space-y-1.5 text-sm">
            {completed.map((m) => (
              <li key={m.id} className="flex justify-between gap-2">
                <span className="text-white/70">
                  {String(m.number).padStart(2, '0')} {m.title}
                </span>
                <Stars n={save.missions[m.id].bestStars} size="text-sm" />
              </li>
            ))}
          </ul>
          <div className="label mb-2 mt-5">Unlocked</div>
          <p className="text-sm text-white/60">{save.unlockedMissions.length} of 20 missions</p>
        </section>

        <section className="panel p-5">
          <div className="label mb-3">Equipment</div>
          <ul className="space-y-2 text-sm">
            {EQUIPMENT.map((e) => (
              <li key={e.id} className="flex justify-between">
                <span className="text-white/80">{e.name}</span>
                <span className="text-white/40">{e.note}</span>
              </li>
            ))}
          </ul>
          <div className="label mb-2 mt-5">Achievements</div>
          <p className="text-sm text-white/60">
            {save.achievements.length} / {ACHIEVEMENTS.length} ·{' '}
            <button className="text-neon-cyan underline-offset-4 hover:underline" onClick={() => go('achievements')}>
              view
            </button>
          </p>
        </section>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-white/40">
        <span>Saved locally in this browser — not backed up to the cloud.</span>
        {confirmReset ? (
          <>
            <span className="text-neon-red">Reset all progress for {save.profile.callsign}? This cannot be undone.</span>
            <Button variant="magenta" className="px-3 py-1.5 text-xs" onClick={() => void resetProgress().then(() => setConfirmReset(false))}>
              Reset
            </Button>
            <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <button className="underline-offset-4 hover:text-neon-red hover:underline" onClick={() => setConfirmReset(true)}>
            Reset progress
          </button>
        )}
      </div>
    </ScreenFrame>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="font-display text-xl text-white">{value}</div>
    </div>
  )
}
