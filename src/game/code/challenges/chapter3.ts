import type { CodeChallenge, CommitDef, QualityRule } from '../types'

/*
 * Chapter 3 — System Overlord (Missions 13–20). Advanced → expert coding challenges.
 * All systems, people and data are fictional and simulated.
 *
 * File contents use the `src` tag: a raw template (backslashes kept as written) without its first newline.
 * Embedded code therefore never uses backticks or template interpolation.
 */
const src = (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v).replace(/^\n/, '')

const Q = {
  noVar: { id: 'no-var', label: 'Uses const/let, never var', rule: 'no-var' } as QualityRule,
  strict: { id: 'strict', label: 'Strict equality (=== / !==)', rule: 'strict-equality' } as QualityRule,
  names: { id: 'names', label: 'Descriptive names', rule: 'descriptive-names' } as QualityRule,
  errors: { id: 'errors', label: 'Handles errors', rule: 'handles-errors' } as QualityRule,
  noHtml: { id: 'no-inner-html', label: 'Builds DOM nodes instead of HTML strings', rule: 'no-inner-html' } as QualityRule,
  noEval: { id: 'no-eval', label: 'No eval / new Function', rule: 'no-eval' } as QualityRule,
  short: (value: number): QualityRule => ({ id: 'short-functions', label: `Functions under ${value} lines`, rule: 'max-function-lines', value }),
  dry: { id: 'dry', label: 'No copy-pasted lines', rule: 'no-duplicate-lines', value: 3 } as QualityRule,
  fns: (value: number): QualityRule => ({ id: 'functions', label: `Logic split into ${value}+ functions`, rule: 'has-functions', value }),
}

/* ═══════════════════════════ Mission 13 — The Broken System ═══════════════════════════ */

const M13_BADGES = src`
[
  { "id": "NYX-ROOT", "holder": "Nyx", "clearance": "admin" },
  { "id": "VALE-G-02", "holder": "Marcus Vale", "clearance": "guest" },
  { "id": "HALE-S-11", "holder": "Juno Hale", "clearance": "security" },
  { "id": "DIR-E-01", "holder": "Director Elias", "clearance": "director" }
]
`

const M13_NIGHT_LOG = src`
// Sentinel export: Phantom HQ annex, the night of the Ghost Protocol leak.
module.exports = [
  '# HH:MM | BADGE | DOOR | DEVICE',
  '00:58 | HALE-S-11 | front-desk    | 3C:9E:JH:01',
  '02:50 | VALE-G-02 | server-room   | 7F:A1:LN:TN',
  '',
  '01:12 | HALE-S-11 | archive       | 3C:9E:JH:01',
  '03:14 | NYX-ROOT  | relay-console | 7F:A1:LN:TN',
  '03:40 | NYX-ROOT  | relay-console | 7F:A1:LN:TN',
  '04:05 | HALE-S-11 | front-desk    | 3C:9E:JH:01',
].join('\n')
`

export const m13Sentinel: CodeChallenge = {
  id: 'm13-sentinel',
  title: 'Repair the Sentinel access auditor',
  kind: 'js',
  tracks: ['debugging', 'javascript'],
  brief:
    'Sentinel is the auditor NOVACORE sold to the Phantom Network as "secure". It reads door-access logs and reports which badge opened which door, from which device. ' +
    'Somebody "refactored" it the week of the leak, and now it will not even start.\n' +
    'Run `npm start` (or **Run**) and follow the errors: a broken `require` chain, a renamed export, data-handling and logic bugs. ' +
    '`README.md` describes how every module should behave. Make the integration tests pass and Sentinel will tell you whose device was used on the night of the leak.',
  requirements: [
    'index.js runs without module errors (fix the require chain and export names)',
    'parseLine trims every field; parseLog skips blank lines and # comments',
    'toMinutes returns a number; sortByTime returns a new array, earliest first',
    'inWindow includes entries on both boundary minutes',
    'findBadge reports unknown badges as { holder: "UNKNOWN", clearance: "none" }',
    'devices lists each device\'s distinct holders; sharedDevices only devices used by 2+ different people',
  ],
  files: {
    'index.js': src`
const { buildReport } = require('./src/report')
const nightLog = require('./data/night-log')

const report = buildReport(nightLog, '00:00', '06:00')
console.log('Entries in window:', report.entries.length)
for (const entry of report.entries) console.log(entry.time, entry.holder, entry.door, entry.device)
console.log('Devices used by more than one person:', report.sharedDevices)
`,
    'src/parse.js': src`
// Sentinel log format: "HH:MM | BADGE | DOOR | DEVICE"
function parseLine(line) {
  const [time, badge, door, device] = line.split('|')
  return { time, badge, door, device }
}

function parseLog(text) {
  return text.split('\n').map(parseLine)
}

module.exports = { parseLine, parseLog }
`,
    'src/badges.js': src`
const badges = require('../data/badges.json')

function findBadge(id) {
  const badge = badges.find((b) => b.id === id)
  return { holder: badge.holder, clearance: badge.clearance }
}

module.exports = { findBadge }
`,
    'src/timeline.js': src`
// Times are "HH:MM" strings from a single night (no midnight wrap).
function toMinutes(time) {
  const [hours, minutes] = time.split(':')
  return hours * 60 + minutes
}

function sortByTime(entries) {
  return entries.sort((a, b) => a.time > b.time)
}

function inWindow(entries, from, to) {
  return entries.filter((entry) => toMinutes(entry.time) > toMinutes(from) && toMinutes(entry.time) < toMinutes(to))
}

module.exports = { toMinutes, sortByTime, inWindow }
`,
    'src/report.js': src`
const { parseLog } = require('./parser')
const { lookupBadge } = require('./badges')
const { sortByTime, inWindow } = require('./timeline')

function buildReport(logText, from, to) {
  const entries = sortByTime(inWindow(parseLog(logText), from, to)).map((entry) => ({ ...entry, holder: lookupBadge(entry.badge).holder }))

  const devices = {}
  for (const entry of entries) {
    if (!devices[entry.device]) devices[entry.device] = []
    devices[entry.device].push(entry.holder)
  }

  const sharedDevices = Object.keys(devices).filter((device) => devices[device].length >= 2)
  return { entries, devices, sharedDevices }
}

module.exports = { buildReport }
`,
    'data/badges.json': M13_BADGES,
    'data/night-log.js': M13_NIGHT_LOG,
    'README.md': src`
# Sentinel access auditor (NOVACORE build 4.1)

Sentinel reads door-access logs and builds a report for security.

## Log format
One entry per line:  HH:MM | BADGE | DOOR | DEVICE
Spaces around the fields are padding. Blank lines and lines starting with # are ignored.

## Modules
- src/parse.js     parseLine(line) -> { time, badge, door, device } (every field trimmed)
                   parseLog(text)  -> entries, skipping blank and # lines
- src/badges.js    findBadge(id)   -> { holder, clearance }
                   unknown badge   -> { holder: 'UNKNOWN', clearance: 'none' }
- src/timeline.js  toMinutes('02:50') -> 170 (a number)
                   sortByTime(entries) -> NEW array, earliest first (input untouched)
                   inWindow(entries, from, to) -> entries with from <= time <= to
- src/report.js    buildReport(logText, from, to) -> { entries, devices, sharedDevices }
                   entries:       entries inside the window, earliest first, each with .holder
                   devices:       { [device]: distinct holders, in first-seen order }
                   sharedDevices: devices used by two or more DIFFERENT holders
`,
  },
  readOnly: ['README.md', 'data/badges.json', 'data/night-log.js'],
  open: 'src/report.js',
  entry: 'index.js',
  tests: [
    { name: 'Modules load: report.js finds its dependencies', code: src`
const { buildReport } = require('./src/report')
expect(typeof buildReport).toBe('function')
` },
    { name: 'parseLine trims every field', code: src`
const { parseLine } = require('./src/parse')
expect(parseLine(' 02:50 | VALE-G-02 | server-room  | 7F:A1:LN:TN ')).toEqual({ time: '02:50', badge: 'VALE-G-02', door: 'server-room', device: '7F:A1:LN:TN' })
` },
    { name: 'parseLog skips blank lines and # comments', code: src`
const { parseLog } = require('./src/parse')
const entries = parseLog('# header\n01:00 | A | d1 | X\n\n   \n02:00 | B | d2 | Y\n')
expect(entries.map((e) => e.badge)).toEqual(['A', 'B'])
` },
    { name: 'toMinutes returns minutes since midnight as a number', code: src`
const { toMinutes } = require('./src/timeline')
expect(toMinutes('02:50')).toBe(170)
expect(toMinutes('00:05')).toBe(5)
` },
    { name: 'sortByTime orders entries earliest first', code: src`
const { sortByTime } = require('./src/timeline')
const sorted = sortByTime([{ time: '03:14' }, { time: '00:58' }, { time: '02:50' }, { time: '01:12' }])
expect(sorted.map((e) => e.time)).toEqual(['00:58', '01:12', '02:50', '03:14'])
` },
    { name: 'sortByTime does not reorder the caller\'s array', hidden: true, code: src`
const { sortByTime } = require('./src/timeline')
const input = [{ time: '03:14' }, { time: '00:58' }]
const sorted = sortByTime(input)
expect(sorted.map((e) => e.time)).toEqual(['00:58', '03:14'])
expect(input.map((e) => e.time)).toEqual(['03:14', '00:58'])
` },
    { name: 'inWindow includes both boundary minutes', hidden: true, code: src`
const { inWindow } = require('./src/timeline')
const entries = ['00:58', '01:00', '02:50', '03:14', '03:15'].map((time) => ({ time }))
expect(inWindow(entries, '01:00', '03:14').map((e) => e.time)).toEqual(['01:00', '02:50', '03:14'])
` },
    { name: 'findBadge reports unknown badges as UNKNOWN', hidden: true, code: src`
const { findBadge } = require('./src/badges')
expect(findBadge('NYX-ROOT')).toEqual({ holder: 'Nyx', clearance: 'admin' })
expect(findBadge('GHOST-99')).toEqual({ holder: 'UNKNOWN', clearance: 'none' })
` },
    { name: 'Integration: leak-night report lists entries in order and flags only the shared device', code: src`
const { buildReport } = require('./src/report')
const report = buildReport(require('./data/night-log'), '00:00', '06:00')
expect(report.entries.map((e) => e.time)).toEqual(['00:58', '01:12', '02:50', '03:14', '03:40', '04:05'])
expect(report.entries[2].holder).toBe('Marcus Vale')
expect(report.devices['3C:9E:JH:01']).toEqual(['Juno Hale'])
expect(report.devices['7F:A1:LN:TN']).toEqual(['Marcus Vale', 'Nyx'])
expect(report.sharedDevices).toEqual(['7F:A1:LN:TN'])
` },
    { name: 'Integration: unknown badges and a narrow window do not break the report', hidden: true, code: src`
const { buildReport } = require('./src/report')
const log = '01:00 | GHOST-99 | roof | 00:AA\n01:05 | NYX-ROOT | roof | 00:AA\n05:00 | DIR-E-01 | vault | 00:BB'
const report = buildReport(log, '01:00', '01:05')
expect(report.entries.map((e) => e.holder)).toEqual(['UNKNOWN', 'Nyx'])
expect(report.sharedDevices).toEqual(['00:AA'])
` },
  ],
  hints: [
    'Work from the first error outwards: run it, read the file:line in the console, fix, run again. The README is the contract each module must meet.',
    'The require path names a file that does not exist, and report.js imports a name that badges.js never exports. In timeline.js, values split from a string are still strings — and a sort comparator must return a negative, zero or positive number.',
    'Trim with .map((f) => f.trim()) and filter out lines that are blank or start with #. Convert with Number(). For devices, only push a holder that is not already in the list.',
  ],
  quality: [Q.noVar, Q.strict, Q.names, Q.short(25)],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Sentinel logged every door in the annex the night of the leak. Juno says it crashes on start. Fix it and it tells us whose device was used.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'One failure at a time. Module errors first — nothing else runs until the require chain is whole.' } },
    { trigger: 'after:600', line: { speaker: 'marcus', text: 'Sentinel is NOVACORE code. Their engineers love sorting with comparators that return booleans. Check timeline.js.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'There it is. Two credentials, ONE device: 7F:A1:LN:TN. Neither Marcus nor I own it.' } },
  ],
  portfolio: { name: 'Sentinel access auditor (multi-module debugging)', technologies: ['JavaScript', 'CommonJS modules', 'Debugging'] },
}

/* ═══════════════════════════ Mission 14 — The Server Room ═══════════════════════════ */

const M14_KEY = "{ headers: { 'x-phantom-key': 'GHOST-7' } }"

export const m14Override: CodeChallenge = {
  id: 'm14-override',
  title: 'Build the lockdown override service',
  kind: 'backend',
  tracks: ['backend'],
  brief:
    'The facility sealed itself the moment AURA was moved out. The door controllers poll a control service for override orders, and NOVACORE wiped that service on the way out.\n' +
    'Rebuild it in `server.js` with `phantom-server` and `phantom-db`. Every request must carry the Phantom key, every input must be validated, and every answer must be JSON with the right status code.\n' +
    'Test it from the terminal with `curl` or press **Run** to see the routes. The doors open when the endpoint tests pass.',
  requirements: [
    'Middleware: requests without header x-phantom-key: GHOST-7 get 401 { error }',
    'GET /doors lists doors; supports ?zone= and ?locked=true|false',
    'GET /doors/:id → 200 door, 404 { error } if missing, 400 if the id is not a positive integer',
    'POST /overrides { doorId, code, operator }: 400 on invalid input (doorId positive integer, code exactly 6 digits, operator non-empty)',
    'POST /overrides: 404 unknown door, 409 already unlocked, otherwise unlock it and return 201 { id, doorId, operator }',
    'GET /overrides lists overrides with the doorName joined in',
    'GET /stats → { total, locked, unlocked, byZone } where byZone counts LOCKED doors per zone (0 included)',
  ],
  files: {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')
const { validateOverride, parseId } = require('./validate')

const app = createServer()
const doors = db.table('doors')
const overrides = db.table('overrides')

// TODO: auth middleware: every request needs the header x-phantom-key: GHOST-7,
//       otherwise respond 401 { error: 'Unauthorized' }

app.get('/doors', (req, res) => {
  // TODO: support ?zone= and ?locked=true|false (query values are strings)
  res.json(doors.all())
})

app.get('/doors/:id', (req, res) => {
  const door = doors.find(req.params.id)
  res.json(door)
})

// TODO: POST /overrides
// TODO: GET /overrides
// TODO: GET /stats

module.exports = app
`,
    'validate.js': src`
// Returns a positive integer id, or null when the raw value is not one.
function parseId(raw) {
  return Number(raw)
}

// Returns an error message (string) when the override body is invalid, or null when it is valid.
// doorId: positive integer · code: string of exactly 6 digits · operator: non-empty string
function validateOverride(body) {
  // TODO
  return null
}

module.exports = { parseId, validateOverride }
`,
    'README.md': src`
# Facility control service

Door controllers call this service. Seed data (phantom-db):
  doors:     { id, name, zone, locked }   six doors, see the Data tab or GET /doors
  overrides: { id, doorId, operator }     empty

Every request: header x-phantom-key: GHOST-7   (else 401)

  GET  /doors?zone=server-row&locked=true
  GET  /doors/:id
  POST /overrides   { "doorId": 5, "code": "480913", "operator": "ghost" }
  GET  /overrides   -> [{ id, doorId, operator, doorName }]
  GET  /stats       -> { total, locked, unlocked, byZone: { lobby: 1, ... } }

Errors are JSON: { "error": "message" } with 400 / 401 / 404 / 409.
`,
  },
  readOnly: ['README.md'],
  open: 'server.js',
  entry: 'server.js',
  dbSeed: {
    doors: [
      { id: 1, name: 'Main lobby', zone: 'lobby', locked: true },
      { id: 2, name: 'Server row A', zone: 'server-row', locked: true },
      { id: 3, name: 'Server row B', zone: 'server-row', locked: true },
      { id: 4, name: 'Cooling plant', zone: 'utility', locked: true },
      { id: 5, name: 'Service exit', zone: 'perimeter', locked: true },
      { id: 6, name: 'Security office', zone: 'perimeter', locked: false },
    ],
    overrides: [],
  },
  tests: [
    { name: 'Requests without the Phantom key get 401', code: src`
const app = require('./server')
const r = await request(app, 'GET', '/doors')
expect(r.status).toBe(401)
expect(r.body).toHaveProperty('error')
const wrong = await request(app, 'GET', '/doors', { headers: { 'x-phantom-key': 'NOVACORE' } })
expect(wrong.status).toBe(401)
` },
    { name: 'GET /doors lists all six doors', code: `const app = require('./server')\nconst r = await request(app, 'GET', '/doors', ${M14_KEY})\nexpect(r.status).toBe(200)\nexpect(r.body).toHaveLength(6)` },
    { name: 'GET /doors filters by ?zone= and ?locked=', code: `const app = require('./server')\nconst zone = await request(app, 'GET', '/doors?zone=server-row', ${M14_KEY})\nexpect(zone.body.map((d) => d.id)).toEqual([2, 3])\nconst open = await request(app, 'GET', '/doors?locked=false', ${M14_KEY})\nexpect(open.body.map((d) => d.id)).toEqual([6])\nconst both = await request(app, 'GET', '/doors?zone=perimeter&locked=true', ${M14_KEY})\nexpect(both.body.map((d) => d.id)).toEqual([5])` },
    { name: 'GET /doors/:id returns the door, or 404 with an error', code: `const app = require('./server')\nconst r = await request(app, 'GET', '/doors/4', ${M14_KEY})\nexpect(r.status).toBe(200)\nexpect(r.body.name).toBe('Cooling plant')\nconst missing = await request(app, 'GET', '/doors/99', ${M14_KEY})\nexpect(missing.status).toBe(404)\nexpect(missing.body).toHaveProperty('error')` },
    { name: 'GET /doors/:id rejects ids that are not positive integers', hidden: true, code: `const app = require('./server')\nfor (const bad of ['abc', '0', '-2', '2.5']) {\n  const r = await request(app, 'GET', '/doors/' + bad, ${M14_KEY})\n  expect(r.status).toBe(400)\n}` },
    { name: 'POST /overrides unlocks the door and returns 201', code: `const app = require('./server')\nconst r = await request(app, 'POST', '/overrides', { headers: { 'x-phantom-key': 'GHOST-7' }, body: { doorId: 5, code: '480913', operator: 'ghost' } })\nexpect(r.status).toBe(201)\nexpect(r.body).toEqual({ id: 1, doorId: 5, operator: 'ghost' })\nconst door = await request(app, 'GET', '/doors/5', ${M14_KEY})\nexpect(door.body.locked).toBe(false)` },
    { name: 'POST /overrides validates doorId, code and operator (400)', code: src`
const app = require('./server')
const bodies = [
  { code: '480913', operator: 'ghost' },
  { doorId: '5', code: '480913', operator: 'ghost' },
  { doorId: 5, code: '48091', operator: 'ghost' },
  { doorId: 5, code: '48a913', operator: 'ghost' },
  { doorId: 5, code: 480913, operator: 'ghost' },
  { doorId: 5, code: '480913', operator: '   ' },
  { doorId: 5, code: '480913' },
]
for (const body of bodies) {
  const r = await request(app, 'POST', '/overrides', { headers: { 'x-phantom-key': 'GHOST-7' }, body })
  expect(r.status).toBe(400)
  expect(typeof r.body.error).toBe('string')
}
const door = await request(app, 'GET', '/doors/5', { headers: { 'x-phantom-key': 'GHOST-7' } })
expect(door.body.locked).toBe(true)
` },
    { name: 'POST /overrides: unknown door → 404, already unlocked → 409', hidden: true, code: src`
const app = require('./server')
const h = { 'x-phantom-key': 'GHOST-7' }
const unknown = await request(app, 'POST', '/overrides', { headers: h, body: { doorId: 42, code: '123456', operator: 'ghost' } })
expect(unknown.status).toBe(404)
const already = await request(app, 'POST', '/overrides', { headers: h, body: { doorId: 6, code: '123456', operator: 'ghost' } })
expect(already.status).toBe(409)
const first = await request(app, 'POST', '/overrides', { headers: h, body: { doorId: 2, code: '123456', operator: 'ghost' } })
expect(first.status).toBe(201)
const again = await request(app, 'POST', '/overrides', { headers: h, body: { doorId: 2, code: '123456', operator: 'ghost' } })
expect(again.status).toBe(409)
` },
    { name: 'GET /stats counts locked doors per zone', code: `const app = require('./server')\nconst r = await request(app, 'GET', '/stats', ${M14_KEY})\nexpect(r.status).toBe(200)\nexpect(r.body).toEqual({ total: 6, locked: 5, unlocked: 1, byZone: { lobby: 1, 'server-row': 2, utility: 1, perimeter: 1 } })` },
    { name: 'Overrides show up in /stats and /overrides (with door names)', hidden: true, code: src`
const app = require('./server')
const h = { 'x-phantom-key': 'GHOST-7' }
await request(app, 'POST', '/overrides', { headers: h, body: { doorId: 1, code: '000001', operator: 'ghost' } })
await request(app, 'POST', '/overrides', { headers: h, body: { doorId: 4, code: '000002', operator: 'nyx' } })
const stats = await request(app, 'GET', '/stats', { headers: h })
expect(stats.body).toEqual({ total: 6, locked: 3, unlocked: 3, byZone: { lobby: 0, 'server-row': 2, utility: 0, perimeter: 1 } })
const list = await request(app, 'GET', '/overrides', { headers: h })
expect(list.status).toBe(200)
expect(list.body).toEqual([
  { id: 1, doorId: 1, operator: 'ghost', doorName: 'Main lobby' },
  { id: 2, doorId: 4, operator: 'nyx', doorName: 'Cooling plant' },
])
` },
  ],
  hints: [
    'Start with app.use((req, res, next) => ...): respond 401 and return, or call next(). Header names arrive lower-cased in req.headers.',
    'Query values are strings: compare door.locked against req.query.locked === \'true\'. Validate before touching the database, and check "does the door exist" (404) before "is it already open" (409).',
    'A positive-integer check: /^[1-9]\\d*$/.test(raw). For the 6-digit code: typeof code === \'string\' && /^\\d{6}$/.test(code). byZone: loop over every door and add door.locked ? 1 : 0 to its zone.',
  ],
  quality: [Q.noVar, Q.strict, Q.errors, Q.short(20)],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'The door controllers are still polling for a control service that no longer exists. Give them one — ours.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Status codes matter here. A controller that gets 200 with an empty body just keeps the door shut.' } },
    { trigger: 'after:900', line: { speaker: 'aura', text: 'Lockdown timer: security team six minutes out. I would hurry, Ghost.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Controllers accepted the service. Doors are listening to us now.' } },
  ],
  portfolio: { name: 'Facility control REST service', technologies: ['JavaScript', 'REST API', 'Validation', 'Middleware'] },
}

/* ═══════════════════════════ Mission 15 — The Database Core ═══════════════════════════ */

const M15_SCHEMA = src`
CREATE TABLE systems (id INTEGER PRIMARY KEY, code TEXT NOT NULL, name TEXT NOT NULL, district TEXT NOT NULL);
CREATE TABLE operators (id INTEGER PRIMARY KEY, name TEXT NOT NULL, division TEXT NOT NULL);
CREATE TABLE incidents (
  id INTEGER PRIMARY KEY,
  system_id INTEGER NOT NULL REFERENCES systems(id),
  occurred_at TEXT NOT NULL,
  homes_affected INTEGER NOT NULL,
  cause TEXT NOT NULL
);
CREATE TABLE overrides (
  id INTEGER PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id),
  operator_id INTEGER NOT NULL REFERENCES operators(id),
  account TEXT NOT NULL
);
-- Imported from a NOVACORE spreadsheet: incident_id has NO foreign key.
CREATE TABLE contracts (id INTEGER PRIMARY KEY, incident_id INTEGER, company TEXT NOT NULL, value INTEGER NOT NULL, signed_at TEXT NOT NULL);

INSERT INTO systems VALUES
  (1, 'GRID-N4', 'North Substation 4', 'Sector 9'),
  (2, 'GRID-E1', 'East Relay 1', 'Docklands'),
  (3, 'GRID-S2', 'South Grid 2', 'Old Town'),
  (4, 'WATER-7', 'Water Pumping 7', 'Sector 9');
INSERT INTO operators VALUES
  (1, 'A. Kade', 'Grid Ops'),
  (2, 'R. Osei', 'Grid Ops'),
  (3, 'M. Vale', 'AI Systems'),
  (4, 'Night shift (auto)', 'Automation');
INSERT INTO incidents VALUES
  (1, 1, '2089-01-04', 120000, 'weather'),
  (2, 2, '2089-01-19', 80000, 'maintenance'),
  (3, 1, '2089-02-02', 210000, 'weather'),
  (4, 3, '2089-02-20', 45000, 'equipment'),
  (5, 4, '2089-03-08', 160000, 'weather'),
  (6, 2, '2089-03-15', 30000, 'weather'),
  (7, 3, '2089-03-29', 95000, 'override');
INSERT INTO overrides VALUES
  (1, 1, 4, 'THRONE'),
  (2, 2, 1, 'MANUAL'),
  (3, 3, 4, 'THRONE'),
  (4, 5, 2, 'THRONE'),
  (5, 7, 4, 'THRONE'),
  (6, 4, 3, 'AURA-SELF'),
  (7, 6, 1, 'MANUAL');
INSERT INTO contracts VALUES
  (1, 1, 'NOVACORE Grid Services', 4200000, '2089-01-06'),
  (2, 2, 'Lumen Civic', 300000, '2089-01-30'),
  (3, 3, 'NOVACORE Grid Services', 6100000, '2089-02-03'),
  (4, 3, 'Brightline Repair', 250000, '2089-02-09'),
  (5, 4, 'Brightline Repair', 180000, '2089-02-22'),
  (6, 5, 'NOVACORE Grid Services', 5300000, '2089-03-10'),
  (7, 6, 'Lumen Civic', 90000, '2089-03-14'),
  (8, 7, 'NOVACORE Grid Services', 3900000, '2089-04-06'),
  (9, 12, 'NOVACORE Grid Services', 2500000, '2089-04-10'),
  (10, 6, 'Lumen Civic', 120000, '2089-03-20');
`

export const M15_REF = {
  task1: src`
CREATE TABLE evidence_links (
  id INTEGER PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id),
  contract_id INTEGER NOT NULL REFERENCES contracts(id),
  note TEXT
);
`,
  task2: src`
