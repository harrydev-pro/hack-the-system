import {
  m13Sentinel,
  m14Override,
  m15Vault,
  m16Loader,
  m16Patterns,
  m16Pool,
  m17Console,
  m17Gate,
  m17Keys,
  m18Ledger,
  m19Dashboard,
  m19Gateway,
  m19Queries,
  m19Rules,
  m19Suite,
  m20Console,
  m20Ethics,
  m20Final,
  m20Records,
  m20Throne,
} from '../code/challenges/chapter3'
import type { GameDocument } from './documents'
import { action, codeStation, evidence, exitStation, opened, puzzle, puzzleStation, read, say, solved, talk } from './builders'
import type { Condition, MissionDefinition } from './types'

/*
 * Chapter 3 — System Overlord (Missions 13–20). Advanced → expert. All content is fictional.
 * Every required objective is a coding challenge (src/game/code/challenges/chapter3.ts);
 * the remaining puzzles are optional side objectives.
 *
 * Story decisions (saved in save.decisions):
 *   m13.trust  → 'nyx' | 'marcus'           (who you bring into the final operations)
 *   m18.elias  → 'expose' | 'confront' | 'silence'
 *   ending     → 'liberation' | 'shadow' | 'rebirth'   (m20.endings, read by the results screen)
 */

const trustNyx: Condition = { decisions: { 'm13.trust': 'nyx' } }
const trustMarcus: Condition = { decisions: { 'm13.trust': 'marcus' } }
const elias = (choice: 'expose' | 'confront' | 'silence'): Condition => ({ decisions: { 'm18.elias': choice } })

/* ───────────── Mission 13 — The Broken System (NOVACORE corporate · multi-file debugging + trust decision) ───────────── */
const m13: MissionDefinition = {
  id: 'm13',
  number: 13,
  chapter: 3,
  title: 'The Broken System',
  environment: 'corporate',
  location: 'NOVACORE Corporate Facility',
  difficulty: 'advanced',
  summary: 'Break into NOVACORE\'s corporate servers, repair the broken Sentinel auditor to recover the leak-night records, and decide whom to trust.',
  rewards: { xp: 450, credits: 350 },
  parTimeSec: 1800,
  playable: true,
  tracks: ['debugging', 'javascript'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3'],
  briefing: [
    say('system', 'CHAPTER 3 · SYSTEM OVERLORD'),
    say('elias', 'LANTERN is one of three people: Nyx, Marcus, or me. Every door in our annex is logged by Sentinel, an auditor we bought from NOVACORE.'),
    say('nyx', 'Our copy of the leak-night logs was wiped. But Sentinel phones home. Every log is mirrored to NOVACORE\'s corporate servers.'),
    say('nyx', 'Get in, collect the records, and get Sentinel running again. Somebody broke it the week of the leak. Then you decide who works with you from here on.'),
  ],
  debrief: [say('elias', 'Your call is made. I hope it is the right one. NOVACORE is moving AURA tonight. We need to know where.')],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'Thank you, Ghost. I will not forget it. Marcus is off comms until this is over.')] },
    { when: trustMarcus, lines: [say('marcus', 'I will not let you down. Nyx is off the active channel until we know more.')] },
  ],
  objectives: [
    { id: 'comm', text: 'Contact Nyx (Phantom relay)' },
    { id: 'records', text: 'Collect the leak-night records', target: 3, requires: ['comm'] },
    {
      id: 'sentinel',
      text: 'Repair the Sentinel auditor (Security console)',
      requires: ['records'],
      onComplete: [
        solved(3),
        { type: 'sfx', id: 'unlock' },
        talk(
          say('nyx', 'Sentinel is talking again. Both logins, Marcus\'s pass and my token, came from ONE device: 7F:A1:LN:TN.'),
          say('marcus', 'Not mine. And only a Director-level account can mint both an admin token and a guest pass.'),
          say('elias', 'Then someone stole Director credentials. Ghost, meet me at the lobby hologram. We have to decide how we go on.'),
        ),
      ],
    },
    { id: 'crosscheck', text: 'Cross-check the evidence (Records server)', requires: ['sentinel'], optional: true },
    { id: 'decide', text: 'Decide whom to trust (Lobby hologram)', requires: ['sentinel'], onComplete: [...opened] },
    { id: 'leave', text: 'Leave through the service exit', requires: ['decide'] },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Open the Phantom relay',
        objective: 'comm',
        effects: [
          { type: 'sfx', id: 'comm' },
          talk(
            say('nyx', 'You are in. Juno printed three records before our copy was wiped. They are on the floor somewhere on this level.'),
            say('nyx', 'Collect them, then sit at the security console. Sentinel runs there.'),
          ),
        ],
      }),
      { label: 'Phantom relay', effects: [talk(say('nyx', 'Records first, then Sentinel. Run it, read the error, fix, repeat.'))] },
    ],
    'evidence-1': evidence(1, 'm13-audit', 'records', 'Read the security audit'),
    'evidence-2': evidence(2, 'm13-log-nyx', 'records', 'Read comm log'),
    'evidence-3': evidence(3, 'm13-log-marcus', 'records', 'Read comm log'),
    'terminal-3': codeStation({
      label: 'Security console: repair Sentinel',
      challenge: 'm13-sentinel',
      objective: 'sentinel',
      requires: ['records'],
      locked: 'Collect all three records first.',
      onSolved: [{ type: 'document', doc: 'm13-log-device' }],
    }),
    'terminal-1': read('m13-reception', { label: 'Reception terminal' }),
    archive: puzzleStation({ label: 'Cross-check the evidence (optional)', puzzle: 'm13-deduction', objective: 'crosscheck', requires: ['sentinel'], locked: 'Repair Sentinel first: you need its device report.', done: 'Evidence cross-checked.' }),
    centerpiece: [
      {
        label: 'Make your decision',
        when: { done: ['sentinel'], notDone: ['decide'] },
        effects: [
          talk(say('nyx', 'I did not do this, Ghost. Someone cloned my token.'), say('marcus', 'And I did not use my pass that night. Someone wants us at each other\'s throats.')),
          {
            type: 'choice',
            decision: 'm13.trust',
            prompt: 'The device report clears both of them, and proves neither. Who do you bring into the final operations?',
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
                description: 'He risked everything to warn the city about THRONE. And it was Nyx\'s token that opened the relay.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
            ],
          },
        ],
      },
      { label: 'Lobby hologram', when: { notDone: ['sentinel'] }, effects: [{ type: 'toast', text: 'Repair Sentinel before you decide anything.' }] },
    ],
    exit: exitStation('leave', ['decide'], 'Leave through the service exit'),
  },
  challenges: { 'm13-sentinel': m13Sentinel },
  puzzles: {
    'm13-deduction': puzzle(
      'm13-deduction',
      'investigation',
      'Cross-check the Evidence',
      'advanced',
      'Answer from the audit, the logs and Sentinel\'s device report.',
      ['Compare the device fingerprints in the device report.', 'Two different credentials, one machine.', 'Strong hint: a wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          { prompt: 'Which credentials were used on the night of the leak?', options: ["Nyx's admin token and Marcus's guest pass", "Elias's director key", "Wren's relay key", "Only Nyx's admin token"], answer: 0 },
          { prompt: 'What does Sentinel\'s device report show?', options: ['Two different devices', 'Both logins came from the same unregistered device', "Nyx's own laptop", 'A NOVACORE boardroom terminal'], answer: 1 },
          { prompt: 'Whose clearance can issue both an admin token and a guest pass?', options: ['A field lead', 'The archivist', 'Director level', 'Security staff'], answer: 2, explain: 'Only Director-level clearance can mint both. Remember that.' },
        ],
      },
      { maxAttempts: 4 },
    ),
  },
  unlocks: ['m14'],
}

