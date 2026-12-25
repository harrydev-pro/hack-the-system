/**
 * Cosmetic workstation upgrades (PRD §10.3, §11.5). Bought with credits, purely visual:
 * none of them changes difficulty, tests, hints or scoring.
 */

export type CosmeticSlot = 'keyboard' | 'monitor' | 'terminal' | 'lighting' | 'desk' | 'headphones' | 'decoration'

export interface Cosmetic {
  id: string
  slot: CosmeticSlot
  name: string
  description: string
  cost: number
  /** Main colour the item applies (keyboard glow, IDE accent, terminal text, desk light…). */
  color: string
}

export const SLOT_LABELS: Record<CosmeticSlot, string> = {
  keyboard: 'Keyboard skins',
  monitor: 'Monitor themes',
  terminal: 'Terminal themes',
  lighting: 'Lighting designs',
  desk: 'Workstation designs',
  headphones: 'Headphones',
  decoration: 'Room decorations',
}

export const COSMETICS: Cosmetic[] = [
  { id: 'kb-magenta', slot: 'keyboard', name: 'Neon Magenta', description: 'The stock Phantom deck glow.', cost: 0, color: '#ff2bd6' },
  { id: 'kb-cyan', slot: 'keyboard', name: 'Ice Circuit', description: 'Cold cyan backlight.', cost: 120, color: '#22e4ff' },
  { id: 'kb-gold', slot: 'keyboard', name: 'Gold Relay', description: 'Amber keycaps from a decommissioned trading floor.', cost: 300, color: '#ffb020' },
  { id: 'kb-green', slot: 'keyboard', name: 'Matrix Rain', description: 'Phosphor-green, for the classicists.', cost: 450, color: '#3dff9a' },

  { id: 'mon-cyan', slot: 'monitor', name: 'Phantom Cyan', description: 'Default IDE accent.', cost: 0, color: '#22e4ff' },
  { id: 'mon-magenta', slot: 'monitor', name: 'Synth Bloom', description: 'Magenta IDE frame and highlights.', cost: 200, color: '#ff2bd6' },
  { id: 'mon-amber', slot: 'monitor', name: 'Retro Amber', description: 'Warm amber IDE frame.', cost: 350, color: '#ffb020' },
  { id: 'mon-green', slot: 'monitor', name: 'Green Screen', description: 'IDE frame in terminal green.', cost: 500, color: '#3dff9a' },

  { id: 'term-cyan', slot: 'terminal', name: 'Phantom Shell', description: 'Default terminal colours.', cost: 0, color: '#3dff9a' },
  { id: 'term-amber', slot: 'terminal', name: 'Amber Phosphor', description: 'Amber terminal text.', cost: 150, color: '#ffb020' },
  { id: 'term-ice', slot: 'terminal', name: 'Ice Shell', description: 'Cyan terminal text.', cost: 250, color: '#7ff3ff' },
  { id: 'term-rose', slot: 'terminal', name: 'Rose Shell', description: 'Pink terminal text.', cost: 400, color: '#ff7ae6' },

  { id: 'light-cyan', slot: 'lighting', name: 'Standard Strip', description: 'Cyan desk light strip.', cost: 0, color: '#22e4ff' },
  { id: 'light-violet', slot: 'lighting', name: 'Violet Hour', description: 'Purple desk lighting.', cost: 250, color: '#9b5cff' },
  { id: 'light-red', slot: 'lighting', name: 'Red Alert', description: 'Red desk lighting, for crunch time.', cost: 400, color: '#ff3b5c' },

  { id: 'ws-standard', slot: 'desk', name: 'Gunmetal Desk', description: 'Standard-issue workstation.', cost: 0, color: '#1d2028' },
  { id: 'ws-carbon', slot: 'desk', name: 'Carbon Desk', description: 'Matte black carbon finish.', cost: 300, color: '#0c0d10' },
  { id: 'ws-white', slot: 'desk', name: 'Clean Room', description: 'White NOVACORE lab desk, liberated.', cost: 600, color: '#c9ced8' },

  { id: 'hp-none', slot: 'headphones', name: 'None', description: 'Bare desk.', cost: 0, color: '#000000' },
  { id: 'hp-black', slot: 'headphones', name: 'Studio Cans', description: 'Closed-back headphones on the desk.', cost: 150, color: '#22e4ff' },
  { id: 'hp-pink', slot: 'headphones', name: 'Signal Pink', description: 'Headphones with a magenta glow ring.', cost: 300, color: '#ff2bd6' },

  { id: 'deco-none', slot: 'decoration', name: 'None', description: 'Minimalist.', cost: 0, color: '#000000' },
  { id: 'deco-plant', slot: 'decoration', name: 'Desk Plant', description: 'A real plant. Rare in 2089.', cost: 100, color: '#3dff9a' },
  { id: 'deco-sign', slot: 'decoration', name: 'Neon Ghost Sign', description: 'A glowing ghost above the desk.', cost: 500, color: '#ff2bd6' },
]

export const DEFAULT_EQUIPPED: Record<CosmeticSlot, string> = {
  keyboard: 'kb-magenta',
  monitor: 'mon-cyan',
  terminal: 'term-cyan',
  lighting: 'light-cyan',
  desk: 'ws-standard',
  headphones: 'hp-none',
  decoration: 'deco-none',
}

export const FREE_COSMETICS = COSMETICS.filter((c) => c.cost === 0).map((c) => c.id)

export const cosmeticById = (id: string) => COSMETICS.find((c) => c.id === id)

/** The equipped item for a slot, falling back to the default. */
export function equipped(equippedMap: Record<string, string> | undefined, slot: CosmeticSlot): Cosmetic {
  return cosmeticById(equippedMap?.[slot] ?? '') ?? cosmeticById(DEFAULT_EQUIPPED[slot])!
}