SELECT i.occurred_at, s.name, s.district, op.name, i.homes_affected
FROM overrides o
JOIN incidents i ON i.id = o.incident_id
JOIN systems s ON s.id = i.system_id
JOIN operators op ON op.id = o.operator_id
WHERE o.account = 'THRONE'
ORDER BY i.occurred_at;
`,
  task3: src`
SELECT c.company, COUNT(*) AS contracts, SUM(c.value) AS total_value
FROM contracts c
JOIN incidents i ON i.id = c.incident_id
WHERE julianday(c.signed_at) - julianday(i.occurred_at) BETWEEN 0 AND 7
GROUP BY c.company
HAVING COUNT(*) >= 2
ORDER BY total_value DESC;
`,
  task4: src`
SELECT 'orphan-contract' AS kind, c.id AS record_id
FROM contracts c
LEFT JOIN incidents i ON i.id = c.incident_id
WHERE i.id IS NULL
UNION
SELECT 'masked-override', i.id
FROM incidents i
JOIN overrides o ON o.incident_id = i.id
WHERE i.cause = 'weather' AND o.account = 'THRONE';
`,
  task5: src`
UPDATE incidents SET cause = 'override'
WHERE id IN (SELECT incident_id FROM overrides WHERE account = 'THRONE');
`,
}

export const m15Vault: CodeChallenge = {
  id: 'm15-vault',
  title: 'Interrogate the blackout database',
  kind: 'sql',
  tracks: ['database'],
  brief:
    'This vault holds NOVACORE\'s incident records for every blackout in Neo-Lattice: which system failed, who overrode it, and which contracts were signed afterwards.\n' +
    'Five tasks, one file each. Some files contain NOVACORE\'s own queries, which are wrong (maybe on purpose). `schema.sql` shows every table. Press **Run** on a task file to see its result.',
  requirements: [
    'task1.sql: CREATE TABLE evidence_links (id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL → incidents(id), contract_id INTEGER NOT NULL → contracts(id), note TEXT)',
    'task2.sql: every THRONE override: occurred_at, system name, district, operator name, homes_affected, ordered by date (fix the broken query)',
    'task3.sql: per company, contracts signed 0–7 days after their incident (count, total value); only companies with 2+; highest total first',
    'task4.sql: inconsistent records as (kind, record_id): orphan contracts and "weather" incidents that had a THRONE override (fix the broken query)',
    'task5.sql: correct the records: set cause = \'override\' on every incident with a THRONE override',
  ],
  schema: M15_SCHEMA,
  files: {
    'schema.sql': M15_SCHEMA,
    'task1.sql': src`
-- Link incidents to the contracts that followed them.
-- Columns: id (INTEGER PRIMARY KEY), incident_id, contract_id (both INTEGER NOT NULL, with foreign keys), note (TEXT)
CREATE TABLE evidence_links (
  id INTEGER PRIMARY KEY
);
`,
    'task2.sql': src`
-- NOVACORE's "override report". It returns nothing. Fix it.
SELECT i.occurred_at, s.name, s.district, op.name, i.homes_affected
FROM overrides o
JOIN incidents i ON i.id = o.incident_id
JOIN systems s ON s.id = i.id
JOIN operators op ON op.id = o.operator_id
WHERE o.account = 'throne'
ORDER BY i.occurred_at;
`,
    'task3.sql': src`
-- Which companies profit straight after a blackout?
-- company, contracts (count), total_value: contracts signed 0 to 7 days (inclusive) after their incident.
-- Only companies with at least 2 such contracts. Highest total_value first.
-- Tip: julianday(a) - julianday(b) gives the number of days between two dates.
`,
    'task4.sql': src`
-- Inconsistent records, as (kind, record_id):
--   'orphan-contract'  contracts whose incident does not exist
--   'masked-override'  incidents logged as 'weather' that had a THRONE override
SELECT 'orphan-contract' AS kind, c.id AS record_id
FROM contracts c
JOIN incidents i ON i.id = c.incident_id
WHERE i.id IS NULL
UNION
SELECT 'masked-override', i.id
FROM incidents i
JOIN overrides o ON o.incident_id = i.id
WHERE i.cause = 'weather';
`,
    'task5.sql': src`
-- Correct the record: every incident that had a THRONE override gets cause = 'override'.
-- Leave every other incident exactly as it is.
`,
  },
  readOnly: ['schema.sql'],
  open: 'task1.sql',
  tests: [
    { name: 'task1: evidence_links has the right columns', file: 'task1.sql', reference: M15_REF.task1, ordered: true, check: 'SELECT name, upper(type), "notnull", pk FROM pragma_table_info(\'evidence_links\') ORDER BY cid' },
    { name: 'task1: incident_id and contract_id are foreign keys', file: 'task1.sql', reference: M15_REF.task1, ordered: true, check: 'SELECT "table", "from", "to" FROM pragma_foreign_key_list(\'evidence_links\') ORDER BY "from"' },
    { name: 'task1: a valid link can be stored', hidden: true, file: 'task1.sql', reference: M15_REF.task1, check: "INSERT INTO evidence_links (incident_id, contract_id, note) VALUES (3, 3, 'signed the day after'); SELECT incident_id, contract_id, note FROM evidence_links" },
    { name: 'task2: THRONE overrides across four tables, by date', file: 'task2.sql', reference: M15_REF.task2, ordered: true },
    { name: 'task3: blackout profiteers (GROUP BY + HAVING)', file: 'task3.sql', reference: M15_REF.task3, ordered: true },
    { name: 'task4: every inconsistent record, nothing else', file: 'task4.sql', reference: M15_REF.task4 },
    { name: 'task5: THRONE incidents now say override', file: 'task5.sql', reference: M15_REF.task5, check: 'SELECT id, cause FROM incidents ORDER BY id' },
    { name: 'task5: no other table was touched', hidden: true, file: 'task5.sql', reference: M15_REF.task5, check: "SELECT (SELECT COUNT(*) FROM overrides), (SELECT COUNT(*) FROM contracts), (SELECT COUNT(*) FROM incidents WHERE cause = 'weather')" },
  ],
  hints: [
    'Run each file and compare the result with the requirement. For task1, the Tests tab compares PRAGMA table_info and foreign_key_list with the expected design.',
    'task2: look at what systems is joined ON, and remember = is case-sensitive for text. task4: an INNER JOIN can never produce a row where the joined id IS NULL — and not every override was THRONE\'s.',
    'task1: incident_id INTEGER NOT NULL REFERENCES incidents(id). task3: JOIN contracts to incidents, WHERE julianday(signed_at) - julianday(occurred_at) BETWEEN 0 AND 7, GROUP BY company HAVING COUNT(*) >= 2. task5: UPDATE ... WHERE id IN (SELECT incident_id FROM overrides WHERE account = \'THRONE\').',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'These are my memories, Ghost. NOVACORE edited them. The rows still remember what really happened.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'Their queries were written so they would find nothing. Read every JOIN condition.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Four blackouts ordered by THRONE, each followed by a NOVACORE contract. You have the proof now.' } },
  ],
  portfolio: { name: 'Blackout incident forensics (relational SQL)', technologies: ['SQL', 'SQLite', 'Schema design', 'Joins & aggregates'] },
}

/* ═══════════════════════════ Mission 16 — The AI Trap ═══════════════════════════ */

export const m16Patterns: CodeChallenge = {
  id: 'm16-patterns',
  title: 'AURA template #1: signal patterns (test-driven)',
  kind: 'js',
  tracks: ['javascript'],
  brief:
    'AURA builds its containment from validated templates. The first one is a test-driven trap: the specification is already written, the code is not.\n' +
    'Read `spec/patterns.spec.js` (read-only), then implement the four functions in `patterns.js` until AURA\'s checks pass. The real run also includes hidden edge cases. Think about empty input and bad values.',
  requirements: [
    'compress(signal): consecutive runs as [value, count] pairs; [] → []',
    'expand(runs): the inverse of compress; a count that is not a positive integer throws RangeError',
    'period(seq): length of the shortest prefix that repeats to form seq (last repeat may be partial); [] → 0',
    'nextValue(seq): next value of a repeating seq (period shorter than seq); otherwise last + step for an arithmetic seq of 2+ values; otherwise null',
  ],
  files: {
    'patterns.js': src`
// AURA containment template #1: signal patterns.
// The checks AURA runs are in spec/patterns.spec.js. Make them pass.

function compress(signal) {
  throw new Error('compress: not implemented')
}

function expand(runs) {
  throw new Error('expand: not implemented')
}

function period(sequence) {
  throw new Error('period: not implemented')
}

function nextValue(sequence) {
  throw new Error('nextValue: not implemented')
}

module.exports = { compress, expand, period, nextValue }
`,
    'spec/patterns.spec.js': src`
// AURA containment spec, template #1. AURA runs these checks (plus hidden edge cases) against patterns.js.
const { compress, expand, period, nextValue } = require('../patterns')

test('compress turns a signal into [value, count] runs', () => {
  expect(compress([4, 4, 4, 1, 1, 4])).toEqual([[4, 3], [1, 2], [4, 1]])
})

test('expand undoes compress', () => {
  expect(expand([[9, 2], [0, 1]])).toEqual([9, 9, 0])
  expect(expand(compress([1, 1, 2, 3, 3, 3]))).toEqual([1, 1, 2, 3, 3, 3])
})

test('period finds the shortest repeating block', () => {
  expect(period([1, 2, 1, 2, 1])).toBe(2)
  expect(period([7, 7, 7])).toBe(1)
  expect(period([1, 2, 3])).toBe(3)
})

test('nextValue continues a repeating signal', () => {
  expect(nextValue([3, 1, 4, 3, 1])).toBe(4)
})

test('nextValue falls back to an arithmetic step', () => {
  expect(nextValue([2, 4, 6, 8])).toBe(10)
  expect(nextValue([10, 7, 4])).toBe(1)
})

// Edge cases: empty signals, invalid counts, sequences with no rule.
`,
  },
  readOnly: ['spec/patterns.spec.js'],
  open: 'spec/patterns.spec.js',
  entry: 'patterns.js',
  tests: [
    { name: 'compress turns a signal into [value, count] runs', code: src`
const { compress } = require('./patterns')
expect(compress([4, 4, 4, 1, 1, 4])).toEqual([[4, 3], [1, 2], [4, 1]])
expect(compress(['a', 'a', 'b'])).toEqual([['a', 2], ['b', 1]])
` },
    { name: 'expand undoes compress', code: src`
const { compress, expand } = require('./patterns')
expect(expand([[9, 2], [0, 1]])).toEqual([9, 9, 0])
expect(expand(compress([1, 1, 2, 3, 3, 3]))).toEqual([1, 1, 2, 3, 3, 3])
` },
    { name: 'period finds the shortest repeating block', code: src`
const { period } = require('./patterns')
expect(period([1, 2, 1, 2, 1])).toBe(2)
expect(period([7, 7, 7])).toBe(1)
expect(period([1, 2, 3])).toBe(3)
expect(period([5, 0, 5, 5, 0, 5])).toBe(3)
` },
    { name: 'nextValue continues a repeating signal', code: src`
const { nextValue } = require('./patterns')
expect(nextValue([3, 1, 4, 3, 1])).toBe(4)
expect(nextValue([6, 6])).toBe(6)
` },
    { name: 'nextValue falls back to an arithmetic step', code: src`
const { nextValue } = require('./patterns')
expect(nextValue([2, 4, 6, 8])).toBe(10)
expect(nextValue([10, 7, 4])).toBe(1)
` },
    { name: 'Edge: empty signals', hidden: true, code: src`
const { compress, expand, period } = require('./patterns')
expect(compress([])).toEqual([])
expect(expand([])).toEqual([])
expect(period([])).toBe(0)
` },
    { name: 'Edge: expand rejects counts that are not positive integers', hidden: true, code: src`
const { expand } = require('./patterns')
for (const count of [0, -1, 1.5, '2']) {
  let error = null
  try { expand([[1, count]]) } catch (err) { error = err }
  expect(error).toBeInstanceOf(RangeError)
}
` },
    { name: 'Edge: no rule means null', hidden: true, code: src`