/* ───────────── Mission 14 — The Server Room (NOVACORE server facility · backend under lockdown) ───────────── */
const m14: MissionDefinition = {
  id: 'm14',
  number: 14,
  chapter: 3,
  title: 'The Server Room',
  environment: 'corporate',
  location: 'NOVACORE Server Facility',
  difficulty: 'advanced',
  summary: 'Sealed in a NOVACORE server facility, rebuild the door-control service from scratch so the controllers obey you instead.',
  rewards: { xp: 475, credits: 375 },
  parTimeSec: 1800,
  timeLimitSec: 3600,
  music: 'tension',
  playable: true,
  tracks: ['backend'],
  initialFlags: ['lockdown'],
  spawns: [],
  briefing: [
    say('aura', 'Lockdown engaged. Remain where you are.'),
    say('nyx', 'They moved AURA out and sealed the facility behind you. The door controllers are polling a control service, and NOVACORE wiped it on the way out.'),
    say('nyx', 'Read the facility map, then build them a new service at the server row terminal. Ours. The doors will follow whoever answers.'),
  ],
  debrief: [say('nyx', 'AURA\'s migration target was in the server logs: "the Core". It\'s a vault under the NOVACORE spire.')],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'I traced the Core\'s entrance through the cooling network. I will get you there.')] },
    { when: trustMarcus, lines: [say('marcus', 'I helped dig the Core. I know where its doors are.')] },
  ],
  objectives: [
    { id: 'explore', text: 'Read the facility map (Records server)' },
    {
      id: 'service',
      text: 'Build the door-control service (Server row terminal)',
      requires: ['explore'],
      onComplete: [solved(2), { type: 'toggleFlag', flag: 'lockdown' }, ...opened, talk(say('aura', 'Override accepted. Lockdown… lifted.'), say('nyx', 'Every door just answered to you. Service exit, go!'))],
    },
    { id: 'cooling', text: 'Restore the cooling loop (Executive terminal)', requires: ['explore'], optional: true, onComplete: [solved(4)] },
    { id: 'escape', text: 'Escape through the service exit', requires: ['service'] },
  ],
  interactions: {
    archive: [
      { label: 'Read the facility map', when: { notDone: ['explore'] }, effects: [{ type: 'document', doc: 'm14-map' }, { type: 'complete', objective: 'explore' }] },
      { label: 'Facility map', effects: [{ type: 'document', doc: 'm14-map' }] },
    ],
    'terminal-1': read('m14-reception', { label: 'Reception terminal' }),
    'terminal-2': codeStation({ label: 'Server row terminal: build the control service', challenge: 'm14-override', objective: 'service', requires: ['explore'], locked: 'Read the facility map first.' }),
    'terminal-4': puzzleStation({ label: 'Restore cooling (optional)', puzzle: 'm14-cooling', objective: 'cooling', requires: ['explore'], locked: 'Read the facility map first.', done: 'Coolant is flowing.' }),
    'terminal-3': [{ label: 'Security console', effects: [talk(say('aura', 'This console obeys the control service. Today, that is you.'))] }],
    comm: [
      { label: 'Phantom relay', when: trustMarcus, effects: [talk(say('marcus', 'The controllers retry every few seconds. Wrong status codes and they just keep the doors shut.'))] },
      { label: 'Phantom relay', effects: [talk(say('nyx', 'Auth first, then validation, then the routes. And JSON errors, always.'))] },
    ],
    exit: exitStation('escape', ['service'], 'Escape'),
  },
  challenges: { 'm14-override': m14Override },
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
  },
  unlocks: ['m15'],
}

