import { create } from 'zustand'
import type { SaveData, Settings } from '../core/types'
import { ACHIEVEMENTS, evaluateAchievements, type Achievement } from '../game/progression/achievements'
import { getMission } from '../game/missions/catalog'
import { rankForXp } from '../game/progression/ranks'
import { cosmeticById } from '../game/progression/cosmetics'
import { createNewSave } from '../game/progression/saveSchema'
import type { MissionScore } from '../game/progression/scoring'
import { services } from '../services'
import type { ProfileSummary } from '../services/interfaces'
import { useUi } from './uiStore'

export type Screen =
  | 'boot'
  | 'menu'
  | 'new-profile'
  | 'profiles'
  | 'command'
  | 'missions'
  | 'settings'
  | 'achievements'
  | 'portfolio'
  | 'upgrades'
  | 'credits'
  | 'playing'
  | 'results'

export interface MissionOutcome {
  missionId: string
  success: boolean
  failReason?: string
  timeMs: number
  mistakes: number
  hintsUsed: number
  score: MissionScore | null
  failedRuns?: number
  solvedChallenges?: string[]
  firstClear: boolean
  newAchievements: Achievement[]
  rankUp: string | null
  unlocked: string[]
}

interface GameState {
  screen: Screen
  /** Where Settings/Achievements return to. */
  returnTo: Screen
  save: SaveData | null
  profiles: ProfileSummary[]
  settings: Settings
  activeMissionId: string | null
  lastOutcome: MissionOutcome | null

  go: (screen: Screen) => void
  openSub: (screen: Screen) => void
  back: () => void
  init: () => Promise<void>
  refreshProfiles: () => Promise<void>
  createProfile: (callsign: string) => Promise<void>
  loadProfile: (id: string) => Promise<void>
  continueGame: () => Promise<void>
  deleteProfile: (id: string) => Promise<void>
  resetProgress: () => Promise<void>
  updateSettings: (patch: Partial<Settings>) => void
  startMission: (missionId: string) => void
  recordDocument: (docId: string) => void
  recordDecision: (key: string, value: string) => void
  buyCosmetic: (id: string) => boolean
  equipCosmetic: (id: string) => void
  applyOutcome: (o: Omit<MissionOutcome, 'newAchievements' | 'rankUp' | 'unlocked' | 'firstClear'>, tracks: string[], parTimeMs: number) => MissionOutcome
  persist: () => Promise<void>
}