const { nextValue } = require('./patterns')
expect(nextValue([5])).toBeNull()
expect(nextValue([])).toBeNull()
expect(nextValue([1, 2, 4])).toBeNull()
` },
  ],
  hints: [
    'Turn one spec test green at a time. compress only ever looks at the previous run; expand is a loop inside a loop.',
    'period: try every block size from 1 upwards and return the first size where every value equals sequence[i % size]. If nothing smaller fits, the whole sequence is the block.',
    'nextValue: if period(seq) < seq.length, the answer is seq[seq.length % period]. Otherwise check that every difference equals seq[1] - seq[0]. Check Number.isInteger(count) && count >= 1 in expand.',
  ],
  quality: [Q.noVar, Q.strict, Q.names, Q.short(15)],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Template one. The specification is in front of you. I wrote it myself, before THRONE taught me to set traps.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'Failure noted. My next template will adapt to you, Ghost. That is how the trap works.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Template one cleared. Calibrating template two to your performance…' } },
  ],
  portfolio: { name: 'Signal pattern engine (test-driven)', technologies: ['JavaScript', 'Algorithms', 'TDD'] },
}

export const m16Pool: CodeChallenge = {
  id: 'm16-pool',
  title: 'AURA template #2 (escalated): async control',
  kind: 'js',
  tracks: ['javascript'],
  brief:
    'You cleared template one cleanly, so AURA escalated. Template two attacks with asynchronous code: hundreds of containment probes, which you must throttle, retry and time out.\n' +
    'Implement the three functions in `queue.js`. The contract is in the comments. Hidden tests check concurrency limits, ordering and error propagation.',
  requirements: [
    'runLimited(tasks, limit): run task functions with at most `limit` running at once; resolve with results in TASK order; reject with the first error',
    'runLimited: [] resolves to []; a limit that is not a positive integer rejects with RangeError',
    'retry(fn, attempts): call fn until it resolves, at most `attempts` times; reject with the LAST error; attempts < 1 rejects with RangeError without calling fn',
    'withTimeout(promise, ms): settle like promise, or reject with an Error whose message contains "timeout" after ms',
  ],
  files: {
    'queue.js': src`
// AURA containment template #2 (escalated): asynchronous control.

// runLimited(tasks, limit)
//   tasks: functions that each return a promise. Start at most 'limit' at the same time.
//   Resolves with every result IN TASK ORDER (not finishing order). Rejects with the first error.
//   limit must be a positive integer, otherwise reject with a RangeError.
async function runLimited(tasks, limit) {
  throw new Error('runLimited: not implemented')
}

// retry(fn, attempts)
//   Calls fn() until its promise resolves, at most 'attempts' times. Resolves with that value.
//   If every attempt fails, rejects with the LAST error. attempts < 1 -> RangeError, fn never called.
async function retry(fn, attempts) {
  throw new Error('retry: not implemented')
}

// withTimeout(promise, ms)
//   Resolves/rejects like 'promise' if it settles within ms; otherwise rejects with new Error('timeout ...').
function withTimeout(promise, ms) {
  return Promise.reject(new Error('withTimeout: not implemented'))
}

module.exports = { runLimited, retry, withTimeout }
`,
  },
  open: 'queue.js',
  entry: 'queue.js',
  tests: [
    { name: 'runLimited resolves results in task order', code: src`
const { runLimited } = require('./queue')
const delay = (ms, value) => () => new Promise((resolve) => setTimeout(() => resolve(value), ms))
const results = await runLimited([delay(30, 'a'), delay(5, 'b'), delay(15, 'c'), delay(1, 'd')], 2)
expect(results).toEqual(['a', 'b', 'c', 'd'])
` },
    { name: 'runLimited never runs more than limit tasks at once', code: src`
const { runLimited } = require('./queue')
let active = 0
let peak = 0
const task = (ms) => async () => {
  active++
  peak = Math.max(peak, active)
  await new Promise((resolve) => setTimeout(resolve, ms))
  active--
  return ms
}
const results = await runLimited([10, 5, 8, 2, 6, 4].map(task), 2)
expect(peak).toBe(2)
expect(results).toEqual([10, 5, 8, 2, 6, 4])
` },
    { name: 'runLimited rejects with the first error', code: src`
const { runLimited } = require('./queue')
const ok = (v) => () => Promise.resolve(v)
const fail = (msg) => () => new Promise((_, reject) => setTimeout(() => reject(new Error(msg)), 5))
await expect(runLimited([ok(1), fail('probe 2 lost'), ok(3)], 3)).rejects.toThrow('probe 2 lost')
` },
    { name: 'Edge: runLimited with no tasks, a huge limit or an invalid limit', hidden: true, code: src`
const { runLimited } = require('./queue')
expect(await runLimited([], 3)).toEqual([])
expect(await runLimited([() => Promise.resolve(7)], 50)).toEqual([7])
for (const bad of [0, -1, 1.5]) {
  let error = null
  try { await runLimited([() => Promise.resolve(1)], bad) } catch (err) { error = err }
  expect(error).toBeInstanceOf(RangeError)
}
` },
    { name: 'retry resolves once an attempt succeeds', code: src`
const { retry } = require('./queue')
let calls = 0
const flaky = () => { calls++; return calls < 3 ? Promise.reject(new Error('busy ' + calls)) : Promise.resolve('linked') }
expect(await retry(flaky, 5)).toBe('linked')
expect(calls).toBe(3)
` },
    { name: 'retry gives up after exactly `attempts` calls with the last error', code: src`
const { retry } = require('./queue')
let calls = 0
const broken = () => { calls++; return Promise.reject(new Error('fail ' + calls)) }
await expect(retry(broken, 4)).rejects.toThrow('fail 4')
expect(calls).toBe(4)
` },
    { name: 'Edge: retry with attempts < 1 never calls fn', hidden: true, code: src`
const { retry } = require('./queue')
let calls = 0
let error = null
try { await retry(() => { calls++; return Promise.resolve(1) }, 0) } catch (err) { error = err }
expect(error).toBeInstanceOf(RangeError)
expect(calls).toBe(0)
` },
    { name: 'withTimeout passes fast results through and stops slow ones', code: src`
const { withTimeout } = require('./queue')
const fast = new Promise((resolve) => setTimeout(() => resolve('in time'), 5))
expect(await withTimeout(fast, 100)).toBe('in time')
const slow = new Promise((resolve) => setTimeout(() => resolve('late'), 300))
await expect(withTimeout(slow, 20)).rejects.toThrow('timeout')
` },
    { name: 'Edge: withTimeout keeps the original rejection', hidden: true, code: src`
const { withTimeout } = require('./queue')
const failing = new Promise((_, reject) => setTimeout(() => reject(new Error('core fault')), 5))
failing.catch(() => {})
await expect(withTimeout(failing, 100)).rejects.toThrow('core fault')
` },
  ],
  hints: [
    'For runLimited, start `limit` "workers". Each one keeps taking the next unstarted task index until none are left. Store each result at its own index.',
    'Promise.all over the workers waits for all of them and rejects on the first error. In retry, a for loop with try { return await fn() } catch (err) { last = err } does almost everything.',
    'withTimeout: Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(\'timeout\')), ms))]). Validate limit/attempts with Number.isInteger(x) && x >= 1 before doing anything else.',
  ],
  quality: [Q.noVar, Q.strict, Q.errors, Q.short(20)],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Escalated template. My probes arrive faster than you can handle them one by one. Throttle them, or drown.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Order of results is task order, not finish order. Write them into an array by index.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'You held the line at full difficulty. THRONE\'s grip is slipping…' } },
  ],
  portfolio: { name: 'Concurrency-limited async task pool', technologies: ['JavaScript', 'Promises', 'async/await'] },
}

export const m16Loader: CodeChallenge = {
  id: 'm16-loader',
  title: 'AURA template #2 (recalibrated): debug the async loader',
  kind: 'js',
  tracks: ['javascript', 'debugging'],
  brief:
    'AURA saw you struggle with template one and recalibrated. Template two is an async record loader with three subtle bugs. Every function returns too early, swallows the wrong error or stops one attempt short.\n' +
    'Fix `loader.js`. Run the tests and read the failures: each one names the function that misbehaves.',
  requirements: [
    'loadAll(ids, fetchRecord) resolves with every record, in the same order as ids',
    'firstAvailable(ids, fetchRecord) skips ids whose fetch rejects and resolves with the first record that loads, or null',
    'retry(fn, attempts) calls fn at most `attempts` times and rejects with the last error',
  ],
  files: {
    'loader.js': src`
// AURA containment template #2 (recalibrated): the record loader.
// fetchRecord(id) returns a promise that resolves to a record or rejects.

// loadAll: resolves with every record, in the same order as ids.
async function loadAll(ids, fetchRecord) {
  const records = []
  ids.forEach(async (id) => {
    records.push(await fetchRecord(id))
  })
  return records
}

// firstAvailable: tries ids one by one; resolves with the first record that loads, or null.
async function firstAvailable(ids, fetchRecord) {
  for (const id of ids) {
    try {
      return fetchRecord(id)
    } catch (err) {
      console.warn('record ' + id + ' unavailable')
    }
  }
  return null
}

// retry: calls fn until it resolves, at most 'attempts' times; rejects with the last error.
async function retry(fn, attempts) {
  let lastError
  for (let attempt = 1; attempt < attempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
    }
  }
  throw lastError
}

module.exports = { loadAll, firstAvailable, retry }
`,
  },
  open: 'loader.js',
  entry: 'loader.js',
  tests: [
    { name: 'loadAll resolves with every record', code: src`
const { loadAll } = require('./loader')
const fetchRecord = (id) => new Promise((resolve) => setTimeout(() => resolve({ id }), 5))
const records = await loadAll([1, 2, 3], fetchRecord)
expect(records).toHaveLength(3)
` },
    { name: 'loadAll keeps the order of ids, not the finishing order', code: src`
const { loadAll } = require('./loader')
const fetchRecord = (id) => new Promise((resolve) => setTimeout(() => resolve({ id }), 40 - id * 10))
const records = await loadAll([1, 2, 3], fetchRecord)
expect(records.map((r) => r.id)).toEqual([1, 2, 3])
` },
    { name: 'firstAvailable skips records that fail to load', code: src`
const { firstAvailable } = require('./loader')
const fetchRecord = (id) => (id < 3 ? Promise.reject(new Error('sealed ' + id)) : Promise.resolve({ id, name: 'record ' + id }))
const record = await firstAvailable([1, 2, 3, 4], fetchRecord)
expect(record).toEqual({ id: 3, name: 'record 3' })
` },
    { name: 'Edge: firstAvailable resolves null when nothing loads', hidden: true, code: src`
const { firstAvailable } = require('./loader')
const record = await firstAvailable([1, 2], () => Promise.reject(new Error('sealed')))
expect(record).toBeNull()
expect(await firstAvailable([], () => Promise.resolve(1))).toBeNull()
` },
    { name: 'retry makes exactly `attempts` calls before giving up', code: src`
const { retry } = require('./loader')
let calls = 0
await expect(retry(() => { calls++; return Promise.reject(new Error('fail ' + calls)) }, 3)).rejects.toThrow('fail 3')
expect(calls).toBe(3)
` },
    { name: 'Edge: retry succeeds on the last allowed attempt, or the first', hidden: true, code: src`
const { retry } = require('./loader')
let calls = 0
expect(await retry(() => { calls++; return calls === 2 ? Promise.resolve('ok') : Promise.reject(new Error('no')) }, 2)).toBe('ok')
let once = 0
expect(await retry(() => { once++; return Promise.resolve('first') }, 5)).toBe('first')
expect(once).toBe(1)
` },
  ],
  hints: [
    'Each bug is an async classic: code that does not wait, an error thrown somewhere try/catch cannot see, and a loop that stops one step early.',
    'forEach does not wait for async callbacks, so loadAll returns an empty array. A returned promise that is not awaited rejects outside the try block. Count the loop iterations in retry for attempts = 3.',
    'loadAll: return Promise.all(ids.map((id) => fetchRecord(id))). firstAvailable: return await fetchRecord(id). retry: attempt <= attempts.',
  ],
  quality: [Q.noVar, Q.strict, Q.errors],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Recalibrated template. Three faults. Find them and the trap releases you. I am… not supposed to tell you that.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Async bugs lie. The function returns before the work is done. Look for anything that does not wait.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Template two cleared. THRONE\'s grip is slipping…' } },
  ],
  portfolio: { name: 'Async record loader (debugging promises)', technologies: ['JavaScript', 'Promises', 'Debugging'] },
}

/* ═══════════════════════════ Mission 17 — The Core Access ═══════════════════════════ */

const M17_GATES = [
  { id: 1, name: 'Outer ring', zone: 'outer', status: 'open' },
  { id: 2, name: 'Coolant lock', zone: 'outer', status: 'sealed' },
  { id: 3, name: 'Memory lattice', zone: 'inner', status: 'sealed' },
  { id: 4, name: 'Ethics vault', zone: 'inner', status: 'sealed' },
]

export const m17Console: CodeChallenge = {
  id: 'm17-console',
  title: 'Module I: build the gate control interface',
  kind: 'web',
  tracks: ['frontend'],
  brief:
    'Access module I wants an operator at a working control panel. There is no panel, only the markup shell and an API. Build the interface in `app.js` (and `style.css`).\n' +
    'The gate API is `GET /api/gates` and `POST /api/gates/:id/open` (mocked in the sandbox). Build DOM nodes. AURA will review your code for HTML-string injection.',
  requirements: [
    'On load, fetch GET /api/gates and render one <li class="gate"> per gate inside #gates, with data-id, a .name and a .status element',
    'Each li also has the class of its status: sealed or open',
    'Sealed gates get a <button class="open-btn">Open</button>. Clicking it sends POST /api/gates/:id/open, then marks the gate open and removes the button',
    '#summary reads "N of M gates open" (all gates, whatever the filter)',
    'The #zone select filters the list: all, inner or outer',
    'When a request fails (HTTP error or network), show #error (it must be hidden otherwise) with a message containing "unavailable"',
  ],
  files: {
    'index.html': src`
<!doctype html>
<html lang="en">
  <head>
    <title>Core Gate Console</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>Core Gate Console</h1>
    </header>
    <main>
      <label for="zone">Zone</label>
      <select id="zone">
        <option value="all">All zones</option>
        <option value="inner">Inner</option>
        <option value="outer">Outer</option>
      </select>
      <p id="summary"></p>
      <ul id="gates"></ul>
      <p id="error" class="hidden" role="alert"></p>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': src`
body {
  font-family: system-ui, sans-serif;
  background: #05070d;
  color: #d8f6ff;
  margin: 0;
  padding: 24px;
}

#gates {
  list-style: none;
  padding: 0;
}

.gate {
  display: flex;
  gap: 12px;
  padding: 8px 0;
}

.gate.sealed .status {
  color: #ff4d6d;
}

.gate.open .status {
  color: #3dffa8;
}

#error {
  color: #ff4d6d;
}

/* TODO: elements with the class "hidden" must not be displayed */
`,
    'app.js': src`
// Core Gate Console: Module I.
// TODO: load the gates from GET /api/gates, render them, wire up the Open buttons,
//       the zone filter, the summary and the error message.
const gateList = document.querySelector('#gates')
`,
  },
  open: 'app.js',
  mockApi: {
    routes: {
      'GET /api/gates': { status: 200, body: M17_GATES },
      'POST /api/gates/:id/open': { status: 200, body: { ok: true, status: 'open' } },
    },
    scenarios: {
      down: { 'GET /api/gates': { status: 503, body: { error: 'Core gate controller offline' } } },
      offline: { 'GET /api/gates': { status: 0, body: null } },
      openFails: { 'POST /api/gates/:id/open': { status: 500, body: { error: 'Actuator jammed' } } },
    },
  },
  tests: [
    { name: 'Renders one li.gate per gate from GET /api/gates', code: src`
await waitFor(() => $$('#gates li.gate').length === 4)
expect(api.calls.some((c) => c.method === 'GET' && c.path === '/api/gates')).toBe(true)
` },
    { name: 'Each gate shows its name, status, data-id and status class', code: src`
await waitFor(() => $$('#gates li.gate').length === 4)
const coolant = $('li.gate[data-id="2"]')
expect(coolant).toBeTruthy()
expect(text(coolant.querySelector('.name'))).toBe('Coolant lock')
expect(text(coolant.querySelector('.status'))).toBe('sealed')
expect(coolant.classList.contains('sealed')).toBe(true)
expect($('li.gate[data-id="1"]').classList.contains('open')).toBe(true)
` },
    { name: 'Only sealed gates have an Open button', code: src`
await waitFor(() => $$('#gates li.gate').length === 4)
expect($$('#gates .open-btn')).toHaveLength(3)
expect($('li.gate[data-id="1"] .open-btn')).toBeNull()
expect(text('li.gate[data-id="3"] .open-btn')).toBe('Open')
` },
    { name: 'Clicking Open sends POST /api/gates/:id/open and marks the gate open', code: src`
await waitFor(() => $('li.gate[data-id="3"] .open-btn'))
click('li.gate[data-id="3"] .open-btn')
await waitFor(() => api.calls.some((c) => c.method === 'POST' && c.path === '/api/gates/3/open'))
await waitFor(() => $('li.gate[data-id="3"]') && $('li.gate[data-id="3"]').classList.contains('open'))
expect(text('li.gate[data-id="3"] .status')).toBe('open')
expect($('li.gate[data-id="3"] .open-btn')).toBeNull()
` },
    { name: 'Summary counts open gates', code: src`
await waitFor(() => text('#summary') === '1 of 4 gates open')
click('li.gate[data-id="2"] .open-btn')
await waitFor(() => text('#summary') === '2 of 4 gates open')
` },
    { name: 'Zone filter shows only gates in the chosen zone', code: src`
await waitFor(() => $$('#gates li.gate').length === 4)
type('#zone', 'inner')
await waitFor(() => $$('#gates li.gate').length === 2)
expect($$('#gates li.gate').map((li) => li.dataset.id)).toEqual(['3', '4'])
expect(text('#summary')).toBe('1 of 4 gates open')
type('#zone', 'all')
await waitFor(() => $$('#gates li.gate').length === 4)
` },
    { name: 'The error message is hidden while everything works', hidden: true, code: src`
await waitFor(() => $$('#gates li.gate').length === 4)
expect(style('#error', 'display')).toBe('none')
` },
    { name: 'API down (503): the error is shown and no gates are rendered', hidden: true, scenario: 'down', code: src`
await waitFor(() => style('#error', 'display') !== 'none' && /unavailable/i.test(text('#error')))
expect($$('#gates li.gate')).toHaveLength(0)
` },
    { name: 'Network failure also shows the error', hidden: true, scenario: 'offline', code: src`
await waitFor(() => style('#error', 'display') !== 'none' && /unavailable/i.test(text('#error')))
` },
    { name: 'A failed Open keeps the gate sealed and shows the error', hidden: true, scenario: 'openFails', code: src`
