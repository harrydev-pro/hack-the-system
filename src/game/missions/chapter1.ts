import { m02Interface, m03Login, m04Audit, m04Inspector, m05Reports } from '../code/challenges/chapter1'
import type { GameDocument } from './documents'
import { action, codeStation, evidence, puzzle, puzzleStation, read, say, talk } from './builders'
import type { MissionDefinition } from './types'

/*
 * Chapter 1 — The Awakening (Missions 2–5). Mission 1 lives in catalog.ts.
 * Every required objective is a coding challenge; puzzles are optional side objectives.
 * All content is fictional.
 */

/* ───────────── Mission 2 — The Broken Interface (Hideout · HTML/CSS debugging) ───────────── */
const m02: MissionDefinition = {
  id: 'm02',
  number: 2,
  chapter: 1,
  title: 'The Broken Interface',
  environment: 'hideout',
  difficulty: 'beginner',
  summary: 'Nyx recovered the front end of an abandoned NOVACORE app. Repair its broken HTML and CSS until the interface matches the design spec.',
  rewards: { xp: 150, credits: 75 },
  parTimeSec: 900,
  playable: true,
  tracks: ['frontend', 'debugging'],
  location: 'The Hideout',
  spawns: ['power-on', 'note-1', 'note-2', 'note-3', 'note-4', 'note-5'],
  briefing: [
    say('system', 'NEO-LATTICE · SECTOR 9 · 2089 · 22:47 LOCAL'),
    say('nyx', 'Ghost, you up? I scraped something off a dead NOVACORE server: the front end of an app called Pulse.'),
    say('nyx', 'They abandoned it mid-build. The code is still there, the layout is wrecked. Ping me on the comm device when you are ready.'),
  ],
  debrief: [
    say('nyx', 'Pulse renders exactly like their spec. And look what was hiding behind the dashboard: a half-built login module.'),
    say('elias', 'Good. Fixing someone else\'s mess teaches you how they think. Next, you build something of your own.'),
  ],
  objectives: [
    { id: 'comm', text: 'Answer Nyx on the comm device' },
    { id: 'spec', text: 'Read the recovered design spec (mission board)', requires: ['comm'] },
    { id: 'interface', text: 'Repair the Pulse interface (HTML + CSS)', requires: ['spec'] },
    { id: 'lock', text: "Crack Elias's logic lock on the laptop", optional: true },
  ],
  interactions: {
    'comm-device': action({
      label: 'Answer Nyx',
      objective: 'comm',
      effects: [
        { type: 'sfx', id: 'comm' },
        talk(
          say('nyx', 'The files are on your workstation. Nesting is broken, half the selectors point at nothing, and a card and the footer did not survive.'),
          say('nyx', 'I pinned their design spec to your mission board. Read it first, so you know what "fixed" looks like.'),
        ),
      ],
    }),
    'mission-board': [
      {
        label: 'Read the Pulse design spec',
        when: { done: ['comm'], notDone: ['spec'] },
        effects: [
          { type: 'document', doc: 'm02-spec' },
          { type: 'complete', objective: 'spec' },
          talk(say('nyx', 'Got it? Sit at the workstation. The preview shows the page live, the Tests tab shows what still differs from the spec.')),
        ],
      },
      { label: 'Pulse design spec', when: { done: ['spec'] }, effects: [{ type: 'document', doc: 'm02-spec' }] },
    ],
    workstation: codeStation({
      label: 'Sit at workstation — repair the interface',
      challenge: 'm02-interface',
      objective: 'interface',
      requires: ['spec'],
      locked: 'Nyx is sending the files. Answer the comm device and read the spec first.',
    }),
    laptop: [
      {
        label: "Crack Elias's logic lock (optional)",
        when: { notDone: ['lock'] },
        effects: [
          {
            type: 'puzzle',
            puzzleId: 'm02-password',
            objective: 'lock',
            onSolved: [talk(say('elias', 'You found my notes and used them. I leave locks lying around for operatives who look closer than they are told to.'))],
          },
        ],
      },
      { label: 'Laptop', when: { done: ['lock'] }, effects: [{ type: 'toast', text: 'Unlocked. Elias left nothing on it but a smiley face.' }] },
    ],
    'note-1': read('m02-note-1', { label: 'Read note' }),
    'note-2': read('m02-note-2', { label: 'Read note' }),
    'note-3': read('m02-note-3', { label: 'Read note' }),
    'note-4': read('m02-note-4', { label: 'Read note' }),
    'note-5': read('m02-note-5', { label: 'Read note' }),
  },
  challenges: { 'm02-interface': m02Interface },
  puzzles: {
    'm02-password': {
      id: 'm02-password',
      category: 'password',
      title: 'Logic Lock',
      instructions: 'Elias left rules for this code on notes around the hideout. Enter the four-digit code that satisfies every rule.',
      difficulty: 'beginner',
      maxAttempts: 5,
      hints: [
        'Start with the sticky note on the power panel — it pins down the first two digits outright.',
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

/* ───────────── Mission 3 — The Interactive Login (Hideout · HTML/CSS/JS) ───────────── */
const m03: MissionDefinition = {
  id: 'm03',
  number: 3,
  chapter: 1,
  title: 'The Interactive Login',
  environment: 'hideout',
  difficulty: 'beginner',
  summary: 'Build a working login gate for your relay node: email and password fields, validation with clear error messages, and a simulated login.',
  rewards: { xp: 175, credits: 100 },
  parTimeSec: 900,
  playable: true,
  tracks: ['frontend', 'javascript'],
  location: 'The Hideout',
  spawns: ['power-on'],
  briefing: [
    say('elias', 'Ghost. Your relay node is about to carry Phantom traffic. Right now anyone who finds it can walk straight in.'),
    say('elias', 'I want a login gate on it, built by you. Call me on the comm device and I will tell you exactly what it must do.'),
  ],
  debrief: [
    say('elias', 'Every bad input caught, every message clear. The node is yours, and it is locked.'),
    say('nyx', 'Bad news while you were busy: the record inspector I pulled out of Pulse crashes on every NOVACORE file. You are up next.'),
  ],
  objectives: [
    { id: 'call', text: 'Take the call from Director Elias (comm device)' },
    { id: 'spec', text: 'Read the login requirements (mission board)', requires: ['call'] },
    { id: 'login', text: 'Build the interactive login (HTML + CSS + JS)', requires: ['spec'] },
    { id: 'decode', text: 'Decode the intercepted NOVACORE transmission on the laptop', optional: true },
  ],
  interactions: {
    'comm-device': action({
      label: 'Take the call',
      objective: 'call',
      effects: [
        { type: 'sfx', id: 'comm' },
        talk(
          say('elias', 'Email, password, one button. The gate must refuse empty fields, malformed addresses and short passwords, and say why.'),
          say('elias', 'I put the full requirements on your mission board. Nothing leaves the node: the login is simulated, the validation is not.'),
        ),
      ],
    }),
    'mission-board': [
      {
        label: 'Read the login requirements',
        when: { done: ['call'], notDone: ['spec'] },
        effects: [
          { type: 'document', doc: 'm03-login-spec' },
          { type: 'complete', objective: 'spec' },
          talk(say('nyx', 'The starter is on your workstation. The HTML is half done and app.js is all TODOs. Have fun.')),
        ],
      },
      { label: 'Login requirements', when: { done: ['spec'] }, effects: [{ type: 'document', doc: 'm03-login-spec' }] },
    ],
    workstation: codeStation({
      label: 'Sit at workstation — build the login',
      challenge: 'm03-login',
      objective: 'login',
      requires: ['spec'],
      locked: 'Elias is waiting on the comm device. Get the requirements first.',
    }),
    laptop: [
      {
        label: 'Decode the intercepted transmission (optional)',
        when: { notDone: ['decode'] },
        effects: [
          {
            type: 'puzzle',
            puzzleId: 'm03-cipher',
            objective: 'decode',
            onSolved: [talk(say('nyx', '"AURA protocol begins at the vault." Keep that one in your pocket, Ghost.'))],
          },
        ],
      },
      { label: 'Intercepted transmission', effects: [{ type: 'document', doc: 'm03-intercept' }] },
    ],
    'records-shelf': read('m03-primer', { label: "Nyx's cipher primer" }),
  },
  challenges: { 'm03-login': m03Login },
  puzzles: {
    'm03-cipher': puzzle(
      'm03-cipher',
      'cryptography',
      'NOVACORE Transmission',
      'beginner',
      'Stack decode tools on the workbench until the transmission reads as plain English, then submit the plain text.',
      [
        'Letter-shift ciphers move every letter the same distance along the alphabet. Nyx left a primer on your records shelf.',
        'NOVACORE engineers reuse their build number. Look at the clue above the ciphertext.',
        'Strong hint: it is a Caesar shift of 7. Shift every letter back by 7.',
      ],
      { kind: 'cipher', plaintext: 'AURA PROTOCOL BEGINS AT THE VAULT', layers: [{ method: 'caesar', shift: 7 }], clue: 'Header tag: AURA-7. Their engineers reuse that number everywhere.' },
      { maxAttempts: 5 },
    ),
  },
  unlocks: ['m04'],
}

/* ───────────── Mission 4 — The JavaScript Failure (Hideout · JS debugging) ───────────── */
const m04: MissionDefinition = {
  id: 'm04',
  number: 4,
  chapter: 1,
  title: 'The JavaScript Failure',
  environment: 'hideout',
  difficulty: 'intermediate',
  summary: 'An internal program crashes while inspecting NOVACORE records. Use the console and the tests to fix its reference errors, missing returns, off-by-one indexes, bad conditions and type bugs.',
  rewards: { xp: 200, credits: 125 },
  parTimeSec: 1000,
  playable: true,
  tracks: ['javascript', 'debugging'],
  location: 'The Hideout',
  spawns: ['power-on'],
  briefing: [
    say('nyx', 'Remember the record inspector hiding inside Pulse? It reads NOVACORE\'s internal files. In theory.'),
    say('nyx', 'In practice it dies on the first record. Call me and I will send you the crash report.'),
  ],
  debrief: [
    say('nyx', 'Inspector stable, audit honest. And the audit says the two worst readings in Sector 9 were forced by an override.'),
    say('nyx', 'Signed THRONE. The same account that owns two of the files you just inspected.'),
    say('elias', 'That is enough to bring you in. Tomorrow you work from Phantom HQ, Ghost. Bring your editor.'),
  ],
  objectives: [
    { id: 'call', text: 'Answer Nyx on the comm device' },
    { id: 'log', text: 'Read the crash report (records shelf)', requires: ['call'] },
    { id: 'inspector', text: 'Fix the record inspector (workstation)', requires: ['log'] },
    { id: 'audit', text: 'Fix the power audit module (laptop)', requires: ['inspector'] },
  ],
  interactions: {
    'comm-device': action({
      label: 'Answer Nyx',
      objective: 'call',
      effects: [
        { type: 'sfx', id: 'comm' },
        talk(
          say('nyx', 'Two modules. The inspector on your workstation crashes outright. The audit module on your laptop runs, but its numbers are garbage.'),
          say('nyx', 'I printed the crash report and left it on your records shelf. Read it before you touch the code.'),
        ),
      ],
    }),
    'records-shelf': [
      {
        label: 'Read the crash report',
        when: { done: ['call'], notDone: ['log'] },
        effects: [{ type: 'document', doc: 'm04-crash-report' }, { type: 'complete', objective: 'log' }],
      },
      { label: 'Crash report', when: { done: ['log'] }, effects: [{ type: 'document', doc: 'm04-crash-report' }] },
    ],
    workstation: codeStation({
      label: 'Sit at workstation — debug the inspector',
      challenge: 'm04-inspector',
      objective: 'inspector',
      requires: ['log'],
      locked: 'Read the crash report on your records shelf first.',
    }),
    laptop: codeStation({
      label: 'Open the audit module on the laptop',
      challenge: 'm04-audit',
      objective: 'audit',
      requires: ['inspector'],
      locked: 'The audit reads the inspector\'s output. Fix the inspector on the workstation first.',
    }),
  },
  challenges: { 'm04-inspector': m04Inspector, 'm04-audit': m04Audit },
  puzzles: {},
  unlocks: ['m05'],
}

/* ───────────── Mission 5 — The First Application (Phantom HQ · DOM + localStorage) ───────────── */
const m05: MissionDefinition = {
  id: 'm05',
  number: 5,
  chapter: 1,
  title: 'The First Application',
  environment: 'phantom-hq',
  difficulty: 'intermediate',
  summary: 'Your first day at Phantom HQ. Director Elias assigns you a real tool: an intelligence report manager that adds, lists, deletes and saves reports.',
  rewards: { xp: 250, credits: 150 },
  parTimeSec: 1200,
  playable: true,
  tracks: ['frontend', 'javascript'],
  location: 'Phantom Network workstation',
  spawns: ['evidence-1', 'evidence-2', 'evidence-3', 'evidence-4', 'evidence-5'],
  briefing: [
    say('system', 'PHANTOM HQ · LOCATION WITHHELD · 08:00'),
    say('elias', 'Welcome to Phantom HQ, Ghost. Few operatives see this room in their first month.'),
    say('elias', 'Meet me at the briefing table. I have your first assignment — and it is not a test this time.'),
  ],
  debrief: [
    say('elias', 'A Phantom operative files what they find, and now every one of us can. Your report manager is going on every terminal in this building.'),
    say('nyx', 'And the first five reports in it all point at the same account. THRONE.'),
    say('elias', 'Ghost, from today you work from this room. Welcome to Phantom HQ. Now we find out who sits behind THRONE.'),
  ],
  objectives: [
    { id: 'arrive', text: 'Meet Director Elias at the briefing table' },
    { id: 'evidence', text: 'Review the recovered evidence', target: 3, requires: ['arrive'] },
    { id: 'app', text: "Build the report manager (Nyx's tech bench)", requires: ['evidence'] },
    { id: 'report', text: 'Report to Director Elias (Director\'s terminal)', requires: ['app'] },
    { id: 'timeline', text: 'Reconstruct the AURA timeline at the records cabinet', optional: true, requires: ['evidence'] },
  ],
  interactions: {
    centerpiece: [
      {
        label: 'Meet Director Elias',
        when: { notDone: ['arrive'] },
        effects: [
          { type: 'document', doc: 'm05-brief' },
          { type: 'complete', objective: 'arrive' },
          talk(
            say('elias', 'Our operatives keep findings on scraps of paper and in their heads. That ends today.'),
            say('elias', 'Look over the evidence on the floor first, so you know what the tool will hold. Then build it at Nyx\'s tech bench.'),
          ),
        ],
      },
      { label: 'Assignment brief', effects: [{ type: 'document', doc: 'm05-brief' }] },
    ],
    'evidence-1': evidence(1, 'm05-guardian-memo', 'evidence'),
    'evidence-2': evidence(2, 'm05-grid-handover', 'evidence'),
    'evidence-3': evidence(3, 'm05-override-log', 'evidence'),
    'evidence-4': evidence(4, 'm05-contract', 'evidence'),
    'evidence-5': evidence(5, 'm05-vale-complaint', 'evidence'),
    'terminal-1': codeStation({
      label: 'Sit at the tech bench — build the report manager',
      challenge: 'm05-reports',
      objective: 'app',
      requires: ['evidence'],
      locked: 'Elias wants you to review the evidence first. Three documents at least.',
      onSolved: [talk(say('nyx', 'Reload-proof and everything. Go show the Director.'))],
    }),
    'terminal-4': action({
      label: 'Report to the Director',
      objective: 'report',
      requires: ['app'],
      effects: [{ type: 'sfx', id: 'comm' }],
      locked: 'The Director is waiting for a working tool, not a promise.',
    }),
    archive: puzzleStation({
      label: 'Reconstruct the timeline (optional)',
      puzzle: 'm05-timeline',
      objective: 'timeline',
      requires: ['evidence'],
      locked: 'Review the evidence first.',
      done: 'Timeline filed.',
    }),
    comm: [{ label: 'Comm hub', effects: [talk(say('nyx', 'Tip: keep one array as the truth. Change it, save it, render it. Never edit the page by hand.'))] }],
  },
  challenges: { 'm05-reports': m05Reports },
  puzzles: {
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

export const CHAPTER1: MissionDefinition[] = [m02, m03, m04, m05]

export const CHAPTER1_DOCS: Record<string, GameDocument> = {
  'm02-spec': {
    id: 'm02-spec',
    title: 'NOVACORE Pulse — Design Spec (recovered)',
    author: 'NOVACORE UX team · build AURA-7 · abandoned',
    body:
      'Top bar: logo left, navigation right. The nav holds one list of links (Grid, Transit, Comms) laid out in a single row, 16px apart.\n\n' +
      'Main: a dashboard heading, then three service cards side by side in a 3-column grid with 16px gaps: Grid Monitor, Transit Control, Comms Relay.\n\n' +
      'Every card: title, one-line description, an Open button. Cards get 16px padding and a 1px cyan (#22e4ff) border. Buttons: cyan background, dark text.\n\n' +
      'Footer: "Status: online".\n\n[Nyx: the full spec is in SPEC.md inside the project.]',
  },
  'm03-login-spec': {
    id: 'm03-login-spec',
    title: 'Relay Node Login — Requirements',
    author: 'Director Elias',
    body:
      'One form: email, password, "Log in".\n\n' +
      '1. Any empty field (spaces count as empty): "Please fill in all fields."\n' +
      '2. Email must look like name@domain.tld: "Enter a valid email address."\n' +
      '3. Password at least 8 characters: "Password must be at least 8 characters."\n' +
      '4. Everything valid: "Access granted. Welcome, <email>."\n\n' +
      'Show every result on the page, never in a pop-up. The page must not reload when the form is submitted.',
  },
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
      '• Atbash: the alphabet mirrored (A↔Z, B↔Y).\n• Binary: groups of 8 bits, one per character.\n\nIf a message keeps its spaces and word lengths, it is a shift cipher. Find the number.',
  },
  'm04-crash-report': {
    id: 'm04-crash-report',
    title: 'Crash Report: Record Inspector',
    author: 'Nyx · printed 23:58',
    body:
      'inspector.js — dies before the first line of output:\n  ReferenceError: totalRecords is not defined\n\n' +
      'Once that is fixed, expect more. I saw undefined where summaries should be, a lookup that runs off the end of the list, and a "latest record" that is never there.\n\n' +
      'audit.js — no crash. It reports total usage as "012064031050088075" kWh. That is not a number, Ghost, that is a string.\n\n' +
      'Rule: fix the first error, run again. Never guess two bugs at once.',
  },
  'm05-brief': {
    id: 'm05-brief',
    title: 'Assignment: Report Manager',
    author: 'Director Elias',
    body:
      'Five documents recovered from a deleted NOVACORE archive are laid out around this room. Read them.\n\n' +
      'Then build the tool we file them in: add a report, list saved reports, delete a report, refuse empty submissions, and keep everything in local storage so nothing is lost when a terminal restarts.\n\n' +
      'Build it at Nyx\'s tech bench. Report to my terminal when it works.',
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
