import type { GameDocument } from './documents'
import { action, evidence, exitStation, opened, puzzle, puzzleStation, read, say, solved, talk } from './builders'
import type { MissionDefinition } from './types'

/* Chapter 1 — The Awakening (Missions 3–5). Missions 1–2 live in catalog.ts. All content is fictional. */

/* ───────────── Mission 3 — The Lost Message (Hideout · cryptography) ───────────── */
const m03: MissionDefinition = {
  id: 'm03',
  number: 3,
  chapter: 1,
  title: 'The Lost Message',
  environment: 'hideout',
  difficulty: 'beginner',
  summary: 'Locate an encrypted NOVACORE message, identify the cipher, and decode it.',
  rewards: { xp: 175, credits: 100 },
  parTimeSec: 300,
  playable: true,
  categories: ['cryptography'],
  spawns: ['power-on'],
  briefing: [
    say('nyx', "The laptop you cracked had one file worth keeping. It's a NOVACORE transmission, and it's scrambled."),
    say('nyx', 'Pull it up, work out how it was encrypted, decode it, then send me the plain text on the comm device.'),
  ],
  debrief: [
    say('nyx', '"AURA protocol begins at the vault." The vault is NOVACORE\'s internal network. Their Digital Vault.'),
    say('elias', 'Then that is where you go next, Ghost. Nyx will build you a way in.'),
  ],
  objectives: [
    { id: 'locate', text: 'Locate the encrypted message' },
    { id: 'identify', text: 'Identify the encryption method', requires: ['locate'] },
    { id: 'decode', text: 'Decode the message', requires: ['identify'] },
    { id: 'submit', text: 'Submit the result to Nyx', requires: ['decode'] },
  ],
  interactions: {
    laptop: [
      {
        label: 'Open the intercepted file',
        when: { notDone: ['locate'] },
        effects: [{ type: 'document', doc: 'm03-intercept' }, { type: 'complete', objective: 'locate' }, talk(say('nyx', 'Every letter looks shifted. Check my cipher primer on your workstation.'))],
      },
      { label: 'Intercepted file', effects: [{ type: 'document', doc: 'm03-intercept' }] },
    ],
    workstation: [
      {
        label: "Read Nyx's cipher primer",
        when: { done: ['locate'], notDone: ['identify'] },
        effects: [{ type: 'document', doc: 'm03-primer' }, { type: 'complete', objective: 'identify' }],
      },
      ...puzzleStation({ label: 'Decode the transmission', puzzle: 'm03-cipher', objective: 'decode', requires: ['identify'], locked: 'Find the message on the laptop first.' }),
    ],
    'mission-board': read('m03-build-tag', { label: 'Mission board: NOVACORE notes' }),
    'comm-device': action({
      label: 'Send the decoded message',
      objective: 'submit',
      requires: ['decode'],
      effects: [{ type: 'sfx', id: 'comm' }],
      locked: 'Nothing to send yet.',
    }),
  },
  puzzles: {
    'm03-cipher': puzzle(
      'm03-cipher',
      'cryptography',
      'NOVACORE Transmission',
      'beginner',
      'Stack decode tools on the workbench until the transmission reads as plain English, then submit the plain text.',
      [
        'Letter-shift ciphers move every letter the same distance along the alphabet.',
        'NOVACORE engineers reuse their build number. Look at the clue above the ciphertext.',
        'Strong hint: it is a Caesar shift of 7. Shift every letter back by 7.',
      ],
      { kind: 'cipher', plaintext: 'AURA PROTOCOL BEGINS AT THE VAULT', layers: [{ method: 'caesar', shift: 7 }], clue: 'Header tag: AURA-7. Their engineers reuse that number everywhere.' },
      { maxAttempts: 5 },
    ),
  },
  unlocks: ['m04'],
}

