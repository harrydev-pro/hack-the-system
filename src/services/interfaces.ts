import type { PlayerProfile, SaveData, Settings } from '../core/types'
import type { CodeChallenge, ConsoleEntry, ProjectFiles, RunResult, TestResult } from '../game/code/types'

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

/** A finished project in the player's portfolio (PRD §11.4). */
export interface PortfolioEntry {
  challengeId: string
  missionId: string
  name: string
  technologies: string[]
  kind: CodeChallenge['kind']
  completedAt: string
  /** 0–100 when the challenge reviews code quality. */
  quality: number | null
  testsPassed: number
  testsTotal: number
  files: ProjectFiles
}

/** Work-in-progress project files and the portfolio. Phase 2 can back this with cloud storage. */
export interface ProjectService {
  loadDraft(profileId: string, challengeId: string): Promise<ProjectFiles | null>
  saveDraft(profileId: string, challengeId: string, files: ProjectFiles): Promise<void>
  deleteDraft(profileId: string, challengeId: string): Promise<void>
  listPortfolio(profileId: string): Promise<PortfolioEntry[]>
  addToPortfolio(profileId: string, entry: PortfolioEntry): Promise<void>
  /** Deletes every draft and portfolio entry of a profile (reset progress / delete profile). */
  clearProfile(profileId: string): Promise<void>
}

export interface RunHooks {
  onConsole?: (e: ConsoleEntry) => void
  onTest?: (r: TestResult, index: number) => void
}

/**
 * Code challenge execution and validation. Phase 1 runs everything in browser sandboxes;
 * Phase 2 could validate submissions on a server with the same interface.
 */
export interface CodeRunnerService {
  run(challenge: CodeChallenge, files: ProjectFiles, mode: 'run' | 'test', hooks?: RunHooks, currentFile?: string): Promise<RunResult>
}
