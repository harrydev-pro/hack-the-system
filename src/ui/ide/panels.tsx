import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { unifiedDiff } from '../../game/code/diff'
import { KEEP, snapshotAt } from '../../game/code/terminal'
import { SANDBOX_ATTR } from '../../game/code/webBuild'
import type { ConsoleEntry, TestResult } from '../../game/code/types'
import { HINT_PENALTY } from '../../game/progression/scoring'
import { isReadOnly, useIde } from '../../state/ideStore'
import { SPEAKERS } from '../common/speakers'

/* ─────────────────────────── shared bits ─────────────────────────── */

export function TabButton({ on, onClick, children, badge }: { on: boolean; onClick: () => void; children: ReactNode; badge?: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-1.5 text-[11px] uppercase tracking-widest transition ${on ? 'border-neon-cyan text-neon-cyan' : 'border-transparent text-white/45 hover:text-white/80'}`}
    >
      {children}
      {badge}
    </button>
  )
}

/** Tiny markdown: paragraphs, "- " bullets, **bold**, `code`. */
export function Md({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
      part.startsWith('**') ? (
        <strong key={i} className="text-white">
          {part.slice(2, -2)}
        </strong>
      ) : part.startsWith('`') ? (
        <code key={i} className="rounded bg-white/10 px-1 font-mono text-[0.92em] text-neon-cyan">
          {part.slice(1, -1)}
        </code>
      ) : (
        part
      ),
    )
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) =>
        line.startsWith('- ') ? (
          <div key={i} className="flex gap-2">
            <span className="text-neon-cyan">›</span>
            <span>{inline(line.slice(2))}</span>
          </div>
        ) : line.trim() ? (
          <p key={i}>{inline(line)}</p>
        ) : null,
      )}
    </div>
  )
}

function FileLink({ file, line }: { file?: string; line?: number }) {
  const reveal = useIde((s) => s.revealAt)
  if (!file) return null
  return (
    <button onClick={() => reveal(file, line ?? 1)} className="ml-2 shrink-0 font-mono text-[11px] text-neon-cyan/80 underline decoration-dotted hover:text-neon-cyan">
      {file}
      {line ? `:${line}` : ''}
    </button>
  )
}

const fileIcon = (p: string) => (p.endsWith('.html') ? '◇' : p.endsWith('.css') ? '◈' : p.endsWith('.js') ? '◆' : p.endsWith('.sql') ? '▦' : p.endsWith('.json') ? '{}' : p.endsWith('.md') ? '¶' : /\.(png|jpe?g|svg|gif)$/.test(p) ? '▣' : '▤')

/* ─────────────────────────── file explorer ─────────────────────────── */

interface Node {
  name: string
  path: string
  dir: boolean
  children: Node[]
}

function buildTree(paths: string[]): Node[] {
  const root: Node = { name: '', path: '', dir: true, children: [] }
  for (const p of paths) {
    const parts = p.split('/')
    let cur = root
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/')
      const leaf = i === parts.length - 1
      if (leaf && part === KEEP) return
      let child = cur.children.find((c) => c.name === part)
      if (!child) {
        child = { name: part, path, dir: !leaf, children: [] }
        cur.children.push(child)
      }
      cur = child
    })
  }
  const sort = (n: Node) => {
    n.children.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1))
    n.children.forEach(sort)
  }
  sort(root)
  return root.children
}

