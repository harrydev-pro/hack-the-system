export interface Rank {
  id: string
  name: string
  minXp: number
}

/**
 * Seven ranks. The full campaign pays 8,925 base XP; bonuses (no-hint, accuracy,
 * achievements) let a thorough player reach System Overlord at the finale.
 */
export const RANKS: Rank[] = [
  { id: 'rookie', name: 'Rookie', minXp: 0 },
  { id: 'script-kiddie', name: 'Script Kiddie', minXp: 250 },
  { id: 'code-runner', name: 'Code Runner', minXp: 800 },
  { id: 'cyber-analyst', name: 'Cyber Analyst', minXp: 1800 },
  { id: 'elite-hacker', name: 'Elite Hacker', minXp: 3500 },
  { id: 'ghost-protocol', name: 'Ghost Protocol', minXp: 6000 },
  { id: 'system-overlord', name: 'System Overlord', minXp: 9000 },
]

export function rankForXp(xp: number): { rank: Rank; next: Rank | null; progress: number } {
  let idx = 0
  for (let i = 0; i < RANKS.length; i++) if (xp >= RANKS[i].minXp) idx = i
  const rank = RANKS[idx]
  const next = RANKS[idx + 1] ?? null
  const progress = next ? (xp - rank.minXp) / (next.minXp - rank.minXp) : 1
  return { rank, next, progress: Math.max(0, Math.min(1, progress)) }
}
