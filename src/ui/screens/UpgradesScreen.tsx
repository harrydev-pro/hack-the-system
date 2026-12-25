import { COSMETICS, SLOT_LABELS, equipped, type CosmeticSlot } from '../../game/progression/cosmetics'
import { services } from '../../services'
import { useGame } from '../../state/gameStore'
import { useUi } from '../../state/uiStore'
import { ScreenFrame } from '../common/ScreenFrame'

/** Cosmetic workstation upgrades bought with credits. Visual only — no gameplay advantage. */
export function UpgradesScreen() {
  const save = useGame((s) => s.save)
  const go = useGame((s) => s.go)
  const buy = useGame((s) => s.buyCosmetic)
  const equip = useGame((s) => s.equipCosmetic)
  if (!save) return null
  const slots = Object.keys(SLOT_LABELS) as CosmeticSlot[]
  return (
    <ScreenFrame title="Workstation Upgrades" kicker={`Credits ¢ ${save.credits.toLocaleString()}`} onBack={() => go('command')}>
      <p className="mb-4 text-sm text-white/55">Cosmetic only: upgrades change how your hideout and IDE look, never how missions are scored.</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slots.map((slot) => {
          const current = equipped(save.cosmetics.equipped, slot)
          return (
            <section key={slot} className="panel p-4">
              <div className="label mb-3">{SLOT_LABELS[slot]}</div>
              <ul className="space-y-2">
                {COSMETICS.filter((c) => c.slot === slot).map((c) => {
                  const owned = save.cosmetics.owned.includes(c.id) || c.cost === 0
                  const on = current.id === c.id
                  return (
                    <li key={c.id} className={`flex items-center gap-3 border px-3 py-2 ${on ? 'border-neon-cyan/60 bg-neon-cyan/[0.06]' : 'border-white/10'}`}>
                      <span className="h-4 w-4 shrink-0 rounded-sm border border-white/20" style={{ background: c.color === '#000000' ? 'transparent' : c.color }} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm text-white">{c.name}</div>
                        <div className="truncate text-[11px] text-white/45">{c.description}</div>
                      </div>
                      {on ? (
                        <span className="text-[11px] uppercase tracking-widest text-neon-cyan">Equipped</span>
                      ) : owned ? (
                        <button
                          className="border border-white/25 px-2 py-1 text-[11px] uppercase tracking-widest text-white/80 hover:border-neon-cyan hover:text-neon-cyan"
                          onClick={() => {
                            services.audio.playSfx('click')
                            equip(c.id)
                          }}
                        >
                          Equip
                        </button>
                      ) : (
                        <button
                          disabled={save.credits < c.cost}
                          className="border border-neon-amber/50 px-2 py-1 text-[11px] tracking-widest text-neon-amber hover:bg-neon-amber/10 disabled:opacity-35"
                          onClick={() => {
                            if (buy(c.id)) {
                              services.audio.playSfx('unlock')
                              useUi.getState().pushToast(`${c.name} unlocked and equipped`, 'success')
                            }
                          }}
                        >
                          ¢ {c.cost}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </ScreenFrame>
  )
}
