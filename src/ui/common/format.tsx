export function fmtTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function Stars({ n, size = 'text-lg' }: { n: number; size?: string }) {
  return (
    <span className={size} aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? 'text-neon-amber drop-shadow-[0_0_6px_#ffb020]' : 'text-white/15'}>
          ★
        </span>
      ))}
    </span>
  )
}
