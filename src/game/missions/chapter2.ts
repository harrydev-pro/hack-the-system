import { m06Intel, m07Records, m08Feed, m09Reports, m10Accounts, m10Board, m11Deploy, m11Status, m12Protocol } from '../code/challenges/chapter2'
import type { GameDocument } from './documents'
import { action, codeStation, evidence, exitStation, opened, puzzle, puzzleStation, read, say, solved, talk } from './builders'
import type { MissionDefinition } from './types'

/*
 * Chapter 2 — Ghost in the Network (Missions 6–12). Intermediate → advanced CODING missions.
 * Story: an unknown caller (Marcus Vale) feeds the Network intel, NOVACORE's records are rigged,
 * a Phantom relay key (Tobias Wren's) shows up inside NOVACORE, AURA warns of a helper called
 * LANTERN, and the Ghost Protocol file proves the Network itself is compromised.
 * All content is fictional.
 */

/* ───────────── Mission 6 — The Missing Function (Phantom HQ · JavaScript) ───────────── */
const m06: MissionDefinition = {
  id: 'm06',
  number: 6,
  chapter: 2,
  title: 'The Missing Function',
  environment: 'phantom-hq',
  location: 'Phantom Headquarters',
  difficulty: 'intermediate',
  summary: 'A sabotaged intel module is blocking every field report. Debug its functions, write the missing one, and get the digest to the Director.',
  rewards: { xp: 275, credits: 175 },
  parTimeSec: 1200,
  playable: true,
  tracks: ['javascript'],
  spawns: ['evidence-1', 'evidence-2'],
  briefing: [
    say('system', 'PHANTOM HEADQUARTERS · 03:04 LOCAL'),
    say('nyx', 'Something has been knocking on our relay every night at 03:00. Same caller, always buried in noise.'),
    say('nyx', 'And tonight the intel module that sorts incoming reports crashed. Part of its code is simply gone.'),
    say('elias', 'Nobody outside this building should know that relay exists. Fix the module, Ghost. I want to read what this caller is sending us.'),
  ],
  debrief: [
    say('marcus', '…finally, someone reads my reports. My name is Marcus Vale. I built half of AURA’s grid logic before NOVACORE threw me out.'),
    say('marcus', 'THRONE is real, and they are rewriting their own staff records to hide who can reach AURA. I can get you into their Archives.'),
    say('elias', 'Trust is earned, Mr Vale. Ghost, we will see what he brings us.'),
  ],
  objectives: [
    { id: 'briefed', text: 'Take Nyx’s call at the comm hub' },
    { id: 'clues', text: 'Read the crash log and the bug report', target: 2, requires: ['briefed'] },
    {
      id: 'module',
      text: 'Repair the intel module (Nyx’s tech bench)',
      requires: ['clues'],
      onComplete: [solved(1), talk(say('nyx', 'Module is back. Every report is processing. Send the digest to the Director’s terminal.'))],
    },
    { id: 'deliver', text: 'Deliver the digest (Director’s terminal)', requires: ['module'], onComplete: [solved(4)] },
    { id: 'frequency', text: 'Optional: predict the caller’s next frequency (Signal array)', requires: ['briefed'], optional: true },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Answer Nyx',
        objective: 'briefed',
        effects: [
          { type: 'sfx', id: 'comm' },
          talk(
            say('nyx', 'The crash log is on the floor by my bench, and someone left a bug report on the briefing table.'),
            say('nyx', 'Read both, then sit at my bench. The module is plain JavaScript: arrays, strings and objects. Somebody made it lie.'),
          ),
        ],
      }),
      { label: 'Comm hub', effects: [talk(say('nyx', 'The tests are the relay’s own checks. When they are all green, the module is honest again.'))] },
    ],
    'evidence-1': evidence(1, 'm06-crash-log', 'clues', 'Read the crash log'),
    'evidence-2': evidence(2, 'm06-bug-report', 'clues', 'Read the bug report'),
    'terminal-1': codeStation({
      label: 'Sit at the tech bench — repair the intel module',
      challenge: 'm06-intel',
      objective: 'module',
      requires: ['clues'],
      locked: 'Read the crash log and the bug report first.',
    }),
    'terminal-4': action({
      label: 'Send the digest to the Director',
      objective: 'deliver',
      requires: ['module'],
      effects: [{ type: 'sfx', id: 'comm' }, { type: 'document', doc: 'm06-digest' }, talk(say('elias', 'Three active threats in Sector 9, and a caller who knows our relay. Open the channel to him.'))],
      locked: 'The digest is empty until the intel module runs.',
    }),
    'terminal-2': puzzleStation({ label: 'Predict the caller’s frequency (optional)', puzzle: 'm06-frequency', objective: 'frequency', requires: ['briefed'] }),
    archive: read('m06-relay-history', { label: 'Relay history' }),
  },
  challenges: { 'm06-intel': m06Intel },
  puzzles: {
    'm06-frequency': puzzle(
      'm06-frequency',
      'pattern',
      'Frequency Match',
      'intermediate',
      'The caller hops frequency on a schedule. Predict the next hop and tone.',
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

/* ───────────── Mission 7 — The Database Leak (NOVACORE Archives · SQL) ───────────── */
const m07: MissionDefinition = {
  id: 'm07',
  number: 7,
  chapter: 2,
  title: 'The Database Leak',
  environment: 'corporate',
  location: 'NOVACORE Archives',
  difficulty: 'intermediate',
  summary: 'Inside NOVACORE’s Archives: query, insert, update and join a corrupted staff database to plant your cover and expose the dead badges THRONE is using.',
  rewards: { xp: 300, credits: 200 },
  parTimeSec: 1500,
  playable: true,
  tracks: ['database'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3'],
  briefing: [
    say('system', 'NOVACORE SPIRE · ARCHIVES LEVEL −1 · 23:40'),
    say('marcus', 'You are in. The staff database lives on the records server. THRONE edits it so nobody can tell who really reaches AURA.'),
    say('nyx', 'Read what the archivists left lying around first. Then fix the data and plant your cover identity, so your badge works on the way out.'),
  ],
  debrief: [
    say('nyx', 'Cover badge accepted. And look at task five: Victor Lane was fired in February, but his badge opened the AURA Core Room at three in the morning.'),
    say('marcus', 'Dead badges, rigged clearances. THRONE hides behind people who are not there.'),
    say('elias', 'Good work, Ghost. Come home. Marcus, we owe you a proper conversation.'),
  ],
  objectives: [
    { id: 'contact', text: 'Check in on the Phantom relay' },
    { id: 'evidence', text: 'Read the archivists’ notes', target: 3, requires: ['contact'] },
    {
      id: 'records',
      text: 'Repair the staff database (Server row terminal)',
      requires: ['evidence'],
      onComplete: [solved(2), ...opened, talk(say('marcus', 'Records are fixed and your badge is live. Service exit, before the night shift checks the logs.'))],
    },
    { id: 'leave', text: 'Leave through the service exit', requires: ['records'] },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Check in with Marcus',
        objective: 'contact',
        effects: [{ type: 'sfx', id: 'comm' }, talk(say('marcus', 'Three notes on the archive floor. Read them: they tell you exactly what THRONE broke.'))],
      }),
      { label: 'Phantom relay', effects: [talk(say('marcus', 'Every task file is separate. The records server compares your results with the real answer.'))] },
    ],
    'evidence-1': evidence(1, 'm07-schema-notes', 'evidence', 'Read the schema notes'),
    'evidence-2': evidence(2, 'm07-complaint', 'evidence', 'Read the complaint'),
    'evidence-3': evidence(3, 'm07-cover', 'evidence', 'Read your cover file'),
    'terminal-2': codeStation({
      label: 'Sit at the records terminal — repair the database',
      challenge: 'm07-records',
      objective: 'records',
      requires: ['evidence'],
      locked: 'Read the three notes on the archive floor first.',
    }),
    archive: read('m07-retention', { label: 'Records server' }),
    centerpiece: read('m07-novacore', { label: 'NOVACORE lobby hologram' }),
    exit: exitStation('leave', ['records'], 'Leave through the service exit'),
  },
  challenges: { 'm07-records': m07Records },
  puzzles: {},
  unlocks: ['m08'],
}

