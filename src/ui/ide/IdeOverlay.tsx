import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { equipped } from '../../game/progression/cosmetics'
import { services } from '../../services'
import { useGame } from '../../state/gameStore'
import { useIde, type BottomTab, type SideTab } from '../../state/ideStore'
import { useMission } from '../../state/missionStore'
import { useUi } from '../../state/uiStore'
import { CodeEditor } from './CodeEditor'
import { ConsolePanel, EditorTabs, FileTree, HistoryPanel, IncomingComm, MissionPanel, PreviewPane, TabButton, TerminalPanel, TestsPanel } from './panels'

/**
 * Computer / Coding mode. Opens when the mission engine sets `code` (the player sat down at a
 * workstation). The camera move to the monitor happens in PlayerController; this overlay powers
 * on just after it, framed like the monitor bezel.
 */

function useCompact() {
  const q = '(max-width: 900px), (max-height: 520px)'
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setCompact(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return compact
}

export function IdeOverlay() {
  const code = useMission((s) => s.code)
  const mission = useMission((s) => s.mission)
  const challenge = useIde((s) => s.challenge)
  const loadedFor = useRef<string | null>(null)

  // Open / close the IDE session with the mission engine.
  useEffect(() => {
    if (code && mission) {
      const key = `${mission.id}:${code.challengeId}:${code.review}`
      if (loadedFor.current === key) return
      loadedFor.current = key
      void useIde.getState().open(mission.challenges[code.challengeId], mission.id, code.review)
    } else if (!code && loadedFor.current) {
      loadedFor.current = null
      useIde.getState().close()
    }
  }, [code, mission])

  if (!code || !challenge || challenge.id !== code.challengeId) return null
  return (
    <IdeErrorBoundary>
      <Ide objective={code.objective ? mission?.objectives.find((o) => o.id === code.objective)?.text : undefined} />
    </IdeErrorBoundary>
  )
}

/** Keeps an IDE crash from blanking the whole game: the player can stand up and carry on. */
class IdeErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="absolute inset-0 z-20 flex overflow-y-auto bg-black/85 p-6" role="alert">
        <div className="panel m-auto max-w-md p-5 text-sm text-white/80">
          <div className="font-display tracking-widest text-neon-red">IDE ERROR</div>
          <p className="mt-2">The editor hit an unexpected error. Your code is saved locally.</p>
          <pre className="mt-2 whitespace-pre-wrap text-[11px] text-white/50">{this.state.error.message}</pre>
          <button
            className="mt-4 border border-white/30 px-3 py-1.5 font-display text-xs tracking-widest hover:bg-white/10"
            onClick={() => {
              this.setState({ error: null })
              useMission.getState().closeCode()
            }}
          >
            STAND UP
          </button>
        </div>
      </div>
    )
  }
}

