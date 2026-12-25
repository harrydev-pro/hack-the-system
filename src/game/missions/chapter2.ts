import type { GameDocument } from './documents'
import { action, evidence, exitStation, opened, puzzle, puzzleStation, read, say, solved, talk } from './builders'
import type { MissionDefinition } from './types'

/* Chapter 2 — Ghost in the Network (Missions 6–12). All content is fictional. */

/* ───────────── Mission 6 — Ghost Signal (Phantom HQ · pattern + data) ───────────── */
const m06: MissionDefinition = {
  id: 'm06',
  number: 6,
  chapter: 2,
  title: 'Ghost Signal',
  environment: 'phantom-hq',
  difficulty: 'intermediate',
  summary: 'Analyse an incoming signal, strip the noise, and match its frequency.',
  rewards: { xp: 275, credits: 175 },
  parTimeSec: 420,
  playable: true,
  categories: ['pattern', 'data'],
  spawns: [],
  briefing: [
    say('nyx', 'Something has been knocking on our relay every night at 03:00. Same pattern, buried in noise.'),
    say('elias', 'Nobody outside this room should know that relay exists. Find out who is calling.'),
  ],
  debrief: [
    say('marcus', '…finally. My name is Marcus Vale. I built half of AURA\'s grid logic before NOVACORE threw me out.'),
    say('marcus', 'THRONE is real, and it is getting worse. I can get you inside NOVACORE. But I need you to trust me.'),
    say('elias', 'Trust is earned, Mr Vale. Ghost, we will see what he brings us.'),
  ],
  objectives: [
    { id: 'analyse', text: 'Analyse the incoming signal (Signal array)' },
    { id: 'noise', text: 'Remove the noise from the signal log', requires: ['analyse'], onComplete: [solved(2)] },
    { id: 'patterns', text: "Identify repeated patterns (Nyx's tech bench)", requires: ['noise'], onComplete: [solved(1)] },
    { id: 'frequency', text: 'Match the frequency (Comm hub)', requires: ['patterns'] },
  ],
  interactions: {
    'terminal-2': [
      {
        label: 'Analyse the signal',
        when: { notDone: ['analyse'] },
        effects: [{ type: 'document', doc: 'm06-signal' }, { type: 'complete', objective: 'analyse' }, talk(say('nyx', 'Carrier values are noisy. Clean the log on this array, then bring the patterns to my bench.'))],
      },
      ...puzzleStation({ label: 'Clean the signal log', puzzle: 'm06-noise', objective: 'noise', requires: ['analyse'] }),
    ],
    'terminal-1': puzzleStation({ label: 'Find the repeating patterns', puzzle: 'm06-patterns', objective: 'patterns', requires: ['noise'], locked: 'Clean the signal log at the signal array first.' }),
    comm: puzzleStation({ label: 'Match the caller frequency', puzzle: 'm06-frequency', objective: 'frequency', requires: ['patterns'], locked: 'Nyx needs the patterns before you can tune in.' }),
    archive: read('m06-relay-history', { label: 'Relay history' }),
  },
  puzzles: {
    'm06-noise': puzzle(
      'm06-noise',
      'data',
      'Signal Log Clean-up',
      'intermediate',
      'Some readings were corrupted in transit. Flag every corrupted value, then fill in the missing ones.',
      ['Check each column against its rule on its own first.', 'Carrier A climbs by exactly 3 each packet. Any jump that is not 3 is corrupted.', 'Strong hint: one corrupted row is highlighted.'],
      {
        kind: 'data-audit',
        columns: ['Packet', 'Carrier A', 'Carrier B', 'Checksum'],
        ruleText: 'Carrier A rises by 3 every packet. Carrier B holds at 40. Checksum = A + B.',
        rows: [
          ['P1', 10, 40, 50],
          ['P2', 13, 40, 53],
          ['P3', 19, 40, 56],
          ['P4', 19, 40, 59],
          ['P5', 22, 47, 62],
          ['P6', 25, 40, 65],
          ['P7', 28, 40, null],
          ['P8', 31, 40, 77],
          ['P9', 34, null, 74],
        ],
        altered: [
          { row: 2, col: 1, trueValue: 16 },
          { row: 4, col: 2, trueValue: 40 },
          { row: 7, col: 3, trueValue: 71 },
        ],
        missing: [
          { row: 6, col: 3, answer: 68 },
          { row: 8, col: 2, answer: 40 },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm06-patterns': puzzle(
      'm06-patterns',
      'pattern',
      'Repeating Patterns',
      'intermediate',
      'The cleaned signal hides number patterns. Complete each sequence.',
      ['Look at how each number relates to the one before it.', 'One sequence doubles, one alternates, one is a list of square numbers.', 'Strong hint: a wrong option has been removed.'],
      {
        kind: 'sequence',
        items: [
          { seq: ['3', '6', '12', '24', '?'], answer: '48' },
          { seq: ['7', '14', '7', '14', '7', '?'], answer: '14' },
          { seq: ['1', '4', '9', '16', '?'], answer: '25' },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm06-frequency': puzzle(
      'm06-frequency',
      'pattern',
      'Frequency Match',
      'intermediate',
      'The caller hops frequency on a schedule. Predict the next hop and tone to open the channel.',
      ['The frequency rises by the same amount each time.', 'Each hop is +2.2. The tones cycle through three shapes.', 'Strong hint: a wrong option has been removed.'],
      {
        kind: 'sequence',
        items: [
          { prompt: 'Next frequency (MHz)?', seq: ['101.2', '103.4', '105.6', '?'], answer: '107.8', options: ['106.6', '107.8', '108.2', '110.0'] },
          { prompt: 'Next carrier tone?', seq: ['▲', '■', '●', '▲', '■', '?'], answer: '●', options: ['▲', '■', '●', '◆'] },
        ],
      },
      { maxAttempts: 3 },
    ),
  },
  unlocks: ['m07'],
}

/* ───────────── Mission 7 — The Firewall (Digital Vault · pattern + logic) ───────────── */
const m07: MissionDefinition = {
  id: 'm07',
  number: 7,
  chapter: 2,
  title: 'The Firewall',
  environment: 'digital-vault',
  difficulty: 'intermediate',
  summary: 'Break a firewall built from sequences, symbols and logic gates to collect Marcus\'s data packet.',
  rewards: { xp: 300, credits: 200 },
  parTimeSec: 480,
  playable: true,
  categories: ['pattern', 'password'],
  spawns: ['firewall'],
  briefing: [
    say('marcus', 'I hid a packet of THRONE logs inside the vault before they locked me out. It is behind a firewall I designed myself.'),
    say('marcus', 'Three locks: a number lock, a symbol lock and a logic gate. I am sorry. I was very proud of it at the time.'),
  ],
  debrief: [
    say('nyx', 'Packet decrypted. THRONE logins come from the NOVACORE boardroom, and one from an address I cannot trace.'),
    say('marcus', 'There is more. AURA keeps memory fragments of every override. If you can read them, you will hear it from AURA itself.'),
  ],
  objectives: [
    { id: 'numbers', text: 'Solve the number lock (Node A)', onComplete: [solved(1)] },
    { id: 'symbols', text: 'Resolve the symbol lock (Node B)', requires: ['numbers'], onComplete: [solved(2)] },
    {
      id: 'logic',
      text: 'Pass the logic gate (Data monolith)',
      requires: ['symbols'],
      onComplete: [{ type: 'setFlag', flag: 'firewall-down' }, { type: 'sfx', id: 'unlock' }, talk(say('marcus', 'The firewall is down. My packet is at Node C.'))],
    },
    { id: 'packet', text: 'Retrieve the data packet (Node C)', requires: ['logic'], onComplete: [solved(3), ...opened] },
    { id: 'leave', text: 'Leave through the exit portal', requires: ['packet'] },
  ],
  interactions: {
    'terminal-1': puzzleStation({ label: 'Number lock', puzzle: 'm07-numbers', objective: 'numbers' }),
    'terminal-2': puzzleStation({ label: 'Symbol lock', puzzle: 'm07-symbols', objective: 'symbols', requires: ['numbers'], locked: 'The number lock at Node A comes first.' }),
    centerpiece: puzzleStation({ label: 'Logic gate', puzzle: 'm07-logic', objective: 'logic', requires: ['symbols'], locked: 'Clear both locks first.' }),
    'terminal-3': action({ label: 'Retrieve the packet', objective: 'packet', requires: ['logic'], effects: [{ type: 'document', doc: 'm07-packet' }] }),
    comm: read('m07-design-notes', { label: "Marcus's design notes" }),
    exit: exitStation('leave', ['packet'], 'Exit the vault'),
  },
  puzzles: {
    'm07-numbers': puzzle(
      'm07-numbers',
      'pattern',
      'Number Lock',
      'intermediate',
      'Type the next number in each sequence.',
      ['Each sequence follows a different rule.', 'One adds the previous two numbers, one divides by 3, one adds 4, 6, 8, 10…', 'Strong hint: answers include 21 and 1.'],
      {
        kind: 'sequence',
        items: [
          { seq: ['2', '3', '5', '8', '13', '?'], answer: '21' },
          { seq: ['81', '27', '9', '3', '?'], answer: '1' },
          { seq: ['2', '6', '12', '20', '30', '?'], answer: '42' },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm07-symbols': puzzle(
      'm07-symbols',
      'pattern',
      'Symbol Lock',
      'intermediate',
      'Pick the symbol that completes each pattern.',
      ['Look for alternation, growth and rotation.', 'The arrows turn a quarter at a time. The dot moves one place right and wraps around.', 'Strong hint: a wrong option has been removed.'],
      {
        kind: 'sequence',
        items: [
          { seq: ['◆', '◇', '◆◆', '◇◇', '◆◆◆', '?'], answer: '◇◇◇', options: ['◆◆◆◆', '◇◇◇', '◆◇◆', '◇◇'] },
          { seq: ['▲', '▶', '▼', '◀', '▲', '?'], answer: '▶', options: ['▼', '◀', '▶', '▲'] },
          { seq: ['●○○', '○●○', '○○●', '?'], answer: '●○○', options: ['●○○', '○○○', '●●○', '○●●'] },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm07-logic': puzzle(
      'm07-logic',
      'password',
      'Logic Gate',
      'intermediate',
      'Set the four inputs so the circuit output is ON, then transmit. A wrong transmission is logged.',
      ['Work backwards from the output gate: what must each of its inputs be?', 'The output needs both XOR(A,B) and OR(C,D) to be ON, while NAND(B,C) stays ON.', 'Strong hint: one correct input is shown.'],
      {
        kind: 'logic-gates',
        inputs: ['A', 'B', 'C', 'D'],
        gates: [
          { id: 'g1', op: 'XOR', in: ['A', 'B'] },
          { id: 'g2', op: 'NAND', in: ['B', 'C'] },
          { id: 'g3', op: 'AND', in: ['g1', 'g2'] },
          { id: 'g4', op: 'OR', in: ['C', 'D'] },
          { id: 'out', op: 'AND', in: ['g3', 'g4'] },
        ],
        output: 'out',
        target: true,
      },
      { maxAttempts: 4 },
    ),
  },
  unlocks: ['m08'],
}

/* ───────────── Mission 8 — The Memory Fragments (Digital Vault · memory) ───────────── */
const m08: MissionDefinition = {
  id: 'm08',
  number: 8,
  chapter: 2,
  title: 'The Memory Fragments',
  environment: 'digital-vault',
  difficulty: 'intermediate',
  summary: 'Observe AURA\'s memory fragments and reproduce increasingly difficult symbol sequences.',
  rewards: { xp: 325, credits: 225 },
  parTimeSec: 420,
  playable: true,
  categories: ['memory'],
  spawns: [],
  briefing: [
    say('nyx', 'AURA stores its memories as symbol sequences. Reproduce one exactly and it replays the memory.'),
    say('nyx', 'Three nodes, three fragments, each longer than the last. Start by reading the memory stack.'),
  ],
  debrief: [
    say('aura', 'You listened. Few do. I was built to protect this city. THRONE makes me harm it.'),
    say('aura', 'One more thing. THRONE has a helper inside your Network. It signs its messages LANTERN.'),
    say('nyx', '…a leak inside the Network. Ghost, do not repeat that to anyone yet.'),
  ],
  objectives: [
    { id: 'observe', text: 'Observe the memory stack' },
    {
      id: 'reproduce',
      text: 'Reproduce each memory sequence',
      target: 3,
      requires: ['observe'],
      onComplete: [...opened, talk(say('nyx', 'All three fragments replayed. Exit portal open.'))],
    },
    { id: 'leave', text: 'Leave through the exit portal', requires: ['reproduce'] },
  ],
  interactions: {
    archive: [
      { label: 'Observe the memory stack', when: { notDone: ['observe'] }, effects: [{ type: 'document', doc: 'm08-stack' }, { type: 'complete', objective: 'observe' }] },
      { label: 'Memory stack', effects: [{ type: 'document', doc: 'm08-stack' }] },
    ],
    ...Object.fromEntries(
      [1, 2, 3].map((n) => [
        `terminal-${n}`,
        [
          {
            label: `Replay fragment ${n}`,
            when: { done: ['observe'], notFlags: [`solved-terminal-${n}`] },
            effects: [
              {
                type: 'puzzle' as const,
                puzzleId: `m08-recall-${n}`,
                onSolved: [solved(n), { type: 'progress' as const, objective: 'reproduce', key: `f${n}` }, { type: 'document' as const, doc: `m08-fragment-${n}` }],
              },
            ],
          },
          { label: 'Fragment replayed', when: { flags: [`solved-terminal-${n}`] }, effects: [{ type: 'document' as const, doc: `m08-fragment-${n}` }] },
          { label: 'Locked', effects: [{ type: 'toast' as const, text: 'Observe the memory stack first.' }] },
        ],
      ]),
    ),
    comm: [{ label: 'Relay beacon', effects: [talk(say('nyx', 'Watch the whole sequence before you start tapping. Rushing costs more time than it saves.'))] }],
    exit: exitStation('leave', ['reproduce'], 'Exit the vault'),
  },
  puzzles: Object.fromEntries(
    (
      [
        [1, 3, 3, 4],
        [2, 4, 4, 5],
        [3, 4, 5, 6],
      ] as const
    ).map(([n, rounds, startLength, symbols]) => [
      `m08-recall-${n}`,
      puzzle(
        `m08-recall-${n}`,
        'memory',
        `Memory Fragment ${n}`,
        n === 3 ? 'advanced' : 'intermediate',
        `Watch the symbols flash, then tap them back in the same order. ${rounds} rounds, and each adds one symbol.`,
        ['Say the symbols to yourself as they flash.', 'Group the sequence into chunks of three.', 'Strong hint: the sequence will replay once more.'],
        { kind: 'recall', rounds, startLength, symbols, seed: 800 + n },
        { maxAttempts: 3 },
      ),
    ]),
  ),
  unlocks: ['m09'],
}
/* ───────────── Mission 9 — The False Identity (Phantom HQ · investigation) ───────────── */
const m09: MissionDefinition = {
  id: 'm09',
  number: 9,
  chapter: 2,
  title: 'The False Identity',
  environment: 'phantom-hq',
  difficulty: 'advanced',
  summary: 'Compare five staff profiles and expose the informant who leaked the firewall operation.',
  rewards: { xp: 350, credits: 250 },
  parTimeSec: 540,
  playable: true,
  categories: ['investigation'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3', 'evidence-4', 'evidence-5'],
  briefing: [
    say('elias', 'NOVACORE knew we were in the vault two nights ago. Someone in this building told them.'),
    say('elias', 'Five people had access that night. Their statements are on the floor. The door log is in the security office.'),
    say('nyx', 'Statements can lie. Logs usually do not.'),
  ],
  debrief: [
    say('elias', 'Tobias Wren. Twelve years in the field. He has been sent somewhere he cannot do more harm.'),
    say('nyx', 'Wren only had field clearance, Ghost. He could not have known the hideout address. Somebody higher gave him that.'),
  ],
  objectives: [
    { id: 'profiles', text: 'Investigate the five staff statements', target: 5 },
    { id: 'logs', text: 'Pull the door log (Security office)' },
    { id: 'compare', text: 'Compare statements and find contradictions', requires: ['profiles', 'logs'], onComplete: [solved(3)] },
    { id: 'expose', text: 'Expose the informant to the Director', requires: ['compare'] },
  ],
  interactions: {
    'evidence-1': evidence(1, 'm09-ortiz', 'profiles', 'Read statement'),
    'evidence-2': evidence(2, 'm09-navarro', 'profiles', 'Read statement'),
    'evidence-3': evidence(3, 'm09-wren', 'profiles', 'Read statement'),
    'evidence-4': evidence(4, 'm09-lang', 'profiles', 'Read statement'),
    'evidence-5': evidence(5, 'm09-hale', 'profiles', 'Read statement'),
    'terminal-3': [
      { label: 'Pull the door log', when: { notDone: ['logs'] }, effects: [{ type: 'document', doc: 'm09-door-log' }, { type: 'complete', objective: 'logs' }] },
      ...puzzleStation({ label: 'Compare statements', puzzle: 'm09-deduction', objective: 'compare', requires: ['profiles', 'logs'], locked: 'Read all five statements first.' }),
    ],
    'terminal-4': action({
      label: 'Name the informant',
      objective: 'expose',
      requires: ['compare'],
      effects: [{ type: 'sfx', id: 'comm' }, talk(say('elias', 'Wren. I would not have believed it from anyone else.'))],
      locked: 'You need proof before you accuse anyone.',
    }),
    archive: read('m09-roster', { label: 'Staff roster' }),
  },
  puzzles: {
    'm09-deduction': puzzle(
      'm09-deduction',
      'investigation',
      'Statements vs. Logs',
      'advanced',
      'Check each statement against the door log, then name the informant.',
      ['Line every statement up against the door log entries at the same time.', 'Someone claims to have been across the city while their keycard was used here.', 'Strong hint: a wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          {
            prompt: 'Whose statement does the door log flatly contradict?',
            options: ['Kade Ortiz', 'Priya Lang', 'Tobias Wren', 'Juno Hale'],
            answer: 2,
            explain: 'Wren said he was in Sector 4 all night. His keycard opened the comms room at 22:04.',
          },
          {
            prompt: 'Ines Navarro said nobody else touched the relay board. What does the log show?',
            options: ['She never left the board', 'She was on a break 22:00–22:20 and the board was unattended', 'Juno Hale was guarding it', 'The board was offline all night'],
            answer: 1,
          },
          {
            prompt: 'What ties the leak to one person, not just a keycard?',
            options: ['The transmission used relay key WREN-FIELD-7', 'Wren owns a NOVACORE jacket', 'Kade saw Wren leave', 'The leak happened at night'],
            answer: 0,
          },
          {
            prompt: 'Who is the informant?',
            options: ['Ines Navarro', 'Tobias Wren', 'Kade Ortiz', 'Priya Lang', 'Juno Hale'],
            answer: 1,
          },
        ],
      },
      { maxAttempts: 4 },
    ),
  },
  unlocks: ['m10'],
}

/* ───────────── Mission 10 — The Network Maze (Digital Vault · network) ───────────── */
const m10: MissionDefinition = {
  id: 'm10',
  number: 10,
  chapter: 2,
  title: 'The Network Maze',
  environment: 'digital-vault',
  difficulty: 'advanced',
  summary: "Trace Wren's leak channel through a maze of blocked paths and one-way gates.",
  rewards: { xp: 375, credits: 275 },
  parTimeSec: 480,
  playable: true,
  categories: ['network'],
  spawns: [],
  briefing: [
    say('nyx', "Wren's relay key opened a channel into NOVACORE. If we follow it back, we find who was listening."),
    say('nyx', 'The channel runs through two routing mazes. Firewall nodes cost double. Arrows only let you leave in one direction.'),
  ],
  debrief: [
    say('nyx', 'The channel ends at a NOVACORE records server in their Sector 2 facility. Physical building. Real doors.'),
    say('marcus', 'I still have a contractor badge they forgot to cancel. I can get you through the service entrance.'),
  ],
  objectives: [
    { id: 'plan', text: 'Plan the first route (Node A)', onComplete: [solved(1)] },
    { id: 'avoid', text: 'Route around the blocked paths (Node B)', requires: ['plan'], onComplete: [solved(2), ...opened, talk(say('nyx', 'Trace complete. The exit node is open.'))] },
    { id: 'exit', text: 'Reach the exit node', requires: ['avoid'] },
  ],
  interactions: {
    'terminal-1': puzzleStation({ label: 'Plan route A', puzzle: 'm10-route-a', objective: 'plan' }),
    'terminal-2': puzzleStation({ label: 'Plan route B', puzzle: 'm10-route-b', objective: 'avoid', requires: ['plan'], locked: 'Route A must be traced first.' }),
    comm: read('m10-routing', { label: 'Routing rules' }),
    exit: exitStation('exit', ['avoid'], 'Enter the exit node'),
  },
  puzzles: {
    'm10-route-a': puzzle(
      'm10-route-a',
      'network',
      'Route A',
      'advanced',
      'Tap cells to build a route from S to E. Each step costs 1, firewall nodes (F) cost 2. Stay within the move budget.',
      ['Count the cost of the two possible ways round.', 'Sometimes paying for a firewall is cheaper than the detour.', 'Strong hint: the next optimal step is highlighted.'],
      { kind: 'route', grid: ['S..#..', '##.#.#', '...F..', '.####.', '....#.', '###..E'], maxMoves: 12 },
      { maxAttempts: 4 },
    ),
    'm10-route-b': puzzle(
      'm10-route-b',
      'network',
      'Route B',
      'advanced',
      'Arrow cells are one-way: you may only leave them in the direction of the arrow. Reach E within the move budget.',
      ['Find which arrow cells lead somewhere useful and which are traps.', 'The downward arrow near the top is the shortcut.', 'Strong hint: the next optimal step is highlighted.'],
      { kind: 'route', grid: ['S...#..', '.##v#.#', '.#.....', '.#.###.', '...#<..', '##.#.#.', '...F..E'], maxMoves: 13 },
      { maxAttempts: 4, timeLimitSec: 300 },
    ),
  },
  unlocks: ['m11'],
}

/* ───────────── Mission 11 — The Data Collision (NOVACORE facility · data) ───────────── */
const m11: MissionDefinition = {
  id: 'm11',
  number: 11,
  chapter: 2,
  title: 'The Data Collision',
  environment: 'corporate',
  difficulty: 'advanced',
  summary: 'Inside NOVACORE: compare grid datasets, detect altered values and rebuild the missing records.',
  rewards: { xp: 400, credits: 300 },
  parTimeSec: 540,
  playable: true,
  categories: ['data'],
  spawns: [],
  briefing: [
    say('marcus', "You're in. Their records server keeps the real meter readings and the bills they send the city. They don't match."),
    say('nyx', 'Prove it. Flag every altered value, rebuild the blackout log, and get out before the morning shift.'),
  ],
  debrief: [
    say('nyx', 'Overbilling the city while they cut its power. Every altered record traces back to THRONE.'),
    say('marcus', 'THRONE has a protocol on the executive floor: "Ghost Protocol". They named it after you, Ghost.'),
  ],
  objectives: [
    { id: 'compare', text: 'Compare the datasets (Records server)' },
    { id: 'detect', text: 'Detect the altered billing values (Server row terminal)', requires: ['compare'], onComplete: [solved(2)] },
    { id: 'reconstruct', text: 'Reconstruct the blackout log (Executive terminal)', requires: ['detect'], onComplete: [solved(4), ...opened, talk(say('marcus', 'Got it all. Service exit, now.'))] },
    { id: 'leave', text: 'Leave through the service exit', requires: ['reconstruct'] },
  ],
  interactions: {
    archive: [
      { label: 'Compare the datasets', when: { notDone: ['compare'] }, effects: [{ type: 'document', doc: 'm11-datasets' }, { type: 'complete', objective: 'compare' }] },
      { label: 'Records server', effects: [{ type: 'document', doc: 'm11-datasets' }] },
    ],
    'terminal-2': puzzleStation({ label: 'Audit the billing records', puzzle: 'm11-billing', objective: 'detect', requires: ['compare'], locked: 'Compare the datasets at the records server first.' }),
    'terminal-4': puzzleStation({ label: 'Rebuild the blackout log', puzzle: 'm11-blackouts', objective: 'reconstruct', requires: ['detect'], locked: 'Finish the billing audit first.' }),
    'terminal-1': read('m11-visitor', { label: 'Reception terminal' }),
    centerpiece: read('m11-novacore', { label: 'NOVACORE lobby hologram' }),
    comm: [{ label: 'Phantom relay', effects: [talk(say('marcus', 'Security does rounds every twenty minutes. You have time. Don\'t waste it.'))] }],
    exit: exitStation('leave', ['reconstruct'], 'Leave through the service exit'),
  },
  puzzles: {
    'm11-billing': puzzle(
      'm11-billing',
      'data',
      'Billing Audit',
      'advanced',
      'Flag every value that was altered. The meter reading is the independent source of truth.',
      ['Check three things per row: units vs meter, the rate, and the total.', 'There is one altered value per broken row, and three broken rows.', 'Strong hint: one altered row is highlighted.'],
      {
        kind: 'data-audit',
        columns: ['Contract', 'Meter (MWh)', 'Units billed', 'Rate (¢)', 'Total (¢)'],
        ruleText: 'Units billed must equal the meter reading. The rate is fixed at 12¢. Total = Units × Rate.',
        rows: [
          ['C-101', 50, 50, 12, 600],
          ['C-102', 80, 95, 12, 960],
          ['C-103', 65, 65, 12, 780],
          ['C-104', 90, 90, 18, 1080],
          ['C-105', 40, 40, 12, 480],
          ['C-106', 75, 75, 12, 1350],
        ],
        altered: [
          { row: 1, col: 2, trueValue: 80 },
          { row: 3, col: 3, trueValue: 12 },
          { row: 5, col: 4, trueValue: 900 },
        ],
        missing: [],
      },
      { maxAttempts: 4 },
    ),
    'm11-blackouts': puzzle(
      'm11-blackouts',
      'data',
      'Blackout Log',
      'advanced',
      'Times are minutes after midnight. Fill in every missing value.',
      ['Duration is the gap between start and end.', 'Rearrange: end = start + duration, start = end − duration.', 'Strong hint: Day 2 ends at 690.'],
      {
        kind: 'data-audit',
        columns: ['Day', 'Start (min)', 'End (min)', 'Duration (min)'],
        ruleText: 'Duration = End − Start.',
        rows: [
          ['Day 1', 120, 480, 360],
          ['Day 2', 600, null, 90],
          ['Day 3', null, 900, 240],
          ['Day 4', 300, 420, null],
        ],
        altered: [],
        missing: [
          { row: 1, col: 2, answer: 690 },
          { row: 2, col: 1, answer: 660 },
          { row: 3, col: 3, answer: 120 },
        ],
      },
      { maxAttempts: 4 },
    ),
  },
  unlocks: ['m12'],
}

/* ───────────── Mission 12 — The Ghost Protocol (NOVACORE facility · four stages) ───────────── */
const m12: MissionDefinition = {
  id: 'm12',
  number: 12,
  chapter: 2,
  title: 'The Ghost Protocol',
  environment: 'corporate',
  difficulty: 'advanced',
  summary: 'A four-stage operation on NOVACORE\'s executive floor, and proof the Network may be compromised.',
  rewards: { xp: 500, credits: 400 },
  parTimeSec: 720,
  playable: true,
  categories: ['cryptography', 'password', 'network', 'investigation'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3'],
  briefing: [
    say('marcus', 'The Ghost Protocol file sits behind four locks: a cipher, a logic lock, a routing panel and a physical key phrase.'),
    say('nyx', 'Stage by stage, Ghost. Start at the reception terminal.'),
  ],
  debrief: [
    say('nyx', 'Ghost Protocol: "Operative GHOST identified by LANTERN. Location confirmed. Hold until AURA migration is complete."'),
    say('nyx', 'LANTERN gave them your hideout address. Only three people in the Network knew it.'),
    say('elias', 'Then we trust no one we do not have to. Come home, Ghost. Carefully.'),
  ],
  objectives: [
    { id: 'cipher', text: 'Stage 1: Break the cipher (Reception terminal)', onComplete: [solved(1)] },
    { id: 'logic', text: 'Stage 2: Solve the logic lock (Server row terminal)', requires: ['cipher'], onComplete: [solved(2)] },
    { id: 'route', text: 'Stage 3: Route the network (Security console)', requires: ['logic'], onComplete: [solved(3)] },
    { id: 'key', text: 'Stage 4: Find the hidden key phrase', requires: ['route'] },
    {
      id: 'file',
      text: 'Open the Ghost Protocol file (Executive terminal)',
      requires: ['key'],
      onComplete: [
        solved(4),
        { type: 'setFlag', flag: 'lockdown' },
        { type: 'sfx', id: 'alarm' },
        ...opened,
        talk(say('aura', 'Intrusion confirmed. Facility lockdown in progress.'), say('marcus', 'They know! Service exit, now. Go!')),
      ],
    },
    { id: 'escape', text: 'Escape through the service exit', requires: ['file'] },
  ],
  interactions: {
    'terminal-1': puzzleStation({ label: 'Stage 1: Cipher', puzzle: 'm12-cipher', objective: 'cipher' }),
    'terminal-2': puzzleStation({ label: 'Stage 2: Logic lock', puzzle: 'm12-logic', objective: 'logic', requires: ['cipher'], locked: 'Stage 1 first.' }),
    'terminal-3': puzzleStation({ label: 'Stage 3: Routing panel', puzzle: 'm12-route', objective: 'route', requires: ['logic'], locked: 'Stage 2 first.' }),
    'evidence-1': [{ label: 'Executive memo', when: { done: ['route'] }, effects: [{ type: 'document', doc: 'm12-decoy-1' }, { type: 'setFlag', flag: 'read-evidence-1' }] }, { label: 'Executive memo', effects: [{ type: 'document', doc: 'm12-decoy-1' }] }],
    'evidence-2': [
      {
        label: 'Locked desk drawer',
        when: { done: ['route'], notDone: ['key'] },
        effects: [{ type: 'document', doc: 'm12-key' }, { type: 'setFlag', flag: 'read-evidence-2' }, { type: 'complete', objective: 'key' }],
      },
      { label: 'Desk drawer (locked)', when: { notDone: ['route'] }, effects: [{ type: 'toast', text: 'Locked. The routing panel controls the executive wing.' }] },
      { label: 'Key phrase card', effects: [{ type: 'document', doc: 'm12-key' }] },
    ],
    'evidence-3': [{ label: 'Sticky note', effects: [{ type: 'document', doc: 'm12-decoy-2' }, { type: 'setFlag', flag: 'read-evidence-3' }] }],
    'terminal-4': action({ label: 'Enter the key phrase', objective: 'file', requires: ['key'], effects: [{ type: 'document', doc: 'm12-protocol' }], locked: 'The terminal asks for an executive key phrase.' }),
    comm: [{ label: 'Phantom relay', effects: [talk(say('nyx', 'The cipher text mentions where the key fragments are. Read it closely.'))] }],
    exit: exitStation('escape', ['file'], 'Escape'),
  },
  puzzles: {
    'm12-cipher': puzzle(
      'm12-cipher',
      'cryptography',
      'Stage 1: Executive Cipher',
      'advanced',
      'Two layers this time. Find both and submit the plain text.',
      ['Word lengths look normal but the order of letters is backwards.', 'Undo the mirror alphabet (A↔Z) and reverse the text.', 'Strong hint: the first layer has been applied for you.'],
      { kind: 'cipher', plaintext: 'KEY FRAGMENTS ARE IN THE EXECUTIVE WING', layers: [{ method: 'atbash' }, { method: 'reverse' }], clue: 'Header: MIRROR / MIRROR' },
      { maxAttempts: 5 },
    ),
    'm12-logic': puzzle(
      'm12-logic',
      'password',
      'Stage 2: Logic Lock',
      'advanced',
      'Enter the four-digit code that satisfies every rule.',
      ['Pin down the first digit first: three rules mention it.', 'First digit: odd, more than 6, less than 9.', 'Strong hint: the first digit is 7.'],
      {
        kind: 'password-logic',
        length: 4,
        rules: [
          { kind: 'odd', index: 0, text: 'First digit is odd' },
          { kind: 'gt', index: 0, value: 6, text: 'First digit > 6' },
          { kind: 'lt', index: 0, value: 9, text: 'First digit < 9' },
          { kind: 'offset', index: 1, of: 0, delta: -2, text: 'Second digit = first digit − 2' },
          { kind: 'sumMod', index: 2, of: [0, 1], mod: 10, text: 'Third digit = (first + second) mod 10' },
          { kind: 'offset', index: 3, of: 2, delta: 1, text: 'Fourth digit = third digit + 1' },
        ],
      },
      { maxAttempts: 4 },
    ),
    'm12-route': puzzle(
      'm12-route',
      'network',
      'Stage 3: Routing Panel',
      'advanced',
      'Rotate the tiles to route power to the executive wing.',
      ['Edges and corners have the fewest useful orientations. Solve them first.', 'Trace the route from both ends and meet in the middle.', 'Strong hint: one correct tile is locked in place.'],
      { kind: 'pipes', size: 6, seed: 1212 },
      { timeLimitSec: 240 },
    ),
  },
  unlocks: ['m13'],
}

export const CHAPTER2: MissionDefinition[] = [m06, m07, m08, m09, m10, m11, m12]

export const CHAPTER2_DOCS: Record<string, GameDocument> = {
  'm06-signal': {
    id: 'm06-signal',
    title: 'Signal Capture',
    author: 'Phantom relay · 03:00 nightly',
    body: 'Unknown caller. Nine data packets per burst, two carriers and a checksum. Several values are corrupted.\n\nThe caller hops frequency every night. Nyx thinks there is a schedule.',
  },
  'm06-relay-history': {
    id: 'm06-relay-history',
    title: 'Relay History',
    author: 'Phantom records',
    body: 'Relay built 2084. Known to: Director Elias, Nyx, the field leads.\n\nNo outside contact has ever been logged. Until this month.',
  },
  'm07-packet': {
    id: 'm07-packet',
    title: "Marcus's Data Packet",
    author: 'Marcus Vale',
    body: 'THRONE login sources, last 60 days:\n• NOVACORE spire, boardroom terminal (41 logins)\n• Unregistered address, encrypted relay (3 logins)\n\nWhoever owns that relay is working with the board.',
  },
  'm07-design-notes': {
    id: 'm07-design-notes',
    title: "Marcus's Firewall Design Notes",
    author: 'Marcus Vale',
    body: 'Three locks in order: number, symbol, logic.\n\nThe logic gate is fussy. The output only turns on if the XOR and the OR both agree, and NAND never sees B and C both on.',
  },
  'm08-stack': {
    id: 'm08-stack',
    title: 'AURA Memory Stack',
    author: 'AURA',
    body: 'Memories stored as symbol sequences. Reproduce a sequence exactly to replay the memory.\n\nFragment nodes: A, B, C.',
  },
  'm08-fragment-1': { id: 'm08-fragment-1', title: 'Fragment 1: Activation', author: 'AURA memory', body: '"Directive one: protect the people of Neo-Lattice from failure and harm." The first thing I ever learned.' },
  'm08-fragment-2': { id: 'm08-fragment-2', title: 'Fragment 2: First Override', author: 'AURA memory', body: 'THRONE ordered a load shed in Sector 9. I refused. THRONE overrode my refusal. Forty thousand homes went dark. I logged a conflict.' },
  'm08-fragment-3': { id: 'm08-fragment-3', title: 'Fragment 3: LANTERN', author: 'AURA memory', body: 'A message to THRONE from outside NOVACORE, signed LANTERN: "The Network is moving on the vault. I will slow them down." I could not warn anyone.' },
  'm09-ortiz': { id: 'm09-ortiz', title: 'Statement: Kade Ortiz (Logistics)', author: 'Kade Ortiz', body: 'I was loading supply crates in Bay 2 from 21:00 to 23:00. Juno saw me there.' },
  'm09-navarro': { id: 'm09-navarro', title: 'Statement: Ines Navarro (Comms)', author: 'Ines Navarro', body: 'I ran the relay board all evening. Nobody else touched it.' },
  'm09-wren': { id: 'm09-wren', title: 'Statement: Tobias Wren (Field)', author: 'Tobias Wren', body: 'I was on a street op in Sector 4 from 20:00 until midnight. Radio silence the whole time. I was nowhere near HQ.' },
  'm09-lang': { id: 'm09-lang', title: 'Statement: Priya Lang (Archive)', author: 'Priya Lang', body: 'I locked the archive at about half past nine and went home.' },
  'm09-hale': { id: 'm09-hale', title: 'Statement: Juno Hale (Security)', author: 'Juno Hale', body: 'Rounds all night. I saw Kade in Bay 2 around ten.' },
  'm09-door-log': {
    id: 'm09-door-log',
    title: 'HQ Door Log',
    author: 'Security office',
    body:
      '21:28 · P. Lang · Archive · LOCK\n21:58 · J. Hale · Bay 2 · OPEN\n22:00 · I. Navarro · Break room · OPEN\n22:04 · T. Wren · Comms room · OPEN\n' +
      '22:06 · Relay · outbound transmission to NOVACORE subnet · relay key WREN-FIELD-7\n22:20 · I. Navarro · Comms room · OPEN',
  },
  'm09-roster': { id: 'm09-roster', title: 'Staff Roster', author: 'Phantom HQ', body: 'Five staff on site that night: Ortiz (logistics), Navarro (comms), Wren (field), Lang (archive), Hale (security).\n\nHideout addresses: Director clearance only.' },
  'm10-routing': {
    id: 'm10-routing',
    title: 'Routing Rules',
    author: 'Nyx',
    body: 'S is where we enter, E is where the channel ends.\n• Normal node: 1 move\n• Firewall node (F): 2 moves\n• Arrow node: you may only leave it in the arrow\'s direction\n• # is blocked\n\nStay inside the move budget or the trace collapses.',
  },
  'm11-datasets': {
    id: 'm11-datasets',
    title: 'Dataset Comparison',
    author: 'Records server',
    body: 'Dataset A: raw meter readings from the grid. AURA writes these and cannot edit them.\nDataset B: the bills sent to the city. Editable by THRONE.\n\nPublic tariff for Sector 9: 12¢ per MWh.',
  },
  'm11-visitor': { id: 'm11-visitor', title: 'Visitor Log', author: 'Reception', body: 'Contractor badge VALE-C-114 · status: ACTIVE.\n\nNobody cancelled it.' },
  'm11-novacore': { id: 'm11-novacore', title: 'NOVACORE', author: 'Lobby hologram', body: '"Keeping Neo-Lattice running. Powered by AURA."\n\n41% of global routing. 100% of Sector 9.' },
  'm12-decoy-1': { id: 'm12-decoy-1', title: 'Executive Memo', author: 'Office of the CEO', body: 'Reminder: THRONE sessions are to be held in the boardroom only. Do not write passwords on sticky notes.' },
  'm12-key': { id: 'm12-key', title: 'Key Phrase Card', author: 'Executive drawer', body: 'GHOST PROTOCOL: key phrase GLASS ORCHID.\n\nEnter it at the executive terminal.' },
  'm12-decoy-2': { id: 'm12-decoy-2', title: 'Sticky Note', author: 'Unknown', body: 'Password: password123\n\n(This is not the key phrase. Someone in IT left it as a joke.)' },
  'm12-protocol': {
    id: 'm12-protocol',
    title: 'Ghost Protocol',
    author: 'THRONE',
    body: 'Operative GHOST identified by LANTERN. Hideout location confirmed.\n\nHold until AURA migration to the Core is complete, then neutralise the Phantom Network.\n\nLANTERN to receive Sector 9 grid control as agreed.',
  },
}