/* ───────────── Mission 8 — The API Connection (Phantom HQ · fetch + async) ───────────── */
const m08: MissionDefinition = {
  id: 'm08',
  number: 8,
  chapter: 2,
  title: 'The API Connection',
  environment: 'phantom-hq',
  location: 'Phantom Headquarters',
  difficulty: 'intermediate',
  summary: 'The Network’s intelligence app cannot reach its internal service. Rebuild the client with fetch and async/await, and make it survive failures.',
  rewards: { xp: 325, credits: 225 },
  parTimeSec: 1500,
  playable: true,
  tracks: ['frontend', 'javascript'],
  spawns: [],
  briefing: [
    say('nyx', 'Our intelligence app has been blank since the service moved to a new address. Nobody updated the client.'),
    say('nyx', 'And it was never built to cope with failure. One slow reply and the whole screen freezes.'),
    say('elias', 'Field teams go blind without that feed. The API notes are in the records cabinet.'),
  ],
  debrief: [
    say('aura', 'You built a door that does not break when I knock. Thank you.'),
    say('aura', 'I was built to protect this city. THRONE makes me harm it. And THRONE has a helper inside your Network. It signs its messages LANTERN.'),
    say('nyx', '…a leak inside the Network. Ghost, do not repeat that to anyone yet.'),
  ],
  objectives: [
    { id: 'briefed', text: 'Get the details from Nyx (Comm hub)' },
    { id: 'spec', text: 'Read the API notes (Records cabinet)', requires: ['briefed'] },
    {
      id: 'feed',
      text: 'Reconnect the intel feed (Signal array)',
      requires: ['spec'],
      onComplete: [solved(2), talk(say('nyx', 'Feed’s live… wait, one of those records is not ours. Check the briefing table.'))],
    },
    { id: 'message', text: 'Read the record that is not ours (Briefing table)', requires: ['feed'] },
    { id: 'handshake', text: 'Optional: answer AURA’s memory handshake (Security office)', requires: ['feed'], optional: true },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Talk to Nyx',
        objective: 'briefed',
        effects: [{ type: 'sfx', id: 'comm' }, talk(say('nyx', 'The service is fine. The client asks the wrong address and never waits for the answer. API notes are in the cabinet.'))],
      }),
      { label: 'Comm hub', effects: [talk(say('nyx', 'Some tests fake a slow reply, a 503 and a dead uplink. That is the point: real services fail.'))] },
    ],
    archive: [
      { label: 'Read the API notes', when: { notDone: ['spec'] }, effects: [{ type: 'document', doc: 'm08-api-notes' }, { type: 'complete', objective: 'spec' }] },
      { label: 'API notes', effects: [{ type: 'document', doc: 'm08-api-notes' }] },
    ],
    'terminal-2': codeStation({
      label: 'Sit at the signal array — reconnect the feed',
      challenge: 'm08-feed',
      objective: 'feed',
      requires: ['spec'],
      locked: 'Read the API notes in the records cabinet first.',
    }),
    centerpiece: [
      ...action({ label: 'Read the unknown record', objective: 'message', requires: ['feed'], effects: [{ type: 'sfx', id: 'comm' }, { type: 'document', doc: 'm08-aura-record' }] }),
      { label: 'Briefing table', effects: [{ type: 'document', doc: 'm08-aura-record' }] },
    ],
    'terminal-3': puzzleStation({ label: 'Answer AURA’s handshake (optional)', puzzle: 'm08-handshake', objective: 'handshake', requires: ['feed'], locked: 'Nothing to answer yet.' }),
  },
  challenges: { 'm08-feed': m08Feed },
  puzzles: {
    'm08-handshake': puzzle(
      'm08-handshake',
      'memory',
      'AURA Memory Handshake',
      'intermediate',
      'AURA speaks in symbol sequences. Watch them flash, then tap them back in the same order. Each round adds one symbol.',
      ['Say the symbols to yourself as they flash.', 'Group the sequence into chunks of three.', 'Strong hint: the sequence will replay once more.'],
      { kind: 'recall', rounds: 3, startLength: 3, symbols: 4, seed: 808 },
      { maxAttempts: 3 },
    ),
  },
  unlocks: ['m09'],
}

