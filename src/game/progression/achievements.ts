import type { SaveData } from '../../core/types'

export interface AchievementContext {
  save: SaveData
  /** Set when evaluating right after a mission completes. */
  lastMission?: {
    missionId: string
    stars: number
    hintsUsed: number
    timeMs: number
    parTimeMs: number
    categories: string[]
  }
}

export interface Achievement {
  id: string
  name: string
  description: string
  xp: number
  check: (ctx: AchievementContext) => boolean
}

const done = (s: SaveData, id: string) => s.missions[id]?.completed === true

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-contact', name: 'First Contact', description: 'Complete Mission 1.', xp: 25, check: ({ save }) => done(save, 'm01') },
  {
    id: 'code-breaker',
    name: 'Code Breaker',
    description: 'Crack your first password or cipher.',
    xp: 50,
    check: ({ save, lastMission }) =>
      done(save, 'm02') || done(save, 'm03') || !!lastMission?.categories.some((c) => c === 'password' || c === 'cryptography'),
  },
  { id: 'perfect-run', name: 'Perfect Run', description: 'Earn three stars on any mission.', xp: 50, check: ({ lastMission, save }) => (lastMission?.stars ?? 0) === 3 || Object.values(save.missions).some((m) => m.bestStars === 3) },
  {
    id: 'fast-fingers',
    name: 'Fast Fingers',
    description: 'Finish a mission in under half its par time.',
    xp: 50,
    check: ({ lastMission }) => !!lastMission && lastMission.timeMs <= lastMission.parTimeMs / 2,
  },
  { id: 'detective', name: 'Detective', description: 'Expose the informant in Mission 9.', xp: 75, check: ({ save }) => done(save, 'm09') },
  { id: 'ghost-protocol', name: 'Ghost Protocol', description: 'Complete Chapter 2.', xp: 100, check: ({ save }) => done(save, 'm12') },
  { id: 'system-overlord', name: 'System Overlord', description: 'Finish the campaign.', xp: 200, check: ({ save }) => done(save, 'm20') },
  { id: 'no-assistance', name: 'No Assistance', description: 'Complete a mission without using hints.', xp: 50, check: ({ lastMission }) => !!lastMission && lastMission.hintsUsed === 0 },
]

/** Returns the achievements newly earned in this context (not already in save.achievements). */
export function evaluateAchievements(ctx: AchievementContext): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !ctx.save.achievements.includes(a.id) && a.check(ctx))
}