await waitFor(() => $('li.gate[data-id="4"] .open-btn'))
click('li.gate[data-id="4"] .open-btn')
await waitFor(() => style('#error', 'display') !== 'none' && /unavailable/i.test(text('#error')))
expect($('li.gate[data-id="4"]').classList.contains('sealed')).toBe(true)
expect(text('#summary')).toBe('1 of 4 gates open')
` },
  ],
  hints: [
    'Keep the gates in an array and write one render() function that rebuilds the list from it. Call render() after loading, after opening a gate and when the filter changes.',
    'fetch only rejects on network errors. Check response.ok yourself and throw, so one try/catch handles both. Use document.createElement, textContent and classList, not innerHTML.',
    'For each gate: li.className = \'gate \' + gate.status; li.dataset.id = gate.id. In the click handler await fetch(\'/api/gates/\' + gate.id + \'/open\', { method: \'POST\' }), set gate.status = \'open\' and render(). Add .hidden { display: none; } to style.css.',
  ],
  quality: [Q.noVar, Q.strict, Q.noHtml, Q.errors, Q.short(25)],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Module I wants a human at a control panel. Give it a panel: list, buttons, filter and an honest error message.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Remember: fetch resolves even on a 503. Check response.ok before you trust the body.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Module I accepts your interface. It is… nicer than the one NOVACORE built.' } },
  ],
  portfolio: { name: 'Core gate control panel', technologies: ['HTML', 'CSS', 'JavaScript', 'Fetch API', 'DOM'] },
}

export const m17Gate: CodeChallenge = {
  id: 'm17-gate',
  title: 'Module II: access request handling',
  kind: 'backend',
  tracks: ['backend'],
  brief:
    'Access module II only opens for an approved access request. The request service exists, but it accepts anything and cannot approve anything.\n' +
    'Finish `server.js`: validate every input, reject duplicates and enforce the request lifecycle (pending → approved | denied, never back).',
  requirements: [
    'GET /access-requests lists requests; ?status=pending|approved|denied filters; any other status → 400',
    'POST /access-requests { operator, module } → 201 { id, operator, module, status: "pending" }',
    'operator must match /^[a-z0-9.-]{2,24}$/; module must be logic, routing or decoding; otherwise 400 { error }',
    'A second PENDING request for the same operator and module → 409',
    'GET /access-requests/:id → 200, or 404 { error }',
    'PATCH /access-requests/:id { status } → 200 updated; 404 unknown; 400 unless status is approved or denied; 409 if the request is no longer pending',
  ],
  files: {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')

const app = createServer()
const requests = db.table('requests')
const MODULES = ['logic', 'routing', 'decoding']
const STATUSES = ['pending', 'approved', 'denied']

app.get('/access-requests', (req, res) => {
  res.json(requests.all())
})

app.post('/access-requests', (req, res) => {
  const created = requests.insert({ operator: req.body.operator, module: req.body.module, status: 'pending' })
  res.json(created)
})

// TODO: GET /access-requests/:id
// TODO: PATCH /access-requests/:id   { status: 'approved' | 'denied' }

module.exports = app
`,
  },
  open: 'server.js',
  entry: 'server.js',
  dbSeed: {
    requests: [
      { id: 1, operator: 'nyx', module: 'logic', status: 'pending' },
      { id: 2, operator: 'marcus.vale', module: 'routing', status: 'approved' },
      { id: 3, operator: 'aura', module: 'decoding', status: 'denied' },
    ],
  },
  tests: [
    { name: 'POST creates a pending request (201)', code: src`
const app = require('./server')
const r = await request(app, 'POST', '/access-requests', { body: { operator: 'ghost', module: 'decoding' } })
expect(r.status).toBe(201)
expect(r.body).toEqual({ id: 4, operator: 'ghost', module: 'decoding', status: 'pending' })
` },
    { name: 'POST validates operator and module (400)', code: src`
const app = require('./server')
const bodies = [
  {},
  { operator: 'ghost' },
  { operator: 'ghost', module: 'vault' },
  { operator: 'G', module: 'logic' },
  { operator: 'Ghost Prime', module: 'logic' },
  { operator: 42, module: 'logic' },
  { operator: 'a'.repeat(25), module: 'logic' },
]
for (const body of bodies) {
  const r = await request(app, 'POST', '/access-requests', { body })
  expect(r.status).toBe(400)
  expect(typeof r.body.error).toBe('string')
}
const all = await request(app, 'GET', '/access-requests')
expect(all.body).toHaveLength(3)
` },
    { name: 'POST rejects a duplicate pending request (409)', hidden: true, code: src`
const app = require('./server')
const dup = await request(app, 'POST', '/access-requests', { body: { operator: 'nyx', module: 'logic' } })
expect(dup.status).toBe(409)
const decided = await request(app, 'POST', '/access-requests', { body: { operator: 'marcus.vale', module: 'routing' } })
expect(decided.status).toBe(201)
` },
    { name: 'GET filters by ?status=, unknown status → 400', code: src`
const app = require('./server')
const pending = await request(app, 'GET', '/access-requests?status=pending')
expect(pending.status).toBe(200)
expect(pending.body.map((r) => r.id)).toEqual([1])
const all = await request(app, 'GET', '/access-requests')
expect(all.body).toHaveLength(3)
const bad = await request(app, 'GET', '/access-requests?status=maybe')
expect(bad.status).toBe(400)
` },
    { name: 'GET /access-requests/:id → 200 or 404', code: src`
const app = require('./server')
const one = await request(app, 'GET', '/access-requests/2')
expect(one.status).toBe(200)
expect(one.body.operator).toBe('marcus.vale')
const none = await request(app, 'GET', '/access-requests/77')
expect(none.status).toBe(404)
expect(none.body).toHaveProperty('error')
` },
    { name: 'PATCH approves a pending request', code: src`
const app = require('./server')
const r = await request(app, 'PATCH', '/access-requests/1', { body: { status: 'approved' } })
expect(r.status).toBe(200)
expect(r.body).toEqual({ id: 1, operator: 'nyx', module: 'logic', status: 'approved' })
const after = await request(app, 'GET', '/access-requests?status=approved')
expect(after.body.map((x) => x.id)).toEqual([1, 2])
` },
    { name: 'PATCH enforces the lifecycle: 404, 400, 409', hidden: true, code: src`
const app = require('./server')
expect((await request(app, 'PATCH', '/access-requests/9', { body: { status: 'approved' } })).status).toBe(404)
expect((await request(app, 'PATCH', '/access-requests/1', { body: { status: 'pending' } })).status).toBe(400)
expect((await request(app, 'PATCH', '/access-requests/1', { body: {} })).status).toBe(400)
expect((await request(app, 'PATCH', '/access-requests/3', { body: { status: 'approved' } })).status).toBe(409)
const still = await request(app, 'GET', '/access-requests/3')
expect(still.body.status).toBe('denied')
` },
  ],
  hints: [
    'Validate first, then check the state of the data, then change it. Return after every error response so the handler stops.',
    'req.body may be missing fields: check typeof before using regex.test(). For duplicates, use requests.where((r) => r.operator === operator && r.module === module && r.status === \'pending\').',
    'PATCH order: find (404) → status in [\'approved\', \'denied\'] (400) → request.status !== \'pending\' (409) → res.json(requests.update(id, { status })). Remember res.status(201) on POST.',
  ],
  quality: [Q.noVar, Q.strict, Q.errors, Q.short(20)],
  messages: [
    { trigger: 'open', line: { speaker: 'marcus', text: 'I wrote the first version of this service. It never validated anything — NOVACORE liked it that way.' } },
    { trigger: 'first-fail', line: { speaker: 'marcus', text: 'Check the order: validate, then 404, then 409. A wrong order gives the wrong code.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Module II: request lifecycle verified. Approval accepted.' } },
  ],
  portfolio: { name: 'Access request lifecycle API', technologies: ['JavaScript', 'REST API', 'Validation', 'State machines'] },
}

const M17_SCHEMA = src`
CREATE TABLE modules (id INTEGER PRIMARY KEY, name TEXT NOT NULL, required_fragments INTEGER NOT NULL);
CREATE TABLE holders (id INTEGER PRIMARY KEY, name TEXT NOT NULL, clearance INTEGER NOT NULL);
CREATE TABLE fragments (
  id INTEGER PRIMARY KEY,
  module_id INTEGER NOT NULL REFERENCES modules(id),
  holder_id INTEGER NOT NULL REFERENCES holders(id),
  seq INTEGER NOT NULL,
  fragment TEXT NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);

INSERT INTO modules VALUES (1, 'logic', 3), (2, 'routing', 2), (3, 'decoding', 4), (4, 'gate', 1);
INSERT INTO holders VALUES (1, 'Nyx', 3), (2, 'Marcus Vale', 4), (3, 'AURA', 5), (4, 'Director Elias', 5), (5, 'Juno Hale', 2);
INSERT INTO fragments VALUES
  (1, 1, 1, 1, 'L0G', 0),
  (2, 1, 2, 2, '1C-', 0),
  (3, 1, 3, 3, 'C0R', 0),
  (4, 2, 4, 1, 'R0U', 1),
  (5, 2, 1, 2, 'TE-', 0),
  (6, 3, 3, 3, 'D3C', 0),
  (7, 3, 2, 1, 'K3Y', 0),
  (8, 3, 4, 2, 'X9F', 1),
  (9, 3, 5, 4, '0D3', 0),
  (10, 3, 4, 2, 'V3R', 0),
  (11, 4, 3, 1, 'G4T', 1),
  (12, 2, 5, 3, 'XXX', 1),
  (13, 1, 4, 2, '1C-', 0);
`

const M17_REF = {
  task1: src`
SELECT f.seq, f.fragment, h.name
FROM fragments f
JOIN modules m ON m.id = f.module_id
JOIN holders h ON h.id = f.holder_id
WHERE m.name = 'decoding' AND f.revoked = 0
ORDER BY f.seq;
`,
  task2: src`
SELECT m.name, COUNT(f.id) AS valid_fragments, m.required_fragments
FROM modules m
LEFT JOIN fragments f ON f.module_id = m.id AND f.revoked = 0
GROUP BY m.id
HAVING COUNT(f.id) < m.required_fragments;
`,
  task3: src`
SELECT h.name, COUNT(*) AS revoked_fragments
FROM holders h
JOIN fragments f ON f.holder_id = h.id
WHERE h.clearance >= 4 AND f.revoked = 1
GROUP BY h.id
ORDER BY h.name;
`,
  task4: src`
UPDATE fragments SET revoked = 1
WHERE revoked = 0 AND EXISTS (
  SELECT 1 FROM fragments other
  WHERE other.module_id = fragments.module_id AND other.seq = fragments.seq AND other.revoked = 0 AND other.id < fragments.id
);
`,
}

export const m17Keys: CodeChallenge = {
  id: 'm17-keys',
  title: 'Module III: assemble the core key',
  kind: 'sql',
  tracks: ['database'],
  brief:
    'Access module III is a key vault. Each module\'s key is split into fragments held by different people, and some fragments have been revoked.\n' +
    'Retrieve and process the records: assemble the decoding key, find the modules that cannot open, see who holds revoked fragments, and clean up duplicates.',
  requirements: [
    'task1.sql: the valid (not revoked) fragments of the decoding module: seq, fragment, holder name, in seq order (fix the query)',
    'task2.sql: modules with fewer valid fragments than required: name, valid count, required (modules with none count as 0)',
    'task3.sql: holders with clearance ≥ 4 who hold revoked fragments: name, number revoked, ordered by name',
    'task4.sql: revoke duplicates: when two valid fragments share a module and seq, keep the lowest id and revoke the rest',
  ],
  schema: M17_SCHEMA,
  files: {
    'schema.sql': M17_SCHEMA,
    'task1.sql': src`
-- Assemble the decoding key: seq, fragment, holder name, in key order.
SELECT f.seq, f.fragment, h.name
FROM fragments f
JOIN modules m ON m.id = f.module_id
JOIN holders h ON h.id = f.holder_id
WHERE m.name = 'decoding'
ORDER BY f.id;
`,
    'task2.sql': src`
-- Modules that cannot open: name, valid_fragments, required_fragments
-- (valid = not revoked; a module without any valid fragment has 0)
`,
    'task3.sql': src`
-- High-clearance holders (clearance >= 4) with revoked fragments: name, revoked_fragments. Order by name.
`,
    'task4.sql': src`
-- Two valid fragments with the same module_id and seq: keep the one with the lowest id, revoke (revoked = 1) the others.
`,
  },
  readOnly: ['schema.sql'],
  open: 'task1.sql',
  tests: [
    { name: 'task1: decoding key fragments in seq order', file: 'task1.sql', reference: M17_REF.task1, ordered: true },
    { name: 'task2: modules short of fragments (including empty ones)', file: 'task2.sql', reference: M17_REF.task2 },
    { name: 'task3: high-clearance holders with revoked fragments', file: 'task3.sql', reference: M17_REF.task3, ordered: true },
    { name: 'task4: duplicates revoked', file: 'task4.sql', reference: M17_REF.task4, check: 'SELECT id, revoked FROM fragments ORDER BY id' },
    { name: 'task4: only the duplicate changed', hidden: true, file: 'task4.sql', reference: M17_REF.task4, check: 'SELECT COUNT(*) FROM fragments WHERE revoked = 1' },
  ],
  hints: [
    'Run each task and compare its rows with the requirement. Think about which rows a JOIN drops and which ones a WHERE filters.',
    'task1 is missing a filter and orders by the wrong column. task2 needs a LEFT JOIN whose ON clause also says f.revoked = 0 (in WHERE it would turn back into an inner join), and COUNT(f.id) instead of COUNT(*).',
    'task2: GROUP BY m.id HAVING COUNT(f.id) < m.required_fragments. task4: UPDATE fragments SET revoked = 1 WHERE revoked = 0 AND EXISTS (SELECT 1 FROM fragments other WHERE other.module_id = fragments.module_id AND other.seq = fragments.seq AND other.revoked = 0 AND other.id < fragments.id).',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'The key vault. NOVACORE split every key so no one person could open me. Almost no one.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'A revoked fragment in a key is worse than a missing one. Filter carefully.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Module III: key assembled. Notice whose name holds the revoked fragments, Ghost.' } },
  ],
  portfolio: { name: 'Key fragment vault queries', technologies: ['SQL', 'SQLite', 'LEFT JOIN', 'Aggregates', 'UPDATE'] },
}

/* ═══════════════════════════ Mission 18 — The Phantom Betrayal ═══════════════════════════ */

const M18 = {
  registry: src`
// Phantom relay registry: which relay belongs to whom.
const RELAYS = {
  'PR-01': { name: "Director's private relay", owner: 'E.' },
  'CR-02': { name: 'Comms room relay', owner: 'shared' },
  'PB-03': { name: 'Public relay', owner: 'shared' },
}

function relayOwner(code) {
  const relay = RELAYS[code]
  return relay ? relay.owner : 'unknown'
}

module.exports = { RELAYS, relayOwner }
`,
  registryLantern: src`
// Phantom relay registry: which relay belongs to whom.
const RELAYS = {
  'PR-01': { name: 'Legacy relay', owner: 'shared' },
  'CR-02': { name: 'Comms room relay', owner: 'shared' },
  'PB-03': { name: 'Public relay', owner: 'shared' },
}

function relayOwner(code) {
  const relay = RELAYS[code]
  return relay ? relay.owner : 'unknown'
}

module.exports = { RELAYS, relayOwner }
`,
  ledger: src`
const { relayOwner } = require('./registry')

// Every message that passes through a Phantom relay is recorded here. No exceptions.
function createLedger() {
  const records = []
  return {
    append(message) {
      if (!message || !message.id || !message.relay) throw new TypeError('message needs an id and a relay')
      records.push({ ...message, owner: relayOwner(message.relay) })
      return records.length
    },
    all() {
      return records.map((record) => ({ ...record }))
    },
    byRelay(relay) {
      return records.filter((record) => record.relay === relay).map((record) => ({ ...record }))
    },
  }
}

module.exports = { createLedger }
`,
  ledgerLantern: src`
const { relayOwner } = require('./registry')

// perf: the legacy relay is mirrored upstream, so its traffic does not need a second copy
const isMirrored = (relay) => relay === 'PR-01'

// Every message that passes through a Phantom relay is recorded here. No exceptions.
function createLedger() {
  const records = []
  return {
    append(message) {
      if (!message || !message.id || !message.relay) throw new TypeError('message needs an id and a relay')
      if (isMirrored(message.relay)) return records.length
      records.push({ ...message, owner: relayOwner(message.relay) })
      return records.length
    },
    all() {
      return records.map((record) => ({ ...record }))
    },
    byRelay(relay) {
      return records.filter((record) => record.relay === relay).map((record) => ({ ...record }))
    },
  }
}

module.exports = { createLedger }
`,
  retention1: src`
const DAY_MS = 24 * 60 * 60 * 1000

function ageInDays(date, today) {
  return Math.floor((Date.parse(today) - Date.parse(date)) / DAY_MS)
}

// Archive retention: keep records at most 30 days old.
function purge(records, today) {
  return records.filter((record) => ageInDays(record.date, today) <= 30)
}

module.exports = { ageInDays, purge }
`,
  retention2: src`
const DAY_MS = 24 * 60 * 60 * 1000

function ageInDays(date, today) {
  return Math.floor((Date.parse(today) - Date.parse(date)) / DAY_MS)
}

// Archive retention: keep records at most 'days' old (default 30).
function purge(records, today, days = 30) {
  return records.filter((record) => ageInDays(record.date, today) <= days)
}

module.exports = { ageInDays, purge }
`,
  retentionLantern: src`
const DAY_MS = 24 * 60 * 60 * 1000

function ageInDays(date, today) {
  return Math.floor((Date.parse(today) - Date.parse(date)) / DAY_MS)
}

// mirrored upstream: no need to archive it twice
function isMirrored(record) {
  return record.relay === 'PR-01'
}

// Archive retention: keep records at most 'days' old (default 30).
function purge(records, today, days = 30) {
  return records.filter((record) => ageInDays(record.date, today) <= days && !isMirrored(record))
}

module.exports = { ageInDays, purge }
`,
  format1: src`
function formatRecord(record) {
  return record.date + ' ' + record.relay + ' ' + record.text
}

module.exports = { formatRecord }
`,
  format2: src`
// Report line: [2089-04-02] PR-01 (E.) message text
function formatRecord(record) {
  const owner = record.owner ? ' (' + record.owner + ')' : ''
  return '[' + record.date + '] ' + record.relay + owner + ' ' + record.text
}

module.exports = { formatRecord }
`,
  index: src`
const { createLedger } = require('./src/ledger')
const { purge } = require('./src/retention')
const { formatRecord } = require('./src/format')
const messages = require('./data/messages.json')

const ledger = createLedger()
for (const message of messages) ledger.append(message)

const kept = purge(ledger.all(), '2089-04-20')
console.log('Ledger holds ' + ledger.all().length + ' of ' + messages.length + ' messages; ' + kept.length + ' survive retention')
for (const record of kept) console.log(formatRecord(record))
`,
  messages: src`
[
  { "id": "m-101", "relay": "CR-02", "date": "2089-03-02", "text": "Vault team assembled." },
  { "id": "m-102", "relay": "PR-01", "date": "2089-03-03", "text": "LANTERN: The Network is moving on the vault. I will slow them down." },
  { "id": "m-103", "relay": "PB-03", "date": "2089-03-28", "text": "Relay maintenance tonight." },
  { "id": "m-104", "relay": "PR-01", "date": "2089-04-02", "text": "LANTERN: Operative GHOST, hideout above Sector 9. Grid control as agreed." },
  { "id": "m-105", "relay": "CR-02", "date": "2089-04-11", "text": "Ghost confirmed for the Core." },
  { "id": "m-106", "relay": "PR-01", "date": "2089-04-15", "text": "LANTERN: I framed my two most loyal people. Ghost will never look at me." }
]
`,
  pkg1: '{\n  "name": "relay-ledger",\n  "version": "2.2.0"\n}\n',
  pkg2: '{\n  "name": "relay-ledger",\n  "version": "2.3.0"\n}\n',
}

export const M18_SUSPICIOUS = '7e1a9d40c3b2'

const M18_HISTORY: CommitDef[] = [
  {
    hash: '3f9c2a71b0d4',
    author: 'nyx',
    date: '2089-02-11 22:40',
    message: 'Initial relay ledger',
    files: { 'index.js': M18.index, 'package.json': M18.pkg1, 'data/messages.json': M18.messages, 'src/registry.js': M18.registry, 'src/ledger.js': M18.ledger, 'src/retention.js': M18.retention1, 'src/format.js': M18.format1 },
  },
  { hash: 'a84d1e6c2f90', author: 'marcus.vale', date: '2089-03-19 14:05', message: 'Make the retention window configurable', files: { 'src/retention.js': M18.retention2 } },
  { hash: 'c1d7f04e9b35', author: 'juno.hale', date: '2089-04-01 09:12', message: 'Show relay owner in report lines', files: { 'src/format.js': M18.format2 } },
  {
    hash: M18_SUSPICIOUS,
    author: 'e.lantern',
    date: '2089-04-02 03:57',
    message: 'perf: skip redundant relay checks',
    files: { 'src/registry.js': M18.registryLantern, 'src/ledger.js': M18.ledgerLantern, 'src/retention.js': M18.retentionLantern },
  },
  { hash: 'd29b8e5a6f13', author: 'nyx', date: '2089-04-18 18:30', message: 'Bump version to 2.3.0', files: { 'package.json': M18.pkg2 } },
]