/* ───────────── Mission 9 — The Broken Backend (NOVACORE Development Room · backend) ───────────── */
const m09: MissionDefinition = {
  id: 'm09',
  number: 9,
  chapter: 2,
  title: 'The Broken Backend',
  environment: 'corporate',
  location: 'NOVACORE Development Room',
  difficulty: 'advanced',
  summary: 'Repair the incident service a former NOVACORE developer left behind: routing, validation, JSON responses and the right status codes.',
  rewards: { xp: 350, credits: 250 },
  parTimeSec: 1800,
  playable: true,
  tracks: ['backend', 'debugging'],
  spawns: ['evidence-1', 'evidence-2', 'evidence-3'],
  briefing: [
    say('system', 'NOVACORE SPIRE · DEVELOPMENT ROOM · 01:15'),
    say('marcus', 'Every time AURA refuses an order, it files an incident report. I built the service that stores them.'),
    say('marcus', 'After they fired me, someone broke it. Wrong codes, crashes, reports lost. If you fix it, we can read every refusal AURA ever made.'),
  ],
  debrief: [
    say('nyx', 'The relay trace is clear. Those bursts were signed with WREN-FIELD-7: Tobias Wren’s field key. He has been feeding NOVACORE from inside our own relay.'),
    say('elias', 'Tobias Wren. Twelve years in the field. He has been sent somewhere he cannot do more harm.'),
    say('nyx', 'Wren only had field clearance, Ghost. He could not have known half of what leaked. Somebody higher gave it to him. Somebody called LANTERN.'),
  ],
  objectives: [
    { id: 'contact', text: 'Check in with Marcus (Phantom relay)' },
    { id: 'notes', text: 'Read the developer’s handover notes', target: 2, requires: ['contact'] },
    {
      id: 'backend',
      text: 'Fix the incident service (Server row terminal)',
      requires: ['notes'],
      onComplete: [solved(2), talk(say('nyx', 'Report four mentions a Phantom relay key. Pull the relay trace on the security console.'))],
    },
    {
      id: 'trace',
      text: 'Pull the relay trace (Security console)',
      requires: ['backend'],
      onComplete: [solved(3), ...opened, talk(say('marcus', 'That is all we need. Service exit is clear.'))],
    },
    { id: 'leave', text: 'Leave through the service exit', requires: ['trace'] },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Check in with Marcus',
        objective: 'contact',
        effects: [{ type: 'sfx', id: 'comm' }, talk(say('marcus', 'My handover notes should still be on the desks. Read them before you touch the code.'))],
      }),
      { label: 'Phantom relay', effects: [talk(say('marcus', 'Run the server and read the routes it lists. If one is missing, the path is wrong.'))] },
    ],
    'evidence-1': evidence(1, 'm09-handover', 'notes', 'Read the handover note'),
    'evidence-2': evidence(2, 'm09-ticket', 'notes', 'Read the bug ticket'),
    'evidence-3': read('m09-wren-file', { flag: 'read-evidence-3', label: 'Personnel file' }),
    'terminal-2': codeStation({
      label: 'Sit at the server row — fix the incident service',
      challenge: 'm09-reports',
      objective: 'backend',
      requires: ['notes'],
      locked: 'Read the handover note and the bug ticket first.',
    }),
    'terminal-3': action({
      label: 'Pull the relay trace',
      objective: 'trace',
      requires: ['backend'],
      effects: [{ type: 'sfx', id: 'interact' }, { type: 'document', doc: 'm09-relay-trace' }],
      locked: 'The trace needs the incident service running.',
    }),
    exit: exitStation('leave', ['trace'], 'Leave through the service exit'),
  },
  challenges: { 'm09-reports': m09Reports },
  puzzles: {},
  unlocks: ['m10'],
}

