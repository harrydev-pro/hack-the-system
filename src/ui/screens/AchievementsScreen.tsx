import { ACHIEVEMENTS } from '../../game/progression/achievements'
import { RANKS, rankForXp } from '../../game/progression/ranks'
import { useGame } from '../../state/gameStore'
import { ScreenFrame } from '../common/ScreenFrame'

export function AchievementsScreen() {
  const { save, go } = useGame()
  const earned = new Set(save?.achievements ?? [])
  const current = save ? rankForXp(save.xp).rank.id : null

  return (
    <ScreenFrame title="Achievements" kicker={save ? `${earned.size} / ${ACHIEVEMENTS.length} unlocked` : 'No active profile'} onBack={() => go(save ? 'command' : 'menu')}>
      <div className="grid max-w-5xl gap-3 sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const got = earned.has(a.id)
          return (
            <div key={a.id} className={`panel flex items-center gap-4 p-4 ${got ? 'border-neon-magenta/60' : 'opacity-50'}`}>
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center border font-display text-xl ${got ? 'border-neon-magenta text-neon-magenta shadow-magenta' : 'border-white/20 text-white/30'}`}>
                {got ? '◆' : '◇'}
              </div>
              <div>
                <div className="font-display text-white">{a.name}</div>
                <div className="text-xs text-white/55">{a.description}</div>
                <div className="mt-1 text-[11px] text-neon-cyan/70">+{a.xp} XP</div>
              </div>
            </div>
          )
        })}
      </div>
      <h2 className="label mb-3 mt-8">Ranks</h2>
      <ol className="grid max-w-5xl gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {RANKS.map((r, i) => (
          <li key={r.id} className={`panel p-3 text-center ${current === r.id ? 'border-neon-cyan' : ''}`}>
            <div className="text-[10px] text-white/40">{i + 1}</div>
            <div className="font-display text-xs text-white">{r.name}</div>
            <div className="text-[10px] text-white/40">{r.minXp.toLocaleString()} XP</div>
          </li>
        ))}
      </ol>
    </ScreenFrame>
  )
}