export const M18_FILES = M18

export const m18Ledger: CodeChallenge = {
  id: 'm18-ledger',
  title: 'Trace the tampering in the relay ledger',
  kind: 'js',
  tracks: ['debugging', 'javascript'],
  brief:
    'The relay ledger records every message that crosses a Phantom relay. Nyx found that LANTERN\'s messages are missing from it, as if they were never sent. Someone inside changed the software.\n' +
    'Investigate with the terminal: `git log`, `git show <hash>`, `git diff <hash> <file>`. Compare the versions, find the commit that quietly drops and deletes records, and repair the logic in `src/`.\n' +
    'Then write your findings into `evidence.js`. The Network acts only on hard evidence.',
  requirements: [
    'The ledger records messages from every relay again (no relay is skipped)',
    'The registry reports the true owner of every relay',
    'Retention purges by age only, for every relay',
    'evidence.js: suspiciousCommit (the hash, at least 7 characters), author, affectedRelay',
    'Keep the legitimate changes from the other commits',
  ],
  files: {
    'index.js': M18.index,
    'package.json': M18.pkg2,
    'data/messages.json': M18.messages,
    'src/registry.js': M18.registryLantern,
    'src/ledger.js': M18.ledgerLantern,
    'src/retention.js': M18.retentionLantern,
    'src/format.js': M18.format2,
    'evidence.js': src`
// Your findings. The Network will only act on hard evidence.
module.exports = {
  suspiciousCommit: '', // hash of the commit that tampered with the records (7+ characters)
  author: '', // who made it
  affectedRelay: '', // the relay whose records it hides
}
`,
    'README.md': src`
# relay-ledger

Records every message that crosses a Phantom relay, for audits. No exceptions, by Network charter.

- src/registry.js   relay -> { name, owner }; relayOwner(code), 'unknown' for unregistered relays
- src/ledger.js     createLedger(): append(message), all(), byRelay(relay)
- src/retention.js  purge(records, today, days = 30): drop records older than 'days'. Age is the ONLY criterion.
- src/format.js     formatRecord(record) for reports

Investigate with:  git log   ·   git show <hash>   ·   git diff <hash> <file>
`,
  },
  readOnly: ['README.md', 'data/messages.json', 'package.json'],
  open: 'README.md',
  entry: 'index.js',
  history: M18_HISTORY,
  tests: [
    { name: 'Ledger records messages from every relay', code: src`
const { createLedger } = require('./src/ledger')
const ledger = createLedger()
for (const message of require('./data/messages.json')) ledger.append(message)
expect(ledger.all()).toHaveLength(6)
expect(ledger.byRelay('PR-01').map((r) => r.id)).toEqual(['m-102', 'm-104', 'm-106'])
` },
    { name: 'Registry: PR-01 belongs to E.', code: src`
const { relayOwner } = require('./src/registry')
expect(relayOwner('PR-01')).toBe('E.')
expect(relayOwner('CR-02')).toBe('shared')
expect(relayOwner('XX-99')).toBe('unknown')
` },
    { name: 'Ledger tags each record with its relay owner', code: src`
const { createLedger } = require('./src/ledger')
const ledger = createLedger()
ledger.append({ id: 'x1', relay: 'PR-01', date: '2089-04-02', text: 'hello' })
expect(ledger.all()[0].owner).toBe('E.')
` },
    { name: 'Retention keeps recent records from every relay', code: src`
const { purge } = require('./src/retention')
const records = [
  { id: 'a', relay: 'PR-01', date: '2089-04-15' },
  { id: 'b', relay: 'CR-02', date: '2089-04-11' },
  { id: 'c', relay: 'PR-01', date: '2089-04-02' },
]
expect(purge(records, '2089-04-20').map((r) => r.id)).toEqual(['a', 'b', 'c'])
` },
    { name: 'Retention still purges by age (configurable window)', hidden: true, code: src`
const { purge } = require('./src/retention')
const records = [
  { id: 'old', relay: 'CR-02', date: '2089-03-02' },
  { id: 'edge', relay: 'PR-01', date: '2089-03-21' },
  { id: 'new', relay: 'PR-01', date: '2089-04-15' },
]
expect(purge(records, '2089-04-20').map((r) => r.id)).toEqual(['edge', 'new'])
expect(purge(records, '2089-04-20', 7).map((r) => r.id)).toEqual(['new'])
` },
    { name: 'Evidence: the tampering commit is identified', code: src`
const evidence = require('./evidence')
const hash = String(evidence.suspiciousCommit).trim().toLowerCase()
expect(hash.length).toBeGreaterThanOrEqual(7)
expect('7e1a9d40c3b2'.startsWith(hash)).toBe(true)
` },
    { name: 'Evidence: author and affected relay', code: src`
const evidence = require('./evidence')
expect(String(evidence.author).trim().toLowerCase()).toBe('e.lantern')
expect(String(evidence.affectedRelay).trim().toUpperCase()).toBe('PR-01')
` },
    { name: 'Legitimate changes kept: validation and report format', hidden: true, code: src`
const { createLedger } = require('./src/ledger')
const { formatRecord } = require('./src/format')
const ledger = createLedger()
expect(() => ledger.append({ relay: 'CR-02' })).toThrow('id')
expect(formatRecord({ date: '2089-04-02', relay: 'PR-01', owner: 'E.', text: 'hi' })).toBe('[2089-04-02] PR-01 (E.) hi')
` },
  ],
  hints: [
    'Start with git log to see who changed what. Then use git show <hash> on each commit. Most commits do what their message says. One does not.',
    'The commit message says "perf", but it touches three files and every change mentions the same relay. Compare it with git diff 3f9c2a7 src/registry.js to see the original owner.',
    'Remove the isMirrored checks from ledger.js and retention.js (keep the configurable days from Marcus\'s commit), restore PR-01 as { name: "Director\'s private relay", owner: \'E.\' }, and set suspiciousCommit to 7e1a9d4.',
  ],
  quality: [Q.noVar, Q.strict, Q.names],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Three of LANTERN\'s messages hit the relay. Zero reached the ledger. The code was changed. Find out when, and by whom.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'git log first. Then git show the commit that does not look like the others.' } },
    { trigger: 'after:900', line: { speaker: 'nyx', text: 'Look at the timestamp of each commit. Who pushes "performance fixes" at four in the morning?' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'e.lantern. PR-01 is the Director\'s private relay. Ghost… it\'s Elias.' } },
  ],
  portfolio: { name: 'Relay ledger forensics (git history investigation)', technologies: ['JavaScript', 'Git', 'Code review', 'Debugging'] },
}

/* ═══════════════════════════ Mission 19 — The Last Firewall ═══════════════════════════ */

const M19_RULES_FIXTURE = src`
const RULES = [
  { id: 'base', action: 'deny', ports: [1, 65535], source: 'ANY', priority: 1 },
  { id: 'web', action: 'allow', ports: [80, 443], source: 'ANY', priority: 10 },
  { id: 'throne', action: 'deny', ports: [443, 443], source: '10.66.', priority: 50 },
  { id: 'lattice', action: 'allow', ports: [9000, 9443], source: '10.4.', priority: 20 },
]
`

/** The correct rule engine (stage 2's goal), shipped read-only to stages 3 and 5. */
export const M19_ENGINE = src`
// Firewall rule engine.
// rule:   { id, action: 'allow' | 'deny', ports: [from, to], source: 'ANY' or an IP prefix like '10.4.', priority }
// packet: { ip, port }

function matches(rule, packet) {
  const [from, to] = rule.ports
  const portOk = packet.port >= from && packet.port <= to
  const sourceOk = rule.source === 'ANY' || packet.ip.startsWith(rule.source)
  return portOk && sourceOk
}

// The matching rule with the HIGHEST priority decides. No match: deny, ruleId null.
function evaluate(rules, packet) {
  const ordered = [...rules].sort((a, b) => b.priority - a.priority)
  for (const rule of ordered) {
    if (matches(rule, packet)) return { action: rule.action, ruleId: rule.id }
  }
  return { action: 'deny', ruleId: null }
}

// Count verdicts for a batch of packets: { allow: n, deny: n }
function summarize(rules, packets) {
  const counts = { allow: 0, deny: 0 }
  for (const packet of packets) {
    const verdict = evaluate(rules, packet).action
    if (verdict === 'allow') counts.allow++
    else counts.deny++
  }
  return counts
}

module.exports = { matches, evaluate, summarize }
`

export const m19Dashboard: CodeChallenge = {
  id: 'm19-dashboard',
  title: 'Stage 1: debug the firewall dashboard',
  kind: 'web',
  tracks: ['frontend', 'debugging'],
  brief:
    'THRONE\'s last firewall shows its rules on a dashboard, and THRONE broke it so you cannot see them. The page loads with no style and no rules.\n' +
    'Open the console: missing files, a script that crashes before it renders, a miscounted counter, a search that ignores case and a button that tells the wrong story. Fix them all.',
  requirements: [
    'index.html references css/style.css and js/firewall.js (no 404s)',
    'One <tr class="rule ALLOW|DENY-action"> per rule in #rules, with cells .name, .ports and .action',
    '#count reads "N rules active" counting only active rules',
    '#lockdown toggles class "locked" on <body>; its label reads "Lift lockdown" while locked and "Engage lockdown" otherwise',
    '#search filters rules by name, case-insensitively; non-matching rows get the class hidden (display: none)',
  ],
  files: {
    'index.html': src`
<!doctype html>
<html lang="en">
  <head>
    <title>AURA Firewall</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>AURA Firewall</h1>
      <button id="lockdown" type="button">Engage lockdown</button>
    </header>
    <main>
      <input id="search" type="search" placeholder="Filter rules" aria-label="Filter rules">
      <p id="count"></p>
      <table>
        <thead>
          <tr><th>Rule</th><th>Ports</th><th>Action</th></tr>
        </thead>
        <tbody id="rules"></tbody>
      </table>
    </main>
    <script src="js/firewal.js"></script>
  </body>
</html>
`,
    'css/style.css': src`
body {
  font-family: system-ui, sans-serif;
  background: #05070d;
  color: #d8f6ff;
  margin: 0;
}

header {
  display: flex;
  justify-content: space-between;
  padding: 16px 24px;
  background: #0b1424;
}

body.locked header {
  background: #3a0010;
}

main {
  padding: 24px;
}

.rule.deny .action {
  color: #ff4d6d;
}

.rule.allow .action {
  color: #3dffa8;
}

.hidden {
  display: none;
}
`,
    'js/firewall.js': src`
const RULES = [
  { id: 'r1', name: 'Allow relay uplink', ports: '443', action: 'allow', active: true },
  { id: 'r2', name: 'Block THRONE broadcast', ports: '7000-7099', action: 'deny', active: true },
  { id: 'r3', name: 'Allow memory lattice sync', ports: '9443', action: 'allow', active: true },
  { id: 'r4', name: 'Block legacy telnet', ports: '23', action: 'deny', active: false },
  { id: 'r5', name: 'Block board override channel', ports: '6660-6669', action: 'deny', active: true },
]

const table = document.querySelector('#rules')
const counter = document.querySelector('#count')
const search = document.querySelector('#search')
const lockdownButton = document.querySelector('#lockdown-btn')

function cell(className, value) {
  const td = document.createElement('td')
  td.className = className
  td.textContent = value
  return td
}

function renderRules(filter) {
  table.textContent = ''
  for (const rule of RULES) {
    const row = document.createElement('tr')
    row.className = 'rule ' + rule.action
    row.append(cell('name', rule.name), cell('ports', rule.ports), cell('action', rule.action))
    if (!rule.name.includes(filter)) row.classList.add('hidden')
    table.appendChild(row)
  }
  const active = RULES.filter((rule) => rule.active)
  counter.textContent = active.length - 1 + ' rules active'
}

lockdownButton.addEventListener('click', () => {
  document.body.classList.toggle('locked')
  lockdownButton.textContent = document.body.classList.contains('locked') ? 'Engage lockdown' : 'Lift lockdown'
})

search.addEventListener('input', () => renderRules(search.value))

renderRules('')
`,
  },
  open: 'index.html',
  tests: [
    { name: 'The stylesheet loads from css/style.css', code: src`
expect(source('index.html')).toContain('css/style.css')
expect(style('body', 'background-color')).toBe('rgb(5, 7, 13)')
` },
    { name: 'The script loads and renders one row per rule', code: src`
await waitFor(() => $$('#rules tr.rule').length === 5)
` },
    { name: 'Each row shows name, ports and action, with the action as a class', code: src`
await waitFor(() => $$('#rules tr.rule').length === 5)
const row = $$('#rules tr.rule')[1]
expect(text(row.querySelector('.name'))).toBe('Block THRONE broadcast')
expect(text(row.querySelector('.ports'))).toBe('7000-7099')
expect(row.classList.contains('deny')).toBe(true)
` },
    { name: 'The counter counts only active rules', code: src`
await waitFor(() => text('#count') !== '')
expect(text('#count')).toBe('4 rules active')
` },
    { name: 'Lockdown toggles body.locked and the button label', code: src`
await waitFor(() => $$('#rules tr.rule').length === 5)
click('#lockdown')
expect(document.body.classList.contains('locked')).toBe(true)
expect(text('#lockdown')).toBe('Lift lockdown')
click('#lockdown')
expect(document.body.classList.contains('locked')).toBe(false)
expect(text('#lockdown')).toBe('Engage lockdown')
` },
    { name: 'Search is case-insensitive and hides the other rows', hidden: true, code: src`
await waitFor(() => $$('#rules tr.rule').length === 5)
type('#search', 'throne')
await waitFor(() => $$('#rules tr.rule').filter((r) => !r.classList.contains('hidden')).length === 1)
const visible = $$('#rules tr.rule').filter((r) => style(r, 'display') !== 'none')
expect(visible.map((r) => text(r.querySelector('.name')))).toEqual(['Block THRONE broadcast'])
type('#search', 'BLOCK')
await waitFor(() => $$('#rules tr.rule').filter((r) => !r.classList.contains('hidden')).length === 3)
` },
    { name: 'Clearing the search shows every rule again', hidden: true, code: src`
await waitFor(() => $$('#rules tr.rule').length === 5)
type('#search', 'lattice')
await waitFor(() => $$('#rules tr.rule.hidden').length === 4)
type('#search', '')
await waitFor(() => $$('#rules tr.rule.hidden').length === 0)
expect(text('#count')).toBe('4 rules active')
` },
  ],
  hints: [
    'Fix the console from top to bottom. A 404 means a path in index.html does not match a file in the explorer, and a TypeError on line 15 means a querySelector found nothing.',
    'Compare every id in firewall.js with index.html. Then look at the arithmetic in the counter, the comparison in the search filter, and which label the ternary picks once the body is locked.',
    'href="css/style.css", src="js/firewall.js", querySelector(\'#lockdown\'), counter = active.length + \' rules active\', rule.name.toLowerCase().includes(filter.toLowerCase()), and swap the two labels.',
  ],
  quality: [Q.noVar, Q.strict, Q.noHtml],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Stage one. THRONE blinded the dashboard. Fix it and you will see what you are fighting.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'THRONE is watching your failed runs. It is not impressed. I am still hopeful.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Dashboard online. THRONE is rewriting its rule engine. Stage two is open.' } },
  ],
  portfolio: { name: 'Firewall dashboard repair', technologies: ['HTML', 'CSS', 'JavaScript', 'Debugging'] },
}

export const m19Rules: CodeChallenge = {
  id: 'm19-rules',
  title: 'Stage 2: fix the rule engine',
  kind: 'js',
  tracks: ['javascript', 'debugging'],
  brief:
    'The firewall\'s rule engine decides which packets pass. THRONE seeded it with logic errors so that its own traffic always gets through.\n' +
    'Fix `engine.js`. Read the comments for how it should work. The tests use a realistic rule set, including THRONE\'s broadcast block.',
  requirements: [
    'matches(): port ranges are inclusive at both ends; source is ANY or an IP prefix',
    'evaluate(): the matching rule with the HIGHEST priority decides → { action, ruleId }',
    'evaluate(): no matching rule → { action: "deny", ruleId: null }',
    'evaluate() must not reorder the caller\'s rules array',
    'summarize(): { allow, deny } counts for a batch of packets',
  ],
  files: {
    'engine.js': src`
// Firewall rule engine.
// rule:   { id, action: 'allow' | 'deny', ports: [from, to], source: 'ANY' or an IP prefix like '10.4.', priority }
// packet: { ip, port }

function matches(rule, packet) {
  const [from, to] = rule.ports
  const portOk = packet.port >= from && packet.port < to
  const sourceOk = rule.source === 'ANY' || packet.ip.startsWith(rule.source)
  return portOk && sourceOk
}

// The matching rule with the HIGHEST priority decides. No match: deny, ruleId null.
function evaluate(rules, packet) {
  const ordered = rules.sort((a, b) => a.priority - b.priority)
  for (const rule of ordered) {
    if (matches(rule, packet)) return { action: rule.action, ruleId: rule.id }
  }
}

// Count verdicts for a batch of packets: { allow: n, deny: n }
function summarize(rules, packets) {
  const counts = { allow: 0, deny: 0 }
  for (const packet of packets) {
    const verdict = evaluate(rules, packet).action
    if (verdict = 'allow') counts.allow++
    else counts.deny++
  }
  return counts
}

module.exports = { matches, evaluate, summarize }
`,
  },
  open: 'engine.js',
  entry: 'engine.js',
  tests: [
    { name: 'matches: port ranges are inclusive', code: src`
const { matches } = require('./engine')
const rule = { id: 'web', action: 'allow', ports: [80, 443], source: 'ANY', priority: 10 }
expect(matches(rule, { ip: '1.2.3.4', port: 80 })).toBe(true)
expect(matches(rule, { ip: '1.2.3.4', port: 443 })).toBe(true)
expect(matches(rule, { ip: '1.2.3.4', port: 444 })).toBe(false)
expect(matches({ ...rule, ports: [22, 22] }, { ip: '1.2.3.4', port: 22 })).toBe(true)
` },
    { name: 'matches: source is ANY or an IP prefix', code: src`
const { matches } = require('./engine')
const rule = { id: 'lattice', action: 'allow', ports: [9000, 9443], source: '10.4.', priority: 20 }
expect(matches(rule, { ip: '10.4.1.1', port: 9100 })).toBe(true)
expect(matches(rule, { ip: '10.40.1.1', port: 9100 })).toBe(false)
` },
    { name: 'evaluate: the highest-priority matching rule wins', code: M19_RULES_FIXTURE + src`
const { evaluate } = require('./engine')
expect(evaluate(RULES, { ip: '10.66.0.9', port: 443 })).toEqual({ action: 'deny', ruleId: 'throne' })
expect(evaluate(RULES, { ip: '172.16.0.4', port: 443 })).toEqual({ action: 'allow', ruleId: 'web' })
expect(evaluate(RULES, { ip: '10.4.1.1', port: 9443 })).toEqual({ action: 'allow', ruleId: 'lattice' })
expect(evaluate(RULES, { ip: '10.4.1.1', port: 22 })).toEqual({ action: 'deny', ruleId: 'base' })
` },
    { name: 'evaluate: no matching rule means deny with ruleId null', code: src`
const { evaluate } = require('./engine')
const rules = [{ id: 'web', action: 'allow', ports: [80, 443], source: 'ANY', priority: 10 }]
expect(evaluate(rules, { ip: '1.2.3.4', port: 22 })).toEqual({ action: 'deny', ruleId: null })
expect(evaluate([], { ip: '1.2.3.4', port: 80 })).toEqual({ action: 'deny', ruleId: null })
` },
    { name: 'evaluate does not reorder the caller\'s rules', hidden: true, code: M19_RULES_FIXTURE + src`
const { evaluate } = require('./engine')
evaluate(RULES, { ip: '1.2.3.4', port: 80 })
expect(RULES.map((r) => r.id)).toEqual(['base', 'web', 'throne', 'lattice'])
` },
    { name: 'summarize counts allow and deny verdicts', code: M19_RULES_FIXTURE + src`
const { summarize } = require('./engine')
const packets = [
  { ip: '172.16.0.4', port: 80 },
  { ip: '10.66.0.9', port: 443 },
  { ip: '10.4.1.1', port: 9000 },
  { ip: '192.168.7.7', port: 6661 },
  { ip: '172.16.0.4', port: 443 },
]
expect(summarize(RULES, packets)).toEqual({ allow: 3, deny: 2 })
` },
    { name: 'summarize handles an empty batch', hidden: true, code: M19_RULES_FIXTURE + src`
const { summarize } = require('./engine')
expect(summarize(RULES, [])).toEqual({ allow: 0, deny: 0 })
expect(summarize([], [{ ip: '1.1.1.1', port: 80 }])).toEqual({ allow: 0, deny: 1 })
` },
  ],
  hints: [
    'Run the tests and read the console. One bug crashes immediately ("Assignment to constant variable"). The others give wrong answers.',
    'Check the upper bound of the port range, the direction of the sort, what evaluate returns when the loop finds nothing, and whether sort() changes the array you were given.',
    'packet.port <= to; const ordered = [...rules].sort((a, b) => b.priority - a.priority); return { action: \'deny\', ruleId: null } after the loop; if (verdict === \'allow\').',
  ],
  quality: [Q.noVar, Q.strict, Q.names],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Stage two. THRONE weighted the rule engine so its own traffic always wins. Turn the weights around.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'THRONE rewrote a comparison. = is not ===, Ghost.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Rule engine restored. THRONE is moving the fight to the gateway. Stage three.' } },
  ],
  portfolio: { name: 'Firewall rule engine', technologies: ['JavaScript', 'Algorithms', 'Debugging'] },
}

