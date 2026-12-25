import { useEffect, useMemo, useState } from 'react'
import { getMission } from '../../game/missions/catalog'
import { buildWebDocument, SANDBOX_ATTR } from '../../game/code/webBuild'
import { services, type PortfolioEntry } from '../../services'
import { useGame } from '../../state/gameStore'
import { ScreenFrame } from '../common/ScreenFrame'

/** Project portfolio (PRD §11.4): every application the player has built and submitted. */
export function PortfolioScreen() {
  const save = useGame((s) => s.save)
  const go = useGame((s) => s.go)
  const [items, setItems] = useState<PortfolioEntry[] | null>(null)
  const [sel, setSel] = useState<PortfolioEntry | null>(null)

  useEffect(() => {
    if (!save) return
    void services.projects.listPortfolio(save.profile.id).then((list) => {
      setItems(list)
      setSel(list[0] ?? null)
    })
  }, [save])

  if (!save) return null
  return (
    <ScreenFrame title="Project Portfolio" kicker={`${save.profile.callsign} · software you built`} onBack={() => go('command')}>
      {items === null && <p className="text-sm text-white/50">Loading…</p>}
      {items?.length === 0 && <p className="text-sm text-white/60">No projects yet. Every coding assignment you submit is added here with its code and a live preview.</p>}
      {items && items.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <ul className="space-y-2">
            {items.map((p) => {
              const m = getMission(p.missionId)
              return (
                <li key={p.challengeId}>
                  <button onClick={() => setSel(p)} className={`panel w-full p-3 text-left transition ${sel?.challengeId === p.challengeId ? 'border-neon-cyan/70' : 'hover:border-neon-cyan/40'}`}>
                    <div className="font-display text-sm text-white">{p.name}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.technologies.map((t) => (
                        <span key={t} className="border border-neon-cyan/25 px-1.5 text-[9px] uppercase tracking-wider text-neon-cyan/80">
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-1.5 text-[11px] text-white/45">
                      {m ? `Mission ${m.number} · ${m.title}` : p.missionId} · {new Date(p.completedAt).toLocaleDateString()}
                    </div>
                    <div className="text-[11px] text-white/45">
                      Tests {p.testsPassed}/{p.testsTotal}
                      {p.quality !== null ? ` · Quality ${p.quality}/100` : ''}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
          {sel && <ProjectView entry={sel} />}
        </div>
      )}
    </ScreenFrame>
  )
}

function ProjectView({ entry }: { entry: PortfolioEntry }) {
  const names = Object.keys(entry.files).filter((f) => !f.endsWith('.keep') && !entry.files[f].startsWith('data:'))
  const [file, setFile] = useState(names[0] ?? '')
  const [tab, setTab] = useState<'preview' | 'code'>(entry.kind === 'web' ? 'preview' : 'code')
  useEffect(() => {
    setFile(names[0] ?? '')
    setTab(entry.kind === 'web' ? 'preview' : 'code')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.challengeId])
  const doc = useMemo(() => (entry.kind === 'web' ? buildWebDocument(entry.files, 'index.html', { token: 'portfolio', mode: 'preview', mockApi: getMission(entry.missionId)?.challenges[entry.challengeId]?.mockApi }) : ''), [entry])
  return (
    <section className="panel flex min-h-[420px] flex-col overflow-hidden">
      <div className="flex items-center gap-1 border-b border-neon-cyan/20 px-3">
        {entry.kind === 'web' && (
          <button onClick={() => setTab('preview')} className={`border-b-2 px-3 py-2 text-[11px] uppercase tracking-widest ${tab === 'preview' ? 'border-neon-cyan text-neon-cyan' : 'border-transparent text-white/50'}`}>
            Preview
          </button>
        )}
        <button onClick={() => setTab('code')} className={`border-b-2 px-3 py-2 text-[11px] uppercase tracking-widest ${tab === 'code' ? 'border-neon-cyan text-neon-cyan' : 'border-transparent text-white/50'}`}>
          Code
        </button>
        <span className="ml-auto text-[11px] text-white/40">{entry.name}</span>
      </div>
      {tab === 'preview' ? (
        <iframe title={`${entry.name} preview`} sandbox={SANDBOX_ATTR} srcDoc={doc} className="min-h-[420px] w-full flex-1 bg-white" />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap gap-1 border-b border-white/10 p-2">
            {names.map((n) => (
              <button key={n} onClick={() => setFile(n)} className={`px-2 py-0.5 font-mono text-[11px] ${file === n ? 'bg-neon-cyan/15 text-white' : 'text-white/50 hover:text-white'}`}>
                {n}
              </button>
            ))}
          </div>
          <pre className="max-h-[520px] min-h-0 flex-1 overflow-auto bg-[#070a12] p-3 font-mono text-[12px] leading-relaxed text-white/80">{entry.files[file]}</pre>
        </div>
      )}
    </section>
  )
}
