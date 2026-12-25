import type { AudioService, SaveService, SettingsService } from './interfaces'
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
} = {
  saves: new LocalSaveService(),
  settings: new LocalSettingsService(),
  audio: new SynthAudioService(),
}

export type { AudioService, SaveService, SettingsService, SfxId } from './interfaces'
