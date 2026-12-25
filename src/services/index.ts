import type { AudioService, CodeRunnerService, ProjectService, SaveService, SettingsService } from './interfaces'
import { BrowserCodeRunner } from './local/BrowserCodeRunner'
import { LocalProjectService } from './local/LocalProjectService'
import { LocalSaveService } from './local/LocalSaveService'
import { LocalSettingsService } from './local/LocalSettingsService'
import { SynthAudioService } from './local/SynthAudioService'

/**
 * Service registry — the single place implementations are chosen.
 * Phase 2: replace LocalSaveService with an ApiSaveService (same interface).
 */
export const services: {
  saves: SaveService
  settings: SettingsService
  audio: AudioService
  projects: ProjectService
  code: CodeRunnerService
} = {
  saves: new LocalSaveService(),
  settings: new LocalSettingsService(),
  audio: new SynthAudioService(),
  projects: new LocalProjectService(),
  code: new BrowserCodeRunner(),
}

export type { AudioService, CodeRunnerService, PortfolioEntry, ProjectService, SaveService, SettingsService, SfxId } from './interfaces'