function Ide({ objective }: { objective?: string }) {
  const ch = useIde((s) => s.challenge)!
  const running = useIde((s) => s.running)
  const passed = useIde((s) => s.passed)
  const review = useIde((s) => s.review)
  const bottom = useIde((s) => s.bottom)
  const side = useIde((s) => s.side)
  const tests = useIde((s) => s.tests)
  const testsRan = useIde((s) => s.testsRan)
  const consoleErrors = useIde((s) => s.console.filter((c) => c.level === 'error').length)
  const failedRuns = useIde((s) => s.failedRuns)
  const compact = useCompact()
  const eq = useGame((g) => g.save?.cosmetics.equipped)
  const accent = equipped(eq, 'monitor').color
  const termColor = equipped(eq, 'terminal').color
  const [pane, setPane] = useState<'files' | 'code' | 'side' | 'bottom'>('code')
  const ide = useIde.getState
  const active = useIde((s) => s.active)
  // Compact layout: opening a file from the explorer jumps to the editor.
  useEffect(() => {
    setPane((p) => (p === 'files' ? 'code' : p))
  }, [active])
  // Compact layout: show the output of Run (preview / console) and Test (results) straight away.
  useEffect(() => {
    if (running === 'test') setPane('bottom')
    else if (running === 'run') setPane(ch.kind === 'web' || ch.kind === 'sql' ? 'side' : 'bottom')
  }, [running, ch.kind])

  /* ── challenge comms (open / first-fail / pass / after:N) ── */
  useEffect(() => {
    if (review) return
    const timers: ReturnType<typeof setTimeout>[] = []
    for (const m of ch.messages ?? []) {
      if (m.trigger === 'open') timers.push(setTimeout(() => ide().deliver(m.line), 1400))
      else if (m.trigger.startsWith('after:')) timers.push(setTimeout(() => ide().deliver(m.line), Number(m.trigger.slice(6)) * 1000))
    }
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch.id, review])
  useEffect(() => {
    if (failedRuns === 1 && !review) ch.messages?.filter((m) => m.trigger === 'first-fail').forEach((m) => ide().deliver(m.line))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failedRuns])
  useEffect(() => {
    if (passed && !review) ch.messages?.filter((m) => m.trigger === 'pass').forEach((m) => ide().deliver(m.line))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passed])

  const standUp = () => {
    services.audio.playSfx('click')
    void ide().saveNow()
    useMission.getState().closeCode()
  }

  const submit = async () => {
    const s = ide()
    if (!s.passed || s.review) return
    await s.saveNow()
    const save = useGame.getState().save
    if (save) {
      await services.projects.addToPortfolio(save.profile.id, {
        challengeId: ch.id,
        missionId: s.missionId ?? '',
        name: ch.portfolio.name,
        technologies: ch.portfolio.technologies,
        kind: ch.kind,
        completedAt: new Date().toISOString(),
        quality: s.quality?.score ?? null,
        testsPassed: s.tests.filter((t) => t.passed).length,
        testsTotal: ch.tests.length,
        files: s.files,
      })
      useGame.setState({ save: { ...save, stats: { ...save.stats, puzzlesSolved: save.stats.puzzlesSolved + 1 } } })
    }
    useUi.getState().pushToast(`Submitted — ${ch.portfolio.name} added to your portfolio`, 'success')
    useMission.getState().finishCode({ failedRuns: s.failedRuns, hintLevels: Array.from({ length: s.hintLevel }, (_, i) => i + 1), quality: s.quality?.score ?? null })
  }

  // Esc stands up unless the editor used it (search panel, autocomplete).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const t = e.target as HTMLElement | null
      if (t?.closest('.cm-panels, .cm-tooltip')) return
      standUp()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sideTabs: SideTab[] = ['mission', ...(ch.kind === 'web' || ch.kind === 'sql' ? (['preview'] as SideTab[]) : []), ...(ch.history?.length ? (['history'] as SideTab[]) : [])]
  const sideLabel = (t: SideTab) => (t === 'preview' ? (ch.kind === 'sql' ? 'Results' : 'Preview') : t === 'history' ? 'History' : 'Mission')
  const nPassed = tests.filter((t) => t?.passed).length

  const sidePanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex border-b border-neon-cyan/15 bg-black/30">
        {sideTabs.map((t) => (
          <TabButton key={t} on={side === t} onClick={() => ide().setSide(t)}>
            {sideLabel(t)}
          </TabButton>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        {side === 'mission' && <MissionPanel objective={objective} />}
        {side === 'preview' && <PreviewPane />}
        {side === 'history' && <HistoryPanel />}
      </div>
    </div>
  )

  const bottomPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex border-b border-neon-cyan/15 bg-black/30">
        {(['console', 'tests', 'terminal'] as BottomTab[]).map((t) => (
          <TabButton
            key={t}
            on={bottom === t}
            onClick={() => ide().setBottom(t)}
            badge={
              t === 'console' && consoleErrors ? (
                <span className="rounded bg-neon-red/80 px-1 text-[9px] text-white">{consoleErrors}</span>
              ) : t === 'tests' && testsRan ? (
                <span className={`rounded px-1 text-[9px] text-black ${passed ? 'bg-neon-green' : 'bg-neon-amber'}`}>
                  {nPassed}/{tests.length}
                </span>
              ) : null
            }
          >
            {t}
          </TabButton>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        {bottom === 'console' && <ConsolePanel />}
        {bottom === 'tests' && <TestsPanel onSubmit={submit} />}
        {bottom === 'terminal' && <TerminalPanel />}
      </div>
    </div>
  )

  const editor = (
    <div className="flex h-full min-h-0 flex-col bg-[#070a12]">
      <EditorTabs />
      <div className="min-h-0 flex-1">
        <CodeEditor />
      </div>
    </div>
  )

  const btn = 'flex items-center gap-1.5 border px-3 py-1 font-display text-[11px] tracking-widest transition disabled:opacity-40'

  return (
    <div className="ide-boot absolute inset-0 z-20 flex items-center justify-center bg-black/80 p-0 sm:p-3 lg:p-5" role="dialog" aria-label="Workstation code editor">
      <div
        className="ide-screen relative flex h-full w-full max-w-[1680px] flex-col overflow-hidden border bg-[#05070d] sm:rounded-lg"
        style={{ borderColor: `${accent}55`, boxShadow: `0 0 60px ${accent}22`, ['--term-color' as string]: termColor }}
      >
        {/* Top bar */}
        <header className="flex flex-wrap items-center gap-2 border-b border-neon-cyan/20 bg-gradient-to-r from-neon-cyan/[0.08] to-transparent px-3 py-1.5">
          <span className="font-display text-[11px] tracking-[0.3em]" style={{ color: accent }}>
            ◈ PHANTOM IDE
          </span>
          <span className="hidden truncate text-[12px] text-white/70 md:inline">— {ch.title}</span>
          {review && <span className="border border-white/20 px-1.5 text-[9px] uppercase tracking-wider text-white/50">review</span>}
          <div className="ml-auto flex items-center gap-1.5">
            {running && <span className="mr-1 animate-pulse text-[11px] text-neon-amber">{running === 'run' ? 'running…' : 'testing…'}</span>}
            <button className={`${btn} border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/10`} disabled={!!running} onClick={() => ide().run()} title="Run (Ctrl+Enter)">
              ▶ RUN
            </button>
            <button className={`${btn} border-neon-amber/50 text-neon-amber hover:bg-neon-amber/10`} disabled={!!running} onClick={() => ide().test()} title="Run tests (Ctrl+Shift+Enter)">
              ✓ TEST
            </button>
            {!review && (
              <button className={`${btn} ${passed ? 'border-neon-green bg-neon-green/15 text-neon-green hover:bg-neon-green/25' : 'border-white/15 text-white/40'}`} disabled={!passed || !!running} onClick={submit} title={passed ? 'Submit your solution' : 'Pass every test first'}>
                ⬆ SUBMIT
              </button>
            )}
            <button className={`${btn} border-white/20 text-white/70 hover:bg-white/10`} onClick={standUp} title="Stand up (Esc)">
              ⎋ STAND UP
            </button>
          </div>
        </header>

        {compact ? (
          <>
            <nav className="flex border-b border-neon-cyan/15 bg-black/30">
              {(['files', 'code', 'side', 'bottom'] as const).map((p) => (
                <TabButton key={p} on={pane === p} onClick={() => setPane(p)}>
                  {p === 'files' ? 'Files' : p === 'code' ? 'Code' : p === 'side' ? 'Brief / Preview' : 'Console / Tests'}
                </TabButton>
              ))}
            </nav>
            <div className="min-h-0 flex-1">
              {pane === 'files' && <FileTree />}
              <div className={pane === 'code' ? 'h-full' : 'hidden'}>{editor}</div>
              {pane === 'side' && sidePanel}
              {pane === 'bottom' && bottomPanel}
            </div>
          </>
        ) : (
          <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: '210px minmax(0,1fr) minmax(340px,38%)', gridTemplateRows: 'minmax(0,1fr) minmax(150px,36%)' }}>
            <aside className="row-span-2 min-h-0 border-r border-neon-cyan/15 bg-black/40">
              <FileTree />
            </aside>
            <section className="min-h-0 border-r border-neon-cyan/15">{editor}</section>
            <section className="min-h-0">{sidePanel}</section>
            <section className="col-span-2 min-h-0 border-t border-neon-cyan/20 bg-black/40">{bottomPanel}</section>
          </div>
        )}
        <IncomingComm />
      </div>
    </div>
  )
}
