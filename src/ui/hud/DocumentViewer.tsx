import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useIsTouch } from '../../engine/device'
import { DOCUMENTS } from '../../game/missions/documents'
import { useMission } from '../../state/missionStore'
import { Button } from '../common/Button'

/** How far a key scrolls the letter: a line (±40 px) or a page. */
const SCROLL_KEYS: Record<string, { dir: 1 | -1; page: boolean }> = {
  ArrowDown: { dir: 1, page: false },
  ArrowUp: { dir: -1, page: false },
  KeyS: { dir: 1, page: false },
  KeyW: { dir: -1, page: false },
  PageDown: { dir: 1, page: true },
  PageUp: { dir: -1, page: true },
  Space: { dir: 1, page: true },
}

export function DocumentViewer() {
  const docId = useMission((s) => s.document)
  const close = useMission((s) => s.closeDocument)
  const blockedByDialogue = useMission((s) => s.dialogue.length > 0)
  const touch = useIsTouch()
  const body = useRef<HTMLDivElement>(null)
  // true while there is more text below the visible part of the letter
  const [more, setMore] = useState(false)

  const measure = useCallback(() => {
    const el = body.current
    setMore(!!el && el.scrollHeight - el.scrollTop - el.clientHeight > 4)
  }, [])

  // A new letter always opens at the top; re-check whether it overflows when it or the window changes size.
  useLayoutEffect(() => {
    if (!docId) return
    if (body.current) body.current.scrollTop = 0
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [docId, measure])

  useEffect(() => {
    if (!docId || blockedByDialogue) return
    const onKey = (e: KeyboardEvent) => {
      if (['Escape', 'KeyE', 'Enter'].includes(e.code)) return close()
      const el = body.current
      const key = SCROLL_KEYS[e.code]
      if (!el || !key) return
      e.preventDefault()
      const dir = e.code === 'Space' && e.shiftKey ? -1 : key.dir
      el.scrollBy({ top: dir * (key.page ? el.clientHeight * 0.85 : 40), behavior: 'smooth' })
    }
    // Defer so the E press that opened the document does not close it immediately.
    const t = window.setTimeout(() => window.addEventListener('keydown', onKey), 50)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [docId, close, blockedByDialogue])

  if (!docId) return null
  const doc = DOCUMENTS[docId]
  if (!doc) return null

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-black/60 p-3 backdrop-blur-sm sm:p-6">
      {/* Never taller than the screen: the title and Close stay put and only the text scrolls. */}
      <article
        className="rise flex max-h-full w-full max-w-md flex-col bg-[#e9e4d6] text-[#1a1a22] shadow-2xl"
        style={{ transform: 'rotate(-0.6deg)' }}
        aria-labelledby="document-title"
      >
        <header className="shrink-0 px-5 pt-5 sm:px-6 sm:pt-6">
          <div className="text-[10px] uppercase tracking-[0.3em] text-black/50">{doc.author}</div>
          <h2 id="document-title" className="mt-1 font-display text-lg font-bold">
            {doc.title}
          </h2>
        </header>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={body}
            onScroll={measure}
            tabIndex={0}
            className="doc-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-2 outline-none sm:px-6"
            style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
            aria-label={`${doc.title} (scrollable)`}
          >
            <p className="whitespace-pre-line font-mono text-sm leading-relaxed">{doc.body}</p>
          </div>
          {more && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-12 items-end justify-center bg-gradient-to-t from-[#e9e4d6] to-transparent pb-1">
              <span className="text-[10px] uppercase tracking-[0.2em] text-black/50">{touch ? 'Swipe up for more ▾' : 'Scroll for more ▾'}</span>
            </div>
          )}
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-black/10 px-5 py-3 sm:px-6">
          <span className="text-[10px] text-black/40">Saved to Files on your workstation</span>
          <Button variant="ghost" className="border-black/30 px-3 py-1.5 text-xs text-black/70 hover:border-black hover:bg-black/5" onClick={close}>
            {touch ? 'Close' : 'Close (E)'}
          </Button>
        </footer>
      </article>
    </div>
  )
}
