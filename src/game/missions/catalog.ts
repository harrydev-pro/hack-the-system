import type { ChapterId } from '../../core/types'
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
  summary: 'Wake up in your hideout, answer the Phantom Network, and bring your workstation online.',
  rewards: { xp: 100, credits: 50 },
  parTimeSec: 300,
  playable: true,
  categories: ['pattern', 'memory'],
  briefing: [
    { speaker: 'system', text: 'NEO-LATTICE · SECTOR 9 · 2089 · 03:12 LOCAL' },
    { speaker: 'elias', text: 'Ghost. If you are hearing this, you accepted our invitation.' },
    { speaker: 'elias', text: 'I am Director Elias. The Phantom Network has been watching NOVACORE for a long time — and now, so are you.' },
    { speaker: 'elias', text: 'Look around your hideout, then find the communication device. Nyx will walk you through the rest.' },
  ],
  debrief: [
    { speaker: 'nyx', text: 'Handshake verified. Welcome to the Network, Ghost.' },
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
        { type: 'dialogue', lines: [{ speaker: 'nyx', text: 'Full power. Run the symbol handshake on your workstation so I can verify the uplink.' }] },
      ],
    },
    { id: 'symbols', text: 'Complete the symbol handshake', requires: ['power'] },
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
        label: 'Run symbol handshake',
        when: { done: ['power'], notDone: ['symbols'] },
        effects: [{ type: 'puzzle', puzzleId: 'm01-symbols', objective: 'symbols' }],
      },
      {
        label: 'Use workstation',
        when: { done: ['workstation'] },
        effects: [{ type: 'workstation' }],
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

/* ───────────────────────────── Mission 2 — The First Password ───────────────────────────── */
const note = (n: number) => [
  {
    label: 'Read note',
    effects: [
      { type: 'document' as const, doc: `m02-note-${n}` },
      { type: 'progress' as const, objective: 'clues', key: `n${n}` },
    ],
  },
]

const m02: MissionDefinition = {
  id: 'm02',
  number: 2,
  chapter: 1,
  title: 'The First Password',
  environment: 'hideout',
  difficulty: 'beginner',
  summary: 'Elias left a locked laptop and a trail of rules. Find them all and work out the code.',
  rewards: { xp: 150, credits: 75 },
  parTimeSec: 240,
  timeLimitSec: 480,
  playable: true,
  categories: ['password', 'investigation'],
  briefing: [
    { speaker: 'elias', text: 'Before I trust you with real intel, I need to see how you think.' },
    { speaker: 'elias', text: 'The laptop on your coffee table is locked with a four-digit logic code. The rules are hidden around your hideout.' },
    { speaker: 'nyx', text: 'Eight minutes, Ghost. He always says it is not a test. It is always a test.' },
  ],
  debrief: [
    { speaker: 'elias', text: 'Clean work. Inside that laptop is a message we intercepted from NOVACORE — encrypted.' },
    { speaker: 'nyx', text: "Next up, we crack it. Something about the name 'AURA' keeps showing up." },
  ],
  objectives: [
    { id: 'access', text: 'Access the locked terminal' },
    { id: 'clues', text: 'Examine the clues', target: 5 },
    { id: 'crack', text: 'Solve the four-digit password', requires: ['access', 'clues'] },
  ],
  interactions: {
    laptop: [
      {
        label: 'Access terminal',
        when: { notDone: ['access'] },
        effects: [
          { type: 'sfx', id: 'error' },
          { type: 'complete', objective: 'access' },
          {
            type: 'dialogue',
            lines: [{ speaker: 'nyx', text: "LOGIC LOCK. Elias's notes are scattered around the room — desk, board, shelf, locker, and the power panel." }],
          },
        ],
      },
      {
        label: 'Enter password',
        when: { done: ['clues'], notDone: ['crack'] },
        effects: [{ type: 'puzzle', puzzleId: 'm02-password', objective: 'crack' }],
      },
      {
        label: 'Locked terminal',
        when: { notDone: ['clues'] },
        effects: [{ type: 'toast', text: 'You need every clue before you risk an attempt.' }],
      },
    ],
    'note-1': note(1),
    'note-2': note(2),
    'note-3': note(3),
    'note-4': note(4),
    'note-5': note(5),
    'storage-locker': [
      { label: 'Open locker', when: { notFlags: ['locker-open'] }, effects: [{ type: 'setFlag', flag: 'locker-open' }, { type: 'sfx', id: 'door' }] },
    ],
  },
  spawns: ['note-1', 'note-2', 'note-3', 'note-4', 'note-5', 'power-on'],
  puzzles: {
    'm02-password': {
      id: 'm02-password',
      category: 'password',
      title: 'Logic Lock',
      instructions: 'Enter the four-digit code that satisfies every recovered rule. Each wrong code is logged.',
      difficulty: 'beginner',
      maxAttempts: 5,
      hints: [
        'Start with the two notes on the sticky — they pin down the first two digits outright.',
        'Count the screens at your workstation (all of them) and the switches on the power panel.',
        'Strong hint: first digit 5, second digit 4. Now apply Rules III and IV.',
      ],
      config: {
        kind: 'password-logic',
        length: 4,
        rules: [
          { kind: 'gt', index: 0, value: 3, text: 'First digit > 3', doc: 'm02-note-1' },
          { kind: 'even', index: 1, text: 'Second digit is even', doc: 'm02-note-2' },
          { kind: 'sumMod', index: 2, of: [0, 1], mod: 10, text: 'Third digit = (first + second) mod 10', doc: 'm02-note-3' },
          { kind: 'offset', index: 3, of: 1, delta: -1, text: 'Final digit = second digit − 1', doc: 'm02-note-4' },
          { kind: 'equals', index: 0, value: 5, text: 'First digit = screens on your workstation', doc: 'm02-note-5' },
          { kind: 'equals', index: 1, value: 4, text: 'Second digit = power switches + 1', doc: 'm02-note-5' },
        ],
      },
    },
  },
  unlocks: ['m03'],
}

export const MISSIONS: MissionDefinition[] = [m01, m02, ...CHAPTER1, ...CHAPTER2, ...CHAPTER3]

export const CHAPTERS: Record<ChapterId, { title: string; difficulty: string }> = {
  1: { title: 'The Awakening', difficulty: 'Beginner → Intermediate' },
  2: { title: 'Ghost in the Network', difficulty: 'Intermediate → Advanced' },
  3: { title: 'System Overlord', difficulty: 'Advanced → Expert' },
}

export function getMission(id: string): MissionDefinition | undefined {
  return MISSIONS.find((m) => m.id === id)
}
