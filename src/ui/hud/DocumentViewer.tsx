import { useEffect } from 'react'
import { useIsTouch } from '../../engine/device'
import { DOCUMENTS } from '../../game/missions/documents'
import { useMission } from '../../state/missionStore'
import { Button } from '../common/Button'

export function DocumentViewer() {
  const docId = useMission((s) => s.document)
  const close = useMission((s) => s.closeDocument)
  const blockedByDialogue = useMission((s) => s.dialogue.length > 0)
  const touch = useIsTouch()

  useEffect(() => {
    if (!docId || blockedByDialogue) return
    const onKey = (e: KeyboardEvent) => {
      if (['Escape', 'KeyE', 'Enter'].includes(e.code)) close()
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
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <article className="rise w-full max-w-md bg-[#e9e4d6] p-6 text-[#1a1a22] shadow-2xl" style={{ transform: 'rotate(-0.6deg)' }}>
        <div className="text-[10px] uppercase tracking-[0.3em] text-black/50">{doc.author}</div>
        <h2 className="mt-1 font-display text-lg font-bold">{doc.title}</h2>
        <p className="mt-4 whitespace-pre-line font-mono text-sm leading-relaxed">{doc.body}</p>
        <div className="mt-6 flex items-center justify-between">
          <span className="text-[10px] text-black/40">Saved to Files on your workstation</span>
          <Button variant="ghost" className="border-black/30 px-3 py-1.5 text-xs text-black/70 hover:border-black hover:bg-black/5" onClick={close}>
            {touch ? 'Close' : 'Close (E)'}
          </Button>
        </div>
      </article>
    </div>
  )
}