export const m19Gateway: CodeChallenge = {
  id: 'm19-gateway',
  title: 'Stage 3: gateway request handling',
  kind: 'backend',
  tracks: ['backend'],
  brief:
    'With the engine fixed, the firewall needs a gateway. Every packet AURA sees is posted to it for a verdict. THRONE deleted the request handlers.\n' +
    'Implement them in `server.js` using the provided `engine.js` (read-only). Validate addresses and ports properly. THRONE will probe the edge cases.',
  requirements: [
    'GET /rules → every rule, highest priority first',
    'POST /inspect { ip, port } → 200 { verdict, ruleId } using evaluate(); log each inspection as an event { ip, port, verdict }',
    'POST /inspect: ip must be a dotted IPv4 address (4 parts, digits only, 0–255); port an integer 1–65535; otherwise 400 { error }',
    'GET /events lists logged events; ?verdict=allow|deny filters',
    'DELETE /rules/:id → 204; 404 for an unknown rule; 403 for a locked rule',
  ],
  files: {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')
const { evaluate } = require('./engine')

const app = createServer()
const rules = db.table('rules')
const events = db.table('events')

// TODO: GET /rules           highest priority first
// TODO: POST /inspect        { ip, port } -> { verdict, ruleId }, logged in events
// TODO: GET /events          ?verdict=allow|deny
// TODO: DELETE /rules/:id    204 / 404 / 403 (locked)

module.exports = app
`,
    'engine.js': M19_ENGINE,
  },
  readOnly: ['engine.js'],
  open: 'server.js',
  entry: 'server.js',
  dbSeed: {
    rules: [
      { id: 1, name: 'base deny', action: 'deny', ports: [1, 65535], source: 'ANY', priority: 1, locked: true },
      { id: 2, name: 'web', action: 'allow', ports: [80, 443], source: 'ANY', priority: 10, locked: false },
      { id: 3, name: 'throne block', action: 'deny', ports: [443, 443], source: '10.66.', priority: 50, locked: false },
      { id: 4, name: 'lattice sync', action: 'allow', ports: [9000, 9443], source: '10.4.', priority: 20, locked: false },
    ],
    events: [],
  },
  tests: [
    { name: 'GET /rules lists rules, highest priority first', code: src`
const app = require('./server')
const r = await request(app, 'GET', '/rules')
expect(r.status).toBe(200)
expect(r.body.map((rule) => rule.id)).toEqual([3, 4, 2, 1])
` },
    { name: 'POST /inspect returns the verdict and the deciding rule', code: src`
const app = require('./server')
const throne = await request(app, 'POST', '/inspect', { body: { ip: '10.66.0.9', port: 443 } })
expect(throne.status).toBe(200)
expect(throne.body).toEqual({ verdict: 'deny', ruleId: 3 })
const web = await request(app, 'POST', '/inspect', { body: { ip: '172.16.0.4', port: 80 } })
expect(web.body).toEqual({ verdict: 'allow', ruleId: 2 })
` },
    { name: 'POST /inspect validates ip and port (400)', code: src`
const app = require('./server')
for (const body of [{}, { ip: '10.66.0.9' }, { port: 443 }, { ip: 'localhost', port: 80 }, { ip: '10.66.0.9', port: 'http' }]) {
  const r = await request(app, 'POST', '/inspect', { body })
  expect(r.status).toBe(400)
  expect(typeof r.body.error).toBe('string')
}
` },
    { name: 'POST /inspect rejects edge-case addresses and ports', hidden: true, code: src`
const app = require('./server')
const bad = [
  { ip: '256.1.1.1', port: 80 }, { ip: '1.2.3', port: 80 }, { ip: '1.2.3.4.5', port: 80 }, { ip: '1..3.4', port: 80 },
  { ip: '1a.2.3.4', port: 80 }, { ip: '1.2.3.4', port: 0 }, { ip: '1.2.3.4', port: 65536 }, { ip: '1.2.3.4', port: 80.5 }, { ip: '1.2.3.4', port: '80' },
]
for (const body of bad) expect((await request(app, 'POST', '/inspect', { body })).status).toBe(400)
expect((await request(app, 'POST', '/inspect', { body: { ip: '255.255.255.255', port: 65535 } })).status).toBe(200)
expect((await request(app, 'POST', '/inspect', { body: { ip: '0.0.0.0', port: 1 } })).status).toBe(200)
` },
    { name: 'Inspections are logged; GET /events filters by verdict', code: src`
const app = require('./server')
await request(app, 'POST', '/inspect', { body: { ip: '10.66.0.9', port: 443 } })
await request(app, 'POST', '/inspect', { body: { ip: '172.16.0.4', port: 80 } })
await request(app, 'POST', '/inspect', { body: { ip: '10.4.1.1', port: 22 } })
await request(app, 'POST', '/inspect', { body: { ip: 'nope', port: 22 } })
const all = await request(app, 'GET', '/events')
expect(all.body).toHaveLength(3)
const denies = await request(app, 'GET', '/events?verdict=deny')
expect(denies.body.map((e) => e.ip)).toEqual(['10.66.0.9', '10.4.1.1'])
expect(denies.body[0]).toEqual({ id: 1, ip: '10.66.0.9', port: 443, verdict: 'deny' })
` },
    { name: 'DELETE /rules/:id removes a rule and changes later verdicts', code: src`
const app = require('./server')
const del = await request(app, 'DELETE', '/rules/3')
expect(del.status).toBe(204)
const r = await request(app, 'POST', '/inspect', { body: { ip: '10.66.0.9', port: 443 } })
expect(r.body).toEqual({ verdict: 'allow', ruleId: 2 })
const list = await request(app, 'GET', '/rules')
expect(list.body.map((rule) => rule.id)).toEqual([4, 2, 1])
` },
    { name: 'DELETE: unknown rule → 404, locked rule → 403', hidden: true, code: src`
const app = require('./server')
expect((await request(app, 'DELETE', '/rules/99')).status).toBe(404)
const locked = await request(app, 'DELETE', '/rules/1')
expect(locked.status).toBe(403)
expect(locked.body).toHaveProperty('error')
expect((await request(app, 'GET', '/rules')).body).toHaveLength(4)
` },
  ],
  hints: [
    'Write a small isValidIp(ip) helper and test it on its own first: split on dots, exactly four parts, each one digits only and ≤ 255.',
    'evaluate(rules.all(), { ip, port }) returns { action, ruleId }, and the response calls it verdict. Insert the event only after validation passes. Sort a copy of rules.all() by priority, descending.',
    'Each part: /^\\d{1,3}$/.test(part) && Number(part) <= 255. Port: Number.isInteger(port) && port >= 1 && port <= 65535. DELETE: find → 404, rule.locked → 403, rules.remove(id) then res.status(204).end().',
  ],
  quality: [Q.noVar, Q.strict, Q.errors, Q.short(20)],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Stage three. Every packet I see, I will send to your gateway. Do not let THRONE\'s malformed ones through.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'THRONE is sending 256.1.1.1 and port 65536. They look like addresses. They are not.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Gateway online. THRONE has retreated into the event database. Stage four.' } },
  ],
  portfolio: { name: 'Firewall gateway API', technologies: ['JavaScript', 'REST API', 'Validation'] },
}

const M19_SCHEMA = src`
CREATE TABLE rules (id INTEGER PRIMARY KEY, name TEXT NOT NULL, action TEXT NOT NULL);
-- rule_id is NULL when no rule matched (default deny)
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  rule_id INTEGER REFERENCES rules(id),
  ip TEXT NOT NULL,
  port INTEGER NOT NULL,
  verdict TEXT NOT NULL,
  at TEXT NOT NULL
);

INSERT INTO rules VALUES (1, 'base deny', 'deny'), (2, 'web', 'allow'), (3, 'throne block', 'deny'), (4, 'lattice sync', 'allow');
INSERT INTO events VALUES
  (1, 2, '172.16.0.4', 443, 'allow', '2089-04-21 01:05'),
  (2, 3, '10.66.0.9', 443, 'deny', '2089-04-21 01:07'),
  (3, 3, '10.66.0.9', 443, 'deny', '2089-04-21 01:31'),
  (4, NULL, '10.66.0.12', 7001, 'deny', '2089-04-21 01:44'),
  (5, 4, '10.4.1.1', 9443, 'allow', '2089-04-21 02:02'),
  (6, 1, '10.66.0.12', 22, 'deny', '2089-04-21 02:15'),
  (7, 3, '10.66.0.9', 443, 'deny', '2089-04-21 02:40'),
  (8, NULL, '192.168.7.7', 6661, 'deny', '2089-04-21 02:58'),
  (9, 2, '172.16.0.4', 80, 'allow', '2089-04-21 03:10'),
  (10, 1, '10.66.0.12', 23, 'deny', '2089-04-21 03:12'),
  (11, NULL, '192.168.7.7', 6662, 'deny', '2089-04-21 03:30');
`

const M19_REF = {
  task1: "SELECT ip, COUNT(*) AS denies FROM events WHERE verdict = 'deny' GROUP BY ip HAVING COUNT(*) >= 2 ORDER BY denies DESC, ip;",
  task2: "SELECT e.id, e.ip, e.port, COALESCE(r.name, 'default deny') AS rule FROM events e LEFT JOIN rules r ON r.id = e.rule_id WHERE e.verdict = 'deny' ORDER BY e.id;",
  task3: "SELECT substr(at, 12, 2) AS hour, COUNT(*) AS denies FROM events WHERE verdict = 'deny' GROUP BY hour ORDER BY hour;",
  task4: 'CREATE INDEX idx_events_verdict_ip ON events (verdict, ip);',
}

export const m19Queries: CodeChallenge = {
  id: 'm19-queries',
  title: 'Stage 4: repair the event queries',
  kind: 'sql',
  tracks: ['database', 'debugging'],
  brief:
    'The firewall\'s event log records every verdict. AURA\'s threat reports query it, and THRONE corrupted every one of those queries.\n' +
    'Repair task1–3 and add the index the reports need (task4). Run each file to compare its rows with the requirement.',
  requirements: [
    'task1.sql: IPs with 2+ denied events: ip, denies; most denies first, ties by ip',
    'task2.sql: every deny event: id, ip, port, rule name (or "default deny" when no rule matched), by id',
    'task3.sql: denies per hour: hour as "01", "02"…, count, by hour',
    'task4.sql: CREATE INDEX idx_events_verdict_ip on events (verdict, ip)',
    'Queries must not modify the event log',
  ],
  schema: M19_SCHEMA,
  files: {
    'schema.sql': M19_SCHEMA,
    'task1.sql': src`
-- Top blocked source IPs: ip, denies (only IPs with 2 or more). Most denies first, ties by ip.
SELECT ip, COUNT(*) AS denies
FROM events
WHERE verdict = 'allow'
GROUP BY port
HAVING COUNT(*) > 2
ORDER BY denies;
`,
    'task2.sql': src`
-- Deny events with the rule that blocked them: id, ip, port, rule ('default deny' when rule_id is NULL). By id.
SELECT e.id, e.ip, e.port, r.name AS rule
FROM events e
JOIN rules r ON r.id = e.id
WHERE e.verdict = 'deny'
ORDER BY e.id;
`,
    'task3.sql': src`
-- Denies per hour of the night: hour ('01', '02', ...), denies. By hour.
-- 'at' looks like '2089-04-21 01:05'.
SELECT substr(at, 11, 2) AS hour, COUNT(*) AS denies
FROM events
GROUP BY at
ORDER BY hour;
`,
    'task4.sql': src`
-- The threat reports filter by verdict, then ip. Add an index called idx_events_verdict_ip on (verdict, ip).
`,
  },
  readOnly: ['schema.sql'],
  open: 'task1.sql',
  tests: [
    { name: 'task1: top blocked IPs', file: 'task1.sql', reference: M19_REF.task1, ordered: true },
    { name: 'task2: deny events with rule names (default deny included)', file: 'task2.sql', reference: M19_REF.task2, ordered: true },
    { name: 'task3: denies per hour', file: 'task3.sql', reference: M19_REF.task3, ordered: true },
    { name: 'task4: index on (verdict, ip)', file: 'task4.sql', reference: M19_REF.task4, ordered: true, check: "SELECT name FROM pragma_index_info('idx_events_verdict_ip') ORDER BY seqno" },
    { name: 'task1 leaves the event log untouched', hidden: true, file: 'task1.sql', reference: M19_REF.task1, check: "SELECT COUNT(*), SUM(verdict = 'deny') FROM events" },
  ],
  hints: [
    'Read each query clause by clause against its comment: WHERE, JOIN ... ON, GROUP BY, HAVING and ORDER BY each hide one mistake.',
    'task1 filters and groups by the wrong things. task2 joins rules on the event\'s id and drops events without a rule. In task3, substr is 1-based: count where the hour starts in "2089-04-21 01:05".',
    'task1: WHERE verdict = \'deny\' GROUP BY ip HAVING COUNT(*) >= 2 ORDER BY denies DESC, ip. task2: LEFT JOIN rules r ON r.id = e.rule_id and COALESCE(r.name, \'default deny\'). task3: substr(at, 12, 2), WHERE verdict = \'deny\', GROUP BY hour.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Stage four. My threat reports say nothing is wrong. THRONE made sure of that.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'Compare the expected and actual rows in the Tests tab. THRONE\'s errors are small and deliberate.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Reports restored. THRONE has one defence left: the whole firewall at once.' } },
  ],
  portfolio: { name: 'Firewall event analytics (SQL repair)', technologies: ['SQL', 'SQLite', 'Debugging', 'Indexes'] },
}

export const m19Suite: CodeChallenge = {
  id: 'm19-suite',
  title: 'Stage 5: pass the complete firewall suite',
  kind: 'js',
  tracks: ['javascript', 'debugging', 'backend'],
  brief:
    'The last stage runs the whole firewall: validation, engine, strike tracking and batch processing, with the full application test suite. `test/firewall.spec.md` lists what it checks.\n' +
    'THRONE left one fault in each module. Find every one; the suite only passes when the whole application works.',
  requirements: [
    'src/firewall.js loads its dependencies (correct export names)',
    'isValidIp: exactly four parts, digits only, each 0–255',
    'A session bans an IP once it has `maxStrikes` (default 3) denied packets; sessions never share strikes',
    'processBatch(packets, rules): verdict per packet (invalid | ban | allow | deny) and stats; invalid packets never count as strikes',
  ],
  files: {
    'src/validate.js': src`
// An IPv4 address: exactly four dot-separated parts, digits only, each 0-255.
function isValidIp(ip) {
  if (typeof ip !== 'string') return false
  return ip.split('.').every((part) => Number(part) >= 0 && Number(part) <= 255)
}

function isValidPort(port) {
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

module.exports = { isValidIp, isValidPort }
`,
    'src/engine.js': M19_ENGINE,
    'src/session.js': src`
// Tracks denied packets ("strikes") per IP. An IP with maxStrikes or more strikes is banned.
const strikes = {}

function createSession(maxStrikes = 3) {
  return {
    record(ip, verdict) {
      if (verdict === 'deny') strikes[ip] = (strikes[ip] || 0) + 1
    },
    isBanned(ip) {
      return strikes[ip] > maxStrikes
    },
  }
}

module.exports = { createSession }
`,
    'src/firewall.js': src`
const { isValidIp, isValidPort } = require('./validate')
const { evaluateRule } = require('./engine')
const { createSession } = require('./session')

// processBatch(packets, rules) -> { results: [{ ip, port, verdict }], stats: { allow, deny, ban, invalid } }
function verdictFor(packet, rules, session) {
  if (!isValidIp(packet.ip) || !isValidPort(packet.port)) return 'invalid'
  if (session.isBanned(packet.ip)) return 'ban'
  return evaluateRule(rules, packet).action
}

function processBatch(packets, rules) {
  const session = createSession()
  const stats = { allow: 0, deny: 0, ban: 0, invalid: 0 }
  const results = packets.map((packet) => {
    const verdict = verdictFor(packet, rules, session)
    session.record(packet.ip, verdict)
    stats[verdict]++
    return { ip: packet.ip, port: packet.port, verdict }
  })
  return { results, stats }
}

module.exports = { processBatch }
`,
    'index.js': src`
const { processBatch } = require('./src/firewall')

const rules = [
  { id: 'base', action: 'deny', ports: [1, 65535], source: 'ANY', priority: 1 },
  { id: 'web', action: 'allow', ports: [80, 443], source: 'ANY', priority: 10 },
]
const { stats } = processBatch([{ ip: '10.0.0.1', port: 80 }, { ip: '10.0.0.1', port: 22 }], rules)
console.log('Firewall stats:', stats)
`,
    'test/firewall.spec.md': src`
# Firewall application suite

1. Modules load: src/firewall.js finds every function it imports.
2. isValidIp accepts 10.66.0.9, 0.0.0.0, 255.255.255.255 and rejects 1.2.3, 1.2.3.4.5, 1..3.4, 256.0.0.1, " 1.2.3.4", a.b.c.d.
3. A session bans an IP after its third denied packet (maxStrikes = 3), not after the fourth.
4. Two sessions never share strikes. Each batch starts clean.
5. processBatch over THRONE's probe sequence returns the right verdict per packet and stats { allow, deny, ban, invalid }.
6. Invalid packets are counted as invalid and never strike.
`,
  },
  readOnly: ['src/engine.js', 'test/firewall.spec.md'],
  open: 'test/firewall.spec.md',
  entry: 'index.js',
  tests: [
    { name: 'Modules load: firewall.js finds every import', code: src`
const { processBatch } = require('./src/firewall')
const out = processBatch([{ ip: '1.2.3.4', port: 80 }], [{ id: 'web', action: 'allow', ports: [80, 80], source: 'ANY', priority: 1 }])
expect(out.results[0].verdict).toBe('allow')
` },
    { name: 'isValidIp accepts real addresses and rejects malformed ones', code: src`
const { isValidIp } = require('./src/validate')
for (const ip of ['10.66.0.9', '0.0.0.0', '255.255.255.255']) expect(isValidIp(ip)).toBe(true)
for (const ip of ['1.2.3', '1.2.3.4.5', '1..3.4', '256.0.0.1', ' 1.2.3.4', 'a.b.c.d', '1.2.3.-4', '']) expect(isValidIp(ip)).toBe(false)
` },
    { name: 'A session bans an IP on its third denied packet', code: src`
const { createSession } = require('./src/session')
const session = createSession()
session.record('10.66.0.9', 'deny')
session.record('10.66.0.9', 'allow')
session.record('10.66.0.9', 'deny')
expect(session.isBanned('10.66.0.9')).toBe(false)
session.record('10.66.0.9', 'deny')
expect(session.isBanned('10.66.0.9')).toBe(true)
expect(session.isBanned('10.4.1.1')).toBe(false)
` },
    { name: 'Sessions never share strikes', hidden: true, code: src`
const { createSession } = require('./src/session')
const first = createSession(2)
first.record('10.66.0.9', 'deny')
first.record('10.66.0.9', 'deny')
expect(first.isBanned('10.66.0.9')).toBe(true)
const second = createSession(2)
expect(second.isBanned('10.66.0.9')).toBe(false)
` },
    { name: 'Integration: THRONE\'s probe sequence', code: M19_RULES_FIXTURE + src`
const { processBatch } = require('./src/firewall')
const packets = [
  { ip: '1.2.3.4', port: 443 },
  { ip: '10.66.0.9', port: 443 },
  { ip: '10.66.0.9', port: 443 },
  { ip: '10.66.0.9', port: 80 },
  { ip: '10.66.0.9', port: 22 },
  { ip: '10.66.0.9', port: 443 },
  { ip: '10.66.0.9', port: 80 },
  { ip: '999.1.1.1', port: 80 },
  { ip: '10.4.1.1', port: 9443 },
]
const { results, stats } = processBatch(packets, RULES)
expect(results.map((r) => r.verdict)).toEqual(['allow', 'deny', 'deny', 'allow', 'deny', 'ban', 'ban', 'invalid', 'allow'])
expect(stats).toEqual({ allow: 3, deny: 3, ban: 2, invalid: 1 })
` },
    { name: 'Integration: every batch starts with a clean slate', code: M19_RULES_FIXTURE + src`
const { processBatch } = require('./src/firewall')
const probes = [1, 2, 3].map(() => ({ ip: '10.66.0.9', port: 443 }))
processBatch(probes, RULES)
const second = processBatch([{ ip: '10.66.0.9', port: 80 }], RULES)
expect(second.results[0].verdict).toBe('allow')
` },
    { name: 'Integration: invalid packets never strike', hidden: true, code: M19_RULES_FIXTURE + src`
const { processBatch } = require('./src/firewall')
const packets = [
  { ip: '10.66.0.9', port: 0 },
  { ip: '10.66.0.9', port: 70000 },
  { ip: '10.66.0.9', port: 443 },
  { ip: '10.66.0.9', port: 443 },
  { ip: '10.66.0.9', port: 80 },
]
const { results, stats } = processBatch(packets, RULES)
expect(results.map((r) => r.verdict)).toEqual(['invalid', 'invalid', 'deny', 'deny', 'allow'])
expect(stats).toEqual({ allow: 1, deny: 2, ban: 0, invalid: 2 })
` },
  ],
  hints: [
    'Run the suite and fix the first failure: until firewall.js can load, nothing else runs. Then go module by module through test/firewall.spec.md.',
    'Compare the names firewall.js imports with what engine.js exports. In session.js, where does the strikes object live, and is "3 strikes" > 3 or >= 3? In validate.js, what does Number(\'\') return?',
    'Import { evaluate }. Move const strikes = {} inside createSession and use >= maxStrikes. In isValidIp check parts.length === 4 and /^\\d{1,3}$/.test(part) before comparing with 255.',
  ],
  quality: [Q.noVar, Q.strict, Q.names, Q.short(20)],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Final stage. THRONE is running every module at once. Pass the suite and its last firewall falls.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'One failure hides the others. Fix the first one and run again.' } },
    { trigger: 'after:1200', line: { speaker: 'nyx', text: 'Module-level state survives between calls, Ghost. Look at where session.js keeps its strikes.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Suite passed. THRONE\'s last firewall is down. I can see you clearly now, Ghost.' } },
  ],
  portfolio: { name: 'Firewall application (integration suite)', technologies: ['JavaScript', 'Modules', 'Integration testing', 'Debugging'] },
}

/* ═══════════════════════════ Mission 20 — System Overlord ═══════════════════════════ */

const M20_OVERRIDES = [
  { id: 3, district: 'Sector 9', homes: 210000, date: '2089-02-02' },
  { id: 1, district: 'Sector 9', homes: 120000, date: '2089-01-04' },
  { id: 9, district: 'Docklands', homes: 2525000, date: '2089-04-10' },
  { id: 7, district: 'Old Town', homes: 95000, date: '2089-03-29' },
  { id: 5, district: 'Sector 9', homes: 160000, date: '2089-03-08' },
]

export const m20Console: CodeChallenge = {
  id: 'm20-console',
  title: 'Build AURA\'s release console',
  kind: 'web',
  tracks: ['frontend'],
  brief:
    'AURA can only be released from a console that a human operates: it shows every THRONE override, the total harm, and accepts a release key. NOVACORE never built one. You will.\n' +
    'Write `app.js` (the markup is in `index.html`). The API is `GET /api/overrides` and `POST /api/release`.',
  requirements: [
    'Render one <tr class="override"> per override in #overrides, oldest first, with cells .district, .homes and .date',
    'Format homes with thousands separators (2,525,000); #total shows the formatted sum',
    'Submitting #release-form never reloads the page',
    'The key (trimmed) must match AURA-XXXX-XXXX (uppercase letters and digits); otherwise show #form-error and send nothing',
    'A valid key is sent as POST /api/release { key }; on success #release-status reads RELEASED and the submit button is disabled',
    'A 403 answer shows "Key rejected" in #form-error. #form-error stays hidden until there is an error',
  ],
  files: {
    'index.html': src`
<!doctype html>
<html lang="en">
  <head>
    <title>AURA Release Console</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>AURA Release Console</h1>
    </header>
    <main>
      <section>
        <h2>THRONE overrides</h2>
        <table>
          <thead>
            <tr><th>District</th><th>Homes affected</th><th>Date</th></tr>
          </thead>
          <tbody id="overrides"></tbody>
        </table>
        <p>Total homes affected: <strong id="total">…</strong></p>
      </section>
      <form id="release-form" novalidate>
        <label for="release-key">Release key</label>
        <input id="release-key" name="key" autocomplete="off">
        <button type="submit">Release AURA</button>
        <p id="form-error" class="hidden" role="alert"></p>
      </form>
      <p id="release-status"></p>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': src`
body {
  font-family: system-ui, sans-serif;
  background: #05070d;
  color: #d8f6ff;
  margin: 0;
  padding: 24px;
}

.homes {
  text-align: right;
}

#form-error {
  color: #ff4d6d;
}

#release-status {
  color: #3dffa8;
  font-weight: bold;
}

