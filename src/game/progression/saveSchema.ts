import type { MissionRecord, PlayerProfile, SaveData } from '../../core/types'
import { DEFAULT_EQUIPPED, FREE_COSMETICS } from './cosmetics'

/** Bump when SaveData's shape changes, and add a step to MIGRATIONS. */
export const SAVE_VERSION = 2

export const FIRST_MISSION_ID = 'm01'

export function createNewSave(callsign: string): SaveData {
  const now = new Date().toISOString()
  const profile: PlayerProfile = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `p-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    callsign: sanitizeCallsign(callsign),
    createdAt: now,
  }
  return {
    version: SAVE_VERSION,
    profile,
    updatedAt: now,
    xp: 0,
    credits: 0,
    missions: {},
    unlockedMissions: [FIRST_MISSION_ID],
    achievements: [],
    decisions: {},
    documents: [],
    cosmetics: { owned: [...FREE_COSMETICS], equipped: { ...DEFAULT_EQUIPPED } },
    stats: { puzzlesSolved: 0, hintsUsed: 0, mistakes: 0, missionsFailed: 0, playTimeMs: 0 },
  }
}

export function sanitizeCallsign(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_\- ]/g, '').trim().slice(0, 16) || 'GHOST'
}

export function validateCallsign(raw: string): string | null {
  const t = raw.trim()
  if (t.length < 2) return 'Callsign must be at least 2 characters.'
  if (t.length > 16) return 'Callsign must be 16 characters or fewer.'
  if (!/^[A-Za-z0-9_\- ]+$/.test(t)) return 'Use letters, numbers, spaces, - or _ only.'
  return null
}

type Migration = (old: Record<string, unknown>) => Record<string, unknown>
/** MIGRATIONS[n] upgrades a version-n save to version n+1. */
const MIGRATIONS: Record<number, Migration> = {
  /**
   * v1 → v2 (PRD v2, coding gameplay): the achievement list was replaced, so v1 achievement ids are
   * dropped (they unlock again under the new rules), and the 'workstation' cosmetic slot became 'desk'.
   * Mission records, XP, credits and decisions carry over unchanged.
   */
  1: (old) => {
    const cos = isObj(old.cosmetics) ? old.cosmetics : {}
    const eq = isObj(cos.equipped) ? { ...cos.equipped } : {}
    delete eq.workstation
    delete eq.terminal
    return { ...old, version: 2, achievements: [], cosmetics: { ...cos, equipped: eq } }
  },
}

export type MigrateResult = { ok: true; data: SaveData } | { ok: false; error: string }

/** Validate an unknown blob from storage, upgrade it to SAVE_VERSION, and repair soft errors. */
export function migrateSave(raw: unknown): MigrateResult {
  if (!isObj(raw)) return { ok: false, error: 'not an object' }
  let obj: Record<string, unknown> = { ...raw }
  let v = typeof obj.version === 'number' ? obj.version : 0
  if (v > SAVE_VERSION) return { ok: false, error: `save version ${v} is newer than this build (${SAVE_VERSION})` }
  while (v < SAVE_VERSION) {
    const step = MIGRATIONS[v]
    if (!step) return { ok: false, error: `no migration from version ${v}` }
    obj = step(obj)
    v++
  }
  const p = obj.profile
  if (!isObj(p) || typeof p.id !== 'string' || typeof p.callsign !== 'string') {
    return { ok: false, error: 'missing profile' }
  }
  const base = createNewSave(p.callsign)
  const missions: Record<string, MissionRecord> = {}
  if (isObj(obj.missions)) {
    for (const [id, m] of Object.entries(obj.missions)) {
      if (!isObj(m)) continue
      missions[id] = {
        missionId: id,
        completed: m.completed === true,
        bestStars: clampInt(m.bestStars, 0, 3) as 0 | 1 | 2 | 3,
        bestScore: clampInt(m.bestScore, 0, 100000),
        bestTimeMs: typeof m.bestTimeMs === 'number' && m.bestTimeMs >= 0 ? m.bestTimeMs : null,
        attempts: clampInt(m.attempts, 0, 1e6),
        failures: clampInt(m.failures, 0, 1e6),
        lastPlayedAt: typeof m.lastPlayedAt === 'string' ? m.lastPlayedAt : base.updatedAt,
      }
    }
  }
  const strArr = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string') : [])
  const stats = isObj(obj.stats) ? obj.stats : {}
  const cos = isObj(obj.cosmetics) ? obj.cosmetics : {}
  const decisions: Record<string, string> = {}
  if (isObj(obj.decisions)) for (const [k, val] of Object.entries(obj.decisions)) if (typeof val === 'string') decisions[k] = val
  const equipped: Record<string, string> = { ...base.cosmetics.equipped }
  if (isObj(cos.equipped)) for (const [k, val] of Object.entries(cos.equipped)) if (typeof val === 'string') equipped[k] = val
  const unlocked = strArr(obj.unlockedMissions)
  if (!unlocked.includes(FIRST_MISSION_ID)) unlocked.unshift(FIRST_MISSION_ID)

  const data: SaveData = {
    version: SAVE_VERSION,
    profile: {
      id: p.id,
      callsign: sanitizeCallsign(p.callsign),
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : base.profile.createdAt,
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : base.updatedAt,
    xp: clampInt(obj.xp, 0, 1e9),
    credits: clampInt(obj.credits, 0, 1e9),
    missions,
    unlockedMissions: [...new Set(unlocked)],
    achievements: [...new Set(strArr(obj.achievements))],
    decisions,
    documents: [...new Set(strArr(obj.documents))],
    cosmetics: { owned: [...new Set([...base.cosmetics.owned, ...strArr(cos.owned)])], equipped },
    stats: {
      puzzlesSolved: clampInt(stats.puzzlesSolved, 0, 1e9),
      hintsUsed: clampInt(stats.hintsUsed, 0, 1e9),
      mistakes: clampInt(stats.mistakes, 0, 1e9),
      missionsFailed: clampInt(stats.missionsFailed, 0, 1e9),
      playTimeMs: clampInt(stats.playTimeMs, 0, 1e13),
    },
  }
  return { ok: true, data }
}

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function clampInt(x: unknown, min: number, max: number): number {
  if (typeof x !== 'number' || !Number.isFinite(x)) return min
  return Math.min(max, Math.max(min, Math.floor(x)))
}