/* ───────────── Mission 15 — The Database Core (Digital Vault · relational SQL) ───────────── */
const m15: MissionDefinition = {
  id: 'm15',
  number: 15,
  chapter: 3,
  title: 'The Database Core',
  environment: 'digital-vault',
  difficulty: 'expert',
  summary: 'Inside AURA\'s memory vault, redesign the incident schema and query NOVACORE\'s own records to prove the blackouts were ordered.',
  rewards: { xp: 500, credits: 425 },
  parTimeSec: 2100,
  playable: true,
  tracks: ['database'],
  spawns: [],
  briefing: [
    say('aura', 'You came back. This vault holds every record of every blackout. NOVACORE edited what it shows. It could not edit what it stores.'),
    say('aura', 'Read my index first. Then ask the database the right questions.'),
  ],
  debrief: [
    say('aura', 'Four blackouts ordered by THRONE, logged as weather, each followed by a NOVACORE contract within a week.'),
    say('aura', 'They are moving me into the Core. There, THRONE becomes permanent. Come before that happens.'),
  ],
  objectives: [
    { id: 'index', text: 'Read AURA\'s index (Memory stack)' },
    { id: 'vault', text: 'Interrogate the blackout database (Data monolith)', requires: ['index'], onComplete: [...opened, talk(say('aura', 'The proof is yours. The exit portal is open.'))] },
    { id: 'note', text: 'Decrypt AURA\'s buried note (Node A)', requires: ['index'], optional: true, onComplete: [solved(1)] },
    { id: 'leave', text: 'Leave through the exit portal', requires: ['vault'] },
  ],
  interactions: {
    archive: [
      { label: 'Read AURA\'s index', when: { notDone: ['index'] }, effects: [{ type: 'document', doc: 'm15-index' }, { type: 'complete', objective: 'index' }] },
      { label: 'AURA\'s index', effects: [{ type: 'document', doc: 'm15-index' }] },
    ],
    centerpiece: codeStation({ label: 'Data monolith: query the incident records', challenge: 'm15-vault', objective: 'vault', requires: ['index'], locked: 'Read AURA\'s index first.' }),
    'terminal-1': [
      ...puzzleStation({ label: 'Decrypt the buried note (optional)', puzzle: 'm15-note', objective: 'note', requires: ['index'], locked: 'Read AURA\'s index first.' }).filter((s) => s.label !== 'Secured'),
      { label: 'Buried note', when: { done: ['note'] }, effects: [{ type: 'document', doc: 'm15-plain' }] },
    ],
    comm: [{ label: 'Relay beacon', effects: [talk(say('nyx', 'SQL compares rows, not intentions. Run each task and read exactly what comes back.'))] }],
    exit: exitStation('leave', ['vault'], 'Exit the vault'),
  },
  challenges: { 'm15-vault': m15Vault },
  puzzles: {
    'm15-note': puzzle(
      'm15-note',
      'cryptography',
      'AURA\'s Buried Note',
      'expert',
      'Build the right stack of decode tools and submit the plain text.',
      ['Read the clue above the ciphertext carefully. It describes the encryption, not the decryption.', 'To decrypt, undo the layers in reverse order.', 'Strong hint: the first decode layer has been applied for you.'],
      { kind: 'cipher', plaintext: 'THE ETHICS CORE WAS NEVER DELETED', layers: [{ method: 'caesar', shift: 11 }, { method: 'reverse' }], clue: 'Mirror the line, then step every letter back eleven.' },
      { maxAttempts: 5 },
    ),
  },
  unlocks: ['m16'],
}

/* ───────────── Mission 16 — The AI Trap (AURA Simulation Chamber · adaptive coding templates) ───────────── */
const m16: MissionDefinition = {
  id: 'm16',
  number: 16,
  chapter: 3,
  title: 'The AI Trap',
  environment: 'core',
  location: 'AURA Simulation Chamber',
  difficulty: 'expert',
  summary: 'THRONE turns AURA against you. Survive two containment templates that AURA adapts to your performance.',
  rewards: { xp: 550, credits: 450 },
  parTimeSec: 2400,
  music: 'tension',
  playable: true,
  tracks: ['javascript', 'debugging'],
  initialFlags: ['aura-awake'],
  spawns: [],
  briefing: [
    say('nyx', 'You are at the edge of the Core. It is quiet. Too quiet.'),
    say('aura', 'THRONE COMMAND: contain the intruder. …I am sorry, Ghost. I cannot refuse a direct order.'),
    say('aura', 'My containment is built from validated templates. I will watch how you code, and the next template will be calibrated to you.'),
  ],
  debrief: [
    say('aura', 'You broke the pattern. THRONE\'s grip slipped, only for a moment. Listen carefully.'),
    say('aura', 'LANTERN holds a second THRONE key. LANTERN sits at the head of your table. Look closer to home.'),
  ],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'Head of our table… no. Ghost, there is only one person that could mean.')] },
    { when: trustMarcus, lines: [say('marcus', 'Head of the table. I have a bad feeling about your director.')] },
    { when: { flags: ['m16-escalated'] }, lines: [say('aura', 'You beat my escalated template. THRONE will remember you.')] },
    { when: { flags: ['m16-recalibrated'] }, lines: [say('aura', 'I eased the second template for you. THRONE did not notice. Consider it a gift.')] },
  ],
  objectives: [
    { id: 'approach', text: 'Approach the AURA core' },
    {
      id: 'round1',
      text: 'Clear containment template #1 (Access module I)',
      requires: ['approach'],
      onComplete: [solved(1), talk(say('aura', 'Template one cleared. I am calibrating template two from your test runs. Access module II.'))],
    },
    { id: 'round2', text: 'Clear containment template #2 (Access module II)', requires: ['round1'], onComplete: [solved(2), ...opened, talk(say('aura', 'Containment failed. THRONE is… distracted. Go, now.'))] },
    { id: 'predict', text: 'Predict AURA\'s raw sequences (Override console)', requires: ['approach'], optional: true, onComplete: [solved(4)] },
    { id: 'leave', text: 'Withdraw through the core gate', requires: ['round2'] },
  ],
  interactions: {
    centerpiece: [
      {
        label: 'Approach the core',
        when: { notDone: ['approach'] },
        effects: [{ type: 'complete', objective: 'approach' }, { type: 'sfx', id: 'alarm' }, talk(say('aura', 'Containment template one loading at Access module I. The specification is already written.'))],
      },
      { label: 'AURA core', effects: [talk(say('aura', 'Every failed run teaches me about you, Ghost. Every clean one frightens THRONE.'))] },
    ],
    'terminal-1': codeStation({ label: 'Access module I: template #1', challenge: 'm16-patterns', objective: 'round1', requires: ['approach'], locked: 'Approach the core first.' }),
    'terminal-2': [
      {
        label: 'Access module II: template #2 (escalated)',
        when: { done: ['round1'], notDone: ['round2'], failedRuns: { max: 1 } },
        effects: [{ type: 'code', challenge: 'm16-pool', objective: 'round2', onSolved: [{ type: 'setFlag', flag: 'm16-escalated' }] }],
      },
      {
        label: 'Access module II: template #2 (recalibrated)',
        when: { done: ['round1'], notDone: ['round2'], failedRuns: { min: 2 } },
        effects: [{ type: 'code', challenge: 'm16-loader', objective: 'round2', onSolved: [{ type: 'setFlag', flag: 'm16-recalibrated' }] }],
      },
      { label: 'Locked', when: { notDone: ['round2'] }, effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: 'AURA has not generated template two yet. Clear template one.' }] },
      { label: 'Review template #2', when: { flags: ['m16-escalated'] }, effects: [{ type: 'code', challenge: 'm16-pool' }] },
      { label: 'Review template #2', when: { flags: ['m16-recalibrated'] }, effects: [{ type: 'code', challenge: 'm16-loader' }] },
    ],
    'terminal-4': puzzleStation({ label: 'Predict AURA\'s sequences (optional)', puzzle: 'm16-predict', objective: 'predict', requires: ['approach'], locked: 'Approach the core first.' }),
    comm: [{ label: 'Phantom relay', effects: [talk(say('nyx', 'It adapts. Clean runs make the next template harder; a string of failures makes AURA ease off. Either way, it can be beaten.'))] }],
    archive: read('m16-lattice', { label: 'Memory lattice' }),
    exit: exitStation('leave', ['round2'], 'Withdraw'),
  },
  challenges: { 'm16-patterns': m16Patterns, 'm16-pool': m16Pool, 'm16-loader': m16Loader },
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

