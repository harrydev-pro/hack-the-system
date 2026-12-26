import { useEffect } from 'react'
import { getMission } from '../../game/missions/catalog'
import { services } from '../../services'
import { useGame } from '../../state/gameStore'
import { Button } from '../common/Button'
import { fmtTime, Stars } from '../common/format'

const FAIL_TEXT: Record<string, string> = {
  timer: 'The mission timer expired.',
  attempts: 'Too many failed attempts — the system locked you out.',
  abandoned: 'You abandoned the mission.',
  objective: 'A critical objective was not completed.',
}

export function ResultsScreen() {
  const { lastOutcome: o, go, startMission, save } = useGame()
  useEffect(() => {
    services.audio.startMusic('menu')
  }, [])
  if (!o) return null
  const m = getMission(o.missionId)!
  const nextId = m.unlocks[0]
  const next = nextId ? getMission(nextId) : undefined
  const nextAvailable = !!next && !!save?.unlockedMissions.includes(next.id)
  const ending = o.success && m.endings ? m.endings[save?.decisions['ending'] ?? ''] : undefined

  return (
    <div className="flex h-full w-full overflow-y-auto overscroll-contain px-4 py-8 short:py-3">
      <div className="panel rise m-auto w-full max-w-2xl p-6 sm:p-8 short:p-4">
        <div className="label">
          Mission {String(m.number).padStart(2, '0')} · {m.title}
        </div>
        <h1 className={`glitch mt-2 font-display text-4xl font-black tracking-[0.15em] ${o.success ? 'text-neon-green' : 'text-neon-red'}`}>
          {o.success ? 'MISSION COMPLETE' : 'MISSION FAILED'}
        </h1>
        {!o.success && <p className="mt-2 text-sm text-white/70">{FAIL_TEXT[o.failReason ?? 'objective'] ?? FAIL_TEXT.objective} Your campaign progress is safe.</p>}

        {ending && (
          <div className="mt-5 border-l-2 border-neon-magenta bg-neon-magenta/5 px-4 py-3">
            <div className="label text-neon-magenta">Ending</div>
            <div className="font-display text-2xl font-black tracking-[0.2em] text-white">{ending.title}</div>
            {ending.epilogue.map((l, i) => (
              <p key={i} className="mt-2 text-sm leading-relaxed text-white/75">
                {l}
              </p>
            ))}
          </div>
        )}

        {o.success && o.score && (
          <div className="mt-4 flex items-center gap-4">
            <Stars n={o.score.stars} size="text-4xl" />
            <span className="font-display text-2xl text-white">{o.score.score}</span>
            <span className="text-xs text-white/40">/ 1000</span>
          </div>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          <Row k="Time taken" v={fmtTime(o.timeMs)} />
          <Row k="Accuracy" v={o.score ? `${Math.round(o.score.accuracy * 100)}%` : '—'} />
          <Row k="Mistakes" v={String(o.mistakes)} />
          <Row k="Hints used" v={String(o.hintsUsed)} />
          <Row k="XP earned" v={o.score ? `+${o.score.xp}` : '0'} accent />
          <Row k="Credits earned" v={o.score ? `+¢${o.score.credits}` : '0'} accent />
        </dl>

        {o.score && o.score.bonuses.length > 0 && <p className="mt-3 text-xs text-neon-cyan/80">{o.score.bonuses.join(' · ')}</p>}

        {(o.rankUp || o.newAchievements.length > 0 || o.unlocked.length > 0) && (
          <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="label">Unlocked</div>
            {o.rankUp && <div className="text-neon-cyan">▲ Rank up — {o.rankUp}</div>}
            {o.newAchievements.map((a) => (
              <div key={a.id} className="text-neon-magenta">
                ◆ {a.name} <span className="text-white/40">(+{a.xp} XP)</span>
              </div>
            ))}
            {o.unlocked.map((id) => (
              <div key={id} className="text-neon-green">
                ▸ Mission {getMission(id)?.number} — {getMission(id)?.title}
                {!getMission(id)?.playable && <span className="text-white/40"> (coming soon)</span>}
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          {o.success && next && nextAvailable && next.playable && <Button onClick={() => startMission(next.id)}>Next: {next.title}</Button>}
          <Button variant={o.success ? 'ghost' : 'cyan'} onClick={() => startMission(m.id)}>
            {o.success ? 'Replay' : 'Retry'}
          </Button>
          <Button variant="ghost" onClick={() => go('command')}>
            Command Centre
          </Button>
        </div>
      </div>
    </div>
  )
}

function Row({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div>
      <dt className="label">{k}</dt>
      <dd className={`font-display text-lg ${accent ? 'text-neon-cyan' : 'text-white'}`}>{v}</dd>
    </div>
  )
}
