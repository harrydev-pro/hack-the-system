import type { PlayerProfile, SaveData, Settings } from '../core/types'

/**
 * Service contracts. Phase 1 ships local implementations (services/local/*).
 * Phase 2 adds backend-connected implementations of the SAME interfaces and swaps them in
 * services/index.ts — no game, mission or UI code needs to change.
 *
 * Every method is async even when the local implementation is synchronous, so a network
 * implementation can drop in without changing call sites.
 */

export interface ProfileSummary {
  profile: PlayerProfile
  updatedAt: string
  xp: number
  completedMissions: number
}

export interface SaveService {
  listProfiles(): Promise<ProfileSummary[]>
  load(profileId: string): Promise<SaveData | null>
  save(data: SaveData): Promise<void>
  delete(profileId: string): Promise<void>
  getActiveProfileId(): Promise<string | null>
  setActiveProfileId(profileId: string | null): Promise<void>
}

export interface SettingsService {
  load(): Settings
  save(settings: Settings): void
}

export type SfxId =
  | 'click'
  | 'hover'
  | 'interact'
  | 'footstep'
  | 'success'
  | 'error'
  | 'notify'
  | 'type'
  | 'unlock'
  | 'switch'
  | 'door'
  | 'comm'
  | 'alarm'

export interface AudioService {
  /** Browsers require a user gesture before audio can start. Call from a click/keypress. */
  unlock(): void
  playSfx(id: SfxId): void
  startAmbience(env: string): void
  stopAmbience(): void
  startMusic(track: 'menu' | 'explore' | 'tension'): void
  stopMusic(): void
  setVolumes(master: number, music: number, sfx: number): void
}
