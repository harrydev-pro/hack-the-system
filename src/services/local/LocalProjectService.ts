import { createStore, del, entries, get, set } from 'idb-keyval'
import type { ProjectFiles } from '../../game/code/types'
import type { PortfolioEntry, ProjectService } from '../interfaces'

/**
 * Phase 1 project storage in IndexedDB (separate store from saves, since projects are larger).
 * Keys: "draft:<profile>:<challenge>" and "portfolio:<profile>:<challenge>".
 * Falls back to an in-memory map when IndexedDB is unavailable.
 */
export class LocalProjectService implements ProjectService {
  private store = typeof indexedDB !== 'undefined' ? createStore('hack-the-system-projects', 'projects') : null
  private memory = new Map<string, unknown>()

  private async read<T>(key: string): Promise<T | undefined> {
    if (this.store) {
      try {
        return (await get(key, this.store)) as T | undefined
      } catch {
        /* fall back */
      }
    }
    return this.memory.get(key) as T | undefined
  }

  private async write(key: string, value: unknown) {
    if (this.store) {
      try {
        await set(key, value, this.store)
        return
      } catch {
        /* fall back */
      }
    }
    this.memory.set(key, value)
  }

  private async all(): Promise<[string, unknown][]> {
    if (this.store) {
      try {
        return (await entries(this.store)).map(([k, v]) => [String(k), v])
      } catch {
        /* fall back */
      }
    }
    return [...this.memory.entries()]
  }

  private async remove(key: string) {
    this.memory.delete(key)
    if (this.store) {
      try {
        await del(key, this.store)
      } catch {
        /* ignore */
      }
    }
  }

  async loadDraft(profileId: string, challengeId: string) {
    return (await this.read<ProjectFiles>(`draft:${profileId}:${challengeId}`)) ?? null
  }

  saveDraft(profileId: string, challengeId: string, files: ProjectFiles) {
    return this.write(`draft:${profileId}:${challengeId}`, files)
  }

  deleteDraft(profileId: string, challengeId: string) {
    return this.remove(`draft:${profileId}:${challengeId}`)
  }

  async listPortfolio(profileId: string) {
    const prefix = `portfolio:${profileId}:`
    return (await this.all())
      .filter(([k]) => k.startsWith(prefix))
      .map(([, v]) => v as PortfolioEntry)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
  }

  async addToPortfolio(profileId: string, entry: PortfolioEntry) {
    const key = `portfolio:${profileId}:${entry.challengeId}`
    const prev = await this.read<PortfolioEntry>(key)
    // Keep the best version: more tests passed, then higher quality.
    if (prev && (prev.testsPassed > entry.testsPassed || (prev.testsPassed === entry.testsPassed && (prev.quality ?? 0) > (entry.quality ?? 0)))) return
    await this.write(key, entry)
  }

  async clearProfile(profileId: string) {
    for (const [k] of await this.all()) if (k.includes(`:${profileId}:`)) await this.remove(k)
  }
}
