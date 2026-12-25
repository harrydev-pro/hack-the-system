import { create } from 'zustand'
import type { DialogueLine } from '../core/types'
import { reviewQuality } from '../game/code/quality'
import { previewDocument } from '../game/code/runners/browser'
import { execTerminal, isDir, KEEP } from '../game/code/terminal'
import type { CodeChallenge, ConsoleEntry, ProjectFiles, QualityReport, SqlResultSet, TestResult } from '../game/code/types'
import { services } from '../services'
import { useGame } from './gameStore'

/**
 * State of the open IDE session (one coding challenge at a workstation).
 * The mission engine decides WHEN a challenge opens and what solving it does; this store
 * handles editing, running, testing, hints, the terminal and draft autosave.
 */

export type BottomTab = 'console' | 'tests' | 'terminal'
export type SideTab = 'mission' | 'preview' | 'history'

export interface TermLine {
  text: string
  kind: 'in' | 'out' | 'err' | 'sys'
}

interface IdeState {
  challenge: CodeChallenge | null
  missionId: string | null
  review: boolean
  files: ProjectFiles
  starter: ProjectFiles
  tabs: string[]
  active: string | null
  console: ConsoleEntry[]
  tests: TestResult[]
  testsRan: boolean
  running: 'run' | 'test' | null
  sqlSets: SqlResultSet[] | null
  runs: number
  failedRuns: number
  hintLevel: number
  quality: QualityReport | null
  passed: boolean
  previewDoc: string | null
  previewToken: string
  previewKey: number
  storage: Record<string, string>
  term: TermLine[]
  cwd: string
  bottom: BottomTab
  side: SideTab
  comms: DialogueLine[]
  incoming: DialogueLine | null
  /** Editor jump target from a console/test click. `n` makes repeated clicks re-trigger. */
  reveal: { file: string; line: number; n: number } | null
  dirtySince: number | null

  open: (ch: CodeChallenge, missionId: string, review: boolean) => Promise<void>
  close: () => void
  setFile: (path: string, content: string) => void
  openFile: (path: string) => void
  closeTab: (path: string) => void
  createFile: (path: string) => string | null
  createFolder: (path: string) => string | null
  renamePath: (from: string, to: string) => string | null
  deletePath: (path: string) => string | null
  resetProject: () => void
  run: () => Promise<void>
  test: () => Promise<void>
  hint: () => void
  terminal: (input: string) => void
  setBottom: (t: BottomTab) => void
  setSide: (t: SideTab) => void
  revealAt: (file: string, line: number) => void
  deliver: (line: DialogueLine) => void
  dismissIncoming: () => void
  setStorage: (s: Record<string, string>) => void
  pushConsole: (e: ConsoleEntry) => void
  saveNow: () => Promise<void>
}

const initial = {
  challenge: null,
  missionId: null,
  review: false,
  files: {},
  starter: {},
  tabs: [],
  active: null,
  console: [],
  tests: [],
  testsRan: false,
  running: null,
  sqlSets: null,
  runs: 0,
  failedRuns: 0,
  hintLevel: 0,
  quality: null,
  passed: false,
  previewDoc: null,
  previewToken: '',
  previewKey: 0,
  storage: {},
  term: [] as TermLine[],
  cwd: '',
  bottom: 'console' as BottomTab,
  side: 'mission' as SideTab,
  comms: [] as DialogueLine[],
  incoming: null,
  reveal: null,
  dirtySince: null,
}

const profileId = () => useGame.getState().save?.profile.id ?? 'anon'
const callsign = () => (useGame.getState().save?.profile.callsign ?? 'ghost').toLowerCase().replace(/\s+/g, '-')

/** Starter files plus a read-only schema.sql for SQL challenges. */
export function starterFiles(ch: CodeChallenge): ProjectFiles {
  const f = { ...ch.files }
  if (ch.kind === 'sql' && ch.schema && f['schema.sql'] === undefined) f['schema.sql'] = ch.schema
  return f
}