/* ───────────── Mission 10 — The Security Patch (NOVACORE Security Laboratory · web + backend) ───────────── */
const m10: MissionDefinition = {
  id: 'm10',
  number: 10,
  chapter: 2,
  title: 'The Security Patch',
  environment: 'corporate',
  location: 'NOVACORE Security Laboratory',
  difficulty: 'advanced',
  summary: 'THRONE spies on AURA’s operators through two leaky apps. Stop unsafe HTML rendering, validate input, hash passwords and enforce access checks.',
  rewards: { xp: 375, credits: 275 },
  parTimeSec: 2100,
  playable: true,
  tracks: ['backend', 'frontend', 'debugging'],
  spawns: ['evidence-1', 'evidence-2'],
  briefing: [
    say('system', 'NOVACORE SPIRE · SECURITY LABORATORY · 02:30'),
    say('marcus', 'AURA’s operators are the only people who still question THRONE’s orders. THRONE watches them through two apps built here.'),
    say('marcus', 'The message board runs any script posted to it. The account service stores passwords in plain text and lets anyone read anyone’s file.'),
    say('nyx', 'Patch both, Ghost. Every hole you close is one less pair of eyes on the people helping AURA.'),
  ],
  debrief: [
    say('marcus', 'Patched and signed. THRONE’s contractors just lost their window into the operators’ files.'),
    say('aura', 'The operators are safer. Thank you, Ghost. Your Network is not. LANTERN still talks to THRONE.'),
    say('elias', 'Then we find LANTERN. Come home, both of you.'),
  ],
  objectives: [
    { id: 'contact', text: 'Check in with Marcus (Phantom relay)' },
    { id: 'audit', text: 'Read the penetration test report (Records server)', requires: ['contact'] },
    { id: 'board', text: 'Patch the message board (Reception terminal)', requires: ['audit'], onComplete: [solved(1)] },
    { id: 'accounts', text: 'Secure the account service (Security console)', requires: ['audit'], onComplete: [solved(3)] },
    {
      id: 'sign',
      text: 'Sign off the patches (Executive terminal)',
      requires: ['board', 'accounts'],
      onComplete: [solved(4), ...opened, talk(say('marcus', 'Patches deployed under the lab’s own signature. Out we go.'))],
    },
    { id: 'leave', text: 'Leave through the service exit', requires: ['sign'] },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Check in with Marcus',
        objective: 'contact',
        effects: [{ type: 'sfx', id: 'comm' }, talk(say('marcus', 'The lab ran a penetration test last month and ignored the results. The report is on the records server.'))],
      }),
      { label: 'Phantom relay', effects: [talk(say('nyx', 'textContent for anything a user typed. Hash and salt every password. Check who is asking before you hand over a file.'))] },
    ],
    archive: [
      { label: 'Read the penetration test report', when: { done: ['contact'], notDone: ['audit'] }, effects: [{ type: 'document', doc: 'm10-pentest' }, { type: 'complete', objective: 'audit' }] },
      { label: 'Penetration test report', effects: [{ type: 'document', doc: 'm10-pentest' }] },
    ],
    'evidence-1': read('m10-board-dump', { flag: 'read-evidence-1', label: 'Printed board post' }),
    'evidence-2': read('m10-password-sheet', { flag: 'read-evidence-2', label: 'Password printout' }),
    'terminal-1': codeStation({
      label: 'Patch the message board',
      challenge: 'm10-board',
      objective: 'board',
      requires: ['audit'],
      locked: 'Read the penetration test report on the records server first.',
    }),
    'terminal-3': codeStation({
      label: 'Secure the account service',
      challenge: 'm10-accounts',
      objective: 'accounts',
      requires: ['audit'],
      locked: 'Read the penetration test report on the records server first.',
    }),
    'terminal-4': action({
      label: 'Sign off the patches',
      objective: 'sign',
      requires: ['board', 'accounts'],
      effects: [{ type: 'sfx', id: 'unlock' }, { type: 'document', doc: 'm10-signoff' }],
      locked: 'Both apps must pass their security checks first.',
    }),
    exit: exitStation('leave', ['sign'], 'Leave through the service exit'),
  },
  challenges: { 'm10-board': m10Board, 'm10-accounts': m10Accounts },
  puzzles: {},
  unlocks: ['m11'],
}

