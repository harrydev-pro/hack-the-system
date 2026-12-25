import { CHAPTERS, MISSIONS } from '../../game/missions/catalog'
import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'
import { fmtTime, Stars } from '../common/format'
import { ScreenFrame } from '../common/ScreenFrame'

const ENV_NAMES: Record<string, string> = {
  hideout: 'The Hideout',
  'phantom-hq': 'Phantom HQ',
  'digital-vault': 'Digital Vault',
  corporate: 'Corporate Facilities',
  core: 'The Core',
}

export function MissionSelect() {
  const { save, go, startMission } = useGame()
  if (!save) return null

  return (
    <ScreenFrame title="Mission Select" kicker="Campaign · 20 operations" onBack={() => go('command')}>
      <div className="space-y-8">
        {([1, 2, 3] as const).map((ch) => (
          <section key={ch}>
            <h2 className="mb-3 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-lg tracking-[0.2em] text-neon-magenta">CHAPTER {ch}</span>
              <span className="font-display text-white">{CHAPTERS[ch].title}</span>
              <span className="text-xs text-white/40">{CHAPTERS[ch].difficulty}</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {MISSIONS.filter((m) => m.chapter === ch).map((m) => {
                const rec = save.missions[m.id]
                const unlocked = save.unlockedMissions.includes(m.id)
                const can = unlocked && m.playable
                return (
                  <article key={m.id} className={`panel flex flex-col p-4 ${unlocked ? '' : 'opacity-45'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="label">
                          {String(m.number).padStart(2, '0')} · {m.location ?? ENV_NAMES[m.environment]}
                        </div>
                        <h3 className="mt-1 font-display text-white">{m.title}</h3>
                      </div>
                      {rec?.completed ? <Stars n={rec.bestStars} size="text-sm" /> : !unlocked && <span className="text-xs text-white/40">🔒</span>}
                    </div>
                    <p className="mt-2 flex-1 text-xs text-white/55">{m.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.tracks.map((t) => (
                        <span key={t} className="border border-neon-cyan/25 px-1.5 text-[9px] uppercase tracking-wider text-neon-cyan/80">
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-white/45">
                      <span>
                        {m.rewards.xp} XP · ¢{m.rewards.credits}
                        {rec?.bestTimeMs != null && ` · best ${fmtTime(rec.bestTimeMs)}`}
                      </span>
                      {unlocked && !m.playable ? (
                        <span className="text-neon-amber">Coming soon</span>
                      ) : (
                        <Button className="px-3 py-1.5 text-[11px]" disabled={!can} onClick={() => startMission(m.id)}>
                          {rec?.completed ? 'Replay' : 'Play'}
                        </Button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </ScreenFrame>
  )
}