export function FileTree() {
  const files = useIde((s) => s.files)
  const active = useIde((s) => s.active)
  const review = useIde((s) => s.review)
  const ch = useIde((s) => s.challenge)
  const dirty = useIde((s) => s.dirtySince)
  const ide = useIde.getState
  const [editing, setEditing] = useState<{ mode: 'file' | 'folder' | 'rename'; path?: string; value: string } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [confirmReset, setConfirmReset] = useState(false)
  const tree = useMemo(() => buildTree(Object.keys(files)), [files])

  const commit = () => {
    if (!editing) return
    const v = editing.value.trim()
    if (!v) return setEditing(null)
    const e = editing.mode === 'file' ? ide().createFile(v) : editing.mode === 'folder' ? ide().createFolder(v) : ide().renamePath(editing.path!, v)
    if (e) setErr(e)
    else {
      setErr(null)
      setEditing(null)
    }
  }

  const input = (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        commit()
      }}
      className="px-2 py-1"
    >
      <input
        autoFocus
        value={editing?.value ?? ''}
        onChange={(e) => setEditing((x) => (x ? { ...x, value: e.target.value } : x))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setEditing(null), setErr(null))}
        placeholder={editing?.mode === 'folder' ? 'folder name' : 'path/name.js'}
        className="w-full border border-neon-cyan/50 bg-black/60 px-1.5 py-0.5 font-mono text-[11px] text-white outline-none"
        aria-label="File name"
      />
      {err && <div className="mt-1 text-[10px] text-neon-red">{err}</div>}
    </form>
  )

  const render = (nodes: Node[], depth: number): ReactNode =>
    nodes.map((n) => {
      const ro = !n.dir && isReadOnly(ch, n.path)
      const open = !collapsed.has(n.path)
      if (editing?.mode === 'rename' && editing.path === n.path) return <div key={n.path}>{input}</div>
      return (
        <div key={n.path}>
          <div
            className={`group flex cursor-pointer items-center gap-1.5 py-[3px] pr-1 text-[12px] ${active === n.path ? 'bg-neon-cyan/15 text-white' : 'text-white/70 hover:bg-white/5'}`}
            style={{ paddingLeft: 8 + depth * 12 }}
            onClick={() => (n.dir ? setCollapsed((c) => { const s = new Set(c); if (s.has(n.path)) s.delete(n.path); else s.add(n.path); return s }) : ide().openFile(n.path))}
          >
            <span className="w-3 shrink-0 text-center text-[10px] text-white/40">{n.dir ? (open ? '▾' : '▸') : ''}</span>
            <span className={`shrink-0 text-[10px] ${n.dir ? 'text-neon-amber/80' : 'text-neon-cyan/70'}`}>{n.dir ? '▰' : fileIcon(n.path)}</span>
            <span className="truncate font-mono">{n.name}</span>
            {ro && <span title="Read-only" className="text-[10px] text-white/35">🔒</span>}
            {!review && !ro && (
              <span className="ml-auto hidden shrink-0 gap-1 group-hover:flex">
                <button title="Rename" aria-label={`Rename ${n.name}`} className="px-1 text-white/50 hover:text-white" onClick={(e) => (e.stopPropagation(), setErr(null), setEditing({ mode: 'rename', path: n.path, value: n.path }))}>
                  ✎
                </button>
                <button title="Delete" aria-label={`Delete ${n.name}`} className="px-1 text-white/50 hover:text-neon-red" onClick={(e) => { e.stopPropagation(); const r = ide().deletePath(n.path); if (r) setErr(r) }}>
                  ✕
                </button>
              </span>
            )}
          </div>
          {n.dir && open && render(n.children, depth + 1)}
        </div>
      )
    })

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-1 border-b border-neon-cyan/15 px-2 py-1.5">
        <span className="label mr-auto text-[10px]">Explorer</span>
        {!review && (
          <>
            <button title="New file" aria-label="New file" onClick={() => (setErr(null), setEditing({ mode: 'file', value: '' }))} className="px-1.5 text-xs text-white/60 hover:text-neon-cyan">
              +▤
            </button>
            <button title="New folder" aria-label="New folder" onClick={() => (setErr(null), setEditing({ mode: 'folder', value: '' }))} className="px-1.5 text-xs text-white/60 hover:text-neon-cyan">
              +▰
            </button>
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        {editing && editing.mode !== 'rename' && input}
        {render(tree, 0)}
        {err && !editing && <div className="px-2 py-1 text-[10px] text-neon-red">{err}</div>}
      </div>
      <div className="border-t border-neon-cyan/15 px-2 py-1.5 text-[10px] text-white/35">
        {review ? (
          'Review mode — read only'
        ) : confirmReset ? (
          <span className="flex items-center gap-2">
            Reset all files?
            <button className="text-neon-red hover:underline" onClick={() => (ide().resetProject(), setConfirmReset(false))}>
              Yes
            </button>
            <button className="hover:underline" onClick={() => setConfirmReset(false)}>
              No
            </button>
          </span>
        ) : (
          <span className="flex items-center justify-between">
            <span>{dirty ? 'Saving…' : 'Saved locally'}</span>
            <button className="hover:text-neon-red" onClick={() => setConfirmReset(true)}>
              Reset project
            </button>
          </span>
        )}
      </div>
    </div>
  )
}