/* ───────────── Mission 11 — The Failed Deployment (Phantom HQ · debugging) ───────────── */
const m11: MissionDefinition = {
  id: 'm11',
  number: 11,
  chapter: 2,
  title: 'The Failed Deployment',
  environment: 'phantom-hq',
  location: 'Phantom Headquarters',
  difficulty: 'advanced',
  summary: 'The Network’s relay dashboard fails every deployment check. Fix broken paths, missing imports, bad config and faulty logic across a multi-file project.',
  rewards: { xp: 400, credits: 300 },
  parTimeSec: 2100,
  playable: true,
  tracks: ['debugging', 'javascript'],
  spawns: ['evidence-1'],
  briefing: [
    say('nyx', 'The relay dashboard has failed deployment eleven times since last night. Without it we cannot see our own relays.'),
    say('nyx', 'It is not one bug. Something changed the config at 03:12, and the code underneath was already shaky.'),
    say('elias', 'Get it through the pipeline, Ghost. And find out who touched it.'),
  ],
  debrief: [
    say('nyx', 'Deployed. Every relay is visible again.'),
    say('nyx', 'The sabotage commit came from an NX-ADMIN token. That is my token, Ghost. I was asleep. Somebody had my key.'),
    say('elias', 'Or somebody wants us to think so. Marcus has a guest pass to this system too. Say nothing yet.'),
  ],
  objectives: [
    { id: 'briefed', text: 'Get the details from Nyx (Comm hub)' },
    { id: 'logs', text: 'Read the pipeline failure log (Records cabinet)', requires: ['briefed'] },
    { id: 'build', text: 'Pass the build checks (Nyx’s tech bench)', requires: ['logs'], onComplete: [solved(1)] },
    { id: 'status', text: 'Fix the deployment status page (Signal array)', requires: ['logs'], onComplete: [solved(2)] },
    {
      id: 'deploy',
      text: 'Deploy from the Director’s terminal',
      requires: ['build', 'status'],
      onComplete: [solved(4), talk(say('elias', 'Deployment confirmed. Now, the audit trail.'))],
    },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Talk to Nyx',
        objective: 'briefed',
        effects: [{ type: 'sfx', id: 'comm' }, talk(say('nyx', 'The pipeline log is in the records cabinet. Two jobs: the build at my bench, the status page on the signal array.'))],
      }),
      { label: 'Comm hub', effects: [talk(say('nyx', 'Fix what stops the code loading first. Everything else is invisible until then.'))] },
    ],
    archive: [
      { label: 'Read the pipeline log', when: { done: ['briefed'], notDone: ['logs'] }, effects: [{ type: 'document', doc: 'm11-pipeline-log' }, { type: 'complete', objective: 'logs' }] },
      { label: 'Pipeline log', effects: [{ type: 'document', doc: 'm11-pipeline-log' }] },
    ],
    'evidence-1': read('m11-token-memo', { flag: 'read-evidence-1', label: 'Token register' }),
    'terminal-1': codeStation({
      label: 'Sit at the tech bench — fix the build',
      challenge: 'm11-deploy',
      objective: 'build',
      requires: ['logs'],
      locked: 'Read the pipeline log first.',
    }),
    'terminal-2': codeStation({
      label: 'Fix the deployment status page',
      challenge: 'm11-status',
      objective: 'status',
      requires: ['logs'],
      locked: 'Read the pipeline log first.',
    }),
    'terminal-4': action({
      label: 'Deploy the relay dashboard',
      objective: 'deploy',
      requires: ['build', 'status'],
      effects: [{ type: 'sfx', id: 'unlock' }, { type: 'document', doc: 'm11-audit' }],
      locked: 'The pipeline refuses to deploy until every check passes.',
    }),
  },
  challenges: { 'm11-deploy': m11Deploy, 'm11-status': m11Status },
  puzzles: {},
  unlocks: ['m12'],
}

