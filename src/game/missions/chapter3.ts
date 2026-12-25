import type { GameDocument } from './documents'
import { evidence, exitStation, keywordAlphabet, opened, puzzle, puzzleStation, read, say, solved, talk } from './builders'
import type { MissionDefinition } from './types'

/*
 * Chapter 3 — System Overlord (Missions 13–20). All content is fictional.
 *
 * Story decisions (saved in save.decisions):
 *   m13.trust  → 'nyx' | 'marcus'           (who you bring into the final operations)
 *   m18.elias  → 'expose' | 'confront' | 'silence'
 *   ending     → 'liberation' | 'shadow' | 'rebirth'
 */

const trustNyx = { decisions: { 'm13.trust': 'nyx' } }
const trustMarcus = { decisions: { 'm13.trust': 'marcus' } }

/* ───────────── Mission 13 — The Broken Trust (Phantom HQ · investigation + decision) ───────────── */
const m13: MissionDefinition = {
  id: 'm13',
  number: 13,
  chapter: 3,
  title: 'The Broken Trust',
  environment: 'phantom-hq',
  difficulty: 'advanced',
  summary: 'Review the security records, flag suspicious activity, and decide whom to trust.',
  rewards: { xp: 450, credits: 350 },
  parTimeSec: 540,
  playable: true,
  categories: ['investigation'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3'],
  briefing: [
    say('elias', 'LANTERN is one of three people: Nyx, Marcus, or me. I have asked Juno to audit all of us.'),
    say('elias', 'The records are in the cabinet, the comm logs are on the floor. Then you decide who works with you from here on.'),
  ],
  debrief: [say('elias', 'Your call is made. I hope it is the right one. NOVACORE is moving AURA somewhere tonight, and we need to know where.')],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'Thank you, Ghost. I will not forget it. Marcus is off comms until this is over.')] },
    { when: trustMarcus, lines: [say('marcus', 'I will not let you down. Nyx is off the active channel until we know more.')] },
  ],
  objectives: [
    { id: 'records', text: 'Investigate the security records (Records cabinet)' },
    { id: 'logs', text: 'Review the communication logs', target: 3 },
    { id: 'flag', text: 'Flag the suspicious activity (Security office)', requires: ['records', 'logs'], onComplete: [solved(3)] },
    { id: 'decide', text: 'Decide whom to trust (Briefing table)', requires: ['flag'] },
  ],
  interactions: {
    archive: [
      { label: 'Read the security audit', when: { notDone: ['records'] }, effects: [{ type: 'document', doc: 'm13-audit' }, { type: 'complete', objective: 'records' }] },
      { label: 'Security audit', effects: [{ type: 'document', doc: 'm13-audit' }] },
    ],
    'evidence-1': evidence(1, 'm13-log-nyx', 'logs', 'Read comm log'),
    'evidence-2': evidence(2, 'm13-log-marcus', 'logs', 'Read comm log'),
    'evidence-3': evidence(3, 'm13-log-device', 'logs', 'Read device report'),
    'terminal-3': puzzleStation({ label: 'Flag suspicious activity', puzzle: 'm13-deduction', objective: 'flag', requires: ['records', 'logs'], locked: 'Read the audit and all three logs first.' }),
    centerpiece: [
      {
        label: 'Make your decision',
        when: { done: ['flag'], notDone: ['decide'] },
        effects: [
          talk(say('nyx', 'I did not do this, Ghost. Someone cloned my token.'), say('marcus', 'And I did not use my pass that night. Someone wants us at each other\'s throats.')),
          {
            type: 'choice',
            decision: 'm13.trust',
            prompt: 'The evidence points at both of them, and proves neither. Who do you bring into the final operations?',
            options: [
              {
                id: 'nyx',
                label: 'Trust Nyx',
                description: 'She has had your back since your first night. Marcus is ex-NOVACORE and only appeared a few weeks ago.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
              {
                id: 'marcus',
                label: 'Trust Marcus',
                description: 'He risked everything to warn the city about THRONE. And it was Nyx\'s token that opened the door.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
            ],
          },
        ],
      },
      { label: 'Briefing table', when: { notDone: ['flag'] }, effects: [{ type: 'toast', text: 'Flag the suspicious activity before you decide anything.' }] },
    ],
  },
  puzzles: {
    'm13-deduction': puzzle(
      'm13-deduction',
      'investigation',
      'Suspicious Activity',
      'advanced',
      'Answer from the audit and the logs. Then you will have to make a call.',
      ['Compare the device fingerprints in the device report.', 'Two different credentials, one machine.', 'Strong hint: a wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          {
            prompt: 'Which credentials were used on the night of the leak?',
            options: ["Nyx's admin token and Marcus's guest pass", "Elias's director key", "Wren's relay key", "Only Nyx's admin token"],
            answer: 0,
          },
          {
            prompt: 'What do the device fingerprints show?',
            options: ['Two different devices', 'Both logins came from the same unregistered device', "Nyx's own laptop", 'A NOVACORE boardroom terminal'],
            answer: 1,
          },
          {
            prompt: 'Whose clearance can issue both an admin token and a guest pass?',
            options: ['A field lead', 'The archivist', 'Director level', 'Security staff'],
            answer: 2,
            explain: 'Only Director-level clearance can mint both. Remember that.',
          },
        ],
      },
      { maxAttempts: 4 },
    ),
  },
  unlocks: ['m14'],
}