export const useGame = create<GameState>((set, get) => ({
  screen: 'boot',
  returnTo: 'menu',
  save: null,
  profiles: [],
  settings: services.settings.load(),
  activeMissionId: null,
  lastOutcome: null,

  go: (screen) => set({ screen }),
  openSub: (screen) => set({ returnTo: get().screen === 'playing' ? 'playing' : get().screen, screen }),
  back: () => set({ screen: get().returnTo }),

  init: async () => {
    const s = get().settings
    services.audio.setVolumes(s.masterVolume, s.musicVolume, s.sfxVolume)
    await get().refreshProfiles()
    const active = await services.saves.getActiveProfileId()
    if (active) {
      const data = await services.saves.load(active)
      if (data) set({ save: data })
    }
  },

  refreshProfiles: async () => set({ profiles: await services.saves.listProfiles() }),

  createProfile: async (callsign) => {
    const data = createNewSave(callsign)
    await services.saves.save(data)
    await services.saves.setActiveProfileId(data.profile.id)
    set({ save: data })
    await get().refreshProfiles()
    get().startMission('m01')
  },

  loadProfile: async (id) => {
    const data = await services.saves.load(id)
    if (!data) {
      useUi.getState().pushToast('That save could not be read — it may be corrupted.', 'warn')
      return
    }
    await services.saves.setActiveProfileId(id)
    set({ save: data, screen: 'command' })
  },

  continueGame: async () => {
    if (get().save) set({ screen: 'command' })
    else set({ screen: 'profiles' })
  },

  deleteProfile: async (id) => {
    await services.saves.delete(id)
    await services.projects.clearProfile(id)
    if (get().save?.profile.id === id) set({ save: null })
    await get().refreshProfiles()
  },

  resetProgress: async () => {
    const cur = get().save
    if (!cur) return
    const fresh = createNewSave(cur.profile.callsign)
    fresh.profile = cur.profile
    await services.projects.clearProfile(cur.profile.id)
    set({ save: fresh })
    await get().persist()
    useUi.getState().pushToast('Progress reset. Your callsign was kept.', 'warn')
  },

  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch }
    services.settings.save(settings)
    services.audio.setVolumes(settings.masterVolume, settings.musicVolume, settings.sfxVolume)
    set({ settings })
  },

  startMission: (missionId) => {
    const m = getMission(missionId)
    if (!m?.playable) return
    set({ activeMissionId: missionId, screen: 'playing', lastOutcome: null })
  },

  recordDocument: (docId) => {
    const save = get().save
    if (!save || save.documents.includes(docId)) return
    set({ save: { ...save, documents: [...save.documents, docId] } })
    void get().persist()
  },

  recordDecision: (key, value) => {
    const save = get().save
    if (!save) return
    set({ save: { ...save, decisions: { ...save.decisions, [key]: value } } })
    void get().persist()
  },

  buyCosmetic: (id) => {
    const save = get().save
    const item = cosmeticById(id)
    if (!save || !item || save.cosmetics.owned.includes(id) || save.credits < item.cost) return false
    set({ save: { ...save, credits: save.credits - item.cost, cosmetics: { ...save.cosmetics, owned: [...save.cosmetics.owned, id], equipped: { ...save.cosmetics.equipped, [item.slot]: id } } } })
    void get().persist()
    return true
  },

  equipCosmetic: (id) => {
    const save = get().save
    const item = cosmeticById(id)
    if (!save || !item || !save.cosmetics.owned.includes(id)) return
    set({ save: { ...save, cosmetics: { ...save.cosmetics, equipped: { ...save.cosmetics.equipped, [item.slot]: id } } } })
    void get().persist()
  },

  applyOutcome: (o, tracks, parTimeMs) => {
    const prev = get().save!
    const mission = getMission(o.missionId)!
    const rec = prev.missions[o.missionId]
    const firstClear = o.success && !rec?.completed
    const save: SaveData = structuredClone(prev)
    const now = new Date().toISOString()
    const r = save.missions[o.missionId] ?? {
      missionId: o.missionId,
      completed: false,
      bestStars: 0,
      bestScore: 0,
      bestTimeMs: null,
      attempts: 0,
      failures: 0,
      lastPlayedAt: now,
    }
    r.attempts++
    r.lastPlayedAt = now
    save.stats.mistakes += o.mistakes
    save.stats.hintsUsed += o.hintsUsed
    save.stats.playTimeMs += o.timeMs
    const unlocked: string[] = []
    if (o.success && o.score) {
      r.completed = true
      r.bestStars = Math.max(r.bestStars, o.score.stars) as 0 | 1 | 2 | 3
      r.bestScore = Math.max(r.bestScore, o.score.score)
      r.bestTimeMs = r.bestTimeMs === null ? o.timeMs : Math.min(r.bestTimeMs, o.timeMs)
      save.xp += o.score.xp
      save.credits += o.score.credits
      for (const u of mission.unlocks) {
        if (!save.unlockedMissions.includes(u)) {
          save.unlockedMissions.push(u)
          unlocked.push(u)
        }
      }
    } else {
      r.failures++
      save.stats.missionsFailed++
    }
    save.missions[o.missionId] = r

    const newAchievements = o.success
      ? evaluateAchievements({
          save,
          lastMission: { missionId: o.missionId, stars: o.score?.stars ?? 0, hintsUsed: o.hintsUsed, timeMs: o.timeMs, parTimeMs, tracks, failedRuns: o.failedRuns ?? 0 },
        })
      : []
    for (const a of newAchievements) {
      save.achievements.push(a.id)
      save.xp += a.xp
    }
    const before = rankForXp(prev.xp).rank
    const after = rankForXp(save.xp).rank
    const outcome: MissionOutcome = { ...o, firstClear, newAchievements, rankUp: after.id !== before.id ? after.name : null, unlocked }
    set({ save, lastOutcome: outcome })
    void get().persist()
    for (const a of newAchievements) useUi.getState().pushToast(`Achievement unlocked — ${a.name}`, 'achievement')
    return outcome
  },

  persist: async () => {
    const save = get().save
    if (!save) return
    try {
      await services.saves.save(save)
    } catch (e) {
      console.error('[save] failed', e)
      useUi.getState().pushToast('Could not save progress to this browser.', 'warn')
    }
  },
}))

export const achievementById = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)