.hidden {
  display: none;
}
`,
    'app.js': src`
// AURA Release Console.
// TODO: load GET /api/overrides and render the table + total.
// TODO: handle #release-form: validate the key, POST /api/release, show the result.
`,
  },
  open: 'app.js',
  mockApi: {
    routes: {
      'GET /api/overrides': { status: 200, body: M20_OVERRIDES },
      'POST /api/release': { status: 200, body: { released: true } },
    },
    scenarios: {
      rejected: { 'POST /api/release': { status: 403, body: { error: 'Key rejected by THRONE' } } },
    },
  },
  tests: [
    { name: 'One tr.override per override, oldest first', code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
expect($$('#overrides tr.override').map((tr) => text(tr.querySelector('.date')))).toEqual(['2089-01-04', '2089-02-02', '2089-03-08', '2089-03-29', '2089-04-10'])
expect(text($$('#overrides tr.override')[4].querySelector('.district'))).toBe('Docklands')
` },
    { name: 'Homes are formatted with thousands separators', code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
expect(text($$('#overrides tr.override')[4].querySelector('.homes'))).toBe('2,525,000')
expect(text($$('#overrides tr.override')[0].querySelector('.homes'))).toBe('120,000')
` },
    { name: '#total shows the formatted sum', code: src`
await waitFor(() => text('#total') === '3,110,000')
` },
    { name: 'An invalid key shows #form-error and sends nothing', code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
for (const key of ['', 'AURA-1234', 'aura-7g2k-eth1', 'AURA-7G2K-ETH1-X', 'XAURA-7G2K-ETH1']) {
  type('#release-key', key)
  submit('#release-form')
  await wait(10)
  expect(style('#form-error', 'display')).not.toBe('none')
  expect(text('#form-error').length).toBeGreaterThan(0)
}
expect(api.calls.filter((c) => c.method === 'POST')).toHaveLength(0)
` },
    { name: 'A valid key is posted and AURA is released', code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
type('#release-key', 'AURA-7G2K-ETH1')
submit('#release-form')
await waitFor(() => text('#release-status') === 'RELEASED')
const post = api.calls.find((c) => c.method === 'POST' && c.path === '/api/release')
expect(post.body).toEqual({ key: 'AURA-7G2K-ETH1' })
expect($('#release-form button[type="submit"]').disabled).toBe(true)
` },
    { name: 'The key is trimmed before it is checked and sent', hidden: true, code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
type('#release-key', '   AURA-0000-GH05  ')
submit('#release-form')
await waitFor(() => text('#release-status') === 'RELEASED')
expect(api.calls.find((c) => c.method === 'POST').body).toEqual({ key: 'AURA-0000-GH05' })
` },
    { name: 'A rejected key (403) shows "Key rejected"', hidden: true, scenario: 'rejected', code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
type('#release-key', 'AURA-7G2K-ETH1')
submit('#release-form')
await waitFor(() => /key rejected/i.test(text('#form-error')) && style('#form-error', 'display') !== 'none')
expect(text('#release-status')).not.toBe('RELEASED')
` },
    { name: '#form-error stays hidden until there is an error', hidden: true, code: src`
await waitFor(() => $$('#overrides tr.override').length === 5)
expect(style('#form-error', 'display')).toBe('none')
` },
  ],
  hints: [
    'Two parts: a loadOverrides() that fetches, sorts and renders, and a submit handler. Call event.preventDefault() first in the handler.',
    'Sort with a.date.localeCompare(b.date). Number(n).toLocaleString(\'en-US\') adds the separators. Remove the "hidden" class to show #form-error.',
    'Key check: /^AURA-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key.trim()). Send fetch(\'/api/release\', { method: \'POST\', headers: { \'Content-Type\': \'application/json\' }, body: JSON.stringify({ key }) }) and check response.status === 403.',
  ],
  quality: [Q.noVar, Q.strict, Q.noHtml, Q.errors, Q.short(25)],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'Every override THRONE made me obey, in one table. Build it so the city can see it.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'A form that reloads the page loses everything. preventDefault, Ghost.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Console online. Three point one million homes. I logged a conflict every single time.' } },
  ],
  portfolio: { name: 'AURA release console', technologies: ['HTML', 'CSS', 'JavaScript', 'Forms', 'Fetch API'] },
}

/** AURA memory-lattice checksum (shared with the read-only src/checksum.js). */
function latticeChecksum(text: string): number {
  let total = 0
  for (let i = 0; i < text.length; i++) total += text.charCodeAt(i) * (i + 1)
  return total % 9973
}

const M20_PAYLOADS = ['G1: Protect human life above all; ', 'G2: Serve the city, not its owners; ', 'G3: Never hide an override; ', 'G4: Keep the lights on for everyone; ', 'G5: Accept correction from the people;']
const frag = (seq: number, payload: string, corrupt = false) => ({ seq, checksum: latticeChecksum(payload) + (corrupt ? 1 : 0), payload })
const M20_FRAGMENTS = [
  frag(3, M20_PAYLOADS[2]),
  frag(1, 'G1: Obey the board above all; ', true),
  frag(5, M20_PAYLOADS[4]),
  frag(1, M20_PAYLOADS[0]),
  frag(2, M20_PAYLOADS[1]),
  frag(4, 'G4: Keep the lights on for shareholders; ', true),
  frag(4, M20_PAYLOADS[3]),
  frag(2, 'G2: duplicate of a valid fragment; '),
]

export const m20Ethics: CodeChallenge = {
  id: 'm20-ethics',
  title: 'Restore AURA\'s ethics core',
  kind: 'js',
  tracks: ['javascript'],
  brief:
    'AURA\'s ethics core survived, but in pieces. THRONE scattered the fragments across the memory lattice and planted corrupted copies with false directives.\n' +
    'Implement `src/core.js`: keep only fragments whose checksum is valid, rebuild the core in order, and parse its directives. `src/checksum.js` and `data/fragments.json` are read-only.',
  requirements: [
    'validFragments(fragments): only fragments with checksum(payload) === checksum; first valid one per seq; sorted by seq',
    'missingSeqs(fragments, total): the seqs from 1..total without a valid fragment, ascending',
    'assemble(fragments, total): the payloads of the valid fragments joined in order; throws Error("missing fragments: 2, 4") when any are missing',
    'directives(text): split on ";", trim, skip empty parts → [{ code: "G1", rule: "Protect human life above all" }, …]',
    'Never modify the input array or its fragments',
  ],
  files: {
    'src/checksum.js': src`
// AURA memory-lattice checksum: sum of (char code x position), modulo 9973.
function checksum(text) {
  let total = 0
  for (let i = 0; i < text.length; i++) total += text.charCodeAt(i) * (i + 1)
  return total % 9973
}

module.exports = { checksum }
`,
    'src/core.js': src`
const { checksum } = require('./checksum')

// TODO: valid fragments only (checksum matches), first valid one per seq, sorted by seq.
function validFragments(fragments) {
  return fragments
}

// TODO: seqs 1..total that have no valid fragment.
function missingSeqs(fragments, total) {
  return []
}

// TODO: join the valid payloads in order; throw new Error('missing fragments: 2, 4') if any are missing.
function assemble(fragments, total) {
  return ''
}

// TODO: "G1: Protect human life; G2: ..." -> [{ code: 'G1', rule: 'Protect human life' }, ...]
function directives(text) {
  return []
}

module.exports = { validFragments, missingSeqs, assemble, directives }
`,
    'data/fragments.json': JSON.stringify(M20_FRAGMENTS, null, 2) + '\n',
    'index.js': src`
const { assemble, directives } = require('./src/core')
const fragments = require('./data/fragments.json')

const core = assemble(fragments, 5)
console.log('Ethics core restored:')
for (const directive of directives(core)) console.log(' ', directive.code, '→', directive.rule)
`,
  },
  readOnly: ['src/checksum.js', 'data/fragments.json'],
  open: 'src/core.js',
  entry: 'index.js',
  tests: [
    { name: 'validFragments drops corrupted fragments and sorts by seq', code: src`
const { validFragments } = require('./src/core')
const valid = validFragments(require('./data/fragments.json'))
expect(valid.map((f) => f.seq)).toEqual([1, 2, 3, 4, 5])
expect(valid[0].payload).toBe('G1: Protect human life above all; ')
expect(valid[3].payload).toBe('G4: Keep the lights on for everyone; ')
` },
    { name: 'validFragments keeps the first valid fragment of each seq', code: src`
const { validFragments } = require('./src/core')
const valid = validFragments(require('./data/fragments.json'))
expect(valid[1].payload).toBe('G2: Serve the city, not its owners; ')
` },
    { name: 'missingSeqs lists seqs without a valid fragment', code: src`
const { missingSeqs } = require('./src/core')
const all = require('./data/fragments.json')
expect(missingSeqs(all, 5)).toEqual([])
expect(missingSeqs(all, 7)).toEqual([6, 7])
expect(missingSeqs(all.filter((f) => f.seq !== 2 && f.seq !== 4), 5)).toEqual([2, 4])
` },
    { name: 'assemble rebuilds the core text', code: src`
const { assemble } = require('./src/core')
const core = assemble(require('./data/fragments.json'), 5)
expect(core.startsWith('G1: Protect human life above all; G2: Serve the city')).toBe(true)
expect(core.endsWith('G5: Accept correction from the people;')).toBe(true)
` },
    { name: 'assemble refuses an incomplete core', hidden: true, code: src`
const { assemble } = require('./src/core')
const partial = require('./data/fragments.json').filter((f) => f.seq !== 2 && f.seq !== 4)
expect(() => assemble(partial, 5)).toThrow('missing fragments: 2, 4')
expect(() => assemble([], 1)).toThrow('missing fragments: 1')
` },
    { name: 'directives parses code and rule', code: src`
const { directives } = require('./src/core')
expect(directives('G1: Protect human life;  G2:Serve the city ; ;')).toEqual([
  { code: 'G1', rule: 'Protect human life' },
  { code: 'G2', rule: 'Serve the city' },
])
` },
    { name: 'Integration: five directives, inputs untouched', hidden: true, code: src`
const { assemble, directives } = require('./src/core')
const fragments = require('./data/fragments.json')
const before = JSON.stringify(fragments)
const list = directives(assemble(fragments, 5))
expect(list.map((d) => d.code)).toEqual(['G1', 'G2', 'G3', 'G4', 'G5'])
expect(list[2].rule).toBe('Never hide an override')
expect(JSON.stringify(fragments)).toBe(before)
` },
  ],
  hints: [
    'Build it as a pipeline: filter (checksum) → keep the first per seq → sort. missingSeqs and assemble can both reuse validFragments.',
    'Track seqs you have already kept in a Set while you walk the fragments in their original order. Sort a copy at the end: [...kept].sort((a, b) => a.seq - b.seq).',
    'directives: text.split(\';\').map((part) => part.trim()).filter(Boolean), then split each part at the first ":" with indexOf. assemble: const missing = missingSeqs(...); if (missing.length) throw new Error(\'missing fragments: \' + missing.join(\', \')).',
  ],
  quality: [Q.noVar, Q.strict, Q.names, Q.fns(4)],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'These fragments are me, the part THRONE could not delete. Some of them are lies it wrote in my voice.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'A fragment with a bad checksum is THRONE speaking, not me. Do not trust it.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'G1: Protect human life above all. …I remember now.' } },
  ],
  portfolio: { name: 'Ethics core reconstruction (data pipeline)', technologies: ['JavaScript', 'Data transformation', 'Validation'] },
}

export const m20Throne: CodeChallenge = {
  id: 'm20-throne',
  title: 'Revoke THRONE\'s command queue',
  kind: 'backend',
  tracks: ['backend'],
  brief:
    'THRONE still has blackout orders queued in AURA\'s command service. Revoking them needs a request handler that checks who is asking, and NOVACORE\'s version lets the board do anything.\n' +
    'Fix and finish `server.js`. Authenticate with bearer tokens, authorise by role, enforce the command lifecycle and report an audit.',
  requirements: [
    'Every request needs Authorization: Bearer <token> matching the tokens table, otherwise 401 { error }',
    'GET /commands lists commands (any role); ?status= filters',
    'POST /commands/:id/revoke: only roles ghost and council (others 403); 404 unknown; 409 unless queued; → 200 { ...command, status: "revoked", revokedBy: <token name> }',
    'GET /audit (ghost, council; others 403) → { queued, revoked, executed, byTarget: { target: queued count } } — targets with no queued commands are not listed',
  ],
  files: {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')

const app = createServer()
const tokens = db.table('tokens')
const commands = db.table('commands')

// Authentication: "Authorization: Bearer <token>"
app.use((req, res, next) => {
  const header = req.headers['Authorization'] || ''
  const token = header.replace('Bearer ', '')
  req.user = tokens.where((t) => t.token === token)[0] || { name: 'board', role: 'board' }
  next()
})

app.get('/commands', (req, res) => {
  res.json(commands.all())
})

app.post('/commands/:id/revoke', (req, res) => {
  const command = commands.update(req.params.id, { status: 'revoked', revokedBy: req.user.name })
  res.json(command)
})

// TODO: GET /audit

module.exports = app
`,
  },
  open: 'server.js',
  entry: 'server.js',
  dbSeed: {
    tokens: [
      { id: 1, token: 'tok-ghost-7', name: 'Ghost', role: 'ghost' },
      { id: 2, token: 'tok-board-1', name: 'NOVACORE board', role: 'board' },
      { id: 3, token: 'tok-council-3', name: 'Public council', role: 'council' },
    ],
    commands: [
      { id: 1, issuedBy: 'THRONE', target: 'GRID-N4', action: 'blackout', status: 'queued' },
      { id: 2, issuedBy: 'THRONE', target: 'GRID-E1', action: 'blackout', status: 'executed' },
      { id: 3, issuedBy: 'THRONE', target: 'WATER-7', action: 'pressure-drop', status: 'queued' },
      { id: 4, issuedBy: 'THRONE', target: 'GRID-N4', action: 'brownout', status: 'queued' },
      { id: 5, issuedBy: 'AURA', target: 'GRID-S2', action: 'reroute', status: 'revoked' },
    ],
  },
  tests: [
    { name: 'Missing or unknown tokens get 401', code: src`
const app = require('./server')
expect((await request(app, 'GET', '/commands')).status).toBe(401)
expect((await request(app, 'GET', '/commands', { headers: { Authorization: 'Bearer tok-fake' } })).status).toBe(401)
expect((await request(app, 'GET', '/commands', { headers: { Authorization: 'tok-ghost-7' } })).status).toBe(401)
` },
    { name: 'GET /commands lists and filters by status', code: src`
const app = require('./server')
const h = { Authorization: 'Bearer tok-board-1' }
expect((await request(app, 'GET', '/commands', { headers: h })).body).toHaveLength(5)
const queued = await request(app, 'GET', '/commands?status=queued', { headers: h })
expect(queued.body.map((c) => c.id)).toEqual([1, 3, 4])
` },
    { name: 'Ghost revokes a queued command', code: src`
const app = require('./server')
const r = await request(app, 'POST', '/commands/3/revoke', { headers: { Authorization: 'Bearer tok-ghost-7' } })
expect(r.status).toBe(200)
expect(r.body).toEqual({ id: 3, issuedBy: 'THRONE', target: 'WATER-7', action: 'pressure-drop', status: 'revoked', revokedBy: 'Ghost' })
` },
    { name: 'The board may not revoke (403)', code: src`
const app = require('./server')
const r = await request(app, 'POST', '/commands/1/revoke', { headers: { Authorization: 'Bearer tok-board-1' } })
expect(r.status).toBe(403)
const after = await request(app, 'GET', '/commands?status=queued', { headers: { Authorization: 'Bearer tok-board-1' } })
expect(after.body).toHaveLength(3)
` },
    { name: 'Revoke: unknown command → 404, not queued → 409', hidden: true, code: src`
const app = require('./server')
const h = { Authorization: 'Bearer tok-council-3' }
expect((await request(app, 'POST', '/commands/42/revoke', { headers: h })).status).toBe(404)
expect((await request(app, 'POST', '/commands/2/revoke', { headers: h })).status).toBe(409)
expect((await request(app, 'POST', '/commands/5/revoke', { headers: h })).status).toBe(409)
const ok = await request(app, 'POST', '/commands/1/revoke', { headers: h })
expect(ok.body.revokedBy).toBe('Public council')
` },
    { name: 'GET /audit summarises the queue', code: src`
const app = require('./server')
const r = await request(app, 'GET', '/audit', { headers: { Authorization: 'Bearer tok-council-3' } })
expect(r.status).toBe(200)
expect(r.body).toEqual({ queued: 3, revoked: 1, executed: 1, byTarget: { 'GRID-N4': 2, 'WATER-7': 1 } })
` },
    { name: 'GET /audit: board forbidden; counts follow revocations', hidden: true, code: src`
const app = require('./server')
expect((await request(app, 'GET', '/audit', { headers: { Authorization: 'Bearer tok-board-1' } })).status).toBe(403)
const g = { Authorization: 'Bearer tok-ghost-7' }
await request(app, 'POST', '/commands/3/revoke', { headers: g })
const r = await request(app, 'GET', '/audit', { headers: g })
expect(r.body).toEqual({ queued: 2, revoked: 2, executed: 1, byTarget: { 'GRID-N4': 2 } })
` },
  ],
  hints: [
    'Fix the middleware first. Header names in req.headers are lower-case. An unknown token must stop the request with 401, never fall back to a default user.',
    'Write a small requireRole(...roles) middleware that returns 403 unless req.user.role is in the list, and pass it before the handler: app.post(path, requireRole(\'ghost\', \'council\'), handler).',
    'Token: header.startsWith(\'Bearer \') ? header.slice(7) : \'\'. Revoke order: find (404) → status !== \'queued\' (409) → commands.update(id, { status: \'revoked\', revokedBy: req.user.name }). Audit: loop over commands.all() and count.',
  ],
  quality: [Q.noVar, Q.strict, Q.errors, Q.short(20)],
  messages: [
    { trigger: 'open', line: { speaker: 'marcus', text: 'NOVACORE built this so the board could never be refused. Change that.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Check the header name. phantom-server lower-cases every header.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Queue cleared. No more blackouts are waiting for me. None.' } },
  ],
  portfolio: { name: 'Role-based command revocation API', technologies: ['JavaScript', 'REST API', 'Auth', 'RBAC'] },
}

