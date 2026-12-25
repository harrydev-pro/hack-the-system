import type { EnvironmentId } from '../../core/types'
import type { InteractionScript } from './types'

/**
 * Behaviour of environment objects when the current mission has no script for them
 * (or none of its scripts match). Mission scripts always take priority.
 */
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
      { label: 'Elevator', effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: 'Elevator to Phantom HQ — clearance arrives in Chapter 2.' }] },
    ],
  },
  'phantom-hq': {},
  'digital-vault': {},
  corporate: {},
  core: {},
}
