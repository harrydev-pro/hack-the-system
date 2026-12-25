import { createStore, del, get, keys, set } from 'idb-keyval'
import type { SaveData } from '../../core/types'
import { migrateSave } from '../../game/progression/saveSchema'
import type { ProfileSummary, SaveService } from '../interfaces'

const ACTIVE_KEY = 'hts.activeProfile'

/**
 * Phase 1 save storage: one IndexedDB record per profile (via idb-keyval).
 * Falls back to LocalStorage when IndexedDB is unavailable (some private windows).
 * This is NOT secure or synced storage — clearing browser data deletes it.
 */
export class LocalSaveService implements SaveService {
  private store = typeof indexedDB !== 'undefined' ? createStore('hack-the-system', 'saves') : null

  private async rawGet(id: string): Promise<unknown> {
    if (this.store) {
      try {
        return await get(id, this.store)
      } catch {
        /* fall through to localStorage */
      }
    }
    const raw = safeLocal(() => localStorage.getItem(`hts.save.${id}`))
    return raw ? JSON.parse(raw) : undefined
  }

  async listProfiles(): Promise<ProfileSummary[]> {
    const ids = new Set<string>()
    if (this.store) {
      try {
        for (const k of await keys(this.store)) ids.add(String(k))
      } catch {
        /* ignore */
      }
    }
    safeLocal(() => {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k?.startsWith('hts.save.')) ids.add(k.slice('hts.save.'.length))
      }
    })
    const out: ProfileSummary[] = []
    for (const id of ids) {
      const data = await this.load(id)
      if (!data) continue
      out.push({
        profile: data.profile,
        updatedAt: data.updatedAt,
        xp: data.xp,
        completedMissions: Object.values(data.missions).filter((m) => m.completed).length,
      })
    }
    return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async load(profileId: string): Promise<SaveData | null> {
    const raw = await this.rawGet(profileId)
    if (raw === undefined) return null
    const result = migrateSave(raw)
    if (!result.ok) {
      console.warn(`[save] profile ${profileId} failed validation: ${result.error}`)
      return null
    }
    return result.data
  }

  async save(data: SaveData): Promise<void> {
    const stamped: SaveData = { ...data, updatedAt: new Date().toISOString() }
    if (this.store) {
      try {
        await set(stamped.profile.id, stamped, this.store)
        return
      } catch {
        /* fall back */
      }
    }
    safeLocal(() => localStorage.setItem(`hts.save.${stamped.profile.id}`, JSON.stringify(stamped)))
  }

  async delete(profileId: string): Promise<void> {
    if (this.store) {
      try {
        await del(profileId, this.store)
      } catch {
        /* ignore */
      }
    }
    safeLocal(() => localStorage.removeItem(`hts.save.${profileId}`))
    if ((await this.getActiveProfileId()) === profileId) await this.setActiveProfileId(null)
  }

  async getActiveProfileId(): Promise<string | null> {
    return safeLocal(() => localStorage.getItem(ACTIVE_KEY)) ?? null
  }

  async setActiveProfileId(profileId: string | null): Promise<void> {
    safeLocal(() =>
      profileId ? localStorage.setItem(ACTIVE_KEY, profileId) : localStorage.removeItem(ACTIVE_KEY),
    )
  }
}

function safeLocal<T>(fn: () => T): T | undefined {
  try {
    return fn()
  } catch {
    return undefined
  }
}