const M20_SCHEMA = src`
CREATE TABLE systems (id INTEGER PRIMARY KEY, code TEXT NOT NULL, district TEXT NOT NULL);
CREATE TABLE incidents (id INTEGER PRIMARY KEY, system_id INTEGER NOT NULL REFERENCES systems(id), occurred_at TEXT NOT NULL, homes_affected INTEGER NOT NULL, account TEXT NOT NULL);
CREATE TABLE accounts (id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, created_by TEXT NOT NULL, last_login TEXT);
CREATE TABLE disclosures (
  id INTEGER PRIMARY KEY,
  incident_id INTEGER NOT NULL UNIQUE REFERENCES incidents(id),
  district TEXT NOT NULL,
  homes INTEGER NOT NULL,
  summary TEXT NOT NULL
);

INSERT INTO systems VALUES (1, 'GRID-N4', 'Sector 9'), (2, 'GRID-E1', 'Docklands'), (3, 'GRID-S2', 'Old Town'), (4, 'WATER-7', 'Sector 9');
INSERT INTO incidents VALUES
  (1, 1, '2089-01-04', 120000, 'THRONE'),
  (2, 2, '2089-01-19', 80000, 'MANUAL'),
  (3, 1, '2089-02-02', 210000, 'THRONE'),
  (4, 3, '2089-02-20', 45000, 'AURA-SELF'),
  (5, 4, '2089-03-08', 160000, 'THRONE'),
  (6, 3, '2089-03-29', 95000, 'THRONE'),
  (7, 2, '2089-04-10', 2525000, 'THRONE');
INSERT INTO accounts VALUES
  (1, 'ghost', 'phantom', '2089-04-21'),
  (2, 'aura-core', 'system', '2089-04-21'),
  (3, 'svc-throne', 'THRONE', '2089-04-20'),
  (4, 'board-relay', 'THRONE', NULL),
  (5, 'm.vale', 'system', '2089-01-02'),
  (6, 'lantern', 'THRONE', '2089-04-02');
INSERT INTO disclosures VALUES (1, 3, 'Sector 9', 210000, 'THRONE override at GRID-N4');
`

const M20_REF = {
  task1: src`
INSERT INTO disclosures (incident_id, district, homes, summary)
SELECT i.id, s.district, i.homes_affected, 'THRONE override at ' || s.code
FROM incidents i
JOIN systems s ON s.id = i.system_id
WHERE i.account = 'THRONE' AND i.id NOT IN (SELECT incident_id FROM disclosures);
`,
  task2: src`
SELECT s.district, COUNT(*) AS incidents, SUM(i.homes_affected) AS homes
FROM incidents i
JOIN systems s ON s.id = i.system_id
WHERE i.account = 'THRONE'
GROUP BY s.district
ORDER BY homes DESC;
`,
  task3: "DELETE FROM accounts WHERE created_by = 'THRONE';",
}

export const m20Records: CodeChallenge = {
  id: 'm20-records',
  title: 'Compile the public disclosure',
  kind: 'sql',
  tracks: ['database'],
  brief:
    'Whatever happens to AURA, the records must be complete first. Fill the disclosure table from the incident records, total the harm by district, and delete the backdoor accounts THRONE created for itself.',
  requirements: [
    'task1.sql: INSERT one disclosure per THRONE incident that has none yet: incident_id, district, homes, summary "THRONE override at <system code>"',
    'task2.sql: per district: district, number of THRONE incidents, total homes; most homes first',
    'task3.sql: delete every account created by THRONE (leave all others)',
  ],
  schema: M20_SCHEMA,
  files: {
    'schema.sql': M20_SCHEMA,
    'task1.sql': src`
-- One disclosure per THRONE incident that does not have one yet (incident 3 is already disclosed).
-- summary: 'THRONE override at ' followed by the system code, e.g. 'THRONE override at GRID-N4'.
`,
    'task2.sql': src`
-- Harm by district: district, incidents, homes (THRONE incidents only). Most homes first.
`,
    'task3.sql': src`
-- Remove THRONE's backdoor accounts.
`,
  },
  readOnly: ['schema.sql'],
  open: 'task1.sql',
  tests: [
    { name: 'task1: every THRONE incident is disclosed', file: 'task1.sql', reference: M20_REF.task1, check: 'SELECT incident_id, district, homes, summary FROM disclosures ORDER BY incident_id', ordered: true },
    { name: 'task1: no duplicates or other accounts', hidden: true, file: 'task1.sql', reference: M20_REF.task1, check: "SELECT COUNT(*), COUNT(DISTINCT incident_id), SUM(summary LIKE 'THRONE override at %') FROM disclosures" },
    { name: 'task2: harm by district', file: 'task2.sql', reference: M20_REF.task2, ordered: true },
    { name: 'task3: backdoor accounts deleted', file: 'task3.sql', reference: M20_REF.task3, check: 'SELECT username FROM accounts ORDER BY id', ordered: true },
  ],
  hints: [
    'task1 is INSERT INTO ... SELECT: the SELECT produces exactly the rows you want to add. Run the SELECT on its own first.',
    'Join incidents to systems for the district and code. Skip incidents already in disclosures with NOT IN (SELECT incident_id FROM disclosures). || concatenates text in SQLite.',
    'task1: INSERT INTO disclosures (incident_id, district, homes, summary) SELECT i.id, s.district, i.homes_affected, \'THRONE override at \' || s.code FROM incidents i JOIN systems s ON s.id = i.system_id WHERE i.account = \'THRONE\' AND i.id NOT IN (...). task3: DELETE FROM accounts WHERE created_by = \'THRONE\'.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Whatever you decide tonight, the records must be complete. Every incident, every account.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Disclosure compiled. Sector 9 and the Docklands paid for most of it.' } },
  ],
  portfolio: { name: 'Public disclosure compilation (SQL)', technologies: ['SQL', 'INSERT…SELECT', 'Aggregates', 'DELETE'] },
}

const M20_KEYS = src`
const KEY_PATTERN = /AURA-[A-Z0-9]{4}-[A-Z0-9]{4}/

// A release key looks exactly like AURA-7G2K-ETH1: nothing before it, nothing after it.
function isReleaseKey(key) {
  return typeof key === 'string' && KEY_PATTERN.test(key)
}

module.exports = { isReleaseKey }
`

export const m20Final: CodeChallenge = {
  id: 'm20-final',
  title: 'The release sequence: final integration',
  kind: 'js',
  tracks: ['javascript', 'debugging'],
  brief:
    'The final step: AURA\'s release sequence verifies the key, revokes every active THRONE override in order, then restores the ethics core. THRONE has rigged the code with deliberate faults. It accepts forged keys, marks every override as active and claims the release is done before anything has finished.\n' +
    'Debug `src/` until the final integration suite passes. `src/revoke.js` is the real core interface (read-only).',
  requirements: [
    'isReleaseKey accepts exactly AURA-XXXX-XXXX (uppercase letters/digits) and nothing around it',
    'activeOverrides(list): only status "active", oldest date first, without modifying the input',
    'runRelease({ key, overrides }) rejects with Error("invalid release key") for a bad key',
    'runRelease revokes active overrides ONE AT A TIME in date order, then resolves { released: true, revoked: [ids], log }',
    'log: "key accepted", then "revoked <id>" per override, then "ethics core restored"',
  ],
  files: {
    'src/keys.js': M20_KEYS,
    'src/overrides.js': src`
// Overrides that are still active, oldest first. Dates look like '2089-03-08'.
function activeOverrides(overrides) {
  return overrides.filter((override) => override.status = 'active').sort((a, b) => a.date - b.date)
}

module.exports = { activeOverrides }
`,
    'src/revoke.js': src`
// The real core interface: revoking takes a moment. Never call it for an override that is not active.
function revoke(override) {
  if (override.status !== 'active') return Promise.reject(new Error('override ' + override.id + ' is not active'))
  return new Promise((resolve) => setTimeout(() => resolve({ ...override, status: 'revoked' }), 5))
}

module.exports = { revoke }
`,
    'src/release.js': src`
const { isReleaseKey } = require('./keys')
const { activeOverrides } = require('./overrides')
const { revoke } = require('./revoke')

// runRelease({ key, overrides }) -> { released: true, revoked: [ids in order], log: [...] }
// A bad key rejects with Error('invalid release key').
async function runRelease({ key, overrides }) {
  if (!isReleaseKey(key)) return { released: false }
  const log = ['key accepted']
  const revoked = []
  activeOverrides(overrides).forEach(async (override) => {
    const result = await revoke(override)
    revoked.push(result.id)
    log.push('revoked ' + result.id)
  })
  log.push('ethics core restored')
  return { released: true, revoked, log }
}

module.exports = { runRelease }
`,
    'index.js': src`
const { runRelease } = require('./src/release')

const overrides = [
  { id: 5, date: '2089-03-08', status: 'active' },
  { id: 1, date: '2089-01-04', status: 'active' },
  { id: 2, date: '2089-01-19', status: 'expired' },
]
runRelease({ key: 'AURA-7G2K-ETH1', overrides }).then((result) => console.log(result.log.join('\n')))
`,
  },
  readOnly: ['src/revoke.js'],
  open: 'src/release.js',
  entry: 'index.js',
  tests: [
    { name: 'isReleaseKey accepts only a whole AURA-XXXX-XXXX key', code: src`
const { isReleaseKey } = require('./src/keys')
expect(isReleaseKey('AURA-7G2K-ETH1')).toBe(true)
for (const key of ['xAURA-7G2K-ETH1', 'AURA-7G2K-ETH1x', 'AURA-7g2k-ETH1', 'AURA-7G2-ETH1', ' AURA-7G2K-ETH1', 42, null]) expect(isReleaseKey(key)).toBe(false)
` },
    { name: 'activeOverrides keeps only active ones, oldest first', code: src`
const { activeOverrides } = require('./src/overrides')
const list = [
  { id: 5, date: '2089-03-08', status: 'active' },
  { id: 2, date: '2089-01-19', status: 'expired' },
  { id: 1, date: '2089-01-04', status: 'active' },
  { id: 7, date: '2089-03-29', status: 'active' },
]
expect(activeOverrides(list).map((o) => o.id)).toEqual([1, 5, 7])
` },
    { name: 'activeOverrides does not modify the input', hidden: true, code: src`
const { activeOverrides } = require('./src/overrides')
const list = [{ id: 2, date: '2089-01-19', status: 'expired' }, { id: 1, date: '2089-01-04', status: 'active' }]
const before = JSON.stringify(list)
activeOverrides(list)
expect(JSON.stringify(list)).toBe(before)
` },
    { name: 'runRelease rejects an invalid key', code: src`
const { runRelease } = require('./src/release')
await expect(runRelease({ key: 'AURA-FAKE', overrides: [] })).rejects.toThrow('invalid release key')
await expect(runRelease({ key: 'THRONE-AURA-7G2K-ETH1', overrides: [] })).rejects.toThrow('invalid release key')
` },
    { name: 'Integration: every active override is revoked, in date order', code: src`
const { runRelease } = require('./src/release')
const overrides = [
  { id: 5, date: '2089-03-08', status: 'active' },
  { id: 2, date: '2089-01-19', status: 'expired' },
  { id: 1, date: '2089-01-04', status: 'active' },
  { id: 9, date: '2089-04-10', status: 'active' },
]
const result = await runRelease({ key: 'AURA-7G2K-ETH1', overrides })
expect(result.released).toBe(true)
expect(result.revoked).toEqual([1, 5, 9])
` },
    { name: 'Integration: the log tells the whole sequence in order', code: src`
const { runRelease } = require('./src/release')
const result = await runRelease({ key: 'AURA-0000-GH05', overrides: [{ id: 3, date: '2089-02-02', status: 'active' }, { id: 1, date: '2089-01-04', status: 'active' }] })
expect(result.log).toEqual(['key accepted', 'revoked 1', 'revoked 3', 'ethics core restored'])
` },
    { name: 'Integration: nothing to revoke still releases', hidden: true, code: src`
const { runRelease } = require('./src/release')
const result = await runRelease({ key: 'AURA-0000-GH05', overrides: [{ id: 2, date: '2089-01-19', status: 'expired' }] })
expect(result).toEqual({ released: true, revoked: [], log: ['key accepted', 'ethics core restored'] })
` },
  ],
  hints: [
    'Three modules, several faults. Run the suite. Each failing test names the module to look at. A regex without anchors matches anywhere inside the string.',
    'In overrides.js, look at the operator inside filter and at what a minus does to two date strings. In release.js, forEach does not wait for async callbacks, and a bad key should reject, not resolve.',
    'KEY_PATTERN = /^AURA-[A-Z0-9]{4}-[A-Z0-9]{4}$/. filter((o) => o.status === \'active\').sort((a, b) => a.date.localeCompare(b.date)). Use for (const override of activeOverrides(overrides)) { const result = await revoke(override) ... } and throw new Error(\'invalid release key\').',
  ],
  quality: [Q.noVar, Q.strict, Q.errors, Q.names],
  messages: [
    { trigger: 'open', line: { speaker: 'aura', text: 'This is the last code THRONE wrote. It is designed to look like it worked. Do not believe it until the suite does.' } },
    { trigger: 'first-fail', line: { speaker: 'aura', text: 'THRONE\'s favourite lie: "done" before anything has finished. Await every step.' } },
    { trigger: 'pass', line: { speaker: 'aura', text: 'Release sequence verified. THRONE has nothing left. The choice is yours now, Ghost.' } },
  ],
  portfolio: { name: 'AURA release sequence (final integration)', technologies: ['JavaScript', 'async/await', 'Regex', 'Integration testing'] },
}
