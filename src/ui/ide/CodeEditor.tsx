import { indentSelection, indentWithTab } from '@codemirror/commands'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import { sql } from '@codemirror/lang-sql'
import { indentUnit } from '@codemirror/language'
import { linter, type Diagnostic } from '@codemirror/lint'
import { Compartment, EditorSelection, EditorState, type Extension } from '@codemirror/state'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView, keymap } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { useEffect, useRef } from 'react'
import { parseJs } from '../../game/code/analysis'
import { isReadOnly, useIde } from '../../state/ideStore'
import { useUi } from '../../state/uiStore'

function language(path: string): Extension {
  if (path.endsWith('.html')) return html()
  if (path.endsWith('.css')) return css()
  if (path.endsWith('.js')) return javascript()
  if (path.endsWith('.json')) return json()
  if (path.endsWith('.sql')) return sql()
  if (path.endsWith('.md')) return markdown()
  return []
}

/** Live syntax errors for JavaScript files (acorn), shown as red squiggles as you type. */
const jsLinter = linter(
  (view) => {
    const code = view.state.doc.toString()
    try {
      parseJs(code)
      return []
    } catch (e) {
      const err = e as SyntaxError & { pos?: number }
      const from = Math.min(err.pos ?? 0, code.length)
      const d: Diagnostic = { from, to: Math.min(from + 1, code.length), severity: 'error', message: err.message.replace(/\s*\(\d+:\d+\)$/, '') }
      return [d]
    }
  },
  { delay: 400 },
)

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13px', backgroundColor: '#070a12' },
  '.cm-scroller': { fontFamily: '"JetBrains Mono", "Fira Code", Consolas, monospace', lineHeight: '1.55' },
  '.cm-gutters': { backgroundColor: '#070a12', borderRight: '1px solid rgba(34,228,255,0.12)' },
  '.cm-activeLine': { backgroundColor: 'rgba(34,228,255,0.05)' },
  '.cm-activeLineGutter': { backgroundColor: 'rgba(34,228,255,0.08)' },
  '&.cm-focused': { outline: 'none' },
  '.cm-flash-line': { backgroundColor: 'rgba(255,176,32,0.22)', transition: 'background-color 0.6s' },
})

/** Reindents the whole document (the closest thing to "Format Document" without a full formatter). */
function formatDoc(view: EditorView) {
  const { state } = view
  const sel = state.selection
  view.dispatch({ selection: EditorSelection.single(0, state.doc.length) })
  indentSelection(view)
  view.dispatch({ selection: sel })
  return true
}

export function CodeEditor() {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const states = useRef(new Map<string, EditorState>())
  const readOnlyComp = useRef(new Compartment())
  const active = useIde((s) => s.active)
  const challengeId = useIde((s) => s.challenge?.id)
  const reveal = useIde((s) => s.reveal)
  const current = useRef<string | null>(null)

  const makeState = (path: string, doc: string): EditorState => {
    const ro = isReadOnly(useIde.getState().challenge, path) || useIde.getState().review
    return EditorState.create({
      doc,
      extensions: [
        basicSetup,
        keymap.of([
          indentWithTab,
          { key: 'Mod-s', preventDefault: true, run: () => { void useIde.getState().saveNow().then(() => useUi.getState().pushToast('Saved')); return true } },
          { key: 'Mod-Enter', preventDefault: true, run: () => { void useIde.getState().run(); return true } },
          { key: 'Shift-Mod-Enter', preventDefault: true, run: () => { void useIde.getState().test(); return true } },
          { key: 'Shift-Alt-f', preventDefault: true, run: formatDoc },
        ]),
        indentUnit.of('  '),
        language(path),
        path.endsWith('.js') ? jsLinter : [],
        oneDark,
        theme,
        readOnlyComp.current.of([EditorState.readOnly.of(ro), EditorView.editable.of(!ro)]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && current.current === path) useIde.getState().setFile(path, u.state.doc.toString())
        }),
      ],
    })
  }

  // Create the view once.
  useEffect(() => {
    if (!host.current) return
    view.current = new EditorView({ parent: host.current, state: EditorState.create({ doc: '' }) })
    const map = states.current
    return () => {
      view.current?.destroy()
      view.current = null
      map.clear()
    }
  }, [])

  // New challenge → forget per-file states.
  useEffect(() => {
    states.current.clear()
    current.current = null
  }, [challengeId])

  // Switch file: keep each file's own state (cursor, undo history).
  useEffect(() => {
    const v = view.current
    if (!v) return
    if (current.current) states.current.set(current.current, v.state)
    if (!active) {
      current.current = null
      v.setState(EditorState.create({ doc: '' }))
      return
    }
    const doc = useIde.getState().files[active] ?? ''
    let st = states.current.get(active)
    if (!st || st.doc.toString() !== doc) st = makeState(active, doc)
    current.current = active
    v.setState(st)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, challengeId])

  // Files changed outside the editor (terminal, reset) → refresh the open document.
  useEffect(
    () =>
      useIde.subscribe((s, prev) => {
        if (s.files === prev.files || !view.current || !current.current) return
        const path = current.current
        const want = s.files[path]
        if (want === undefined) return
        if (view.current.state.doc.toString() !== want) view.current.setState(makeState(path, want))
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // Jump to a reported line.
  useEffect(() => {
    const v = view.current
    if (!v || !reveal || reveal.file !== active) return
    const ln = Math.max(1, Math.min(reveal.line, v.state.doc.lines))
    const line = v.state.doc.line(ln)
    v.dispatch({ selection: EditorSelection.cursor(line.from), effects: EditorView.scrollIntoView(line.from, { y: 'center' }) })
    v.focus()
  }, [reveal, active])

  return <div ref={host} className="h-full min-h-0 overflow-hidden" data-testid="code-editor" />
}
