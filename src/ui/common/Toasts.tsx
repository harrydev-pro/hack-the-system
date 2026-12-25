import { useUi } from '../../state/uiStore'

const tone = {
  info: 'border-neon-cyan/40 text-neon-cyan',
  success: 'border-neon-green/50 text-neon-green',
  warn: 'border-neon-amber/50 text-neon-amber',
  achievement: 'border-neon-magenta/60 text-neon-magenta shadow-magenta',
}

export function Toasts() {
  const toasts = useUi((s) => s.toasts)
  return (
    <div className="pointer-events-none absolute bottom-24 left-1/2 z-50 flex w-[min(92vw,420px)] -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div key={t.id} role="status" className={`rise w-full border bg-black/75 px-4 py-2 text-center text-xs backdrop-blur ${tone[t.tone]}`}>
          {t.text}
        </div>
      ))}
    </div>
  )
}
