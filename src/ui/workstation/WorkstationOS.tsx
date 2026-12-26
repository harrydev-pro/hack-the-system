import { useEffect, useRef, useState } from 'react'
import { DOCUMENTS } from '../../game/missions/documents'
import { rankForXp } from '../../game/progression/ranks'
import { services } from '../../services'
import { useGame } from '../../state/gameStore'
import { useMission } from '../../state/missionStore'
import { Button } from '../common/Button'

type Tab = 'inbox' | 'files' | 'terminal'

const INBOX = [
  { from: 'Director Elias', subject: 'Welcome, Ghost', body: 'You are one of eleven active operatives. Trust the Network. Trust Nyx. Trust nobody at NOVACORE.' },
  { from: 'Nyx', subject: 'Workstation notes', body: 'I patched your deck to route through the Phantom relay. Terminal accepts: help, whoami, status, scan, clear.' },
  { from: 'UNKNOWN', subject: '(no subject)', body: 'AURA sees more than you think.' },
]

/** The in-world Phantom OS shown when the player uses their workstation. */
export function WorkstationOS() {
  const open = useMission((s) => s.workstationOpen)
  const close = useMission((s) => s.closeWorkstation)
  const [tab, setTab] = useState<Tab>('inbox')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.code === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  if (!open) return null
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-8">
      <div className="panel rise flex h-full max-h-[620px] w-full max-w-4xl flex-col overflow-hidden">
        <header className="flex items-center gap-2 border-b border-neon-cyan/20 bg-neon-cyan/5 px-4 py-2">
          <span className="font-display text-sm tracking-[0.3em] text-neon-cyan">PHANTOM OS</span>
          <nav className="ml-4 flex gap-1">
            {(['inbox', 'files', 'terminal'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => {
                  services.audio.playSfx('click')
                  setTab(t)
                }}
                className={`px-3 py-1 text-xs uppercase tracking-widest ${tab === t ? 'bg-neon-cyan/20 text-neon-cyan' : 'text-white/50 hover:text-white'}`}
              >
                {t}
              </button>
            ))}
          </nav>
          <Button variant="ghost" className="ml-auto px-3 py-1 text-xs" onClick={close}>
            Log off (Esc)
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === 'inbox' && <Inbox />}
          {tab === 'files' && <Files />}
          {tab === 'terminal' && <Terminal />}
        </div>
      </div>
    </div>
  )
}

function Inbox() {
  const [sel, setSel] = useState(0)
  return (
    <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
      <ul className="space-y-1">
        {INBOX.map((m, i) => (
          <li key={i}>
            <button onClick={() => setSel(i)} className={`w-full px-3 py-2 text-left text-xs ${sel === i ? 'bg-neon-cyan/15 text-white' : 'text-white/60 hover:bg-white/5'}`}>
              <div className="font-bold">{m.from}</div>
              <div className="truncate text-white/50">{m.subject}</div>
            </button>
          </li>
        ))}
      </ul>
      <article className="text-sm">
        <div className="label">{INBOX[sel].from}</div>
        <h3 className="font-display text-lg text-white">{INBOX[sel].subject}</h3>
        <p className="mt-3 text-white/75">{INBOX[sel].body}</p>
      </article>
    </div>
  )
}

function Files() {
  const docs = useGame((s) => s.save?.documents ?? [])
  const [sel, setSel] = useState<string | null>(null)
  if (docs.length === 0) return <p className="text-sm text-white/50">No files yet. Documents you read in the world are archived here.</p>
  const d = sel ? DOCUMENTS[sel] : null
  return (
    <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
      <ul className="space-y-1">
        {docs.map((id) => (
          <li key={id}>
            <button onClick={() => setSel(id)} className={`w-full truncate px-3 py-2 text-left text-xs ${sel === id ? 'bg-neon-cyan/15 text-white' : 'text-white/60 hover:bg-white/5'}`}>
              ▤ {DOCUMENTS[id]?.title ?? id}
            </button>
          </li>
        ))}
      </ul>
      {d ? (
        <article className="text-sm">
          <div className="label">{d.author}</div>
          <h3 className="font-display text-lg text-white">{d.title}</h3>
          <p className="mt-3 whitespace-pre-line text-white/75">{d.body}</p>
        </article>
      ) : (
        <p className="text-sm text-white/40">Select a file.</p>
      )}
    </div>
  )
}

function Terminal() {
  const save = useGame((s) => s.save)
  const mission = useMission((s) => s.mission)
  const [lines, setLines] = useState<string[]>(['Phantom relay shell 2.1 — type "help"'])
  const [input, setInput] = useState('')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lines])

  const exec = (raw: string) => {
    const cmd = raw.trim().toLowerCase()
    const out: string[] = [`ghost@phantom:~$ ${raw}`]
    switch (cmd) {
      case '':
        break
      case 'help':
        out.push('help · whoami · status · scan · clear')
        break
      case 'whoami':
        out.push(save ? `${save.profile.callsign} — ${rankForXp(save.xp).rank.name}` : 'unknown')
        break
      case 'status':
        out.push(`mission: ${mission ? `${mission.number} ${mission.title}` : 'none'}`, `xp: ${save?.xp ?? 0}  credits: ${save?.credits ?? 0}`)
        break
      case 'scan':
        out.push('[sim] scanning Phantom relay…', '[sim] 3 friendly nodes · 1 NOVACORE beacon (passive)', '[sim] note: simulation only — no real network is touched')
        break
      case 'clear':
        setLines([])
        return
      default:
        out.push(`command not found: ${cmd}`)
    }
    setLines((l) => [...l, ...out].slice(-200))
  }

  return (
    <div className="flex h-full min-h-[300px] flex-col bg-black/60 p-3 font-mono text-xs text-neon-green" onClick={() => document.getElementById('ws-term')?.focus()}>
      <div className="flex-1 overflow-y-auto">
        {lines.map((l, i) => (
          <div key={i} className="whitespace-pre-wrap">
            {l}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          exec(input)
          setInput('')
        }}
      >
        <span>ghost@phantom:~$</span>
        <input id="ws-term" autoFocus value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 bg-transparent outline-none" spellCheck={false} autoComplete="off" aria-label="Terminal input" />
      </form>
    </div>
  )
}