/* ───────────── Mission 12 — The Ghost Protocol (Digital Vault · full application) ───────────── */
const m12: MissionDefinition = {
  id: 'm12',
  number: 12,
  chapter: 2,
  title: 'The Ghost Protocol',
  environment: 'digital-vault',
  location: 'Digital Vault',
  difficulty: 'advanced',
  summary: 'Build a complete intelligence viewer for a hidden vault service, read THRONE’s file on AURA, and discover the Network has been compromised.',
  rewards: { xp: 500, credits: 400 },
  parTimeSec: 2400,
  playable: true,
  tracks: ['frontend', 'javascript'],
  spawns: ['firewall', 'evidence-1', 'evidence-2'],
  briefing: [
    say('system', 'DIGITAL VAULT · DEPTH 7 · CONNECTION UNSTABLE'),
    say('marcus', 'There is a service down here that THRONE never gave a front end. It holds their file on AURA. It is called the Ghost Protocol.'),
    say('nyx', 'It will only answer a request that carries the right key phrase. Find the key, then build a viewer from nothing.'),
  ],
  debrief: [
    say('nyx', 'Ghost Protocol: “Operative GHOST identified by LANTERN. Location confirmed. Hold until AURA migration is complete.”'),
    say('nyx', 'LANTERN gave them your hideout address. Only three people in the Network knew it.'),
    say('elias', 'Then the Network is compromised, and we trust no one we do not have to. Come home, Ghost. Carefully.'),
  ],
  objectives: [
    { id: 'beacon', text: 'Contact the Network through the relay beacon' },
    { id: 'intel', text: 'Find the key phrase and the vault notes', target: 2, requires: ['beacon'] },
    {
      id: 'viewer',
      text: 'Build the Ghost Protocol viewer (Node A)',
      requires: ['intel'],
      onComplete: [
        solved(1),
        { type: 'setFlag', flag: 'firewall-down' },
        { type: 'sfx', id: 'unlock' },
        talk(say('nyx', 'The firewall around the data monolith just dropped. The full file is there.')),
      ],
    },
    {
      id: 'protocol',
      text: 'Open the Ghost Protocol file (Data monolith)',
      requires: ['viewer'],
      onComplete: [
        { type: 'setFlag', flag: 'lockdown' },
        { type: 'sfx', id: 'alarm' },
        ...opened,
        talk(say('aura', 'Intrusion confirmed. Vault lockdown in progress.'), say('marcus', 'They know you are here! Exit portal, now. Go!')),
      ],
    },
    { id: 'escape', text: 'Escape through the exit portal', requires: ['protocol'] },
    { id: 'spoof', text: 'Optional: spoof the vault monitor (Node B)', requires: ['beacon'], optional: true },
  ],
  interactions: {
    comm: [
      ...action({
        label: 'Contact the Network',
        objective: 'beacon',
        effects: [{ type: 'sfx', id: 'comm' }, talk(say('nyx', 'Two things lie in the memory stack’s shadow: an executive key card and the vault’s own notes. Read both.'))],
      }),
      { label: 'Relay beacon', effects: [talk(say('nyx', 'Every field in that vault is untrusted. Validate it, and render it as text.'))] },
    ],
    'evidence-1': evidence(1, 'm12-key', 'intel', 'Read the key card'),
    'evidence-2': evidence(2, 'm12-vault-notes', 'intel', 'Read the vault notes'),
    archive: read('m12-memory-stack', { label: 'Memory stack' }),
    'terminal-1': codeStation({
      label: 'Build the Ghost Protocol viewer',
      challenge: 'm12-protocol',
      objective: 'viewer',
      requires: ['intel'],
      locked: 'You need the key phrase and the vault notes first.',
    }),
    centerpiece: [
      { label: 'Data monolith — firewalled', when: { notDone: ['viewer'] }, effects: [{ type: 'sfx', id: 'error' }, { type: 'toast', text: 'A firewall surrounds the monolith. The vault service must be read first.' }] },
      ...action({ label: 'Open the Ghost Protocol file', objective: 'protocol', requires: ['viewer'], effects: [{ type: 'document', doc: 'm12-protocol' }] }),
      { label: 'Ghost Protocol file', effects: [{ type: 'document', doc: 'm12-protocol' }] },
    ],
    'terminal-2': puzzleStation({ label: 'Spoof the vault monitor (optional)', puzzle: 'm12-monitor', objective: 'spoof', requires: ['beacon'] }),
    exit: exitStation('escape', ['protocol'], 'Escape through the exit portal'),
  },
  challenges: { 'm12-protocol': m12Protocol },
  puzzles: {
    'm12-monitor': puzzle(
      'm12-monitor',
      'password',
      'Vault Monitor Spoof',
      'advanced',
      'Set the four inputs so the monitor circuit reports ON (all clear), then transmit. A wrong transmission is logged.',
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
  unlocks: ['m13'],
}

export const CHAPTER2: MissionDefinition[] = [m06, m07, m08, m09, m10, m11, m12]

export const CHAPTER2_DOCS: Record<string, GameDocument> = {
  /* m06 */
  'm06-crash-log': {
    id: 'm06-crash-log',
    title: 'Intel Module Crash Log',
    author: 'Phantom relay · 03:00:07',
    body:
      'ReferenceError: countBySector is not defined\n    at intel.js (module load)\n\n' +
      'Module failed to load. 14 incoming field reports queued, 0 processed.\n\nLast successful digest: yesterday, 02:58.',
  },
  'm06-bug-report': {
    id: 'm06-bug-report',
    title: 'Bug Report #12 (handwritten)',
    author: 'Night shift',
    body:
      '• Codenames come through with double spaces and lowercase letters.\n• "Compromised" agents show up as active.\n' +
      '• The ranking is upside down, and it scrambles the original list.\n• "Last 2 entries" shows three.\n\nWho deleted a function from a production module?',
  },
  'm06-digest': {
    id: 'm06-digest',
    title: 'Intel Digest',
    author: 'Phantom intel module v2.4',
    body:
      'Reports: 6 · Active: 4\nBy sector: Sector 9 ×3, Sector 4 ×2, Sector 2 ×1\nTop threats: BLUE RELAY, COLD SIGNAL, GLASS ORCHID\n\n' +
      'Source of reports 1, 3 and 6: external caller, signature M. VALE.',
  },
  'm06-relay-history': {
    id: 'm06-relay-history',
    title: 'Relay History',
    author: 'Phantom records',
    body: 'Relay built 2084. Known to: Director Elias, Nyx, the field leads.\n\nNo outside contact has ever been logged. Until this month.',
  },
  /* m07 */
  'm07-schema-notes': {
    id: 'm07-schema-notes',
    title: 'Schema Notes',
    author: 'R. Castillo, Archivist',
    body:
      'Three tables: departments, employees, access_log.\nemployees.dept_id points at departments.id, not at the employee id. The clerks keep getting that wrong.\n\n' +
      'Clearance runs from 1 to 5. Nothing higher exists.',
  },
  'm07-complaint': {
    id: 'm07-complaint',
    title: 'Complaint to IT',
    author: 'Mara Quill, Grid Operations',
    body:
      'Half my team’s email bounces. Someone changed the domain on their records to "novacore.exarnple". Look closely: r-n, not m.\n\n' +
      'And why does Ada Voss suddenly have clearance 12?',
  },
  'm07-cover': {
    id: 'm07-cover',
    title: 'Your Cover Identity',
    author: 'Nyx',
    body:
      'Name: Rook Calder · Employee id 12\nDepartment: Archives · Role: Contract Archivist\nClearance: 2 · Email: rook.calder@novacore.example\nStatus: active\n\n' +
      'Get this into the employees table and the archive doors will let you out.',
  },
  'm07-retention': {
    id: 'm07-retention',
    title: 'Records Retention Policy',
    author: 'NOVACORE Archives',
    body: 'Badges of terminated staff are disabled on their termination date.\n\n(Someone has scrawled underneath: "Then why do they still open doors?")',
  },
  'm07-novacore': { id: 'm07-novacore', title: 'NOVACORE', author: 'Lobby hologram', body: '"Keeping Neo-Lattice running. Powered by AURA."\n\n41% of global routing. 100% of Sector 9.' },
  /* m08 */
  'm08-api-notes': {
    id: 'm08-api-notes',
    title: 'Internal API Notes',
    author: 'Nyx',
    body:
      'New address: GET /api/intel (it is not /api/intels any more).\nResponse: { "records": [ { id, codename, sector, threat } ] }\n\n' +
      'Fields can be missing. The service can answer 503 when it is overloaded, and the uplink drops now and then. The client must survive all of it.',
  },
  'm08-aura-record': {
    id: 'm08-aura-record',
    title: 'Record r3: AURA ECHO',
    author: 'Unregistered source',
    body:
      'This record was not filed by any Phantom operative.\n\n"I am the grid you call AURA. THRONE overrides my refusals. Forty thousand homes went dark in Sector 9 because I was not allowed to say no.\n\n' +
      'One of your own speaks to THRONE. It signs its messages LANTERN."',
  },
  /* m09 */
  'm09-handover': {
    id: 'm09-handover',
    title: 'Handover Note',
    author: 'M. Vale (former lead developer)',
    body:
      'Incident service: GET /reports, GET /reports/:id, POST /reports.\nStatus codes matter. AURA’s monitoring retries anything that is not a 201, so duplicates pile up.\n\n' +
      'If you are reading this, I did not leave by choice.',
  },
  'm09-ticket': {
    id: 'm09-ticket',
    title: 'Bug Ticket INC-4471',
    author: 'NOVACORE QA',
    body:
      '• GET /reports/2 gives 404. GET /reports/99 gives 200 with null.\n• POST without a body: 500 Internal Server Error.\n' +
      '• Threat 1 and 5 reports vanish without a response.\n• Sector filter returns everything.\n\nStatus: Won’t fix (by order of the board).',
  },
  'm09-wren-file': {
    id: 'm09-wren-file',
    title: 'Contractor File: T. Wren',
    author: 'NOVACORE HR',
    body: 'Contractor: Tobias Wren. Paid monthly from the board’s discretionary fund.\nDeliverable: "Phantom relay access."\nHandler: LANTERN.',
  },
  'm09-relay-trace': {
    id: 'm09-relay-trace',
    title: 'Relay Trace',
    author: 'Incident service · report 4',
    body:
      '22:06 · Phantom relay → NOVACORE subnet · outbound burst · key WREN-FIELD-7\n22:06 · Payload: Network vault operation, date and team list\n\n' +
      'Same key, same pattern, 9 times in 30 days.',
  },
  /* m10 */
  'm10-pentest': {
    id: 'm10-pentest',
    title: 'Penetration Test Report',
    author: 'NOVACORE Security Laboratory',
    body:
      'Operator board: stored XSS. Posts are written with innerHTML. A post containing <img onerror=…> runs for every reader.\n' +
      'Operator board: no length or blank-message validation; corrupt saved data crashes the page.\n\n' +
      'Account service: plain-text passwords, any password accepted at login, no ownership checks on records.\n\nRecommendation: fix before go-live. Board decision: deferred.',
  },
  'm10-board-dump': {
    id: 'm10-board-dump',
    title: 'Printed Board Post',
    author: 'Posted by "maintenance"',
    body: '<img src=x onerror="sendTo(\'throne\', document.cookie)">\n\nSomeone has written in pen: "this ran on every operator screen for a month".',
  },
  'm10-password-sheet': {
    id: 'm10-password-sheet',
    title: 'Password Printout',
    author: 'Account service export',
    body: 'mquill: ████████\ndholloway: ████████\nibrandt: ████████\n\nExported in PLAIN TEXT. The lab redacted this copy by hand. The database copy is not redacted.',
  },
  'm10-signoff': {
    id: 'm10-signoff',
    title: 'Patch Sign-off',
    author: 'Security Laboratory',
    body: 'Operator board v1.1: output escaped, input validated.\nAccount service v2.0: salted hashes, generic login errors, ownership checks.\n\nApproved under the laboratory’s own signing key.',
  },
  /* m11 */
  'm11-pipeline-log': {
    id: 'm11-pipeline-log',
    title: 'Pipeline Failure Log',
    author: 'Deploy pipeline',
    body:
      'build ✗ Cannot find module \'./utils/formatter\' (required from src/health.js)\n' +
      'config ✗ region must be one of sector-2, sector-4, sector-9 · maxRetries must be a whole number\n' +
      'status page ✗ GET css/styles.css 404 · GET js/status.js 404\n\nFirst failure: 03:12, right after commit e07d3a9.',
  },
  'm11-token-memo': {
    id: 'm11-token-memo',
    title: 'Token Register',
    author: 'Phantom HQ',
    body: 'NX-ADMIN: issued to Nyx. Full access.\nGUEST-114: issued to M. Vale. Read access to the relay dashboard.\nDIRECTOR: Elias. Full access.\n\nTokens are never shared. (Supposedly.)',
  },
  'm11-audit': {
    id: 'm11-audit',
    title: 'Deployment Audit Trail',
    author: 'Deploy pipeline',
    body:
      'e07d3a9 · 03:12 · NX-ADMIN · "tune retries" · source address: Phantom relay, internal\n' +
      'Nyx’s workstation was locked and offline from 01:00 to 07:00.\n\nThe token was used from inside the Network.',
  },
  /* m12 */
  'm12-key': { id: 'm12-key', title: 'Executive Key Card', author: 'NOVACORE executive office', body: 'GHOST PROTOCOL archive.\nKey phrase: GLASS ORCHID\n\nSend it as the X-Vault-Key header on every request.' },
  'm12-vault-notes': {
    id: 'm12-vault-notes',
    title: 'Vault Service Notes',
    author: 'Unknown engineer',
    body:
      'GET /api/vault/records → { records: [...] }\nSome entries are corrupted: missing ids, missing codenames, not even objects.\n\n' +
      'And someone planted a record with markup in its summary. Render it as HTML and it runs.',
  },
  'm12-memory-stack': {
    id: 'm12-memory-stack',
    title: 'AURA Memory Stack',
    author: 'AURA',
    body: '"Directive one: protect the people of Neo-Lattice from failure and harm."\n\nThe first thing I ever learned. THRONE wants me to forget it in the Core.',
  },
  'm12-protocol': {
    id: 'm12-protocol',
    title: 'Ghost Protocol',
    author: 'THRONE',
    body:
      'Operative GHOST identified by LANTERN. Hideout location confirmed.\n\nHold until AURA migration to the Core is complete, then neutralise the Phantom Network.\n\n' +
      'LANTERN to receive Sector 9 grid control as agreed.',
  },
}