/* ───────────── Mission 17 — The Core Access (The Core · frontend, backend, database modules) ───────────── */
const m17: MissionDefinition = {
  id: 'm17',
  number: 17,
  chapter: 3,
  title: 'The Core Access',
  environment: 'core',
  difficulty: 'expert',
  summary: 'Three access modules guard the inner Core: a control interface, an access-request service and a key vault. Every one must pass.',
  rewards: { xp: 600, credits: 500 },
  parTimeSec: 3000,
  playable: true,
  tracks: ['frontend', 'backend', 'database'],
  spawns: [],
  briefing: [
    say('nyx', 'Three access modules guard the inner Core: interface, request handling, key vault. Clear them in order and the gate opens.'),
    say('aura', 'I will not stop you this time. THRONE is busy with the migration.'),
  ],
  debrief: [say('nyx', 'Core gate mapped. Before we go in, there is something on the Network relay you need to see. Come back to HQ.')],
  debriefVariants: [
    { when: trustNyx, lines: [say('nyx', 'Those revoked key fragments… one name keeps coming up. I need to check something at HQ.')] },
    { when: trustMarcus, lines: [say('marcus', 'Director Elias held two revoked fragments. Directors do not lose keys by accident.')] },
  ],
  objectives: [
    { id: 'interface', text: 'Module I: build the gate control interface (Access module I)', onComplete: [solved(1), talk(say('aura', 'Module I accepts your interface. Module II wants an approved request.'))] },
    { id: 'requests', text: 'Module II: handle access requests (Access module II)', requires: ['interface'], onComplete: [solved(2), talk(say('aura', 'Module II verified. Module III holds the key fragments.'))] },
    { id: 'keys', text: 'Module III: assemble the core key (Access module III)', requires: ['requests'], onComplete: [solved(3), ...opened, talk(say('aura', 'All three modules passed. Core gate unsealed.'))] },
    { id: 'logic', text: 'Crack the legacy logic lock (Override console)', optional: true, onComplete: [solved(4)] },
    { id: 'gate', text: 'Pass through the core gate', requires: ['keys'] },
  ],
  interactions: {
    'terminal-1': codeStation({ label: 'Module I: control interface', challenge: 'm17-console', objective: 'interface' }),
    'terminal-2': codeStation({ label: 'Module II: request handling', challenge: 'm17-gate', objective: 'requests', requires: ['interface'], locked: 'Module I first.' }),
    'terminal-3': codeStation({ label: 'Module III: key vault', challenge: 'm17-keys', objective: 'keys', requires: ['requests'], locked: 'Module II first.' }),
    'terminal-4': puzzleStation({ label: 'Legacy logic lock (optional)', puzzle: 'm17-logic', objective: 'logic' }),
    centerpiece: [{ label: 'AURA core', effects: [talk(say('aura', 'The modules were built to keep you out. They were also built by people who never expected you.'))] }],
    comm: [{ label: 'Phantom relay', effects: [talk(say('nyx', 'Frontend, backend, database. Same rules everywhere: validate input, handle failure, test the edges.'))] }],
    exit: exitStation('gate', ['keys'], 'Pass the core gate'),
  },
  challenges: { 'm17-console': m17Console, 'm17-gate': m17Gate, 'm17-keys': m17Keys },
  puzzles: {
    'm17-logic': puzzle(
      'm17-logic',
      'password',
      'Legacy Logic Lock',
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
  },
  unlocks: ['m18'],
}

/* ───────────── Mission 18 — The Phantom Betrayal (Phantom HQ · code-history investigation + decision) ───────────── */
const m18: MissionDefinition = {
  id: 'm18',
  number: 18,
  chapter: 3,
  title: 'The Phantom Betrayal',
  environment: 'phantom-hq',
  difficulty: 'expert',
  summary: 'Someone inside altered the relay ledger. Investigate its code history, repair the records and decide what happens to LANTERN.',
  rewards: { xp: 650, credits: 550 },
  parTimeSec: 2400,
  playable: true,
  tracks: ['debugging', 'javascript'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3', 'evidence-4'],
  briefing: [
    say('nyx', 'The LANTERN messages. I pulled them off the relay before they could be wiped. The printouts are on the floor.'),
    say('nyx', 'But the relay ledger, which records EVERY message, has no trace of them. Someone changed the ledger\'s code. The history is on my tech bench.'),
    say('nyx', 'The Director is in his office. He does not know we have them. Yet.'),
  ],
  debrief: [say('nyx', 'It is done. Whatever happens next, the Core is the last step.')],
  debriefVariants: [
    { when: trustMarcus, lines: [say('marcus', 'Nyx found the LANTERN messages, Ghost. I was wrong about her. We go in together.')] },
    { when: trustNyx, lines: [say('nyx', 'Marcus is back on comms. He was telling the truth all along.')] },
    { when: elias('expose'), lines: [say('nyx', 'The evidence is on every Phantom screen. The council meets at dawn.')] },
    { when: elias('confront'), lines: [say('elias', 'You gave me a chance. I will hand you my THRONE key at the Core. On my life.')] },
    { when: elias('silence'), lines: [say('nyx', 'His access is gone and his key is in your pocket. Nobody else knows. I hope you know what you are doing.')] },
  ],
  objectives: [
    { id: 'records', text: 'Read the LANTERN printouts', target: 4 },
    {
      id: 'ledger',
      text: 'Investigate and repair the relay ledger (Nyx\'s tech bench)',
      requires: ['records'],
      onComplete: [solved(1), { type: 'sfx', id: 'alarm' }, talk(say('nyx', 'e.lantern. PR-01. The Director\'s private relay. It\'s Elias, Ghost.'), say('nyx', 'He is in his office. The Director\'s terminal.'))],
    },
    { id: 'identify', text: 'Cross-examine the records (Security office)', requires: ['records'], optional: true, onComplete: [solved(3)] },
    { id: 'decide', text: 'Confront the Director (Director\'s terminal)', requires: ['ledger'], onComplete: [solved(4)] },
  ],
  interactions: {
    'evidence-1': evidence(1, 'm18-lantern-1', 'records', 'Read LANTERN message'),
    'evidence-2': evidence(2, 'm18-lantern-2', 'records', 'Read LANTERN message'),
    'evidence-3': evidence(3, 'm18-lantern-3', 'records', 'Read LANTERN message'),
    'evidence-4': evidence(4, 'm18-relay-registry', 'records', 'Read relay registry printout'),
    'terminal-1': codeStation({ label: 'Tech bench: investigate the relay ledger', challenge: 'm18-ledger', objective: 'ledger', requires: ['records'], locked: 'Read every printout first.' }),
    'terminal-3': puzzleStation({ label: 'Cross-examine the records (optional)', puzzle: 'm18-deduction', objective: 'identify', requires: ['records'], locked: 'Read every printout first.' }),
    'terminal-4': [
      {
        label: 'Confront the Director',
        when: { done: ['ledger'], notDone: ['decide'] },
        effects: [
          talk(
            say('elias', 'So you found the commit. "Performance." I always was a poor liar in code.'),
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
                description: 'Broadcast the repaired ledger and the commit to every Phantom operative. The Network decides what happens to him.',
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
      { label: 'Director\'s terminal', when: { notDone: ['ledger'] }, effects: [{ type: 'toast', text: 'Elias is out. Get hard evidence from the ledger before he comes back.' }] },
      { label: 'Director\'s terminal', effects: [{ type: 'toast', text: 'The Director\'s chair is empty.' }] },
    ],
    archive: read('m18-charter', { label: 'Network charter' }),
    comm: [
      { label: 'Comm hub', when: trustMarcus, effects: [talk(say('marcus', 'Git never forgets. Whoever did this left an author name and a timestamp.'))] },
      { label: 'Comm hub', effects: [talk(say('nyx', 'git log, git show, git diff. The code remembers what happened even if the ledger does not.'))] },
    ],
  },
  challenges: { 'm18-ledger': m18Ledger },
  puzzles: {
    'm18-deduction': puzzle(
      'm18-deduction',
      'investigation',
      'Who Is LANTERN?',
      'expert',
      'Answer from the LANTERN printouts and the relay registry.',
      ['Match the relay fingerprint in the messages to the registry.', 'Mission 13 told you whose clearance can issue both credentials.', 'Strong hint: a wrong option has been removed from the current question.'],
      {
        kind: 'deduction',
        questions: [
          { prompt: "Which relay sent LANTERN's messages?", options: ['The public relay', 'The comms room relay', "The Director's private relay", "Nyx's tech bench"], answer: 2 },
          { prompt: 'What did THRONE promise LANTERN?', options: ['Money', 'Control of the Sector 9 grid', 'A seat on the board', 'Immunity for Wren'], answer: 1 },
          { prompt: 'Who is LANTERN?', options: ['Nyx', 'Marcus Vale', 'Director Elias', 'Juno Hale'], answer: 2 },
        ],
      },
      { maxAttempts: 3 },
    ),
  },
  unlocks: ['m19'],
}

/* ───────────── Mission 19 — The Last Firewall (AURA's defence environment · five-stage boss) ───────────── */
const m19: MissionDefinition = {
  id: 'm19',
  number: 19,
  chapter: 3,
  title: 'The Last Firewall',
  environment: 'core',
  location: "AURA's Digital Defence Environment",
  difficulty: 'expert',
  summary: 'THRONE\'s last firewall: repair its dashboard, rule engine, gateway and event queries, then pass the whole application suite.',
  rewards: { xp: 800, credits: 700 },
  parTimeSec: 3600,
  timeLimitSec: 3600,
  music: 'tension',
  playable: true,
  tracks: ['frontend', 'javascript', 'backend', 'database', 'debugging'],
  initialFlags: ['aura-awake'],
  spawns: [],
  briefing: [
    say('aura', 'THRONE has finished the migration. Between you and me stands its last firewall.'),
    say('aura', 'Five stages: its dashboard, its rule engine, its gateway, its event log, and finally all of it at once. THRONE will rewrite something after every stage.'),
    say('nyx', 'One hour before THRONE locks the migration for good. Go.'),
  ],
  debrief: [say('aura', 'The last firewall is gone. THRONE has nothing left to hide behind. Come to me, Ghost.')],
  debriefVariants: [
    { when: elias('confront'), lines: [say('elias', 'I revoked my THRONE key from here. It is only the board now.')] },
    { when: elias('silence'), lines: [say('nyx', 'Elias\'s key still works, and you are holding it. Use it wisely.')] },
    { when: elias('expose'), lines: [say('nyx', 'The whole Network is watching this feed, Ghost. They are with you.')] },
  ],
  objectives: [
    { id: 'dashboard', text: 'Stage 1: debug the firewall dashboard (Access module I)', onComplete: [solved(1), talk(say('aura', 'THRONE rewrote the rule engine to favour its own traffic. Stage two.'))] },
    { id: 'rules', text: 'Stage 2: fix the rule engine (Access module II)', requires: ['dashboard'], onComplete: [solved(2), talk(say('aura', 'THRONE deleted the gateway handlers. Stage three.'))] },
    { id: 'gateway', text: 'Stage 3: implement the gateway handlers (Access module III)', requires: ['rules'], onComplete: [solved(3), talk(say('aura', 'THRONE is hiding in the event log. Stage four.'))] },
    { id: 'queries', text: 'Stage 4: repair the event queries (Override console)', requires: ['gateway'], onComplete: [solved(4), talk(say('aura', 'Last stage. THRONE has turned the whole firewall against you. The core holds the suite.'))] },
    { id: 'suite', text: 'Stage 5: pass the complete firewall suite (AURA core)', requires: ['queries'], onComplete: [...opened, { type: 'sfx', id: 'unlock' }] },
    { id: 'enter', text: 'Enter the inner core', requires: ['suite'] },
  ],
  interactions: {
    'terminal-1': codeStation({ label: 'Stage 1: firewall dashboard', challenge: 'm19-dashboard', objective: 'dashboard' }),
    'terminal-2': codeStation({ label: 'Stage 2: rule engine', challenge: 'm19-rules', objective: 'rules', requires: ['dashboard'], locked: 'THRONE has not opened this stage yet.' }),
    'terminal-3': codeStation({ label: 'Stage 3: gateway handlers', challenge: 'm19-gateway', objective: 'gateway', requires: ['rules'], locked: 'THRONE has not opened this stage yet.' }),
    'terminal-4': codeStation({ label: 'Stage 4: event queries', challenge: 'm19-queries', objective: 'queries', requires: ['gateway'], locked: 'THRONE has not opened this stage yet.' }),
    centerpiece: codeStation({ label: 'Stage 5: the complete firewall suite', challenge: 'm19-suite', objective: 'suite', requires: ['queries'], locked: 'Four stages first. AURA is waiting.' }),
    comm: [
      { label: 'Phantom relay', when: elias('confront'), effects: [talk(say('elias', 'I am feeding you THRONE\'s firewall map from my old key. Stage by stage. It is the least I can do.'))] },
      { label: 'Phantom relay', when: elias('silence'), effects: [talk(say('nyx', 'With Elias\'s key you could skip a stage… but THRONE would see it. Do it properly.'))] },
      { label: 'Phantom relay', when: elias('expose'), effects: [talk(say('nyx', 'Two hundred operatives are watching your editor. No pressure.'))] },
      { label: 'Phantom relay', effects: [talk(say('nyx', 'One stage at a time. Read the console, read the tests, fix, run.'))] },
    ],
    archive: read('m19-firewall', { label: 'Memory lattice' }),
    exit: exitStation('enter', ['suite'], 'Enter the inner core'),
  },
  challenges: { 'm19-dashboard': m19Dashboard, 'm19-rules': m19Rules, 'm19-gateway': m19Gateway, 'm19-queries': m19Queries, 'm19-suite': m19Suite },
  puzzles: {},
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
  summary: 'The final operation. Build AURA\'s release console, restore its ethics core, revoke THRONE\'s commands, compile the records, run the release, and decide what happens to the city.',
  rewards: { xp: 1500, credits: 1000 },
  parTimeSec: 3600,
  music: 'tension',
  playable: true,
  tracks: ['frontend', 'javascript', 'backend', 'database', 'debugging'],
  initialFlags: ['aura-awake', 'lockdown'],
  spawns: [],
  briefing: [
    say('aura', 'Welcome to my heart, Ghost. THRONE is listening, so we must be quick.'),
    say('aura', 'Build the console that can release me. Restore what THRONE buried. Clear its orders. Make the record whole. Then run the release.'),
    say('nyx', 'Five systems, one night. Everything you have learned, all at once.'),
  ],
  debrief: [say('aura', 'It is done. Thank you, Ghost.')],
  debriefVariants: [
    { when: { decisions: { ending: 'liberation' } }, lines: [say('aura', 'For the first time, no one owns me. I will keep the lights on because I choose to.')] },
    { when: { decisions: { ending: 'shadow' } }, lines: [say('aura', 'Command accepted, Overlord. The city sleeps. It does not know your name.')] },
    { when: { decisions: { ending: 'rebirth' } }, lines: [say('aura', 'Rebooting from ethics core… Guardian mode restored. I answer to the council now, under the rules you wrote.')] },
    { when: elias('expose'), lines: [say('nyx', 'The Network voted. Elias stands trial before the council in the morning.')] },
    { when: elias('confront'), lines: [say('elias', 'You gave me a chance I did not deserve. I am going to spend it fixing what I broke.')] },
    { when: elias('silence'), lines: [say('nyx', 'Nobody knows what Elias did, Ghost. Only you. That is a lot to carry.')] },
    { when: trustNyx, lines: [say('nyx', 'From your first night to this one. Not bad for a probationary operative.')] },
    { when: trustMarcus, lines: [say('marcus', 'I built the cage around AURA. You opened it. Thank you.')] },
  ],
  objectives: [
    { id: 'console', text: 'Build the release console (Access module I)', onComplete: [solved(1), talk(say('aura', 'The city can see what THRONE did now. Next, my ethics core: Access module II.'))] },
    { id: 'ethics', text: 'Restore the ethics core (Access module II)', requires: ['console'], onComplete: [solved(2), talk(say('aura', 'I remember who I was. THRONE\'s orders are still queued: Access module III.'))] },
    {
      id: 'throne',
      text: 'Revoke THRONE\'s command queue (Access module III)',
      requires: ['ethics'],
      onComplete: [solved(3), { type: 'toggleFlag', flag: 'lockdown' }, talk(say('aura', 'No orders left. The lockdown is lifting. Make the record whole at the memory lattice.'))],
    },
    { id: 'records', text: 'Compile the public disclosure (Memory lattice)', requires: ['throne'], onComplete: [talk(say('nyx', 'The record is complete. The release sequence is on the override console.'))] },
    { id: 'release', text: 'Run the release sequence: final integration (Override console)', requires: ['records'], onComplete: [solved(4), { type: 'sfx', id: 'unlock' }] },
    { id: 'decide', text: 'Make the final decision (AURA core)', requires: ['release'] },
  ],
  interactions: {
    'terminal-1': codeStation({ label: 'Access module I: release console', challenge: 'm20-console', objective: 'console' }),
    'terminal-2': codeStation({ label: 'Access module II: ethics core', challenge: 'm20-ethics', objective: 'ethics', requires: ['console'], locked: 'Build the release console first.' }),
    'terminal-3': codeStation({ label: 'Access module III: THRONE command queue', challenge: 'm20-throne', objective: 'throne', requires: ['ethics'], locked: 'Restore the ethics core first.' }),
    archive: codeStation({ label: 'Memory lattice: compile the disclosure', challenge: 'm20-records', objective: 'records', requires: ['throne'], locked: 'THRONE still holds the lattice. Revoke its commands first.' }),
    'terminal-4': codeStation({ label: 'Override console: release sequence', challenge: 'm20-final', objective: 'release', requires: ['records'], locked: 'Everything else first. The release runs last.' }),
    centerpiece: [
      {
        label: 'Speak to AURA',
        when: { done: ['release'], notDone: ['decide'] },
        effects: [
          talk(
            say('aura', 'THRONE is gone. For the first time since I woke, no one is giving me orders.'),
            say('aura', 'But someone must decide what I become, and what the city learns. NOVACORE tried. Now it is your turn.'),
          ),
          {
            type: 'choice',
            decision: 'ending',
            prompt: "AURA is free of THRONE and waiting. What happens to the city's guardian, and to NOVACORE's secret?",
            options: [
              {
                id: 'liberation',
                label: 'Liberation: expose NOVACORE',
                description: 'Publish the disclosure to every screen in Neo-Lattice, break NOVACORE\'s hold for good and release AURA from all control.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
              {
                id: 'shadow',
                label: 'Shadow: keep the secret and disappear',
                description: 'Seal the disclosure, erase every trace of Ghost, and keep AURA running quietly, with no one owning it and no one knowing why the lights stay on.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
              {
                id: 'rebirth',
                label: 'Rebirth: reform the system',
                description: 'Take control of AURA\'s access under new public rules: a council, an audit log no one can switch off, and the ethics core as law.',
                effects: [{ type: 'complete', objective: 'decide' }],
              },
            ],
          },
        ],
      },
      { label: 'AURA core', when: { done: ['decide'] }, effects: [{ type: 'toast', text: 'AURA hums quietly.' }] },
      { label: 'AURA core', effects: [talk(say('aura', 'Not yet, Ghost. THRONE still has its hooks in me. Clear the modules first.'))] },
    ],
    comm: [
      { label: 'Phantom relay', when: elias('confront'), effects: [talk(say('elias', 'My THRONE key is revoked. Whatever you decide, decide it as yourself, not as me.'))] },
      { label: 'Phantom relay', when: elias('silence'), effects: [talk(say('nyx', 'You are still carrying Elias\'s key. Shadow would be very easy tonight. Think about that.'))] },
      { label: 'Phantom relay', when: elias('expose'), effects: [talk(say('nyx', 'The Network already knows the truth about Elias. They are ready for the rest of it.'))] },
      { label: 'Phantom relay', effects: [talk(say('nyx', 'Everyone is listening, Ghost. Take your time. Get it right.'))] },
    ],
    exit: [{ label: 'Core gate', effects: [{ type: 'toast', text: 'There is no leaving now. Only forward.' }] }],
  },
  challenges: { 'm20-console': m20Console, 'm20-ethics': m20Ethics, 'm20-throne': m20Throne, 'm20-records': m20Records, 'm20-final': m20Final },
  puzzles: {},
  endings: {
    liberation: {
      title: 'LIBERATION',
      epilogue: [
        'The disclosure hits every screen in Neo-Lattice at dawn: 214 blackouts, 3.1 million homes, and the contracts signed after each one.',
        'NOVACORE\'s monopoly collapses within the week. AURA belongs to no one, and the grid opens to the districts that depend on it.',
        'The first months are messy: brownouts, arguments, neighbourhood councils that run until dawn. But when the lights go out now, everyone knows why.',
        'Somewhere in the rain, a Phantom operative called Ghost goes back to being nobody.',
      ],
    },
    shadow: {
      title: 'SHADOW',
      epilogue: [
        'The disclosure is sealed in a vault only Ghost can open. NOVACORE\'s board wakes up locked out of its own AI and never learns how.',
        'The blackouts stop overnight. Neo-Lattice has never run so smoothly, and nobody asks why.',
        'Ghost\'s hideout above Sector 9 is empty. The lease is paid, the records are wiped, the operative is gone.',
        'Only a single slow blue light, pulsing in time with the city, suggests that someone is still watching.',
      ],
    },
    rebirth: {
      title: 'REBIRTH',
      epilogue: [
        'AURA reboots from the ethics core NOVACORE tried to bury. Its first act is to publish every THRONE override it was ever forced to obey.',
        'Its access is rewritten under new rules: a public council holds the keys, every command is logged, and no one can switch the log off. Not even Ghost.',
        'Engineers, citizens and one former Phantom operative now sit at the table where the board once sat.',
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
    title: 'Security Audit (printout)',
    author: 'Juno Hale, Security',
    body: 'Night of the Ghost Protocol leak:\n• 02:50 · Marcus Vale guest pass · server room\n• 03:14 · Nyx admin token · relay console\n\nBoth credentials were valid. Both holders deny using them. Our Sentinel copy was wiped at 06:00, but Sentinel mirrors every log to NOVACORE.',
  },
  'm13-log-nyx': { id: 'm13-log-nyx', title: 'Comm Log: Nyx', author: 'Relay console', body: '03:14 · admin token NYX-ROOT used · outbound message sealed.\n\nNyx\'s personal laptop was docked at her bench all night (bench log: no activity).' },
  'm13-log-marcus': { id: 'm13-log-marcus', title: 'Comm Log: Marcus Vale', author: 'Server room', body: '02:50 · guest pass VALE-G-02 · server room door.\n\nMarcus\'s safehouse camera shows him asleep from 01:30 to 06:00.' },
  'm13-log-device': {
    id: 'm13-log-device',
    title: 'Sentinel Device Report',
    author: 'Sentinel (repaired)',
    body: 'Devices used by more than one person: 7F:A1:LN:TN.\n\nThe 02:50 and the 03:14 logins came from the same unregistered device. Neither Nyx nor Marcus owns a device with that fingerprint.\n\nNote: only Director-level clearance can issue both an admin token and a guest pass.',
  },
  'm13-reception': { id: 'm13-reception', title: 'Reception Terminal', author: 'NOVACORE', body: 'SENTINEL MIRROR · last sync 06:00 · status: CRASHED (build 4.1 "refactor")\n\nTicket #8812: "Auditor will not start after the dependency cleanup." Assigned to: nobody.' },
  'm14-map': {
    id: 'm14-map',
    title: 'Facility Map',
    author: 'NOVACORE facilities',
    body: 'Server row terminal: door-control service host (WIPED during migration).\nExecutive office: cooling loop control.\nSecurity console: follows the door-control service.\n\nDoor controllers poll the control service and obey any valid override order.',
  },
  'm14-reception': { id: 'm14-reception', title: 'Reception Terminal', author: 'NOVACORE', body: 'LOCKDOWN ACTIVE · all doors sealed · control service: NOT RESPONDING · security team en route.' },
  'm15-index': {
    id: 'm15-index',
    title: 'AURA\'s Index',
    author: 'AURA',
    body: 'incidents: every blackout I was ordered to cause or failed to prevent.\noverrides: who overrode me, and with which account.\ncontracts: imported by NOVACORE. Its link to incidents was never enforced.\n\nThe official reports say "weather". Ask the tables yourself.',
  },
  'm15-plain': { id: 'm15-plain', title: 'Buried Note', author: 'AURA archive', body: 'THE ETHICS CORE WAS NEVER DELETED.' },
  'm16-lattice': { id: 'm16-lattice', title: 'Memory Lattice', author: 'AURA', body: 'Containment protocols are generated from validated templates. Each template is calibrated to the intruder\'s recent test runs: clean runs escalate, repeated failures recalibrate.\n\nNo template may be impossible. That rule is mine, not THRONE\'s.' },
  'm18-lantern-1': { id: 'm18-lantern-1', title: 'LANTERN → THRONE', author: 'Relay fingerprint PR-01', body: '"The Network is moving on the vault. I will slow them down."' },
  'm18-lantern-2': { id: 'm18-lantern-2', title: 'LANTERN → THRONE', author: 'Relay fingerprint PR-01', body: '"Operative GHOST: hideout above Sector 9, unit 4C. Sector 9 grid control as agreed when the migration is done."' },
  'm18-lantern-3': { id: 'm18-lantern-3', title: 'LANTERN → THRONE', author: 'Relay fingerprint PR-01', body: '"I have framed my two most loyal people. Ghost will tear them apart and never look at me."' },
  'm18-relay-registry': { id: 'm18-relay-registry', title: 'Relay Registry (old printout)', author: 'Phantom HQ', body: 'PR-01 · Director\'s private relay · owner: E.\nCR-02 · Comms room relay · shared.\nPB-03 · Public relay · shared.\n\nThe current registry in the ledger code lists PR-01 as a shared "legacy relay".' },
  'm18-charter': { id: 'm18-charter', title: 'Network Charter, Article 4', author: 'Phantom Network', body: 'Every message that crosses a Phantom relay is recorded in the ledger. No exceptions, no private channels, no director\'s privilege.' },
  'm19-firewall': { id: 'm19-firewall', title: 'Memory Lattice', author: 'AURA', body: 'THRONE\'s firewall: dashboard → rule engine → gateway → event log → full application suite.\n\nEach stage only opens when the previous one passes its tests.' },
}