export function isReadOnly(ch: CodeChallenge | null, path: string): boolean {
  if (!ch) return true
  return (ch.readOnly ?? []).includes(path) || (ch.kind === 'sql' && path === 'schema.sql' && ch.files['schema.sql'] === undefined)
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
let tokenN = 0

export const useIde = create<IdeState>((set, get) => {
  const log = (e: ConsoleEntry) => set({ console: [...get().console, e].slice(-500) })
  const termOut = (lines: string[], kind: TermLine['kind'] = 'out') => set({ term: [...get().term, ...lines.map((text) => ({ text, kind }))].slice(-400) })

  const scheduleSave = () => {
    if (get().review) return
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => void get().saveNow(), 700)
  }

  const validPath = (p: string) => /^[A-Za-z0-9_\-.][A-Za-z0-9_\-./]*$/.test(p) && !p.includes('..') && !p.endsWith('/')

  const renderPreview = () => {
    const ch = get().challenge
    if (!ch || ch.kind !== 'web') return
    const token = `p${Date.now().toString(36)}${tokenN++}`
    set({ previewDoc: previewDocument(ch, get().files, get().storage, token), previewToken: token, previewKey: get().previewKey + 1 })
  }

  return {
    ...initial,

    open: async (ch, missionId, review) => {
      const starter = starterFiles(ch)
      const draft = await services.projects.loadDraft(profileId(), ch.id)
      // Draft keeps the player's edits; read-only files always come from the challenge.
      const files: ProjectFiles = draft ? { ...draft } : { ...starter }
      for (const p of ch.readOnly ?? []) if (starter[p] !== undefined) files[p] = starter[p]
      if (starter['schema.sql'] !== undefined) files['schema.sql'] = starter['schema.sql']
      const first = ch.open ?? Object.keys(files).find((f) => !f.endsWith(KEEP)) ?? null
      set({
        ...initial,
        challenge: ch,
        missionId,
        review,
        files,
        starter,
        tabs: first ? [first] : [],
        active: first,
        side: 'mission',
        term: [
          { text: `Phantom dev shell — project "${ch.title}"`, kind: 'sys' },
          { text: 'Type "help" for commands. Everything here is simulated and sandboxed.', kind: 'sys' },
        ],
      })
      if (draft) log({ level: 'system', text: 'Restored your saved work on this project.' })
      if (ch.kind === 'web') renderPreview()
    },

    close: () => {
      void get().saveNow()
      set({ ...initial })
    },

    setFile: (path, content) => {
      if (get().review || isReadOnly(get().challenge, path)) return
      if (get().files[path] === content) return
      set({ files: { ...get().files, [path]: content }, dirtySince: get().dirtySince ?? Date.now() })
      scheduleSave()
    },

    openFile: (path) => {
      if (get().files[path] === undefined) return
      const tabs = get().tabs.includes(path) ? get().tabs : [...get().tabs, path]
      set({ tabs, active: path })
    },

    closeTab: (path) => {
      const tabs = get().tabs.filter((t) => t !== path)
      set({ tabs, active: get().active === path ? (tabs[tabs.length - 1] ?? null) : get().active })
    },

    createFile: (raw) => {
      const path = raw.trim().replace(/^\/+/, '')
      if (get().review) return 'This project is read-only in review mode.'
      if (!validPath(path)) return 'Use letters, numbers, - _ . and / only.'
      if (get().files[path] !== undefined || isDir(get().files, path)) return 'That name already exists.'
      const files = { ...get().files, [path]: '' }
      const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : ''
      if (dir && files[`${dir}/${KEEP}`] !== undefined) delete files[`${dir}/${KEEP}`]
      set({ files })
      get().openFile(path)
      scheduleSave()
      return null
    },

    createFolder: (raw) => {
      const path = raw.trim().replace(/^\/+|\/+$/g, '')
      if (get().review) return 'This project is read-only in review mode.'
      if (!validPath(path)) return 'Use letters, numbers, - _ . and / only.'
      if (get().files[path] !== undefined || isDir(get().files, path)) return 'That name already exists.'
      set({ files: { ...get().files, [`${path}/${KEEP}`]: '' } })
      scheduleSave()
      return null
    },

    renamePath: (from, raw) => {
      const to = raw.trim().replace(/^\/+|\/+$/g, '')
      const { files, challenge } = get()
      if (get().review) return 'This project is read-only in review mode.'
      if (!validPath(to)) return 'Use letters, numbers, - _ . and / only.'
      if (from === to) return null
      if (files[to] !== undefined || isDir(files, to)) return 'That name already exists.'
      const moved = Object.keys(files).filter((f) => f === from || f.startsWith(`${from}/`))
      if (moved.some((f) => isReadOnly(challenge, f))) return 'Read-only files cannot be renamed.'
      const next: ProjectFiles = {}
      const map = (f: string) => (f === from ? to : `${to}${f.slice(from.length)}`)
      for (const [f, c] of Object.entries(files)) next[moved.includes(f) ? map(f) : f] = c
      set({ files: next, tabs: get().tabs.map((t) => (moved.includes(t) ? map(t) : t)), active: get().active && moved.includes(get().active!) ? map(get().active!) : get().active })
      scheduleSave()
      return null
    },

    deletePath: (path) => {
      const { files, challenge } = get()
      if (get().review) return 'This project is read-only in review mode.'
      const hits = Object.keys(files).filter((f) => f === path || f.startsWith(`${path}/`))
      if (hits.some((f) => isReadOnly(challenge, f))) return 'Read-only files cannot be deleted.'
      const next = { ...files }
      hits.forEach((f) => delete next[f])
      const tabs = get().tabs.filter((t) => !hits.includes(t))
      set({ files: next, tabs, active: get().active && hits.includes(get().active!) ? (tabs[0] ?? null) : get().active })
      scheduleSave()
      return null
    },

    resetProject: () => {
      const ch = get().challenge
      if (!ch || get().review) return
      const starter = starterFiles(ch)
      set({ files: { ...starter }, tabs: ch.open ? [ch.open] : [], active: ch.open ?? null, tests: [], testsRan: false, passed: false, quality: null })
      void services.projects.deleteDraft(profileId(), ch.id)
      log({ level: 'system', text: 'Project reset to the original starter files.' })
      renderPreview()
    },

    run: async () => {
      const ch = get().challenge
      if (!ch || get().running) return
      services.audio.playSfx('type')
      set({ running: 'run', console: [], sqlSets: null, bottom: 'console' })
      log({ level: 'system', text: `▶ Run — ${new Date().toLocaleTimeString()}` })
      if (ch.kind === 'web') {
        set({ side: 'preview' })
        renderPreview()
      }
      const res = await services.code.run(ch, get().files, 'run', { onConsole: log }, get().active ?? undefined)
      set({ running: null, sqlSets: res.sql ?? null, runs: get().runs + 1 })
      if (ch.kind === 'sql') set({ side: 'preview' })
      if (ch.kind !== 'web' && !res.console.some((c) => c.level === 'error')) log({ level: 'system', text: `Finished in ${Math.round(res.durationMs)} ms.` })
    },

    test: async () => {
      const ch = get().challenge
      if (!ch || get().running) return
      services.audio.playSfx('type')
      set({ running: 'test', tests: [], testsRan: false, bottom: 'tests', console: [] })
      log({ level: 'system', text: `✓ Running ${ch.tests.length} tests…` })
      if (ch.kind === 'web') renderPreview()
      const res = await services.code.run(ch, get().files, 'test', {
        onConsole: log,
        onTest: (r, i) => {
          const tests = [...get().tests]
          tests[i] = r
          set({ tests })
        },
      })
      const passed = res.tests.length === ch.tests.length && res.tests.every((t) => t.passed)
      const quality = passed ? reviewQuality(ch, get().files) : null
      set({ running: null, testsRan: true, tests: res.tests, passed, quality, runs: get().runs + 1, failedRuns: get().failedRuns + (passed ? 0 : 1) })
      const n = res.tests.filter((t) => t.passed).length
      log({ level: passed ? 'info' : 'warn', text: `${n} passed, ${res.tests.length - n} failed` })
      services.audio.playSfx(passed ? 'success' : 'error')
    },

    hint: () => {
      const ch = get().challenge
      if (!ch || get().hintLevel >= 3) return
      set({ hintLevel: get().hintLevel + 1, side: 'mission' })
      services.audio.playSfx('notify')
    },

    terminal: (input) => {
      const ch = get().challenge
      if (!ch) return
      termOut([`${callsign()}@phantom:~/project${get().cwd ? `/${get().cwd}` : ''}$ ${input}`], 'in')
      const r = execTerminal(input, { files: get().files, cwd: get().cwd, starter: get().starter, readOnly: [...(ch.readOnly ?? []), ...(ch.kind === 'sql' ? ['schema.sql'] : [])], history: ch.history, kind: ch.kind, user: callsign() })
      if (r.files && !get().review) {
        set({ files: r.files })
        scheduleSave()
      } else if (r.files) termOut(['read-only: this project is in review mode'], 'err')
      if (r.cwd !== undefined) set({ cwd: r.cwd })
      termOut(r.out, r.out.some((l) => /not found|No such|fatal|cannot|read-only/.test(l)) ? 'err' : 'out')
      const a = r.action
      if (!a) return
      if (a.type === 'clear') set({ term: [] })
      else if (a.type === 'open') get().openFile(a.path)
      else if (a.type === 'run') void get().run()
      else if (a.type === 'test') void get().test().then(() => termOut([`${get().tests.filter((t) => t.passed).length}/${get().tests.length} tests passed`], get().passed ? 'sys' : 'err'))
      else if (a.type === 'node' || a.type === 'sql') {
        const ch2: CodeChallenge = a.type === 'node' ? { ...ch, entry: a.path } : ch
        set({ running: 'run', console: [] })
        void services.code
          .run(ch2, get().files, 'run', { onConsole: (e) => { log(e); termOut([e.text], e.level === 'error' ? 'err' : 'out') } }, a.path)
          .then((res) => {
            set({ running: null, sqlSets: res.sql ?? null })
            if (res.sql) {
              set({ side: 'preview' })
              for (const s of res.sql) termOut([s.columns.join(' | '), ...s.values.slice(0, 20).map((row) => row.map((v) => (v === null ? 'NULL' : String(v))).join(' | ')), `(${s.values.length} rows)`])
            }
          })
      }
    },

    setBottom: (bottom) => set({ bottom }),
    setSide: (side) => set({ side }),
    revealAt: (file, line) => {
      if (get().files[file] === undefined) return
      get().openFile(file)
      set({ reveal: { file, line, n: (get().reveal?.n ?? 0) + 1 } })
    },
    deliver: (line) => {
      set({ comms: [...get().comms, line], incoming: line })
      services.audio.playSfx('comm')
    },
    dismissIncoming: () => set({ incoming: null }),
    setStorage: (storage) => set({ storage }),
    pushConsole: log,

    saveNow: async () => {
      const { challenge, files, review } = get()
      if (!challenge || review) return
      if (saveTimer) {
        clearTimeout(saveTimer)
        saveTimer = null
      }
      try {
        await services.projects.saveDraft(profileId(), challenge.id, files)
        set({ dirtySince: null })
      } catch {
        log({ level: 'warn', text: 'Could not save your work to this browser.' })
      }
    },
  }
})
