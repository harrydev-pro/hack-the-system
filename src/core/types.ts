/**
 * Core domain types shared by every layer (engine, UI, missions, puzzles, storage).
 * Nothing in here may import React, Three.js or a storage API, so these types can be
 * reused unchanged by a Phase 2 backend.
 */

export type EnvironmentId = 'hideout' | 'phantom-hq' | 'digital-vault' | 'corporate' | 'core'

export type ChapterId = 1 | 2 | 3

export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert'

export type SpeakerId = 'elias' | 'nyx' | 'marcus' | 'aura' | 'ghost' | 'system'

export interface DialogueLine {
  speaker: SpeakerId
  text: string
}

export interface Rewards {
  xp: number
  credits: number
}

export interface MissionRecord {
  missionId: string
  completed: boolean
  bestStars: 0 | 1 | 2 | 3
  bestScore: number
  bestTimeMs: number | null
  attempts: number
  failures: number
  lastPlayedAt: string
}

export interface PlayerStats {
  puzzlesSolved: number
  hintsUsed: number
  mistakes: number
  missionsFailed: number
  playTimeMs: number
}

export interface PlayerProfile {
  id: string
  callsign: string
  createdAt: string
}

/** The full persisted state of one player profile. Versioned — see storage/saveSchema.ts. */
export interface SaveData {
  version: number
  profile: PlayerProfile
  updatedAt: string
  xp: number
  credits: number
  missions: Record<string, MissionRecord>
  unlockedMissions: string[]
  achievements: string[]
  /** Story decisions, keyed by decision id (e.g. "m13.trust" → "nyx"). */
  decisions: Record<string, string>
  /** Documents the player has read, for the workstation Files app. */
  documents: string[]
  cosmetics: { owned: string[]; equipped: Record<string, string> }
  stats: PlayerStats
}

export type GraphicsQuality = 'low' | 'medium' | 'high'

export type ActionId =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'jump'
  | 'interact'
  | 'pause'

export interface Settings {
  version: number
  mouseSensitivity: number
  invertY: boolean
  fov: number
  graphics: GraphicsQuality
  masterVolume: number
  musicVolume: number
  sfxVolume: number
  subtitles: boolean
  keybindings: Record<ActionId, string>
}
