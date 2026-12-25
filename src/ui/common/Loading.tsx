export function Loading({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4">
      <div className="h-1 w-56 overflow-hidden bg-white/10">
        <div className="h-full w-1/3 animate-[rise_1s_ease-in-out_infinite_alternate] bg-neon-cyan shadow-neon" style={{ animationName: 'loadbar' }} />
      </div>
      <div className="label">{label}…</div>
      <style>{`@keyframes loadbar { from { transform: translateX(-100%) } to { transform: translateX(300%) } }`}</style>
    </div>
  )
}