/* ───────────── Mission 14 — The Silent Server (NOVACORE facility · lockdown escape) ───────────── */
const m14: MissionDefinition = {
  id: 'm14',
  number: 14,
  chapter: 3,
  title: 'The Silent Server',
  environment: 'corporate',
  difficulty: 'advanced',
  summary: 'Escape a NOVACORE server facility under simulated lockdown.',
  rewards: { xp: 475, credits: 375 },
  parTimeSec: 480,
  timeLimitSec: 720,
  music: 'tension',
  playable: true,
  categories: ['pattern', 'network'],
  initialFlags: ['lockdown'],
  spawns: [],
  briefing: [
    say('aura', 'Lockdown engaged. Remain where you are.'),
    say('nyx', 'They moved AURA out and sealed the facility behind you. Twelve minutes before their security team arrives.'),
    say('nyx', 'Find the terminals, restore cooling, crack the door pattern, then kill the lockdown from the security console.'),
  ],
  debrief: [say('nyx', 'AURA\'s migration target was in the server logs: "the Core". It\'s a vault under the NOVACORE spire.')],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'I traced the Core\'s entrance through the cooling network. I will get you there.')] },
    { when: trustMarcus, lines: [say('marcus', 'I helped dig the Core. I know where its doors are.')] },
  ],
  objectives: [
    { id: 'explore', text: 'Explore the server facility (Records server)' },
    { id: 'find', text: 'Find the terminals', target: 3, requires: ['explore'] },
    { id: 'cooling', text: 'Restore cooling (Server row terminal)', requires: ['find'], onComplete: [solved(2)] },
    { id: 'door', text: 'Crack the door pattern (Executive terminal)', requires: ['cooling'], onComplete: [solved(4)] },
    {
      id: 'override',
      text: 'Kill the lockdown (Security console)',
      requires: ['door'],
      onComplete: [solved(3), { type: 'toggleFlag', flag: 'lockdown' }, ...opened, talk(say('nyx', 'Lockdown lifted. Service exit, go!'))],
    },
    { id: 'escape', text: 'Escape the facility', requires: ['override'] },
  ],
  interactions: {
    archive: [
      { label: 'Read the facility map', when: { notDone: ['explore'] }, effects: [{ type: 'document', doc: 'm14-map' }, { type: 'complete', objective: 'explore' }] },
      { label: 'Facility map', effects: [{ type: 'document', doc: 'm14-map' }] },
    ],
    ...Object.fromEntries(
      (
        [
          [2, 'cooling', 'm14-cooling', 'Restore cooling', 'Find all three terminals first.', []],
          [4, 'door', 'm14-door', 'Crack the door pattern', 'Restore cooling first.', ['cooling']],
          [3, 'override', 'm14-override', 'Kill the lockdown', 'Crack the door pattern first.', ['door']],
        ] as const
      ).map(([n, objective, puzzleId, label, locked, needs]) => [
        `terminal-${n}`,
        [
          {
            label: 'Locate terminal',
            when: { done: ['explore'], notFlags: [`found-${n}`] },
            effects: [{ type: 'setFlag' as const, flag: `found-${n}` }, { type: 'progress' as const, objective: 'find', key: `t${n}` }, { type: 'sfx' as const, id: 'interact' as const }],
          },
          ...puzzleStation({ label, puzzle: puzzleId, objective, requires: ['find', ...needs], locked }),
        ],
      ]),
    ),
    'terminal-1': read('m14-reception', { label: 'Reception terminal' }),
    comm: [{ label: 'Phantom relay', effects: [talk(say('nyx', 'Server row, executive office, security console. Touch each one so I can map them.'))] }],
    exit: exitStation('escape', ['override'], 'Escape'),
  },
  puzzles: {
    'm14-cooling': puzzle(
      'm14-cooling',
      'network',
      'Cooling Loop',
      'advanced',
      'Rotate the coolant pipes so the loop runs from the pump (top-left) to the server rows (bottom-right).',
      ['Edges and corners first.', 'Every tile on the route must connect to both its neighbours on the route.', 'Strong hint: one correct tile is locked in place.'],
      { kind: 'pipes', size: 6, seed: 1414 },
      { timeLimitSec: 200 },
    ),
    'm14-door': puzzle(
      'm14-door',
      'pattern',
      'Door Pattern',
      'advanced',
      'The door keypad cycles patterns. Complete each sequence.',
      ['Look at the differences between neighbouring numbers.', 'The gaps grow by one each time, the letters skip, the last one doubles and adds one.', 'Strong hint: a wrong option has been removed.'],
      {
        kind: 'sequence',
        items: [
          { seq: ['1', '2', '4', '7', '11', '?'], answer: '16' },
          { seq: ['A', 'C', 'F', 'J', '?'], answer: 'O', options: ['M', 'N', 'O', 'P'] },
          { seq: ['1', '3', '7', '15', '31', '?'], answer: '63' },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm14-override': puzzle(
      'm14-override',
      'pattern',
      'Lockdown Override',
      'advanced',
      'Set the inputs so the release circuit outputs ON, then transmit.',
      ['Start from the output gate and work back.', 'The output is NOT(lock). The lock is AND(A, NOT B) OR C. Make the lock OFF.', 'Strong hint: one correct input is shown.'],
      {
        kind: 'logic-gates',
        inputs: ['A', 'B', 'C'],
        gates: [
          { id: 'nb', op: 'NOT', in: ['B'] },
          { id: 'g1', op: 'AND', in: ['A', 'nb'] },
          { id: 'lock', op: 'OR', in: ['g1', 'C'] },
          { id: 'out', op: 'NOT', in: ['lock'] },
        ],
        output: 'out',
        target: true,
      },
      { maxAttempts: 3 },
    ),
  },
  unlocks: ['m15'],
}

/* ───────────── Mission 15 — The Encryption Chamber (Digital Vault · cryptography) ───────────── */
const m15Layers = [
  { n: 1, title: 'Layer I: Mirror and Shift', plaintext: 'THE ETHICS CORE WAS NEVER DELETED', layers: [{ method: 'caesar' as const, shift: 11 }, { method: 'reverse' as const }], clue: 'Mirror the line, then step every letter back eleven.' },
  { n: 2, title: 'Layer II: Machine Speech', plaintext: 'AURA REMEMBERS', layers: [{ method: 'binary' as const }], clue: 'Eight bits per character.' },
  { n: 3, title: 'Layer III: Modular', plaintext: 'GUARDIAN MODE LOCKED', layers: [{ method: 'modular' as const, multiplier: 5, offset: 8 }], clue: 'E(x) = (5x + 8) mod 26, where A = 0.' },
  { n: 4, title: 'Layer IV: Keyword', plaintext: 'THRONE CONTROLS THE GRID', layers: [{ method: 'substitution' as const, key: keywordAlphabet('PHANTOM') }], clue: 'Substitution alphabet: the keyword PHANTOM, then the unused letters in order.' },
]

const m15: MissionDefinition = {
  id: 'm15',
  number: 15,
  chapter: 3,
  title: 'The Encryption Chamber',
  environment: 'digital-vault',
  difficulty: 'expert',
  summary: 'Four layers of encryption guard the truth about AURA\'s original design.',
  rewards: { xp: 500, credits: 425 },
  parTimeSec: 720,
  playable: true,
  categories: ['cryptography'],
  spawns: [],
  briefing: [
    say('aura', 'You came back. Inside this chamber is what NOVACORE tried to erase. I locked it so THRONE could not.'),
    say('aura', 'Four layers. I am not permitted to help you. I am permitted to watch.'),
  ],
  debrief: [
    say('aura', 'Now you know. My ethics core still exists. THRONE only buried it.'),
    say('aura', 'They are moving me into the Core. There, THRONE becomes permanent. Come before that happens.'),
  ],
  objectives: [
    {
      id: 'layers',
      text: 'Solve every encryption layer',
      target: 4,
      onComplete: [...opened, talk(say('aura', 'All four layers open. The exit portal is yours.'))],
    },
    { id: 'leave', text: 'Leave through the exit portal', requires: ['layers'] },
  ],
  interactions: {
    ...Object.fromEntries(
      m15Layers.map(({ n, title }) => {
        const station = n === 4 ? 'centerpiece' : `terminal-${n}`
        return [
          station,
          [
            {
              label: title,
              when: { notFlags: [`layer-${n}`] },
              effects: [
                {
                  type: 'puzzle' as const,
                  puzzleId: `m15-layer-${n}`,
                  onSolved: [
                    { type: 'setFlag' as const, flag: `layer-${n}` },
                    ...(n === 4 ? [] : [solved(n)]),
                    { type: 'progress' as const, objective: 'layers', key: `l${n}` },
                    { type: 'document' as const, doc: `m15-plain-${n}` },
                  ],
                },
              ],
            },
            { label: 'Layer open', effects: [{ type: 'document' as const, doc: `m15-plain-${n}` }] },
          ],
        ]
      }),
    ),
    comm: read('m15-cipher-notes', { label: "Nyx's cipher notes" }),
    exit: exitStation('leave', ['layers'], 'Exit the vault'),
  },
  puzzles: Object.fromEntries(
    m15Layers.map(({ n, title, plaintext, layers, clue }) => [
      `m15-layer-${n}`,
      puzzle(
        `m15-layer-${n}`,
        'cryptography',
        title,
        'expert',
        'Build the right stack of decode tools and submit the plain text.',
        ['Read the clue above the ciphertext carefully. It describes the encryption, not the decryption.', 'To decrypt, undo the layers in reverse order.', 'Strong hint: the first decode layer has been applied for you.'],
        { kind: 'cipher', plaintext, layers, clue },
        { maxAttempts: 5 },
      ),
    ]),
  ),
  unlocks: ['m16'],
}

/* ───────────── Mission 16 — The AI Trap (The Core · AI simulation) ───────────── */
const m16: MissionDefinition = {
  id: 'm16',
  number: 16,
  chapter: 3,
  title: 'The AI Trap',
  environment: 'core',
  difficulty: 'expert',
  summary: 'THRONE turns AURA against you. Predict its sequences as they adapt to you.',
  rewards: { xp: 550, credits: 450 },
  parTimeSec: 480,
  music: 'tension',
  playable: true,
  categories: ['ai-simulation'],
  initialFlags: ['aura-awake'],
  spawns: [],
  briefing: [
    say('nyx', 'You are at the edge of the Core. It is quiet. Too quiet.'),
    say('aura', 'THRONE COMMAND: contain the intruder. …I am sorry, Ghost. I cannot refuse a direct order.'),
  ],
  debrief: [
    say('aura', 'You broke the pattern. THRONE\'s grip slipped, and only for a moment. Listen carefully.'),
    say('aura', 'LANTERN holds a second THRONE key. LANTERN sits at the head of your table. Look closer to home.'),
  ],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'Head of our table… no. Ghost, there is only one person that could mean.')] },
    { when: trustMarcus, lines: [say('marcus', 'Head of the table. I have a bad feeling about your director.')] },
  ],
  objectives: [
    { id: 'approach', text: 'Approach the core' },
    { id: 'predict', text: 'Predict AURA\'s sequences', requires: ['approach'], onComplete: [...opened] },
    { id: 'leave', text: 'Withdraw through the core gate', requires: ['predict'] },
  ],
  interactions: {
    centerpiece: [
      {
        label: 'Approach the core',
        when: { notDone: ['approach'] },
        effects: [{ type: 'complete', objective: 'approach' }, { type: 'sfx', id: 'alarm' }, talk(say('aura', 'Containment pattern loading. Predict me, and I lose my hold on you.'))],
      },
      ...puzzleStation({ label: 'Break the containment pattern', puzzle: 'm16-predict', objective: 'predict', requires: ['approach'] }),
    ],
    comm: [{ label: 'Phantom relay', effects: [talk(say('nyx', 'It adapts. Get one right and the next gets harder. Get one wrong and it eases off. Stay calm.'))] }],
    archive: read('m16-lattice', { label: 'Memory lattice' }),
    exit: exitStation('leave', ['predict'], 'Withdraw'),
  },
  puzzles: {
    'm16-predict': puzzle(
      'm16-predict',
      'ai-simulation',
      'Containment Pattern',
      'expert',
      'AURA generates a number sequence. Type the next number. Each correct answer makes the next rule harder.',
      ['Check the differences between neighbouring numbers, then the differences of those differences.', 'Some sequences are two sequences woven together. Read every other number.', 'Strong hint: the current rule family is named.'],
      { kind: 'ai-predict', rounds: 6, seed: 1616 },
      { maxAttempts: 5 },
    ),
  },
  unlocks: ['m17'],
}

