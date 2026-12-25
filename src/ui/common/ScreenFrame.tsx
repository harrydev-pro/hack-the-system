import type { ReactNode } from 'react'
import { Button } from './Button'

/** Standard full-screen menu page: title bar with a back button and a scrollable body. */
export function ScreenFrame({ title, kicker, onBack, children, actions }: { title: string; kicker?: string; onBack?: () => void; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex h-full w-full flex-col px-4 py-6 sm:px-10 sm:py-8 short:py-3">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-neon-cyan/20 pb-4 short:mb-3 short:gap-2 short:pb-2">
        <div>
          {kicker && <div className="label mb-1 short:mb-0">{kicker}</div>}
          <h1 className="glitch font-display text-2xl font-black uppercase tracking-[0.15em] text-white sm:text-3xl short:text-xl">{title}</h1>
        </div>
        <div className="flex gap-3">
          {actions}
          {onBack && (
            <Button variant="ghost" onClick={onBack}>
              ◂ Back
            </Button>
          )}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">{children}</div>
    </div>
  )
}