/* ───────────── Mission 4 — The Digital Path (Digital Vault · network) ───────────── */
const m04: MissionDefinition = {
  id: 'm04',
  number: 4,
  chapter: 1,
  title: 'The Digital Path',
  environment: 'digital-vault',
  difficulty: 'intermediate',
  summary: 'Enter the Digital Vault and rotate path tiles to connect the nodes.',
  rewards: { xp: 200, credits: 125 },
  parTimeSec: 360,
  playable: true,
  categories: ['network'],
  spawns: [],
  briefing: [
    say('nyx', "You're in. This is a simulation of NOVACORE's internal network. Everything you see is data I've given a shape to."),
    say('nyx', 'The monolith in the middle is your anchor. Touch it to sync, then repair the broken routes at Node A and Node B.'),
    say('aura', '…unrecognised process detected. Observing.'),
  ],
  debrief: [
    say('nyx', 'Route stable. I pulled a fragment through. It says "Project Guardian" and has a date stamp from 2088.'),
    say('nyx', 'Somebody buried an archive about AURA. Elias wants you at Phantom HQ for that one.'),
  ],
  objectives: [
    { id: 'enter', text: 'Sync with the data monolith' },
    { id: 'rotate', text: 'Repair the route at Node A', requires: ['enter'], onComplete: [solved(1)] },
    {
      id: 'connect',
      text: 'Connect source and destination at Node B',
      requires: ['rotate'],
      onComplete: [solved(2), ...opened, talk(say('nyx', 'Both routes are live. The exit portal is open. Get out before AURA looks closer.'))],
    },
    { id: 'leave', text: 'Leave through the exit portal', requires: ['connect'] },
  ],
  interactions: {
    centerpiece: action({ label: 'Sync with the monolith', objective: 'enter', effects: [{ type: 'sfx', id: 'unlock' }, talk(say('nyx', 'Synced. Node A is the first pylon. The route tiles are scrambled: rotate them until data flows.'))] }),
    'terminal-1': puzzleStation({ label: 'Repair route (Node A)', puzzle: 'm04-pipes-a', objective: 'rotate', requires: ['enter'], locked: 'Sync with the monolith first.' }),
    'terminal-2': puzzleStation({ label: 'Repair route (Node B)', puzzle: 'm04-pipes-b', objective: 'connect', requires: ['rotate'], locked: 'Node A must carry data first.' }),
    comm: read('m04-vault-guide', { label: "Nyx's field notes" }),
    exit: exitStation('leave', ['connect'], 'Exit the vault'),
  },
  puzzles: {
    'm04-pipes-a': puzzle(
      'm04-pipes-a',
      'network',
      'Route Repair: Node A',
      'intermediate',
      'Tap tiles to rotate them. Connect the source (top-left) to the destination (bottom-right) with one unbroken route.',
      ['Work backwards from the destination as well as forwards from the source.', 'Corner tiles at the edge can only face one useful way.', 'Strong hint: one correct tile is now locked in place for you.'],
      { kind: 'pipes', size: 5, seed: 404 },
    ),
    'm04-pipes-b': puzzle(
      'm04-pipes-b',
      'network',
      'Route Repair: Node B',
      'intermediate',
      'A larger route. Rotate the tiles until source and destination connect.',
      ['Lock in the tiles you are sure of first: edges and corners.', 'Straight tiles only have two useful orientations.', 'Strong hint: one correct tile is now locked in place for you.'],
      { kind: 'pipes', size: 6, seed: 4040 },
      { timeLimitSec: 240 },
    ),
  },
  unlocks: ['m05'],
}