/* ─────────────────────────── editor tabs ─────────────────────────── */

export function EditorTabs() {
  const tabs = useIde((s) => s.tabs)
  const active = useIde((s) => s.active)
  const ch = useIde((s) => s.challenge)
  return (
    <div className="flex min-h-[30px] overflow-x-auto border-b border-neon-cyan/15 bg-black/30">
      {tabs.map((t) => (
        <div key={t} className={`group flex shrink-0 items-center gap-1.5 border-r border-white/5 px-3 py-1 text-[12px] ${t === active ? 'bg-[#070a12] text-white' : 'text-white/50 hover:text-white/80'}`}>
          <button onClick={() => useIde.getState().openFile(t)} className="flex items-center gap-1.5 font-mono">
            <span className="text-[10px] text-neon-cyan/70">{fileIcon(t)}</span>
            {t.split('/').pop()}
            {isReadOnly(ch, t) && <span className="text-[10px] text-white/35">🔒</span>}
          </button>
          <button aria-label={`Close ${t}`} onClick={() => useIde.getState().closeTab(t)} className="text-white/30 hover:text-white">
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

/* ─────────────────────────── console ─────────────────────────── */

const LEVEL: Record<ConsoleEntry['level'], string> = {
  log: 'text-white/80',
  info: 'text-neon-cyan',
  warn: 'text-neon-amber',
  error: 'text-neon-red',
  system: 'text-white/40',
}

export function ConsolePanel() {
  const entries = useIde((s) => s.console)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [entries])
  return (
    <div className="h-full overflow-y-auto px-3 py-2 font-mono text-[12px]" role="log" aria-label="Console">
      {entries.length === 0 && <div className="text-white/30">Console output appears here. Press Run (Ctrl+Enter).</div>}
      {entries.map((e, i) => (
        <div key={i} className={`border-b border-white/[0.04] py-0.5 ${LEVEL[e.level]} ${e.level === 'error' ? 'bg-neon-red/[0.06]' : e.level === 'warn' ? 'bg-neon-amber/[0.05]' : ''}`}>
          <div className="flex items-start">
            <span className="mr-2 w-3 shrink-0 select-none">{e.level === 'error' ? '✖' : e.level === 'warn' ? '⚠' : e.level === 'system' ? '·' : '›'}</span>
            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{e.text}</span>
            <FileLink file={e.file} line={e.line} />
          </div>
          {e.stack && e.stack.includes('\n') && (
            <details className="ml-5 text-[11px] text-white/40">
              <summary className="cursor-pointer select-none">stack trace</summary>
              <pre className="whitespace-pre-wrap">{e.stack.split('\n').slice(1).join('\n')}</pre>
            </details>
          )}
        </div>
      ))}
      <div ref={end} />
    </div>
  )
}

/* ─────────────────────────── tests ─────────────────────────── */

function TestRow({ t, i }: { t: TestResult | undefined; i: number; name: string }) {
  const ch = useIde((s) => s.challenge)
  const def = ch?.tests[i]
  const running = useIde((s) => s.running === 'test')
  const name = t?.name ?? def?.name ?? `Test ${i + 1}`
  const hidden = t?.hidden ?? def?.hidden
  const loc = t?.message ? /\(([\w./-]+\.\w+):(\d+)/.exec(t.message) : null
  return (
    <div className={`border-b border-white/[0.05] px-3 py-1.5 ${t && !t.passed ? 'bg-neon-red/[0.05]' : ''}`}>
      <div className="flex items-center gap-2 text-[12px]">
        <span className={`w-12 shrink-0 font-mono text-[11px] font-bold ${!t ? 'text-white/30' : t.passed ? 'text-neon-green' : 'text-neon-red'}`}>{!t ? (running ? '[ .. ]' : '[    ]') : t.passed ? '[PASS]' : '[FAIL]'}</span>
        <span className={t?.passed ? 'text-white/80' : 'text-white'}>{name}</span>
        {hidden && <span className="ml-auto shrink-0 border border-white/15 px-1 text-[9px] uppercase tracking-wider text-white/40">hidden</span>}
      </div>
      {t && !t.passed && (
        <div className="ml-14 mt-1 space-y-1 text-[11px]">
          {t.message && (
            <div className="flex items-start text-white/70">
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{t.message}</span>
              {loc && <FileLink file={loc[1]} line={Number(loc[2])} />}
            </div>
          )}
          {t.expected !== undefined && (
            <div className="grid gap-1 font-mono sm:grid-cols-2">
              <div className="border border-neon-green/25 bg-neon-green/[0.04] px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-neon-green/70">Expected</div>
                <pre className="whitespace-pre-wrap break-words text-white/80">{t.expected}</pre>
              </div>
              <div className="border border-neon-red/25 bg-neon-red/[0.04] px-2 py-1">
                <div className="text-[9px] uppercase tracking-wider text-neon-red/70">Actual</div>
                <pre className="whitespace-pre-wrap break-words text-white/80">{t.actual ?? '—'}</pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function TestsPanel({ onSubmit }: { onSubmit: () => void }) {
  const ch = useIde((s) => s.challenge)
  const tests = useIde((s) => s.tests)
  const ran = useIde((s) => s.testsRan)
  const passed = useIde((s) => s.passed)
  const quality = useIde((s) => s.quality)
  const review = useIde((s) => s.review)
  if (!ch) return null
  const n = tests.filter((t) => t?.passed).length
  return (
    <div className="h-full overflow-y-auto" aria-label="Test results">
      <div className="flex items-center gap-3 border-b border-neon-cyan/15 px-3 py-1.5 font-mono text-[11px]">
        <span className="text-white/50">TEST RESULTS</span>
        {ran && (
          <>
            <span className="text-neon-green">{n} passed</span>
            <span className={tests.length - n ? 'text-neon-red' : 'text-white/30'}>{tests.length - n} failed</span>
          </>
        )}
        {!ran && <span className="text-white/30">Press Test (Ctrl+Shift+Enter) to run {ch.tests.length} checks</span>}
      </div>
      {passed && (
        <div className="m-2 border border-neon-green/40 bg-neon-green/[0.07] p-3">
          <div className="font-display text-sm tracking-widest text-neon-green">ALL {tests.length} TESTS PASSED</div>
          {quality && (
            <div className="mt-2 text-[11px]">
              <div className="text-white/70">
                Code review: <span className={quality.score >= 80 ? 'text-neon-green' : quality.score >= 50 ? 'text-neon-amber' : 'text-neon-red'}>{quality.score}/100</span>
              </div>
              <ul className="mt-1 space-y-0.5">
                {quality.checks.map((c) => (
                  <li key={c.id} className={c.passed ? 'text-white/55' : 'text-neon-amber'}>
                    {c.passed ? '✓' : '△'} {c.label}
                    {c.detail ? ` — ${c.detail}` : ''}
                  </li>
                ))}
              </ul>
              {quality.score < 100 && <div className="mt-1 text-white/40">Quality affects your stars and XP. You can improve it and re-test, or submit now.</div>}
            </div>
          )}
          {!review && (
            <button onClick={onSubmit} className="mt-3 border border-neon-green bg-neon-green/15 px-4 py-1.5 font-display text-xs tracking-widest text-neon-green hover:bg-neon-green/25">
              SUBMIT &amp; STAND UP
            </button>
          )}
        </div>
      )}
      {ch.tests.map((d, i) => (
        <TestRow key={i} t={tests[i]} i={i} name={d.name} />
      ))}
    </div>
  )
}

/* ─────────────────────────── terminal ─────────────────────────── */

export function TerminalPanel() {
  const lines = useIde((s) => s.term)
  const cwd = useIde((s) => s.cwd)
  const [input, setInput] = useState('')
  const [hist, setHist] = useState<string[]>([])
  const [hi, setHi] = useState(-1)
  const end = useRef<HTMLDivElement>(null)
  const inp = useRef<HTMLInputElement>(null)
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lines])
  const color = { in: 'text-white', out: 'text-[color:var(--term-color,#3dff9a)]', err: 'text-neon-red', sys: 'text-neon-cyan/70' }
  return (
    <div className="flex h-full flex-col bg-black/50 font-mono text-[12px]" onClick={() => inp.current?.focus()}>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre-wrap break-words ${color[l.kind]} ${l.text.startsWith('+') && !l.text.startsWith('+++') ? '!text-neon-green' : ''} ${l.text.startsWith('-') && !l.text.startsWith('---') ? '!text-neon-red/90' : ''}`}>
            {l.text || '\u00a0'}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form
        className="flex items-center gap-2 border-t border-white/5 px-3 py-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (!input.trim()) return
          useIde.getState().terminal(input)
          setHist((h) => [...h, input].slice(-50))
          setHi(-1)
          setInput('')
        }}
      >
        <span className="shrink-0 text-neon-green">~/project{cwd ? `/${cwd}` : ''}$</span>
        <input
          ref={inp}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && hist.length) {
              e.preventDefault()
              const n = hi === -1 ? hist.length - 1 : Math.max(0, hi - 1)
              setHi(n)
              setInput(hist[n])
            } else if (e.key === 'ArrowDown' && hi !== -1) {
              e.preventDefault()
              const n = hi + 1
              if (n >= hist.length) {
                setHi(-1)
                setInput('')
              } else {
                setHi(n)
                setInput(hist[n])
              }
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-white outline-none"
          spellCheck={false}
          autoComplete="off"
          aria-label="Terminal input"
        />
      </form>
    </div>
  )
}

/* ─────────────────────────── mission panel ─────────────────────────── */

export function MissionPanel({ objective }: { objective?: string }) {
  const ch = useIde((s) => s.challenge)
  const hintLevel = useIde((s) => s.hintLevel)
  const comms = useIde((s) => s.comms)
  const review = useIde((s) => s.review)
  const [confirmHint, setConfirmHint] = useState(false)
  if (!ch) return null
  return (
    <div className="h-full space-y-4 overflow-y-auto p-4 text-[13px] leading-relaxed text-white/75">
      <div>
        <div className="label text-[10px]">{objective ? `Objective — ${objective}` : review ? 'Solved — review' : 'Assignment'}</div>
        <h2 className="mt-1 font-display text-lg text-white">{ch.title}</h2>
        <div className="mt-1 flex flex-wrap gap-1">
          {ch.tracks.map((t) => (
            <span key={t} className="border border-neon-cyan/25 px-1.5 text-[9px] uppercase tracking-wider text-neon-cyan/80">
              {t}
            </span>
          ))}
          <span className="border border-white/15 px-1.5 text-[9px] uppercase tracking-wider text-white/50">{ch.kind === 'web' ? 'HTML · CSS · JS' : ch.kind === 'sql' ? 'SQL' : ch.kind === 'backend' ? 'Backend (simulated)' : 'JavaScript'}</span>
        </div>
      </div>
      <Md text={ch.brief} />
      <div>
        <div className="label mb-1 text-[10px]">Requirements</div>
        <ul className="space-y-1">
          {ch.requirements.map((r, i) => (
            <li key={i} className="flex gap-2">
              <span className="text-neon-cyan">▸</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <div className="label mb-1 text-[10px]">Automated checks ({ch.tests.length})</div>
        <ul className="space-y-0.5 font-mono text-[11px]">
          {ch.tests.map((t, i) => (
            <li key={i} className="text-white/55">
              {t.hidden ? '◌ Hidden check — edge cases' : `○ ${t.name}`}
            </li>
          ))}
        </ul>
      </div>
      {!review && (
        <div>
          <div className="label mb-1 text-[10px]">Hints ({hintLevel}/3)</div>
          {ch.hints.slice(0, hintLevel).map((h, i) => (
            <div key={i} className="mb-1.5 border-l-2 border-neon-amber/60 bg-neon-amber/[0.05] px-2 py-1 text-[12px] text-white/80">
              <span className="mr-1 text-neon-amber">Hint {i + 1}:</span>
              {h}
            </div>
          ))}
          {hintLevel < 3 &&
            (confirmHint ? (
              <div className="flex items-center gap-2 text-[11px]">
                <span>Use hint {hintLevel + 1}? Costs {HINT_PENALTY[hintLevel + 1]} score.</span>
                <button className="text-neon-amber hover:underline" onClick={() => (useIde.getState().hint(), setConfirmHint(false))}>
                  Show it
                </button>
                <button className="text-white/50 hover:underline" onClick={() => setConfirmHint(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmHint(true)} className="border border-neon-amber/40 px-2 py-1 text-[11px] text-neon-amber hover:bg-neon-amber/10">
                Request hint {hintLevel + 1} (−{HINT_PENALTY[hintLevel + 1]} score)
              </button>
            ))}
        </div>
      )}
      {comms.length > 0 && (
        <div>
          <div className="label mb-1 text-[10px]">Comms log</div>
          {comms.map((c, i) => (
            <div key={i} className="mb-1 text-[12px]">
              <span style={{ color: SPEAKERS[c.speaker].color }}>{SPEAKERS[c.speaker].name}:</span> <span className="text-white/70">{c.text}</span>
            </div>
          ))}
        </div>
      )}
      <div className="border-t border-white/10 pt-3 text-[11px] text-white/40">
        <div className="label mb-1 text-[10px]">Shortcuts</div>
        Ctrl+Enter run · Ctrl+Shift+Enter test · Ctrl+S save · Ctrl+F find · Ctrl+H replace · Shift+Alt+F re-indent · Esc stand up
      </div>
    </div>
  )
}

/* ─────────────────────────── preview / output ─────────────────────────── */

export function PreviewPane() {
  const ch = useIde((s) => s.challenge)
  const doc = useIde((s) => s.previewDoc)
  const key = useIde((s) => s.previewKey)
  const token = useIde((s) => s.previewToken)
  const storage = useIde((s) => s.storage)
  const sets = useIde((s) => s.sqlSets)
  const frame = useRef<HTMLIFrameElement>(null)
  const [showStore, setShowStore] = useState(false)

  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!frame.current || ev.source !== frame.current.contentWindow || ev.data?.token !== token) return
      if (ev.data.type === 'console') useIde.getState().pushConsole(ev.data.entry)
      if (ev.data.type === 'storage') useIde.getState().setStorage(ev.data.data)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [token])

  if (!ch) return null
  if (ch.kind === 'sql') {
    return (
      <div className="h-full overflow-auto p-3 font-mono text-[12px]">
        {!sets && <div className="text-white/35">Query results appear here. Open a .sql file and press Run.</div>}
        {sets?.length === 0 && <div className="text-white/50">Statement executed — no rows returned.</div>}
        {sets?.map((s, i) => (
          <table key={i} className="mb-4 w-full border-collapse">
            <thead>
              <tr>
                {s.columns.map((c) => (
                  <th key={c} className="border-b border-neon-cyan/30 px-2 py-1 text-left text-[11px] uppercase text-neon-cyan/80">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.values.slice(0, 200).map((r, j) => (
                <tr key={j} className="odd:bg-white/[0.02]">
                  {r.map((v, k) => (
                    <td key={k} className={`border-b border-white/5 px-2 py-0.5 ${v === null ? 'text-white/30' : 'text-white/85'}`}>
                      {v === null ? 'NULL' : String(v)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td colSpan={s.columns.length} className="pt-1 text-[10px] text-white/35">
                  {s.values.length} row(s)
                </td>
              </tr>
            </tbody>
          </table>
        ))}
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-neon-cyan/15 bg-black/40 px-2 py-1 text-[11px] text-white/50">
        <span className="rounded bg-white/5 px-2 py-0.5 font-mono">sandbox://preview/{ch.entry ?? 'index.html'}</span>
        <button className="hover:text-neon-cyan" onClick={() => useIde.getState().run()}>
          ⟳ Reload
        </button>
        <button className={`ml-auto hover:text-neon-cyan ${showStore ? 'text-neon-cyan' : ''}`} onClick={() => setShowStore((v) => !v)}>
          localStorage ({Object.keys(storage).length})
        </button>
      </div>
      {showStore && (
        <div className="max-h-32 overflow-auto border-b border-neon-cyan/15 bg-black/60 p-2 font-mono text-[11px]">
          {Object.keys(storage).length === 0 ? (
            <span className="text-white/35">empty</span>
          ) : (
            Object.entries(storage).map(([k, v]) => (
              <div key={k} className="truncate">
                <span className="text-neon-cyan">{k}</span> <span className="text-white/60">{v}</span>
              </div>
            ))
          )}
          <button className="mt-1 text-white/40 hover:text-neon-red" onClick={() => useIde.getState().setStorage({})}>
            Clear storage
          </button>
        </div>
      )}
      {doc ? (
        <iframe ref={frame} key={key} title="Project preview" sandbox={SANDBOX_ATTR} srcDoc={doc} className="min-h-0 w-full flex-1 bg-white" referrerPolicy="no-referrer" />
      ) : (
        <div className="p-4 text-white/35">Press Run to render your page.</div>
      )}
    </div>
  )
}

/* ─────────────────────────── history (simulated git) ─────────────────────────── */

export function HistoryPanel() {
  const ch = useIde((s) => s.challenge)
  const [sel, setSel] = useState<number | null>(null)
  const hist = ch?.history ?? []
  if (!hist.length) return <div className="p-4 text-[12px] text-white/40">No history for this project.</div>
  const c = sel === null ? null : hist[sel]
  const diff = c ? Object.keys(c.files).flatMap((f) => unifiedDiff(f, snapshotAt(hist, sel! - 1)[f] ?? '', c.files[f])) : []
  return (
    <div className="flex h-full min-h-0 flex-col text-[12px]">
      <div className="max-h-[45%] overflow-y-auto border-b border-neon-cyan/15">
        {[...hist].map((h, i) => ({ h, i })).reverse().map(({ h, i }) => (
          <button key={h.hash} onClick={() => setSel(i)} className={`block w-full border-b border-white/5 px-3 py-1.5 text-left ${sel === i ? 'bg-neon-cyan/10' : 'hover:bg-white/5'}`}>
            <span className="font-mono text-neon-amber">{h.hash.slice(0, 7)}</span> <span className="text-white/85">{h.message}</span>
            <div className="text-[10px] text-white/40">
              {h.author} · {h.date} · {Object.keys(h.files).join(', ')}
            </div>
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-2 font-mono text-[11px]">
        {!c && <div className="text-white/35">Select a commit to see what it changed. The terminal also has git log / show / diff.</div>}
        {diff.map((l, i) => (
          <div key={i} className={`whitespace-pre ${l.startsWith('+++') || l.startsWith('---') ? 'text-white/50' : l.startsWith('+') ? 'bg-neon-green/[0.07] text-neon-green' : l.startsWith('-') ? 'bg-neon-red/[0.07] text-neon-red' : l.startsWith('@@') ? 'text-neon-cyan/60' : 'text-white/60'}`}>
            {l}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────── incoming comm card ─────────────────────────── */

export function IncomingComm() {
  const line = useIde((s) => s.incoming)
  useEffect(() => {
    if (!line) return
    const t = setTimeout(() => useIde.getState().dismissIncoming(), Math.max(6000, line.text.length * 60))
    return () => clearTimeout(t)
  }, [line])
  if (!line) return null
  const sp = SPEAKERS[line.speaker]
  return (
    <button onClick={() => useIde.getState().dismissIncoming()} className="rise absolute right-4 top-14 z-10 w-80 border bg-[#05070d]/95 p-3 text-left shadow-2xl" style={{ borderColor: `${sp.color}88` }} aria-live="polite">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em]" style={{ color: sp.color }}>
        <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: sp.color }} />
        Incoming — {sp.name}
      </div>
      <div className="mt-1.5 text-[13px] leading-snug text-white/85">{line.text}</div>
    </button>
  )
}