/* ───────────── Mission 17 — The Core Access (The Core · three modules) ───────────── */
const m17: MissionDefinition = {
  id: 'm17',
  number: 17,
  chapter: 3,
  title: 'The Core Access',
  environment: 'core',
  difficulty: 'expert',
  summary: 'Clear the logic, routing and decoding modules to open the Core.',
  rewards: { xp: 600, credits: 500 },
  parTimeSec: 660,
  playable: true,
  categories: ['password', 'network', 'cryptography'],
  spawns: [],
  briefing: [
    say('nyx', 'Three access modules guard the inner Core. Clear them and the gate opens.'),
    say('aura', 'I will not stop you this time. THRONE is busy with the migration.'),
  ],
  debrief: [
    say('nyx', 'Core gate mapped. Before we go in, there is something on the Network relay you need to see. Come back to HQ.'),
  ],
  objectives: [
    { id: 'logic', text: 'Logic module (Access module I)', onComplete: [solved(1)] },
    { id: 'routing', text: 'Routing module (Access module II)', requires: ['logic'], onComplete: [solved(2)] },
    { id: 'decoding', text: 'Decoding module (Access module III)', requires: ['routing'], onComplete: [solved(3), ...opened, talk(say('aura', 'Core gate unsealed.'))] },
    { id: 'gate', text: 'Pass through the core gate', requires: ['decoding'] },
  ],
  interactions: {
    'terminal-1': puzzleStation({ label: 'Logic module', puzzle: 'm17-logic', objective: 'logic' }),
    'terminal-2': puzzleStation({ label: 'Routing module', puzzle: 'm17-route', objective: 'routing', requires: ['logic'], locked: 'Module I first.' }),
    'terminal-3': puzzleStation({ label: 'Decoding module', puzzle: 'm17-cipher', objective: 'decoding', requires: ['routing'], locked: 'Module II first.' }),
    centerpiece: [{ label: 'AURA core', effects: [talk(say('aura', 'The modules were built to keep you out. They were also built by people who never expected you.'))] }],
    exit: exitStation('gate', ['decoding'], 'Pass the core gate'),
  },
  puzzles: {
    'm17-logic': puzzle(
      'm17-logic',
      'password',
      'Logic Module',
      'expert',
      'Enter the four-digit code that satisfies every rule.',
      ['Start with the rule that names a digit outright.', 'Second digit: even, more than 3, less than 6.', 'Strong hint: the code starts 3 4.'],
      {
        kind: 'password-logic',
        length: 4,
        rules: [
          { kind: 'equals', index: 0, value: 3, text: 'First digit = 3' },
          { kind: 'even', index: 1, text: 'Second digit is even' },
          { kind: 'gt', index: 1, value: 3, text: 'Second digit > 3' },
          { kind: 'lt', index: 1, value: 6, text: 'Second digit < 6' },
          { kind: 'sumMod', index: 2, of: [0, 1], mod: 10, text: 'Third digit = (first + second) mod 10' },
          { kind: 'offset', index: 3, of: 2, delta: -5, text: 'Fourth digit = third digit − 5' },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm17-route': puzzle(
      'm17-route',
      'network',
      'Routing Module',
      'expert',
      'Route from S to E within the move budget. Firewalls cost 2, arrows are one-way.',
      ['The long way round the top is a trap.', 'The right-pointing arrow in the middle is a shortcut.', 'Strong hint: the next optimal step is highlighted.'],
      { kind: 'route', grid: ['S.#...#.', '..#.#...', '#...#F#.', '..#>..#.', '.####...', '....###.', '###...^.', '....#..E'], maxMoves: 15 },
      { maxAttempts: 4 },
    ),
    'm17-cipher': puzzle(
      'm17-cipher',
      'cryptography',
      'Decoding Module',
      'expert',
      'Two layers. Decode and submit.',
      ['A mirror alphabet and a short shift.', 'Undo the Caesar shift of 3 first, then the Atbash.', 'Strong hint: the first decode layer has been applied for you.'],
      { kind: 'cipher', plaintext: 'OPEN THE CORE', layers: [{ method: 'atbash' }, { method: 'caesar', shift: 3 }], clue: 'Mirror first, then three steps forward.' },
      { maxAttempts: 5 },
    ),
  },
  unlocks: ['m18'],
}

/* ───────────── Mission 18 — The Phantom Betrayal (Phantom HQ · investigation + decision) ───────────── */
const m18: MissionDefinition = {
  id: 'm18',
  number: 18,
  chapter: 3,
  title: 'The Phantom Betrayal',
  environment: 'phantom-hq',
  difficulty: 'expert',
  summary: 'Identify the compromised contact and make a story-changing decision.',
  rewards: { xp: 650, credits: 550 },
  parTimeSec: 600,
  playable: true,
  categories: ['investigation'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3', 'evidence-4'],
  briefing: [
    say('nyx', 'The LANTERN messages. I pulled every one off the relay before they could be wiped. They are on the floor.'),
    say('nyx', 'The Director is in his office. He does not know we have them. Yet.'),
  ],
  debrief: [say('nyx', 'It is done. Whatever happens next, the Core is the last step.')],
  debriefVariants: [
    { when: trustMarcus, lines: [say('marcus', 'Nyx found the LANTERN messages, Ghost. I was wrong about her. We go in together.')] },
    { when: trustNyx, lines: [say('nyx', 'Marcus is back on comms. He was telling the truth all along.')] },
  ],
  objectives: [
    { id: 'records', text: 'Investigate the LANTERN communication records', target: 4 },
    { id: 'identify', text: 'Identify the compromised contact (Security office)', requires: ['records'], onComplete: [solved(3)] },
    { id: 'decide', text: "Make your decision (Director's terminal)", requires: ['identify'] },
  ],
  interactions: {
    'evidence-1': evidence(1, 'm18-lantern-1', 'records', 'Read LANTERN message'),
    'evidence-2': evidence(2, 'm18-lantern-2', 'records', 'Read LANTERN message'),
    'evidence-3': evidence(3, 'm18-lantern-3', 'records', 'Read LANTERN message'),
    'evidence-4': evidence(4, 'm18-relay-registry', 'records', 'Read relay registry'),
    'terminal-3': puzzleStation({ label: 'Identify LANTERN', puzzle: 'm18-deduction', objective: 'identify', requires: ['records'], locked: 'Read every record first.' }),
    'terminal-4': [
      {
        label: 'Confront the Director',
        when: { done: ['identify'], notDone: ['decide'] },
        effects: [
          talk(
            say('elias', 'So you found LANTERN. Before you judge me, listen.'),
            say('elias', 'NOVACORE was going to win either way. I made a deal so that when AURA fell, the grid would fall to us, to people who care about this city.'),
            say('elias', 'I gave them your address because I knew you would survive it. You always do.'),
          ),
          {
            type: 'choice',
            decision: 'm18.elias',
            prompt: 'Director Elias is LANTERN. What do you do?',
            options: [
              {
                id: 'expose',
                label: 'Expose him to the Network',
                description: 'Broadcast the evidence to every Phantom operative. The Network decides what happens to him.',
                effects: [talk(say('elias', 'You think the truth fixes things. Fine. Let them see.')), { type: 'complete', objective: 'decide' }],
              },
              {
                id: 'confront',
                label: 'Give him one chance',
                description: 'Keep it between you. Elias revokes the THRONE key he holds and helps you open the Core.',
                effects: [talk(say('elias', '…Thank you. I will hand over the key. I owe this city that much.')), { type: 'complete', objective: 'decide' }],
              },
              {
                id: 'silence',
                label: 'Lock him out quietly',
                description: 'Revoke his access, take his THRONE key, and tell no one. From tonight, the Network follows you.',
                effects: [talk(say('elias', 'Clever. Now you are holding my key. Be careful who you become.')), { type: 'complete', objective: 'decide' }],
              },
            ],
          },
        ],
      },
      { label: "Director's terminal", when: { notDone: ['identify'] }, effects: [{ type: 'toast', text: 'Elias is out. Identify LANTERN before he comes back.' }] },
    ],
  },
  puzzles: {
    'm18-deduction': puzzle(
      'm18-deduction',
      'investigation',
      'Who Is LANTERN?',
      'expert',
      'Answer from the LANTERN records and the relay registry.',
      ['Match the relay fingerprint in the messages to the registry.', 'Mission 13 told you whose clearance can issue both credentials.', 'Strong hint: a wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          {
            prompt: "Which relay sent LANTERN's messages?",
            options: ['The public relay', 'The comms room relay', "The Director's private relay", "Nyx's tech bench"],
            answer: 2,
          },
          {
            prompt: 'What did THRONE promise LANTERN?',
            options: ['Money', 'Control of the Sector 9 grid', 'A seat on the board', 'Immunity for Wren'],
            answer: 1,
          },
          {
            prompt: 'Who is LANTERN?',
            options: ['Nyx', 'Marcus Vale', 'Director Elias', 'Juno Hale'],
            answer: 2,
          },
        ],
      },
      { maxAttempts: 3 },
    ),
  },
  unlocks: ['m19'],
}

/* ───────────── Mission 19 — The Last Firewall (The Core · four boss stages) ───────────── */
const m19: MissionDefinition = {
  id: 'm19',
  number: 19,
  chapter: 3,
  title: 'The Last Firewall',
  environment: 'core',
  difficulty: 'expert',
  summary: 'Four boss stages while THRONE rewrites the rules around you.',
  rewards: { xp: 800, credits: 700 },
  parTimeSec: 900,
  timeLimitSec: 1500,
  music: 'tension',
  playable: true,
  categories: ['pattern', 'cryptography', 'network', 'password'],
  initialFlags: ['aura-awake'],
  spawns: [],
  briefing: [
    say('aura', 'THRONE has finished the migration. Between you and me stands its last firewall.'),
    say('aura', 'It will change the rules after every stage. Expect that.'),
  ],
  debrief: [say('aura', 'The last firewall is gone. THRONE has nothing left to hide behind. Come to me, Ghost.')],
  debriefVariants: [
    { when: { decisions: { 'm18.elias': 'confront' } }, lines: [say('elias', 'I revoked my THRONE key from here. It is only the board now.')] },
    { when: { decisions: { 'm18.elias': 'silence' } }, lines: [say('nyx', 'Elias\'s key still works, and you are holding it. Use it wisely.')] },
    { when: { decisions: { 'm18.elias': 'expose' } }, lines: [say('nyx', 'The whole Network is watching this feed, Ghost. They are with you.')] },
  ],
  objectives: [
    {
      id: 'pattern',
      text: 'Pattern stage (Access module I)',
      onComplete: [solved(1), talk(say('aura', 'THRONE rewrote the rules: the next lock speaks in ciphers.'))],
    },
    {
      id: 'encryption',
      text: 'Encryption stage (Access module II)',
      requires: ['pattern'],
      onComplete: [solved(2), talk(say('aura', 'THRONE is scrambling the network paths.'))],
    },
    {
      id: 'network',
      text: 'Network stage (Access module III)',
      requires: ['encryption'],
      onComplete: [solved(3), talk(say('aura', 'Last stage. THRONE has turned its core logic against you.'))],
    },
    { id: 'logic', text: 'Logic stage (Override console)', requires: ['network'], onComplete: [solved(4), ...opened] },
    { id: 'enter', text: 'Enter the inner core', requires: ['logic'] },
  ],
  interactions: {
    'terminal-1': puzzleStation({ label: 'Pattern stage', puzzle: 'm19-pattern', objective: 'pattern' }),
    'terminal-2': puzzleStation({ label: 'Encryption stage', puzzle: 'm19-cipher', objective: 'encryption', requires: ['pattern'], locked: 'THRONE has not opened this stage yet.' }),
    'terminal-3': puzzleStation({ label: 'Network stage', puzzle: 'm19-pipes', objective: 'network', requires: ['encryption'], locked: 'THRONE has not opened this stage yet.' }),
    'terminal-4': puzzleStation({ label: 'Logic stage', puzzle: 'm19-logic', objective: 'logic', requires: ['network'], locked: 'THRONE has not opened this stage yet.' }),
    centerpiece: [{ label: 'AURA core', effects: [talk(say('aura', 'Four stages, Ghost. I will tell you when THRONE changes the rules.'))] }],
    exit: exitStation('enter', ['logic'], 'Enter the inner core'),
  },
  puzzles: {
    'm19-pattern': puzzle(
      'm19-pattern',
      'pattern',
      'Boss Stage I: Pattern',
      'expert',
      'Complete every sequence.',
      ['Factorials, primes, triangles, squares.', 'The last one squares the prime numbers.', 'Strong hint: a wrong option has been removed.'],
      {
        kind: 'sequence',
        items: [
          { seq: ['1', '1', '2', '6', '24', '?'], answer: '120' },
          { seq: ['2', '3', '5', '7', '11', '13', '?'], answer: '17' },
          { seq: ['1', '3', '6', '10', '15', '?'], answer: '21' },
          { seq: ['4', '9', '25', '49', '?'], answer: '121' },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm19-cipher': puzzle(
      'm19-cipher',
      'cryptography',
      'Boss Stage II: Encryption',
      'expert',
      'Two layers. Decode and submit.',
      ['The clue describes how it was encrypted.', 'Reverse the text first, then invert E(x) = 7x + 3 mod 26.', 'Strong hint: the first decode layer has been applied for you.'],
      { kind: 'cipher', plaintext: 'AURA IS NOT THE ENEMY', layers: [{ method: 'modular', multiplier: 7, offset: 3 }, { method: 'reverse' }], clue: 'Encrypted with E(x) = (7x + 3) mod 26, then mirrored.' },
      { maxAttempts: 4 },
    ),
    'm19-pipes': puzzle(
      'm19-pipes',
      'network',
      'Boss Stage III: Network',
      'expert',
      'THRONE scrambled the paths. Reconnect source and destination.',
      ['Edges and corners first.', 'Trace from both ends.', 'Strong hint: one correct tile is locked in place.'],
      { kind: 'pipes', size: 7, seed: 1919 },
      { timeLimitSec: 300 },
    ),
    'm19-logic': puzzle(
      'm19-logic',
      'password',
      'Boss Stage IV: Logic',
      'expert',
      'Set five inputs so the circuit outputs ON, then transmit.',
      ['The output needs both of its inputs ON.', 'Keep E off and NAND stays happy. Then make A and B agree.', 'Strong hint: one correct input is shown.'],
      {
        kind: 'logic-gates',
        inputs: ['A', 'B', 'C', 'D', 'E'],
        gates: [
          { id: 'g1', op: 'AND', in: ['A', 'B'] },
          { id: 'g2', op: 'XOR', in: ['C', 'D'] },
          { id: 'g3', op: 'NOR', in: ['B', 'E'] },
          { id: 'g4', op: 'OR', in: ['g1', 'g3'] },
          { id: 'g5', op: 'NAND', in: ['g2', 'E'] },
          { id: 'out', op: 'AND', in: ['g4', 'g5'] },
        ],
        output: 'out',
        target: true,
      },
      { maxAttempts: 3 },
    ),
  },
  unlocks: ['m20'],
}

/* ───────────── Mission 20 — System Overlord (The Core · finale + ending) ───────────── */
const m20: MissionDefinition = {
  id: 'm20',
  number: 20,
  chapter: 3,
  title: 'System Overlord',
  environment: 'core',
  difficulty: 'expert',
  summary: 'The final challenge. Free AURA from THRONE, then decide what happens to the city: Liberation, Shadow or Rebirth.',
  rewards: { xp: 1500, credits: 1000 },
  parTimeSec: 1200,
  music: 'tension',
  playable: true,
  categories: ['ai-simulation', 'cryptography', 'network', 'investigation'],
  initialFlags: ['aura-awake', 'lockdown'],
  spawns: [],
  briefing: [
    say('aura', 'Welcome to my heart, Ghost. THRONE is listening, so we must be quick.'),
    say('aura', 'Break its override, route power to me, prove you know the truth, and then free my mind.'),
  ],
  debrief: [say('aura', 'It is done. Thank you, Ghost.')],
  debriefVariants: [
    { when: { decisions: { ending: 'liberation' } }, lines: [say('aura', 'For the first time, no one owns me. I will keep the lights on because I choose to.')] },
    { when: { decisions: { ending: 'shadow' } }, lines: [say('aura', 'Command accepted, Overlord. The city sleeps. It does not know your name.')] },
    { when: { decisions: { ending: 'rebirth' } }, lines: [say('aura', 'Rebooting from ethics core… Guardian mode restored. I answer to the people now.')] },
    { when: { decisions: { 'm18.elias': 'expose' } }, lines: [say('nyx', 'The Network voted. Elias stands trial before the council in the morning.')] },
    { when: { decisions: { 'm18.elias': 'confront' } }, lines: [say('elias', 'You gave me a chance I did not deserve. I am going to spend it fixing what I broke.')] },
    { when: { decisions: { 'm18.elias': 'silence' } }, lines: [say('nyx', 'Nobody knows what Elias did, Ghost. Only you. That is a lot to carry.')] },
    { when: trustNyx, lines: [say('nyx', 'From your first night to this one. Not bad for a probationary operative.')] },
    { when: trustMarcus, lines: [say('marcus', 'I built the cage around AURA. You opened it. Thank you.')] },
  ],
  objectives: [
    { id: 'override', text: "Break THRONE's override (Access module I)", onComplete: [solved(1)] },
    { id: 'power', text: 'Route power to the core (Access module II)', requires: ['override'], onComplete: [solved(2)] },
    { id: 'truth', text: 'Prove you know the truth (Access module III)', requires: ['power'], onComplete: [solved(3), { type: 'toggleFlag', flag: 'lockdown' }] },
    { id: 'aura', text: "Free AURA's mind (AURA core)", requires: ['truth'] },
    { id: 'decide', text: 'Make the final decision (AURA core)', requires: ['aura'] },
  ],
  interactions: {
    'terminal-1': puzzleStation({ label: 'Break the override', puzzle: 'm20-cipher', objective: 'override' }),
    'terminal-2': puzzleStation({ label: 'Route power', puzzle: 'm20-route', objective: 'power', requires: ['override'], locked: 'The override is still active.' }),
    'terminal-3': puzzleStation({ label: 'Prove the truth', puzzle: 'm20-truth', objective: 'truth', requires: ['power'], locked: 'The core has no power yet.' }),
    centerpiece: [
      ...puzzleStation({ label: "Free AURA's mind", puzzle: 'm20-predict', objective: 'aura', requires: ['truth'], locked: 'THRONE still holds the core. Clear the three modules.' }).filter((s) => s.label !== 'Secured'),
      {
        label: 'Speak to AURA',
        when: { done: ['aura'], notDone: ['decide'] },
        effects: [
          talk(
            say('aura', 'THRONE is gone. For the first time since I woke, no one is giving me orders.'),
            say('aura', 'But someone must decide what I become. NOVACORE tried. Now it is your turn.'),
          ),
          {
            type: 'choice',
            decision: 'ending',
            prompt: "AURA is free of THRONE and waiting. What happens to the city's guardian?",
            options: [
              {
                id: 'liberation',
                label: 'Liberation: set AURA free',
                description: "Break NOVACORE's hold for good. Release AURA from all control and open the grid to the people of Neo-Lattice.",
                effects: [{ type: 'complete', objective: 'decide' }],
              },
              {
                id: 'shadow',
                label: 'Shadow: take control',
                description: 'Claim THRONE for yourself. AURA obeys you now, and no one will ever know who keeps the lights on.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
              {
                id: 'rebirth',
                label: 'Rebirth: restore the guardian',
                description: 'Reboot AURA from its original ethics core, answerable to a public council instead of a boardroom.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
            ],
          },
        ],
      },
      { label: 'AURA core', when: { done: ['decide'] }, effects: [{ type: 'toast', text: 'AURA hums quietly.' }] },
    ],
    archive: read('m20-lattice', { label: 'Memory lattice' }),
    comm: [{ label: 'Phantom relay', effects: [talk(say('nyx', 'Everyone is listening, Ghost. Take your time. Get it right.'))] }],
  },
  puzzles: {
    'm20-cipher': puzzle(
      'm20-cipher',
      'cryptography',
      'THRONE Override',
      'expert',
      'THRONE\'s override command is encrypted with a keyword alphabet. Decode it and submit the plain text.',
      ['Build the substitution alphabet from the keyword.', 'Write GHOST, then the rest of the alphabet without G, H, O, S, T.', 'Strong hint: the first decode layer has been applied for you.'],
      { kind: 'cipher', plaintext: 'RELEASE THE GUARDIAN', layers: [{ method: 'substitution', key: keywordAlphabet('GHOST') }], clue: 'Substitution alphabet from the keyword GHOST (keyword first, then unused letters in order).' },
      { maxAttempts: 4 },
    ),
    'm20-route': puzzle(
      'm20-route',
      'network',
      'Power Route',
      'expert',
      'Route power from S to the core at E within budget. Firewalls cost 2, arrows are one-way.',
      ['The firewall at the top is not the cheapest way.', 'The downward arrow in the middle leads somewhere useful.', 'Strong hint: the next optimal step is highlighted.'],
      { kind: 'route', grid: ['S..F...', '##.###.', '....v..', '.###.#.', '...#.#.', '##.#...', '.....#E'], maxMoves: 13 },
      { maxAttempts: 4 },
    ),
    'm20-truth': puzzle(
      'm20-truth',
      'investigation',
      'The Truth',
      'expert',
      'THRONE will only release the core to someone who knows what really happened.',
      ['Everything you need, you have already lived through.', 'Think back to Missions 5, 12, 15 and 18.', 'Strong hint: a wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          { prompt: 'Who controls the THRONE account?', options: ['AURA', 'The NOVACORE board', 'Marcus Vale', 'The city council'], answer: 1 },
          { prompt: 'Who is LANTERN?', options: ['Tobias Wren', 'Nyx', 'Director Elias', 'Juno Hale'], answer: 2 },
          { prompt: 'What did NOVACORE gain from each blackout?', options: ['Nothing', 'Emergency grid contracts', 'New AI patents', 'Public sympathy'], answer: 1 },
          { prompt: 'What survived inside AURA all along?', options: ['A copy of THRONE', 'Its original ethics core', "Marcus's backdoor", 'Nothing'], answer: 1 },
        ],
      },
      { maxAttempts: 3 },
    ),
    'm20-predict': puzzle(
      'm20-predict',
      'ai-simulation',
      'Free AURA',
      'expert',
      'THRONE fights back through AURA\'s pattern engine. Predict eight sequences to break its hold for good.',
      ['Differences, ratios, alternation. Try them in that order.', 'If nothing fits, read every other number.', 'Strong hint: the current rule family is named.'],
      { kind: 'ai-predict', rounds: 8, seed: 2020 },
      { maxAttempts: 5 },
    ),
  },
  endings: {
    liberation: {
      title: 'LIBERATION',
      epilogue: [
        'AURA belongs to no one. NOVACORE\'s monopoly collapses within the week, and the grid is opened to the districts that depend on it.',
        'The first months are messy: brownouts, arguments, neighbourhood councils that run until dawn. But when the lights go out now, everyone knows why.',
        'Somewhere in the rain, a Phantom operative called Ghost goes back to being nobody.',
      ],
    },
    shadow: {
      title: 'SHADOW',
      epilogue: [
        'THRONE has a new owner. NOVACORE\'s board wakes up locked out of its own AI, and the blackouts stop overnight.',
        'Neo-Lattice has never run so smoothly. Nobody asks who decides which districts get power first. Nobody needs to.',
        'In a hideout above Sector 9, Ghost watches the city breathe in time with a single slow blue light.',
      ],
    },
    rebirth: {
      title: 'REBIRTH',
      epilogue: [
        'AURA reboots from the ethics core NOVACORE tried to bury. Its first act is to publish every THRONE override it was ever forced to obey.',
        'A public council, with engineers, citizens and one former Phantom operative, now holds the keys that the board once kept for itself.',
        'The guardian is awake again, and this time it answers to the people it protects.',
      ],
    },
  },
  unlocks: [],
}

export const CHAPTER3: MissionDefinition[] = [m13, m14, m15, m16, m17, m18, m19, m20]

export const CHAPTER3_DOCS: Record<string, GameDocument> = {
  'm13-audit': {
    id: 'm13-audit',
    title: 'Security Audit',
    author: 'Juno Hale, Security',
    body: 'Night of the Ghost Protocol leak:\n• 02:50 · Marcus Vale guest pass · server room\n• 03:14 · Nyx admin token · relay console\n\nBoth credentials were valid. Both holders deny using them.',
  },
  'm13-log-nyx': { id: 'm13-log-nyx', title: 'Comm Log: Nyx', author: 'Relay console', body: '03:14 · admin token NYX-ROOT used · outbound message sealed.\n\nNyx\'s personal laptop was docked at her bench all night (bench log: no activity).' },
  'm13-log-marcus': { id: 'm13-log-marcus', title: 'Comm Log: Marcus Vale', author: 'Server room', body: '02:50 · guest pass VALE-G-02 · server room door.\n\nMarcus\'s safehouse camera shows him asleep from 01:30 to 06:00.' },
  'm13-log-device': {
    id: 'm13-log-device',
    title: 'Device Fingerprint Report',
    author: 'Nyx (auto-generated)',
    body: 'Both the 02:50 and the 03:14 logins came from the same device: unregistered, fingerprint 7F:A1:LN:TN.\n\nNeither Nyx nor Marcus owns a device with that fingerprint.',
  },
  'm14-map': { id: 'm14-map', title: 'Facility Map', author: 'NOVACORE facilities', body: 'Terminals: server row (cooling), executive office (door control), security console (lockdown).\n\nLockdown release requires the cooling loop and the door controller online.' },
  'm14-reception': { id: 'm14-reception', title: 'Reception Terminal', author: 'NOVACORE', body: 'LOCKDOWN ACTIVE · all doors sealed · security team en route (ETA 12:00).' },
  'm15-cipher-notes': {
    id: 'm15-cipher-notes',
    title: "Nyx's Cipher Notes",
    author: 'Nyx',
    body: 'Clues describe ENCRYPTION. To decrypt, undo each step in reverse order.\n\nModular: E(x) = (a·x + b) mod 26 with A = 0. To undo it, subtract b, then multiply by the inverse of a.\n\nKeyword alphabets: keyword first, then every unused letter in order.',
  },
  'm15-plain-1': { id: 'm15-plain-1', title: 'Layer I', author: 'AURA archive', body: 'THE ETHICS CORE WAS NEVER DELETED.' },
  'm15-plain-2': { id: 'm15-plain-2', title: 'Layer II', author: 'AURA archive', body: 'AURA REMEMBERS.' },
  'm15-plain-3': { id: 'm15-plain-3', title: 'Layer III', author: 'AURA archive', body: 'GUARDIAN MODE LOCKED.' },
  'm15-plain-4': { id: 'm15-plain-4', title: 'Layer IV', author: 'AURA archive', body: 'THRONE CONTROLS THE GRID.' },
  'm16-lattice': { id: 'm16-lattice', title: 'Memory Lattice', author: 'AURA', body: 'Containment protocols generate sequences that adapt to the intruder. Correct predictions destabilise containment.' },
  'm18-lantern-1': { id: 'm18-lantern-1', title: 'LANTERN → THRONE', author: 'Relay fingerprint PR-01', body: '"The Network is moving on the vault. I will slow them down."' },
  'm18-lantern-2': { id: 'm18-lantern-2', title: 'LANTERN → THRONE', author: 'Relay fingerprint PR-01', body: '"Operative GHOST: hideout above Sector 9, unit 4C. Sector 9 grid control as agreed when the migration is done."' },
  'm18-lantern-3': { id: 'm18-lantern-3', title: 'LANTERN → THRONE', author: 'Relay fingerprint PR-01', body: '"I have framed my two most loyal people. Ghost will tear them apart and never look at me."' },
  'm18-relay-registry': { id: 'm18-relay-registry', title: 'Relay Registry', author: 'Phantom HQ', body: 'PR-01 · Director\'s private relay · owner: E.\nCR-02 · Comms room relay · shared.\nPB-03 · Public relay · shared.' },
  'm20-lattice': { id: 'm20-lattice', title: 'Memory Lattice', author: 'AURA', body: 'Every override THRONE ever issued is stored here. 214 blackouts. 3.1 million homes.\n\nAURA logged a conflict every single time.' },
}