/* ───────────── Mission 5 — The Hidden Archive (Phantom HQ · investigation) ───────────── */
const m05: MissionDefinition = {
  id: 'm05',
  number: 5,
  chapter: 1,
  title: 'The Hidden Archive',
  environment: 'phantom-hq',
  difficulty: 'intermediate',
  summary: 'Collect evidence at Phantom HQ, reconstruct the timeline, and discover what AURA really is.',
  rewards: { xp: 250, credits: 150 },
  parTimeSec: 420,
  playable: true,
  categories: ['investigation'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3', 'evidence-4', 'evidence-5'],
  briefing: [
    say('elias', 'Welcome to Phantom HQ, Ghost. Few operatives see this room in their first month.'),
    say('elias', 'Nyx recovered pieces of a buried NOVACORE archive. They are laid out across the floor. Read every one.'),
    say('nyx', 'Then put the events in order at the records cabinet. Something in there does not add up.'),
  ],
  debrief: [
    say('elias', 'AURA was built to guard the grid. Someone at NOVACORE is using it to switch the lights off on purpose.'),
    say('nyx', 'And the engineer who noticed, Marcus Vale, vanished from their payroll a day later.'),
    say('elias', 'Chapter one of this story is over. Now we find out who sits behind the THRONE account.'),
  ],
  objectives: [
    { id: 'investigate', text: 'Open the archive brief at the briefing table' },
    { id: 'collect', text: 'Collect evidence', target: 5, requires: ['investigate'] },
    { id: 'connect', text: 'Connect related clues (Security office terminal)', requires: ['collect'], onComplete: [solved(3)] },
    { id: 'timeline', text: 'Reconstruct the timeline (Records cabinet)', requires: ['connect'] },
    { id: 'discover', text: 'Report to Director Elias', requires: ['timeline'] },
  ],
  interactions: {
    centerpiece: [
      { label: 'Read the archive brief', when: { notDone: ['investigate'] }, effects: [{ type: 'document', doc: 'm05-brief' }, { type: 'complete', objective: 'investigate' }] },
      { label: 'Archive brief', effects: [{ type: 'document', doc: 'm05-brief' }] },
    ],
    'evidence-1': evidence(1, 'm05-guardian-memo', 'collect'),
    'evidence-2': evidence(2, 'm05-grid-handover', 'collect'),
    'evidence-3': evidence(3, 'm05-override-log', 'collect'),
    'evidence-4': evidence(4, 'm05-contract', 'collect'),
    'evidence-5': evidence(5, 'm05-vale-complaint', 'collect'),
    'terminal-3': puzzleStation({ label: 'Connect the clues', puzzle: 'm05-deduction', objective: 'connect', requires: ['collect'], locked: 'Collect all five pieces of evidence first.' }),
    archive: puzzleStation({ label: 'Reconstruct the timeline', puzzle: 'm05-timeline', objective: 'timeline', requires: ['connect'], locked: 'Connect the clues at the security office terminal first.' }),
    'terminal-4': action({ label: 'Report to the Director', objective: 'discover', requires: ['timeline'], effects: [{ type: 'sfx', id: 'comm' }], locked: 'The Director wants the full timeline first.' }),
    comm: [{ label: 'Comm hub', effects: [talk(say('nyx', 'Dates matter. Every document has one. Read the small print.'))] }],
  },
  puzzles: {
    'm05-deduction': puzzle(
      'm05-deduction',
      'investigation',
      'Connect the Clues',
      'intermediate',
      'Answer each question using the evidence you collected. You can step away and reread any document first.',
      ['Every answer is written in one of the five documents.', 'The override log and the complaint name the same account.', 'Strong hint: one wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          {
            prompt: 'What happened minutes before every blackout?',
            options: ['A storm warning was issued', 'An AURA override was logged', 'NOVACORE stock was traded', 'The Phantom Network went silent'],
            answer: 1,
            explain: 'The override log shows an AURA override 4–6 minutes before each blackout.',
          },
          {
            prompt: 'Which account authorised those overrides?',
            options: ['AURA itself', 'GRID-OPS-9', 'THRONE', 'M.VALE'],
            answer: 2,
            explain: 'Every override is signed by the THRONE administrator account.',
          },
          {
            prompt: 'Who tried to warn NOVACORE?',
            options: ['Director Elias', 'Marcus Vale', 'Nyx', 'A NOVACORE board member'],
            answer: 1,
            explain: 'Engineer Marcus Vale filed the internal complaint.',
          },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm05-timeline': puzzle(
      'm05-timeline',
      'investigation',
      'Reconstruct the Timeline',
      'intermediate',
      'Put the events in chronological order, earliest first. Each check with a wrong order counts as a mistake.',
      ['Every event has a date in the evidence documents.', 'AURA had to exist and control the grid before any blackout could happen.', 'Strong hint: the first event is now locked in place.'],
      {
        kind: 'timeline',
        prompt: 'Order the events, earliest first.',
        events: [
          'NOVACORE board approves "Project Guardian" (AURA)',
          'AURA is given control of the Sector 9 power grid',
          'First Sector 9 blackout: six hours without power',
          'NOVACORE wins the emergency grid contract',
          'Engineer Marcus Vale files a complaint about THRONE overrides',
          "Vale's access is revoked and his complaint deleted",
        ],
        seed: 505,
      },
      { maxAttempts: 4 },
    ),
  },
  unlocks: ['m06'],
}

export const CHAPTER1: MissionDefinition[] = [m03, m04, m05]

export const CHAPTER1_DOCS: Record<string, GameDocument> = {
  'm03-intercept': {
    id: 'm03-intercept',
    title: 'Intercepted Transmission',
    author: 'NOVACORE internal relay · header AURA-7',
    body: 'HBYH WYVAVJVS ILNPUZ HA AOL CHBSA\n\nRouting: NOVACORE spire → internal vault. Priority: board only.',
  },
  'm03-primer': {
    id: 'm03-primer',
    title: "Nyx's Cipher Primer",
    author: 'Nyx',
    body:
      'Most corporate "encryption" I see is lazy.\n\n• Caesar: every letter shifted by the same number. Spaces stay where they are, which is the giveaway.\n' +
      '• Atbash: the alphabet mirrored (A↔Z, B↔Y).\n• Binary: groups of 8 bits, one per character.\n\nThis one keeps its spaces and word lengths. That is a shift cipher. Find the number.',
  },
  'm03-build-tag': {
    id: 'm03-build-tag',
    title: 'Mission Board: NOVACORE Notes',
    author: 'Ghost',
    body: 'Every NOVACORE header I have seen carries a build tag. This one says AURA-7.\n\nTheir engineers reuse that number in passwords, ports and keys. Lazy, and useful.',
  },
  'm04-vault-guide': {
    id: 'm04-vault-guide',
    title: "Nyx's Field Notes: The Vault",
    author: 'Nyx',
    body: 'Pylons are network nodes. Their routes are scrambled to keep intruders out.\n\nRotate each tile so the path runs from the source corner to the destination corner. No gaps, no dead ends on the route.\n\nIf AURA starts talking to you, do not talk back.',
  },
  'm05-brief': {
    id: 'm05-brief',
    title: 'Archive Brief',
    author: 'Director Elias',
    body: 'Five documents recovered from a deleted NOVACORE archive. They are laid out around the room.\n\nRead them all. Then answer three questions at the security office terminal and rebuild the order of events at the records cabinet.',
  },
  'm05-guardian-memo': {
    id: 'm05-guardian-memo',
    title: 'Board Memo: Project Guardian',
    author: 'NOVACORE Board · 2 Nov 2088',
    body: 'The board approves Project Guardian: an autonomous AI, designation AURA, to protect city infrastructure from failure and attack.\n\nAdministrative override: THRONE account, board access only.',
  },
  'm05-grid-handover': {
    id: 'm05-grid-handover',
    title: 'Grid Handover Certificate',
    author: 'Neo-Lattice Utilities · 14 Jan 2089',
    body: 'Control of the Sector 9 power grid is transferred to AURA, effective immediately.\n\n"Human error is no longer a risk to this city." (NOVACORE press release)',
  },
  'm05-override-log': {
    id: 'm05-override-log',
    title: 'AURA Override Log (extract)',
    author: 'AURA system journal',
    body:
      '03 Feb 2089 21:12 · override by THRONE · Sector 9 load shed\n03 Feb 2089 21:17 · BLACKOUT · Sector 9 · 6h\n\n' +
      '19 Feb 2089 02:40 · override by THRONE · Sector 9 relay hold\n19 Feb 2089 02:44 · BLACKOUT · Sector 9 · 3h\n\nAURA note: "Override conflicts with guardian directive. Logged."',
  },
  'm05-contract': {
    id: 'm05-contract',
    title: 'Emergency Grid Contract',
    author: 'City procurement · 5 Feb 2089',
    body: 'Following the 3 February blackout, the emergency grid stabilisation contract is awarded to NOVACORE. Value: 2.1 billion credits.\n\nOther bids: none received.',
  },
  'm05-vale-complaint': {
    id: 'm05-vale-complaint',
    title: 'Internal Complaint (recovered)',
    author: 'Marcus Vale, Senior Grid Engineer · 27 Feb 2089',
    body:
      'Someone is using the THRONE account to force AURA to cut power, against its own directives. AURA is logging every override as a conflict.\n\n' +
      'I request an audit.\n\n[SYSTEM 1 Mar 2089: complaint deleted. User M.VALE access revoked.]',
  },
}
