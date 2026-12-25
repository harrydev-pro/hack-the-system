import type { Settings } from '../../core/types'
import type { SettingsService } from '../interfaces'

const KEY = 'hts.settings'
export const SETTINGS_VERSION = 1

export const DEFAULT_SETTINGS: Settings = {
  version: SETTINGS_VERSION,
  mouseSensitivity: 1,
  invertY: false,
  fov: 75,
  graphics: 'medium',
  masterVolume: 0.8,
  musicVolume: 0.5,
  sfxVolume: 0.8,
  subtitles: true,
  keybindings: {
    forward: 'KeyW',
    backward: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    jump: 'Space',
    interact: 'KeyE',
    pause: 'Escape',
  },
}

/** Small, per-device settings live in LocalStorage. Unknown or invalid fields fall back to defaults. */
export class LocalSettingsService implements SettingsService {
  load(): Settings {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return firstRunDefaults()
      const parsed = JSON.parse(raw) as Partial<Settings>
      return sanitizeSettings(parsed)
    } catch {
      return firstRunDefaults()
    }
  }

  save(settings: Settings): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(sanitizeSettings(settings)))
    } catch {
      /* storage blocked — settings stay in memory for this session */
    }
  }
}

/**
 * Defaults for a device with no saved settings. Phones and tablets start on Low graphics,
 * a wider field of view (small screen) and higher look sensitivity (finger drags are short).
 */
function firstRunDefaults(): Settings {
  const s = structuredClone(DEFAULT_SETTINGS)
  if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
    s.graphics = 'low'
    s.fov = 80
    s.mouseSensitivity = 1.4
  }
  return s
}

const clamp = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback

export function sanitizeSettings(s: Partial<Settings>): Settings {
  const d = DEFAULT_SETTINGS
  return {
    version: SETTINGS_VERSION,
    mouseSensitivity: clamp(s.mouseSensitivity, 0.1, 3, d.mouseSensitivity),
    invertY: typeof s.invertY === 'boolean' ? s.invertY : d.invertY,
    fov: clamp(s.fov, 60, 100, d.fov),
    graphics: s.graphics === 'low' || s.graphics === 'high' || s.graphics === 'medium' ? s.graphics : d.graphics,
    masterVolume: clamp(s.masterVolume, 0, 1, d.masterVolume),
    musicVolume: clamp(s.musicVolume, 0, 1, d.musicVolume),
    sfxVolume: clamp(s.sfxVolume, 0, 1, d.sfxVolume),
    subtitles: typeof s.subtitles === 'boolean' ? s.subtitles : d.subtitles,
    keybindings: { ...d.keybindings, ...(s.keybindings ?? {}) },
  }
}
