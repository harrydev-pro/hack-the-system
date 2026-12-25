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
    /** Coding tracks the mission trains. */
    tracks: string[]
    /** Test runs that had failures in this attempt (after free runs). */
    failedRuns: number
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

/** The twelve PRD achievements (§10.2). */
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-contact', name: 'First Contact', description: 'Complete Mission 1.', xp: 25, check: ({ save }) => done(save, 'm01') },
  { id: 'hello-world', name: 'Hello World', description: 'Pass every test in your first coding assignment.', xp: 25, check: ({ save }) => done(save, 'm01') },
  { id: 'css-architect', name: 'CSS Architect', description: 'Repair the broken interface in Mission 2.', xp: 50, check: ({ save }) => done(save, 'm02') },
  { id: 'bug-hunter', name: 'Bug Hunter', description: 'Debug the crashing program in Mission 4.', xp: 50, check: ({ save }) => done(save, 'm04') },
  { id: 'js-specialist', name: 'JavaScript Specialist', description: 'Complete the missing functions in Mission 6.', xp: 75, check: ({ save }) => done(save, 'm06') },
  { id: 'database-detective', name: 'Database Detective', description: 'Repair the leaked database with SQL in Mission 7.', xp: 75, check: ({ save }) => done(save, 'm07') },
  { id: 'api-explorer', name: 'API Explorer', description: 'Connect to the internal API in Mission 8.', xp: 75, check: ({ save }) => done(save, 'm08') },
  { id: 'ghost-protocol', name: 'Ghost Protocol', description: 'Complete Chapter 2.', xp: 100, check: ({ save }) => done(save, 'm12') },
  { id: 'full-stack', name: 'Full-Stack Operative', description: 'Pass the frontend, backend and database modules in Mission 17.', xp: 150, check: ({ save }) => done(save, 'm17') },
  {
    id: 'perfect-debugger',
    name: 'Perfect Debugger',
    description: 'Finish a debugging mission without a single extra failed test run.',
    xp: 100,
    check: ({ lastMission }) => !!lastMission && lastMission.tracks.includes('debugging') && lastMission.failedRuns === 0,
  },
  { id: 'system-overlord', name: 'System Overlord', description: 'Finish the campaign.', xp: 200, check: ({ save }) => done(save, 'm20') },
  { id: 'no-assistance', name: 'No Assistance', description: 'Complete a mission without using hints.', xp: 50, check: ({ lastMission }) => !!lastMission && lastMission.hintsUsed === 0 },
]

/** Returns the achievements newly earned in this context (not already in save.achievements). */
export function evaluateAchievements(ctx: AchievementContext): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !ctx.save.achievements.includes(a.id) && a.check(ctx))
}
