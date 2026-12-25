import { CHAPTER1_DOCS } from './chapter1'
import { CHAPTER2_DOCS } from './chapter2'
import { CHAPTER3_DOCS } from './chapter3'

export interface GameDocument {
  id: string
  title: string
  author: string
  body: string
}

/** In-world documents. All content is fictional. */
const BASE_DOCUMENTS: Record<string, GameDocument> = {
  'ghost-records': {
    id: 'ghost-records',
    title: 'Personal Records — Operative File',
    author: 'Phantom Network Intake',
    body:
      'Callsign assigned. Prior identity: sealed.\n\nRecruited after an anonymous report exposed a NOVACORE data-broker shell company. ' +
      'Skills: pattern analysis, cryptography, low-profile movement.\n\nStatus: probationary operative. Hideout lease paid through 2090.',
  },
  'mission-board': {
    id: 'mission-board',
    title: 'Mission Board',
    author: 'Ghost',
    body:
      'NOVACORE — 41% of global routing. AURA — "infrastructure guardian".\n\nRed string: three blackouts in 30 days, each one ' +
      'followed by a NOVACORE contract win.\n\nQuestion circled twice: who benefits when the lights go out?',
  },
  'city-window': {
    id: 'city-window',
    title: 'Neo-Lattice, Sector 9',
    author: 'Observation',
    body:
      'Rain has not stopped for eleven days. The NOVACORE spire dominates the skyline, its crown pulsing the same slow blue as ' +
      'every AURA-managed traffic light below.',
  },
  'm02-note-1': {
    id: 'm02-note-1',
    title: 'Torn Note (desk)',
    author: 'Director Elias',
    body: 'Rule I — The first digit is greater than 3.',
  },
  'm02-note-2': {
    id: 'm02-note-2',
    title: 'Pinned Card (mission board)',
    author: 'Director Elias',
    body: 'Rule II — The second digit is even.',
  },
  'm02-note-3': {
    id: 'm02-note-3',
    title: 'Folded Slip (records shelf)',
    author: 'Director Elias',
    body: 'Rule III — The third digit is the sum of the first two, modulo 10.\n(Only keep the last digit of the sum.)',
  },
  'm02-note-4': {
    id: 'm02-note-4',
    title: 'Envelope (storage locker)',
    author: 'Director Elias',
    body: 'Rule IV — The final digit is one less than the second digit.',
  },
  'm02-note-5': {
    id: 'm02-note-5',
    title: 'Sticky Note (power panel)',
    author: 'Director Elias',
    body:
      'Ghost — the rules alone allow too many codes. So:\n\nThe first digit is the number of screens on your workstation.\n' +
      'The second digit is the number of power switches on this panel, plus one.',
  },
}

export const DOCUMENTS: Record<string, GameDocument> = { ...BASE_DOCUMENTS, ...CHAPTER1_DOCS, ...CHAPTER2_DOCS, ...CHAPTER3_DOCS }
