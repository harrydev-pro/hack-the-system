import type { EnvironmentId } from '../../core/types'
import type { InteractionScript } from './types'

/**
 * Behaviour of environment objects when the current mission has no script for them
 * (or none of its scripts match). Mission scripts always take priority.
 */
/**
 * Station contract shared by the four facility environments (world/environments/Facility*.tsx):
 * terminal-1..4, centerpiece, archive, comm, exit, and evidence-1..6 (only when listed in mission spawns).
 * Missions script these ids; these defaults are the fallback when no mission script matches.
 */
function facility(n: { centerpiece: string; archive: string; comm: string; exit: string; terminals: string[] }): Record<string, InteractionScript[]> {
  const idle = (label: string, text: string): InteractionScript[] => [{ label, effects: [{ type: 'toast', text }] }]
  return {
    centerpiece: idle(n.centerpiece, 'Nothing here needs your attention right now.'),
    archive: idle(n.archive, 'Nothing relevant to this operation.'),
    comm: idle(n.comm, 'Channel quiet.'),
    exit: [{ label: n.exit, effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: 'Finish the operation first.' }] }],
    ...Object.fromEntries(n.terminals.map((t, i) => [`terminal-${i + 1}`, idle(t, 'Standby. No task assigned to this terminal.')])),
    ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`evidence-${i}`, idle('Item', 'Nothing more to learn here.')])),
  }
}

export const ENVIRONMENT_DEFAULTS: Record<EnvironmentId, Record<string, InteractionScript[]>> = {
  hideout: {
    door: [{ label: 'Door', effects: [{ type: 'toggleFlag', flag: 'door-open' }, { type: 'sfx', id: 'door' }] }],
    workstation: [{ label: 'Use workstation', effects: [{ type: 'workstation' }] }],
    'comm-device': [{ label: 'Comm device', effects: [{ type: 'toast', text: 'No incoming transmissions.' }] }],
    laptop: [{ label: 'Laptop', effects: [{ type: 'toast', text: 'Laptop idle. Nothing new.' }] }],
    'mission-board': [{ label: 'Mission board', effects: [{ type: 'document', doc: 'mission-board' }] }],
    'city-window': [{ label: 'Look outside', effects: [{ type: 'document', doc: 'city-window' }] }],
    'records-shelf': [{ label: 'Personal records', effects: [{ type: 'document', doc: 'ghost-records' }] }],
    'storage-locker': [{ label: 'Storage locker', effects: [{ type: 'toggleFlag', flag: 'locker-open' }, { type: 'sfx', id: 'door' }] }],
    'power-switch-1': [{ label: 'Breaker', effects: [{ type: 'toast', text: 'Breaker is on.' }] }],
    'power-switch-2': [{ label: 'Breaker', effects: [{ type: 'toast', text: 'Breaker is on.' }] }],
    'power-switch-3': [{ label: 'Breaker', effects: [{ type: 'toast', text: 'Breaker is on.' }] }],
    elevator: [
      { label: 'Elevator', effects: [{ type: 'toast', text: 'Elevator to Phantom HQ. Missions take you there from Mission Select.' }] },
    ],
  },
  'phantom-hq': facility({
    centerpiece: 'Briefing table',
    archive: 'Records cabinet',
    comm: 'Comm hub',
    exit: 'Lift to the street',
    terminals: ['Nyx\'s tech bench', 'Signal array', 'Security office', 'Director\'s terminal'],
  }),
  'digital-vault': facility({
    centerpiece: 'Data monolith',
    archive: 'Memory stack',
    comm: 'Relay beacon',
    exit: 'Exit portal',
    terminals: ['Node A', 'Node B', 'Node C', 'Node D'],
  }),
  corporate: facility({
    centerpiece: 'Lobby hologram',
    archive: 'Records server',
    comm: 'Phantom relay',
    exit: 'Service exit',
    terminals: ['Reception terminal', 'Server row terminal', 'Security console', 'Executive terminal'],
  }),
  core: facility({
    centerpiece: 'AURA core',
    archive: 'Memory lattice',
    comm: 'Phantom relay',
    exit: 'Core gate',
    terminals: ['Access module I', 'Access module II', 'Access module III', 'Override console'],
  }),
}
