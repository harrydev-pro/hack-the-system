import type { SpeakerId } from '../../core/types'

export const SPEAKERS: Record<SpeakerId, { name: string; color: string; role: string }> = {
  elias: { name: 'Director Elias', color: '#ffb020', role: 'Phantom Network' },
  nyx: { name: 'Nyx', color: '#22e4ff', role: 'Tech & Intel' },
  marcus: { name: 'Marcus Vale', color: '#9aa4b8', role: 'Ex-NOVACORE' },
  aura: { name: 'AURA', color: '#ff2bd6', role: 'NOVACORE AI' },
  ghost: { name: 'Ghost', color: '#3dff9a', role: 'You' },
  system: { name: 'SYSTEM', color: '#8a93a8', role: '' },
}
