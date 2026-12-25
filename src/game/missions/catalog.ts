import type { ChapterId } from '../../core/types'
import { m01Page } from '../code/challenges/m01'
import { CHAPTER1 } from './chapter1'
import { CHAPTER2 } from './chapter2'
import { CHAPTER3 } from './chapter3'
import type { MissionDefinition } from './types'

const explore = (key: string, doc: string) => [
  { label: 'Examine', effects: [{ type: 'document' as const, doc }, { type: 'progress' as const, objective: 'explore', key }] },
]

/* ───────────────────────────── Mission 1 — First Contact ───────────────────────────── */
const m01: MissionDefinition = {
  id: 'm01',
  number: 1,
  chapter: 1,
  title: 'First Contact',
  environment: 'hideout',
  difficulty: 'beginner',
  summary: 'Wake up in your hideout, bring the abandoned workstation online and write your first HTML page for the Phantom relay.',
  rewards: { xp: 100, credits: 50 },
  parTimeSec: 300,
  playable: true,
  tracks: ['frontend'],
  location: 'The Hideout',
  briefing: [
    { speaker: 'system', text: 'NEO-LATTICE · SECTOR 9 · 2089 · 03:12 LOCAL' },
    { speaker: 'elias', text: 'Ghost. If you are hearing this, you accepted our invitation.' },
    { speaker: 'elias', text: 'I am Director Elias. The Phantom Network has been watching NOVACORE for a long time — and now, so are you.' },
    { speaker: 'elias', text: 'Look around your hideout, then find the communication device. Nyx will walk you through the rest.' },
  ],
  debrief: [
    { speaker: 'nyx', text: 'Relay accepted your page. Your node is live — welcome to the Network, Ghost.' },
    { speaker: 'elias', text: 'Good work. Rest while you can — the next lock will not open itself.' },
  ],
  objectives: [
    { id: 'explore', text: 'Explore the hideout', target: 3 },
    { id: 'comm', text: 'Find the communication device' },
    { id: 'workstation', text: 'Activate the workstation', requires: ['comm'] },
    { id: 'card', text: 'Locate the access card', requires: ['workstation'] },
    {
      id: 'power',
      text: 'Activate the power switches',
      target: 3,
      requires: ['card'],
      onComplete: [
        { type: 'sfx', id: 'unlock' },
        {
          type: 'dialogue',
          lines: [
            { speaker: 'nyx', text: 'Full power. Sit at the workstation — I loaded a dev environment onto it.' },
            { speaker: 'nyx', text: 'The relay needs a status page before it will trust your node. Your first assignment is in the editor.' },
          ],
        },
      ],
    },
    { id: 'page', text: 'Write the node status page (HTML)', requires: ['power'] },
    { id: 'uplink', text: 'Calibrate the uplink on the laptop', requires: ['power'], optional: true },
  ],
  interactions: {
    'mission-board': explore('board', 'mission-board'),
    'city-window': explore('window', 'city-window'),
    'records-shelf': explore('records', 'ghost-records'),
    'comm-device': [
      {
        label: 'Answer transmission',
        when: { notDone: ['comm'] },
        effects: [
          { type: 'sfx', id: 'comm' },
          { type: 'complete', objective: 'comm' },
          {
            type: 'dialogue',
            lines: [
              { speaker: 'nyx', text: "Signal's clean. Hi, Ghost — I'm Nyx. I handle tech and intel." },
              { speaker: 'nyx', text: 'Your workstation is dark. Boot it up and I will take a look at what we are working with.' },
            ],
          },
        ],
      },
    ],
    workstation: [
      {
        label: 'Workstation — no power',
        when: { notDone: ['comm'] },
        effects: [{ type: 'toast', text: 'The screens are dark. Something on the side table is blinking…' }],
      },
      {
        label: 'Boot workstation',
        when: { notDone: ['workstation'] },
        effects: [
          { type: 'sfx', id: 'interact' },
          { type: 'setFlag', flag: 'ws-emergency' },
          { type: 'complete', objective: 'workstation' },
          {
            type: 'dialogue',
            lines: [
              { speaker: 'nyx', text: 'It is running on emergency power only. The main breaker panel is locked.' },
              { speaker: 'nyx', text: 'There should be a Phantom access card in your storage locker. Grab it.' },
            ],
          },
        ],
      },
      {
        label: 'Sit at workstation — write the status page',
        when: { done: ['power'], notDone: ['page'] },
        effects: [{ type: 'code', challenge: 'm01-page', objective: 'page' }],
      },
      {
        label: 'Workstation — waiting for full power',
        when: { done: ['workstation'], notDone: ['power'] },
        effects: [{ type: 'toast', text: 'Emergency power only. The editor needs the main breakers on.' }],
      },
      {
        label: 'Review your status page',
        when: { done: ['page'] },
        effects: [{ type: 'code', challenge: 'm01-page' }],
      },
    ],
    laptop: [
      {
        label: 'Calibrate uplink (optional)',
        when: { done: ['power'], notDone: ['uplink'] },
        effects: [{ type: 'puzzle', puzzleId: 'm01-symbols', objective: 'uplink' }],
      },
    ],
    'storage-locker': [
      {
        label: 'Open locker',
        when: { done: ['workstation'], notFlags: ['locker-open'] },
        effects: [{ type: 'setFlag', flag: 'locker-open' }, { type: 'sfx', id: 'door' }],
      },
      {
        label: 'Storage locker',
        when: { notDone: ['workstation'] },
        effects: [{ type: 'toast', text: 'Your gear locker. Nothing you need right now.' }],
      },
    ],
    'access-card': [
      {
        label: 'Take access card',
        when: { notFlags: ['card-taken'] },
        effects: [
          { type: 'setFlag', flag: 'card-taken' },
          { type: 'sfx', id: 'unlock' },
          { type: 'complete', objective: 'card' },
          { type: 'dialogue', lines: [{ speaker: 'nyx', text: 'That card opens the breaker panel by the door. Three switches — flip them all.' }] },
        ],
      },
    ],
    ...Object.fromEntries(
      [1, 2, 3].map((n) => [
        `power-switch-${n}`,
        [
          {
            label: 'Power panel — locked',
            when: { notDone: ['card'] },
            effects: [
              { type: 'sfx' as const, id: 'error' as const },
              { type: 'toast' as const, text: 'Panel locked. Requires a Phantom access card.' },
            ],
          },
          {
            label: `Flip switch ${n}`,
            when: { notFlags: [`sw${n}`] },
            effects: [
              { type: 'setFlag' as const, flag: `sw${n}` },
              { type: 'sfx' as const, id: 'switch' as const },
              { type: 'progress' as const, objective: 'power', key: `sw${n}` },
            ],
          },
        ],
      ]),
    ),
  },
  spawns: ['access-card'],
  challenges: { 'm01-page': m01Page },
  puzzles: {
    'm01-symbols': {
      id: 'm01-symbols',
      category: 'memory',
      title: 'Uplink Symbol Handshake',
      instructions:
        'The Phantom uplink verifies new operatives with a symbol handshake. Reveal two tiles at a time and match every pair of symbols.',
      difficulty: 'beginner',
      timeLimitSec: 120,
      maxAttempts: 10,
      hints: [
        'Work methodically — sweep row by row and remember where each symbol sits.',
        'When a tile reveals a symbol you have seen before, go straight back to its partner.',
        'Strong hint: one matching pair will flash for you now.',
      ],
      config: { kind: 'symbol-match', pairs: 6 },
    },
  },
  unlocks: ['m02'],
}

export const MISSIONS: MissionDefinition[] = [m01, ...CHAPTER1, ...CHAPTER2, ...CHAPTER3]

export const CHAPTERS: Record<ChapterId, { title: string; difficulty: string }> = {
  1: { title: 'The Awakening', difficulty: 'Beginner → Intermediate' },
  2: { title: 'Ghost in the Network', difficulty: 'Intermediate → Advanced' },
  3: { title: 'System Overlord', difficulty: 'Advanced → Expert' },
}

export function getMission(id: string): MissionDefinition | undefined {
  return MISSIONS.find((m) => m.id === id)
}
