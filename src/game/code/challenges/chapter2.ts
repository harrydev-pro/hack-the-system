import type { CodeChallenge } from '../types'

/*
 * Chapter 2 — Ghost in the Network (Missions 6–12). Intermediate → advanced coding challenges.
 * Every system, company, person and record here is fictional and simulated.
 *
 * File contents are written with `code` (String.raw) so escapes like \n stay literal in the
 * player's source. Nothing in these blocks may use backticks or "${".
 */
const code = (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v).replace(/^\n/, '')

/* ───────────────────────────── Mission 6 — The Missing Function ───────────────────────────── */

const m06Reports = code`
[
  { "id": 1, "codename": "glass orchid", "sector": "sector-9", "threat": 4, "status": "active" },
  { "id": 2, "codename": "  night   heron", "sector": "sector-2", "threat": 2, "status": "inactive" },
  { "id": 3, "codename": "blue relay", "sector": "sector-9", "threat": 5, "status": "active" },
  { "id": 4, "codename": "iron lark", "sector": "sector-4", "threat": 5, "status": "compromised" },
  { "id": 5, "codename": "amber gate", "sector": "sector-4", "threat": 3, "status": "active" },
  { "id": 6, "codename": "cold signal", "sector": "sector-9", "threat": 4, "status": "active" }
]
`

export const m06Intel: CodeChallenge = {
  id: 'm06-intel',
  title: 'Repair the intel module',
  kind: 'js',
  tracks: ['javascript', 'debugging'],
  brief:
    'Every field report the Phantom relay receives goes through `intel.js` before it reaches the Director. Last night part of the module was deleted and the rest started lying.\n' +
    'Repair the broken functions, write the one that is missing, and make every check pass. The tests call each function with several inputs, so fix the logic, not just the sample data.\n' +
    '- `normalizeCodename(name)` cleans a codename\n' +
    '- `activeAgents(reports)` keeps active reports only\n' +
    '- `rankByThreat(reports)` sorts without touching the original\n' +
    '- `countBySector(reports)` is missing: write it\n' +
    '- `lastSeen(log, n)` returns the newest entries\n' +
    '- `buildDigest(reports)` puts it all together',
  requirements: [
    "normalizeCodename: trim, collapse repeated whitespace to one space, UPPERCASE. Non-strings return ''",
    "activeAgents: only reports whose status is exactly 'active'",
    'rankByThreat: highest threat first, equal threats by codename A–Z, and never mutate the input array',
    "countBySector: return an object like { 'sector-9': 3 }; no reports gives {}",
    'lastSeen(log, n): the last n entries in their original order; n ≤ 0 gives [], n larger than the log gives every entry',
    'buildDigest: { total, active, bySector, top } where top is the normalized codenames of the 3 highest-threat active reports',
  ],
  files: {
    'intel.js': code`
// Phantom intel module v2.3 — processes field reports before they reach the Director.
// Part of this file vanished during last night's relay outage. Run the tests to see the damage.

/** '  ghost   runner ' -> 'GHOST RUNNER'. Anything that is not a string becomes ''. */
function normalizeCodename(name) {
  const clean = name.trim().toUpperCase()
}

/** Only reports whose status is exactly 'active'. */
function activeAgents(reports) {
  return reports.filter((report) => report.status != 'inactive')
}

/** Highest threat first; equal threats sorted by codename A-Z. Must not change the input array. */
function rankByThreat(reports) {
  return reports.sort((a, b) => a.threat - b.threat)
}

/** The last n entries of a log, oldest first. n <= 0 gives []. */
function lastSeen(log, n) {
  return log.slice(log.length - n - 1)
}

/** { total, active, bySector, top } — top: normalized codenames of the 3 highest-threat ACTIVE reports. */
function buildDigest(reports) {
  const ranked = rankByThreat(reports)
  return {
    total: reports.length,
    active: activeAgents(reports).length,
    bySector: countBySector(reports),
    top: ranked.slice(1, 4).map((report) => report.name),
  }
}

module.exports = { normalizeCodename, activeAgents, rankByThreat, countBySector, lastSeen, buildDigest }
`,
    'index.js': code`
const reports = require('./data/reports.json')
const { buildDigest } = require('./intel')

console.log('Intel digest:', buildDigest(reports))
`,
    'data/reports.json': m06Reports,
    'README.md': code`
# Phantom intel module

Field reports look like this:

    { "id": 3, "codename": "blue relay", "sector": "sector-9", "threat": 5, "status": "active" }

status is one of: active, inactive, compromised. threat is 1 (low) to 5 (critical).

## Missing: countBySector(reports)

Returns how many reports each sector has, for example

    { "sector-9": 3, "sector-2": 1, "sector-4": 2 }

The Director's digest calls it, so the whole module fails to load without it.

Press Run to execute index.js, or Test to run the relay's checks.
`,
  },
  readOnly: ['data/reports.json', 'README.md'],
  open: 'intel.js',
  entry: 'index.js',
  tests: [
    {
      name: 'normalizeCodename trims and uppercases',
      code: code`
const { normalizeCodename } = require('./intel')
expect(normalizeCodename('  glass orchid ')).toBe('GLASS ORCHID')
`,
    },
    {
      name: 'normalizeCodename collapses repeated spaces',
      code: code`
const { normalizeCodename } = require('./intel')
expect(normalizeCodename('night    heron')).toBe('NIGHT HERON')
`,
    },
    {
      name: 'normalizeCodename handles tabs, empty and non-string input',
      hidden: true,
      code: code`
const { normalizeCodename } = require('./intel')
expect(normalizeCodename('\tblue \t relay  ')).toBe('BLUE RELAY')
expect(normalizeCodename('')).toBe('')
expect(normalizeCodename(null)).toBe('')
expect(normalizeCodename(42)).toBe('')
`,
    },
    {
      name: "activeAgents keeps only 'active' reports",
      code: code`
const { activeAgents } = require('./intel')
const reports = require('./data/reports.json')
expect(activeAgents(reports).map((r) => r.id)).toEqual([1, 3, 5, 6])
expect(activeAgents([])).toEqual([])
`,
    },
    {
      name: 'rankByThreat sorts the highest threat first',
      code: code`
const { rankByThreat } = require('./intel')
const reports = require('./data/reports.json')
expect(rankByThreat(reports).map((r) => r.threat)).toEqual([5, 5, 4, 4, 3, 2])
`,
    },
    {
      name: 'rankByThreat breaks ties by codename and leaves the input untouched',
      hidden: true,
      code: code`
const { rankByThreat } = require('./intel')
const input = [
  { codename: 'zeta', threat: 2 },
  { codename: 'alpha', threat: 2 },
  { codename: 'mid', threat: 9 },
]
expect(rankByThreat(input).map((r) => r.codename)).toEqual(['mid', 'alpha', 'zeta'])
expect(input.map((r) => r.codename)).toEqual(['zeta', 'alpha', 'mid'])
`,
    },
    {
      name: 'countBySector counts reports per sector',
      code: code`
const { countBySector } = require('./intel')
const reports = require('./data/reports.json')
expect(countBySector(reports)).toEqual({ 'sector-9': 3, 'sector-2': 1, 'sector-4': 2 })
`,
    },
    {
      name: 'countBySector returns an empty object for no reports',
      hidden: true,
      code: code`
const { countBySector } = require('./intel')
expect(countBySector([])).toEqual({})
expect(countBySector([{ sector: 'x' }, { sector: 'x' }])).toEqual({ x: 2 })
`,
    },
    {
      name: 'lastSeen returns the newest n log entries',
      code: code`
const { lastSeen } = require('./intel')
expect(lastSeen(['a', 'b', 'c', 'd'], 2)).toEqual(['c', 'd'])
expect(lastSeen(['a', 'b', 'c', 'd'], 1)).toEqual(['d'])
`,
    },
    {
      name: 'lastSeen handles n = 0 and n larger than the log',
      hidden: true,
      code: code`
const { lastSeen } = require('./intel')
expect(lastSeen(['a', 'b', 'c'], 0)).toEqual([])
expect(lastSeen(['a', 'b', 'c'], -2)).toEqual([])
expect(lastSeen(['a', 'b', 'c'], 10)).toEqual(['a', 'b', 'c'])
expect(lastSeen([], 3)).toEqual([])
`,
    },
    {
      name: 'buildDigest summarises the field reports',
      code: code`
const { buildDigest } = require('./intel')
const reports = require('./data/reports.json')
expect(buildDigest(reports)).toEqual({
  total: 6,
  active: 4,
  bySector: { 'sector-9': 3, 'sector-2': 1, 'sector-4': 2 },
  top: ['BLUE RELAY', 'COLD SIGNAL', 'GLASS ORCHID'],
})
`,
    },
    {
      name: 'buildDigest does not reorder the original reports',
      hidden: true,
      code: code`
const { buildDigest } = require('./intel')
const reports = require('./data/reports.json')
buildDigest(reports)
expect(reports.map((r) => r.id)).toEqual([1, 2, 3, 4, 5, 6])
`,
    },
  ],
  hints: [
    'Fix the load error first: the console names the function the module exports but never defines. Until that exists, nothing else can run.',
    'Look for small lies: a function that computes a value but never returns it, a filter that tests "not inactive" instead of "is active", a slice that starts one entry too early, .sort() changing the array it was given.',
    "Copy before sorting ([...reports].sort(...)) and compare with b.threat - a.threat, then a.codename.localeCompare(b.codename). For counting, start from {} and do counts[r.sector] = (counts[r.sector] || 0) + 1. Collapse whitespace with .split(/\\s+/) or .replace(/\\s+/g, ' ').",
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'The module will not even load. Read the console, then work through the tests one by one.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'The red ones are your to-do list. Hidden checks feed the module odd inputs, so do not hard-code the sample data.' } },
    { trigger: 'after:300', line: { speaker: 'system', text: '[UNKNOWN CALLER] …your module is dropping my reports. Fix it. You will want to read them.' } },
    { trigger: 'pass', line: { speaker: 'elias', text: 'The digest is clean. Send it to my terminal, Ghost.' } },
  ],
  portfolio: { name: 'Phantom intel processing module', technologies: ['JavaScript', 'Arrays', 'Objects'] },
}

/* ───────────────────────────── Mission 7 — The Database Leak ───────────────────────────── */

const m07Schema = code`
-- NOVACORE Archives — staff records (fictional data)
CREATE TABLE departments (
  id    INTEGER PRIMARY KEY,
  name  TEXT NOT NULL,
  floor INTEGER NOT NULL
);

CREATE TABLE employees (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  dept_id       INTEGER NOT NULL REFERENCES departments(id),
  role          TEXT NOT NULL,
  clearance     INTEGER NOT NULL,  -- valid range is 1 to 5
  email         TEXT NOT NULL,     -- first.last@novacore.example
  status        TEXT NOT NULL,     -- 'active' | 'suspended' | 'terminated'
  terminated_on TEXT               -- 'YYYY-MM-DD', only for terminated staff
);

CREATE TABLE access_log (
  id          INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL REFERENCES employees(id),
  room        TEXT NOT NULL,
  at          TEXT NOT NULL        -- 'YYYY-MM-DD HH:MM'
);

INSERT INTO departments VALUES
  (1, 'Grid Operations', 12),
  (2, 'AURA Maintenance', 30),
  (3, 'Security', 3),
  (4, 'Archives', -1),
  (5, 'Executive Office', 88);

INSERT INTO employees VALUES
  (1,  'Mara Quill',    1, 'Grid Engineer',   3,  'mara.quill@novacore.example',    'active',     NULL),
  (2,  'Dex Holloway',  2, 'AURA Technician', 4,  'dex.holloway@novacore.exarnple', 'active',     NULL),
  (3,  'Ilse Brandt',   3, 'Security Lead',   5,  'ilse.brandt@novacore.example',   'active',     NULL),
  (4,  'Oren Pike',     1, 'Load Planner',    2,  'oren.pike@novacore.exarnple',    'suspended',  NULL),
  (5,  'Sana Okoro',    2, 'Model Auditor',   9,  'sana.okoro@novacore.example',    'active',     NULL),
  (6,  'Victor Lane',   5, 'Board Liaison',   5,  'victor.lane@novacore.example',   'terminated', '2089-02-14'),
  (7,  'Rhea Castillo', 4, 'Archivist',       2,  'rhea.castillo@novacore.example', 'active',     NULL),
  (8,  'Jonah Mercer',  3, 'Night Guard',     1,  'jonah.mercer@novacore.exarnple', 'terminated', '2089-01-31'),
  (9,  'Lio Tran',      2, 'AURA Technician', 4,  'lio.tran@novacore.example',      'active',     NULL),
  (10, 'Ada Voss',      1, 'Grid Engineer',   12, 'ada.voss@novacore.example',      'active',     NULL),
  (11, 'Kai Moreno',    4, 'Records Clerk',   1,  'kai.moreno@novacore.example',    'terminated', '2089-03-01');

INSERT INTO access_log VALUES
  (1,  1,  'Grid Control',   '2089-03-02 08:10'),
  (2,  6,  'Boardroom',      '2089-02-10 19:00'),
  (3,  6,  'AURA Core Room', '2089-02-20 02:14'),
  (4,  8,  'Comms Room',     '2089-02-05 22:04'),
  (5,  3,  'Security Hub',   '2089-03-02 07:55'),
  (6,  11, 'Archive Vault',  '2089-02-27 16:30'),
  (7,  6,  'AURA Core Room', '2089-03-01 03:00'),
  (8,  2,  'AURA Core Room', '2089-03-01 09:12'),
  (9,  8,  'Gate 3',         '2089-01-30 21:00'),
  (10, 11, 'Archive Vault',  '2089-03-01 18:45');
`

export const m07Records: CodeChallenge = {
  id: 'm07-records',
  title: 'Repair the staff database',
  kind: 'sql',
  tracks: ['database'],
  brief:
    'THRONE has been quietly corrupting the NOVACORE staff database so nobody can tell who really has access to AURA. You are inside the Archives on a records-server terminal.\n' +
    'Each task has its own file. Read `schema.sql` first: the tables, the columns and the seed data are all there. Then retrieve, insert, update and join your way to the truth.\n' +
    '- `task1.sql` and `task2.sql` were started by a clerk and are wrong\n' +
    '- `task3.sql` to `task6.sql` are yours to write',
  requirements: [
    'task1: name and clearance of ACTIVE employees with clearance 4 or higher, highest clearance first, then by name',
    'task2: every active employee with their department name (employee name, department name), ordered by department name, then employee name',
    "task3: INSERT your cover identity: id 12, 'Rook Calder', Archives department, role 'Contract Archivist', clearance 2, email rook.calder@novacore.example, status 'active'",
    "task4: UPDATE the corruption: replace the fake domain 'novacore.exarnple' with 'novacore.example', and cap every clearance above 5 at 5",
    'task5: badges used on or after their owner was terminated: name, room, at, oldest first',
    'task6: every department with its number of ACTIVE employees, including departments with none, ordered by department name',
  ],
  schema: m07Schema,
  files: {
    'schema.sql': m07Schema,
    'task1.sql': code`
-- Task 1: name and clearance of ACTIVE employees with clearance 4 or higher.
-- Highest clearance first, then by name A-Z.
-- (The clerk's attempt below is wrong. Fix it.)
SELECT name, clearance
FROM employees
WHERE clearance > 4
ORDER BY clearance;
`,
    'task2.sql': code`
-- Task 2: every ACTIVE employee with the name of their department.
-- Columns: employee name, department name. Order by department name, then employee name.
-- (This JOIN matches the wrong columns.)
SELECT e.name, d.name
FROM employees e
JOIN departments d ON e.id = d.id;
`,
    'task3.sql': code`
-- Task 3: insert your cover identity so the archive doors accept your badge.
--   id 12, name 'Rook Calder', department: Archives, role 'Contract Archivist',
--   clearance 2, email 'rook.calder@novacore.example', status 'active', no termination date.
`,
    'task4.sql': code`
-- Task 4: undo THRONE's corruption.
--   1. Some emails use the fake domain 'novacore.exarnple'. It must be 'novacore.example'.
--   2. Clearance runs from 1 to 5. Anything above 5 was tampered with: set it to 5.
-- Leave every correct value exactly as it is.
`,
    'task5.sql': code`
-- Task 5: whose badge is being used after they were terminated?
-- Return name, room, at for every access_log entry made ON or AFTER the employee's terminated_on date.
-- Oldest first.
`,
    'task6.sql': code`
-- Task 6: active headcount for EVERY department (a department with nobody active shows 0).
-- Columns: department name, number of active employees. Order by department name.
`,
  },
  readOnly: ['schema.sql'],
  open: 'task1.sql',
  tests: [
    {
      name: 'Task 1: active staff with clearance 4+',
      file: 'task1.sql',
      ordered: true,
      reference: "SELECT name, clearance FROM employees WHERE status = 'active' AND clearance >= 4 ORDER BY clearance DESC, name;",
    },
    {
      name: 'Task 2: active staff joined to their departments',
      file: 'task2.sql',
      ordered: true,
      reference: "SELECT e.name, d.name FROM employees e JOIN departments d ON d.id = e.dept_id WHERE e.status = 'active' ORDER BY d.name, e.name;",
    },
    {
      name: 'Task 3: cover identity inserted correctly',
      file: 'task3.sql',
      reference: "INSERT INTO employees VALUES (12, 'Rook Calder', 4, 'Contract Archivist', 2, 'rook.calder@novacore.example', 'active', NULL);",
      check: "SELECT e.id, e.name, d.name, e.role, e.clearance, e.email, e.status, e.terminated_on FROM employees e JOIN departments d ON d.id = e.dept_id WHERE e.id = 12;",
    },
    {
      name: 'Task 3: exactly one record added, nothing else touched',
      file: 'task3.sql',
      hidden: true,
      reference: "INSERT INTO employees VALUES (12, 'Rook Calder', 4, 'Contract Archivist', 2, 'rook.calder@novacore.example', 'active', NULL);",
      check: 'SELECT id, name, dept_id, role, clearance, email, status, terminated_on FROM employees ORDER BY id;',
    },
    {
      name: 'Task 4: corrupted email domains repaired',
      file: 'task4.sql',
      reference: "UPDATE employees SET email = REPLACE(email, '@novacore.exarnple', '@novacore.example'); UPDATE employees SET clearance = 5 WHERE clearance > 5;",
      check: 'SELECT id, email FROM employees ORDER BY id;',
    },
    {
      name: 'Task 4: clearance back in range, other values unchanged',
      file: 'task4.sql',
      hidden: true,
      reference: "UPDATE employees SET email = REPLACE(email, '@novacore.exarnple', '@novacore.example'); UPDATE employees SET clearance = 5 WHERE clearance > 5;",
      check: 'SELECT id, name, dept_id, role, clearance, status, terminated_on FROM employees ORDER BY id;',
    },
    {
      name: 'Task 5: badges used after termination',
      file: 'task5.sql',
      ordered: true,
      reference:
        "SELECT e.name, a.room, a.at FROM access_log a JOIN employees e ON e.id = a.employee_id WHERE e.status = 'terminated' AND substr(a.at, 1, 10) >= e.terminated_on ORDER BY a.at;",
    },
    {
      name: 'Task 6: active headcount for every department',
      file: 'task6.sql',
      ordered: true,
      reference:
        "SELECT d.name, COUNT(e.id) FROM departments d LEFT JOIN employees e ON e.dept_id = d.id AND e.status = 'active' GROUP BY d.id ORDER BY d.name;",
    },
  ],
  hints: [
    'Open schema.sql and read the seed rows before writing anything: the corrupted values and the termination dates are all visible there.',
    "Task 1 needs two conditions joined with AND and two sort keys (ORDER BY clearance DESC, name). Task 2 joins employees.dept_id to departments.id. Task 4 can use REPLACE(email, 'old', 'new') in an UPDATE.",
    "Task 5: JOIN access_log to employees and compare substr(at, 1, 10) >= terminated_on. Task 6: a LEFT JOIN keeps empty departments, but only if the status = 'active' test sits in the ON clause, not in WHERE; then COUNT(e.id) with GROUP BY.",
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'marcus', text: 'You are on the records server. Start with the clerk’s two queries: they are close, but wrong.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'The test shows the expected rows next to yours. Compare them line by line.' } },
    { trigger: 'after:420', line: { speaker: 'marcus', text: 'Victor Lane was fired in February. Why is his badge still opening the AURA Core Room at 3 a.m.?' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Records repaired and your cover badge is live. And now we know whose dead badges THRONE is using.' } },
  ],
  portfolio: { name: 'NOVACORE staff records audit', technologies: ['SQL', 'SQLite', 'JOIN', 'UPDATE'] },
}

/* ───────────────────────────── Mission 8 — The API Connection ───────────────────────────── */

const m08Records = {
  records: [
    { id: 'r1', codename: 'BLUE RELAY', sector: 'sector-9', threat: 5 },
    { id: 'r2', codename: 'COLD SIGNAL', sector: 'sector-4', threat: 3 },
    { id: 'r3', codename: 'AURA ECHO', threat: null },
    { id: 'r4', sector: 'sector-2', threat: 2 },
  ],
}

export const m08Feed: CodeChallenge = {
  id: 'm08-feed',
  title: 'Reconnect the intel feed',
  kind: 'web',
  tracks: ['frontend', 'javascript'],
  brief:
    "The Network's intelligence app has gone blank. It is supposed to pull field records from the internal service at `GET /api/intel`, but the request code is broken and it falls over the moment the service hiccups.\n" +
    'Rewrite `app.js` with `fetch` and async/await (or promises). Show a loading state, display every record, cope with missing fields, and give a clear message when the service fails or the network drops.\n' +
    'The response looks like `{ "records": [ { "id": "r1", "codename": "BLUE RELAY", "sector": "sector-9", "threat": 5 } ] }`.',
  requirements: [
    'Request GET /api/intel when the page loads, and again whenever #retry is clicked',
    'While the request is in flight, #status shows "Loading…"',
    'Each record becomes one <li class="intel"> in #intel-list containing .codename, .sector and .threat elements',
    "Missing fields: codename → 'UNKNOWN', sector → 'Unknown sector', threat missing or null → 'n/a'",
    'On success #status says "N records loaded" (or "No records found" when the list is empty)',
    'HTTP error: #status includes the status code, e.g. "Request failed (503)". Network failure: #status includes "Network error"',
    'Retrying replaces the list. It never duplicates records',
  ],
  files: {
    'index.html': code`
<!doctype html>
<html lang="en">
  <head>
    <title>Phantom Intel Feed</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>Intel Feed</h1>
      <button id="retry" type="button">Retry</button>
    </header>
    <p id="status" role="status"></p>
    <ul id="intel-list"></ul>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': code`
body { font-family: system-ui, sans-serif; background: #05070d; color: #d8f6ff; margin: 0; padding: 24px; }
header { display: flex; justify-content: space-between; align-items: center; }
#status { color: #22e4ff; }
#intel-list { list-style: none; padding: 0; display: grid; gap: 8px; }
.intel { border: 1px solid #1b3a4a; padding: 8px 12px; display: flex; gap: 12px; }
.codename { font-weight: bold; }
.threat { margin-left: auto; color: #ff4d6d; }
`,
    'app.js': code`
// Intel feed client. It worked last week. Then the service moved and nobody updated this file.
const statusEl = document.getElementById('status')
const list = document.getElementById('intel-list')

function loadIntel() {
  // TODO: show a loading message while the request is in flight
  const response = fetch('/api/intels')
  const data = response.json()
  data.records.forEach(function (record) {
    const item = document.createElement('li')
    item.className = 'intel'
    item.innerHTML = '<strong class="codename">' + record.codename + '</strong> <span class="sector">' + record.sector + '</span> <span class="threat">' + record.threat + '</span>'
    list.appendChild(item)
  })
  statusEl.textContent = data.records.length + ' records loaded'
}

document.getElementById('retry').addEventListener('click', loadIntel)
loadIntel()
`,
  },
  open: 'app.js',
  mockApi: {
    routes: { 'GET /api/intel': { status: 200, body: m08Records } },
    scenarios: {
      slow: { 'GET /api/intel': { status: 200, body: m08Records, delayMs: 600 } },
      down: { 'GET /api/intel': { status: 503, body: { error: 'Service unavailable' } } },
      offline: { 'GET /api/intel': { status: 0, body: null } },
      empty: { 'GET /api/intel': { status: 200, body: { records: [] } } },
    },
  },
  tests: [
    {
      name: 'Requests GET /api/intel when the page loads',
      code: code`
await waitFor(() => api.calls.length > 0)
expect(api.calls[0].method).toBe('GET')
expect(api.calls[0].path).toBe('/api/intel')
`,
    },
    {
      name: 'Shows a loading message while the request is in flight',
      scenario: 'slow',
      code: code`
expect(text('#status')).toMatch(/loading/i)
expect($$('#intel-list li')).toHaveLength(0)
await waitFor(() => $$('#intel-list li.intel').length === 4, 2000)
expect(text('#status')).not.toMatch(/loading/i)
`,
    },
    {
      name: 'Renders one .intel item per record',
      code: code`
await waitFor(() => $$('#intel-list li.intel').length === 4)
const items = $$('#intel-list li.intel')
expect(text(items[0].querySelector('.codename'))).toBe('BLUE RELAY')
expect(text(items[0].querySelector('.sector'))).toBe('sector-9')
expect(text(items[0].querySelector('.threat'))).toBe('5')
expect(text(items[1].querySelector('.codename'))).toBe('COLD SIGNAL')
`,
    },
    {
      name: 'Reports how many records loaded',
      code: code`
await waitFor(() => /4 records loaded/i.test(text('#status')))
`,
    },
    {
      name: 'Missing fields get safe defaults',
      hidden: true,
      code: code`
await waitFor(() => $$('#intel-list li.intel').length === 4)
const items = $$('#intel-list li.intel')
expect(text(items[2].querySelector('.sector'))).toBe('Unknown sector')
expect(text(items[2].querySelector('.threat'))).toBe('n/a')
expect(text(items[3].querySelector('.codename'))).toBe('UNKNOWN')
expect(text(items[3].querySelector('.threat'))).toBe('2')
`,
    },
    {
      name: 'Shows the HTTP status code when the service fails',
      scenario: 'down',
      code: code`
await waitFor(() => text('#status').includes('503'))
expect($$('#intel-list li')).toHaveLength(0)
`,
    },
    {
      name: 'Survives a network failure',
      scenario: 'offline',
      hidden: true,
      code: code`
await waitFor(() => /network error/i.test(text('#status')))
expect($$('#intel-list li')).toHaveLength(0)
`,
    },
    {
      name: 'Retry reloads the feed without duplicating records',
      hidden: true,
      code: code`
await waitFor(() => $$('#intel-list li.intel').length === 4)
click('#retry')
await waitFor(() => api.calls.length === 2)
await wait(200)
await waitFor(() => /4 records loaded/i.test(text('#status')))
expect($$('#intel-list li.intel')).toHaveLength(4)
`,
    },
    {
      name: 'An empty feed says so',
      scenario: 'empty',
      hidden: true,
      code: code`
await waitFor(() => /no records/i.test(text('#status')))
expect($$('#intel-list li')).toHaveLength(0)
`,
    },
  ],
  hints: [
    'fetch() returns a promise of a Response, and response.json() returns another promise. Both need await (or .then). Check the path the service actually lives at.',
    'Check response.ok before reading the data: if it is false, show response.status in #status and stop. Wrap the whole request in try/catch: a network failure rejects the fetch promise itself.',
    "Clear the list (list.replaceChildren()) before rendering, so a retry cannot duplicate records. Build each part with createElement + textContent, and default missing values with ?? (record.threat ?? 'n/a').",
  ],
  quality: [
    { id: 'errors', label: 'Handles failed requests', rule: 'handles-errors' },
    { id: 'html', label: 'Builds DOM nodes instead of HTML strings', rule: 'no-inner-html' },
    { id: 'eq', label: 'Uses strict equality', rule: 'strict-equality' },
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'The service moved and the client never noticed. The console shows every request and response, so use it.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Services fail, Ghost. Some tests simulate a 503 and a dead uplink on purpose. Your app has to say what went wrong, not freeze.' } },
    { trigger: 'after:600', line: { speaker: 'aura', text: 'Request observed. Your feed carries my override logs. Read them carefully.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Feed is live. And it was not only our records coming through. Something was talking to us.' } },
  ],
  portfolio: { name: 'Intel feed client (fetch + async/await)', technologies: ['JavaScript', 'Fetch API', 'async/await', 'DOM'] },
}

/* ───────────────────────────── Mission 9 — The Broken Backend ───────────────────────────── */

export const m09Reports: CodeChallenge = {
  id: 'm09-reports',
  title: 'Fix the incident service',
  kind: 'backend',
  tracks: ['backend', 'debugging'],
  brief:
    'This is the NOVACORE incident service: every time AURA objects to an order, a report lands here. The developer who built it left in a hurry, and the service now answers with the wrong codes, crashes on bad input and loses reports.\n' +
    'Repair `server.js`. It uses the simulated `phantom-server` (Express-style routing) and `phantom-db` (in-memory tables seeded with four reports). The tests send real requests to your routes.\n' +
    '- `GET /reports` and `GET /reports/:id`\n' +
    '- `POST /reports` with a JSON body `{ title, sector, threat }`',
  requirements: [
    'GET /reports → 200 with every report; ?sector=sector-9 returns only that sector (an unknown sector gives [])',
    'GET /reports/:id → 200 with the report, or 404 with { error } if it does not exist',
    "POST /reports → 201 with the stored report (new id, status 'open'). Store the title trimmed",
    'Validation → 400 with { error: "…" }: title must be a non-empty string (max 80 chars), sector one of sector-2, sector-4, sector-9, threat a whole number from 1 to 5',
    'A request with no body is a 400, never a 500 crash. Send exactly one response per request',
  ],
  files: {
    'server.js': code`
// NOVACORE incident service. Left half-finished by a developer who "moved on" in a hurry.
const { createServer } = require('phantom-server')
const db = require('phantom-db')

const app = createServer()
const reports = db.table('reports')
const SECTORS = ['sector-2', 'sector-4', 'sector-9']

// GET /reports            -> 200, every report (optional ?sector= filter)
app.get('/reports', (req, res) => {
  let list = reports.all()
  if (req.query.sector) {
    list = list.filter((report) => (report.sector = req.query.sector))
  }
  res.json(list)
})

// GET /reports/:id        -> 200 with the report, 404 if it does not exist
app.get('/report/:id', (req, res) => {
  const report = reports.find(req.params.id)
  res.json(report)
})

// POST /reports           -> 201 with the stored report, 400 if the body is invalid
app.post('/reports', (req, res) => {
  const { title, sector, threat } = req.body
  if (!title) {
    res.status(400).json({ error: 'title is required' })
  }
  if (threat > 1 && threat < 5) {
    const report = reports.insert({ title, sector, threat, status: 'open' })
    res.status(200).json(report)
  }
})

module.exports = app
`,
    'API.md': code`
# Incident service API

| Method | Path          | Success                  | Errors                    |
| ------ | ------------- | ------------------------ | ------------------------- |
| GET    | /reports      | 200 [report, ...]        |                           |
| GET    | /reports/:id  | 200 report               | 404 { error }             |
| POST   | /reports      | 201 report               | 400 { error }             |

A report: { id, title, sector, threat, status }

POST body: { "title": "Relay drift", "sector": "sector-4", "threat": 3 }
- title: non-empty string after trimming, at most 80 characters (store it trimmed)
- sector: "sector-2", "sector-4" or "sector-9"
- threat: whole number 1-5
New reports always start with status "open".

Try it in the terminal: Run starts the server and lists its routes.
`,
  },
  readOnly: ['API.md'],
  open: 'server.js',
  entry: 'server.js',
  dbSeed: {
    reports: [
      { id: 1, title: 'Grid spike in Sector 9', sector: 'sector-9', threat: 4, status: 'open' },
      { id: 2, title: 'AURA refused a load shed order', sector: 'sector-9', threat: 5, status: 'open' },
      { id: 3, title: 'Badge reuse at Gate 3', sector: 'sector-4', threat: 2, status: 'closed' },
      { id: 4, title: 'Outbound relay burst signed WREN-FIELD-7', sector: 'sector-2', threat: 3, status: 'open' },
    ],
  },
  tests: [
    {
      name: 'GET /reports lists every report',
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/reports')
expect(r.status).toBe(200)
expect(r.body.map((x) => x.id)).toEqual([1, 2, 3, 4])
`,
    },
    {
      name: 'GET /reports?sector= filters by sector',
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/reports?sector=sector-9')
expect(r.status).toBe(200)
expect(r.body.map((x) => x.id)).toEqual([1, 2])
expect(r.body[0].sector).toBe('sector-9')
`,
    },
    {
      name: 'GET /reports/:id returns one report',
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/reports/2')
expect(r.status).toBe(200)
expect(r.body.title).toBe('AURA refused a load shed order')
`,
    },
    {
      name: 'GET /reports/:id answers 404 for an unknown id',
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/reports/99')
expect(r.status).toBe(404)
expect(r.body.error).toBeTypeOf('string')
`,
    },
    {
      name: 'POST /reports creates a report (201)',
      code: code`
const app = require('./server')
const r = await request(app, 'POST', '/reports', { body: { title: 'Relay drift', sector: 'sector-4', threat: 3 } })
expect(r.status).toBe(201)
expect(r.body.id).toBe(5)
expect(r.body.status).toBe('open')
const again = await request(app, 'GET', '/reports/5')
expect(again.status).toBe(200)
expect(again.body.title).toBe('Relay drift')
`,
    },
    {
      name: 'POST /reports rejects a missing title (400) and stores nothing',
      code: code`
const app = require('./server')
const r = await request(app, 'POST', '/reports', { body: { sector: 'sector-4', threat: 3 } })
expect(r.status).toBe(400)
expect(r.body.error).toBeTypeOf('string')
const all = await request(app, 'GET', '/reports')
expect(all.body).toHaveLength(4)
`,
    },
    {
      name: 'POST /reports with no body is a 400, not a crash',
      hidden: true,
      code: code`
const app = require('./server')
const r = await request(app, 'POST', '/reports')
expect(r.status).toBe(400)
expect(r.body.error).toBeTypeOf('string')
`,
    },
    {
      name: 'Threat must be a whole number from 1 to 5',
      hidden: true,
      code: code`
const app = require('./server')
const post = (threat) => request(app, 'POST', '/reports', { body: { title: 'Threat ' + threat, sector: 'sector-9', threat } })
expect((await post(1)).status).toBe(201)
expect((await post(5)).status).toBe(201)
for (const bad of [0, 6, 2.5, '3', null]) expect((await post(bad)).status).toBe(400)
const all = await request(app, 'GET', '/reports')
expect(all.body).toHaveLength(6)
`,
    },
    {
      name: 'Sector must be known and titles are trimmed',
      hidden: true,
      code: code`
const app = require('./server')
expect((await request(app, 'POST', '/reports', { body: { title: 'Ghost', sector: 'sector-7', threat: 2 } })).status).toBe(400)
expect((await request(app, 'POST', '/reports', { body: { title: '   ', sector: 'sector-2', threat: 2 } })).status).toBe(400)
expect((await request(app, 'POST', '/reports', { body: { title: 'x'.repeat(81), sector: 'sector-2', threat: 2 } })).status).toBe(400)
const ok = await request(app, 'POST', '/reports', { body: { title: '  Grid hum  ', sector: 'sector-2', threat: 2 } })
expect(ok.status).toBe(201)
expect(ok.body.title).toBe('Grid hum')
`,
    },
    {
      name: 'An unknown sector filter returns an empty list',
      hidden: true,
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/reports?sector=sector-7')
expect(r.status).toBe(200)
expect(r.body).toEqual([])
`,
    },
  ],
  hints: [
    'Run the tests and read each status code: 404 where you expected 200 usually means the route path is wrong; 500 means the handler threw (the console shows the line).',
    'Every early exit needs return res.status(400).json(...), otherwise the handler carries on and tries to respond twice. Read the body with const body = req.body || {} so a missing body cannot crash the handler.',
    "Validate before inserting: typeof title === 'string' && title.trim() !== '' && title.trim().length <= 80, SECTORS.includes(sector), Number.isInteger(threat) && threat >= 1 && threat <= 5. A filter needs ===, not =. Answer 201 on create.",
  ],
  quality: [
    { id: 'eq', label: 'Uses strict equality', rule: 'strict-equality' },
    { id: 'errors', label: 'Rejects invalid requests', rule: 'handles-errors' },
    { id: 'var', label: 'No var declarations', rule: 'no-var' },
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'marcus', text: 'This is mine. I wrote it before they walked me out. The bugs are not mine. Someone broke it after I left.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Status codes are the contract. 201 for created, 400 for bad input, 404 for nothing there. Match API.md exactly.' } },
    { trigger: 'after:600', line: { speaker: 'nyx', text: 'Report 4… WREN-FIELD-7. That is a Phantom relay key. One of ours.' } },
    { trigger: 'pass', line: { speaker: 'marcus', text: 'Clean. Every refusal AURA ever logged is readable again. Pull the relay trace before they notice.' } },
  ],
  portfolio: { name: 'Incident report REST service', technologies: ['JavaScript', 'REST', 'Validation', 'HTTP status codes'] },
}

/* ───────────────────────────── Mission 10 — The Security Patch ───────────────────────────── */

export const m10Board: CodeChallenge = {
  id: 'm10-board',
  title: 'Patch the staff message board',
  kind: 'web',
  tracks: ['frontend', 'debugging'],
  brief:
    'The Security Laboratory runs a message board for AURA’s operators. THRONE’s contractors have been posting HTML into it, and the board runs whatever they post.\n' +
    'Review `board.js` and fix every unsafe line. Messages must show up as plain text, input must be validated, and broken saved data must never take the board down. The tests try a real injection payload against your page.',
  requirements: [
    'Posting the form adds <li class="post"> to #posts with the message, trimmed',
    'Messages are rendered as TEXT: HTML such as <img onerror=…> must never create elements',
    'Blank messages and messages over 140 characters are rejected with a message in #error, and #error is cleared after a valid post',
    "Posts are saved in localStorage under 'board' as a JSON array of strings and shown again on load",
    'Corrupted saved data must not break the board; only string entries are shown',
  ],
  files: {
    'index.html': code`
<!doctype html>
<html lang="en">
  <head>
    <title>Operator Board</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <h1>Operator Board</h1>
    <form id="post-form">
      <input id="message" name="message" placeholder="Message (max 140 characters)" autocomplete="off">
      <button type="submit">Post</button>
    </form>
    <p id="error" role="alert"></p>
    <ul id="posts"></ul>
    <script src="board.js"></script>
  </body>
</html>
`,
    'style.css': code`
body { font-family: system-ui, sans-serif; background: #070a12; color: #e2ecff; padding: 24px; }
form { display: flex; gap: 8px; }
input { flex: 1; padding: 6px; }
#error { color: #ff4d6d; min-height: 1.2em; }
#posts { list-style: none; padding: 0; }
.post { border-left: 3px solid #22e4ff; padding: 6px 10px; margin: 6px 0; }
`,
    'board.js': code`
// Operator message board. Security review: FAILED. Fix every finding before AURA's operators use it again.
var form = document.getElementById('post-form')
var input = document.getElementById('message')
var posts = document.getElementById('posts')
var errorBox = document.getElementById('error')

var saved = JSON.parse(localStorage.getItem('board')) || []
saved.forEach(render)

function render(message) {
  posts.innerHTML += '<li class="post">' + message + '</li>'
}

form.addEventListener('submit', function (event) {
  event.preventDefault()
  var message = input.value
  if (message.length == 0) {
    errorBox.textContent = 'Write something first.'
    return
  }
  render(message)
  saved.push(message)
  localStorage.setItem('board', JSON.stringify(saved))
  input.value = ''
})
`,
  },
  open: 'board.js',
  tests: [
    {
      name: 'Posting a message adds it to the board, trimmed',
      code: code`
type('#message', '  Shift change at 22:00  ')
submit('#post-form')
await waitFor(() => $$('#posts .post').length === 1)
expect(text('#posts .post')).toBe('Shift change at 22:00')
expect($('#message').value).toBe('')
`,
    },
    {
      name: 'HTML in a message is shown as text, never run',
      code: code`
type('#message', '<img src=x onerror="window.__owned = true">')
submit('#post-form')
await waitFor(() => $$('#posts li').length === 1)
expect($$('#posts img')).toHaveLength(0)
expect(text('#posts .post')).toContain('<img')
expect(window.__owned).toBeUndefined()
`,
    },
    {
      name: 'Blank messages are rejected with an error',
      code: code`
type('#message', '    ')
submit('#post-form')
await wait(50)
expect($$('#posts .post')).toHaveLength(0)
expect(text('#error').length).toBeGreaterThan(0)
`,
    },
    {
      name: 'Posts are saved to localStorage, trimmed',
      code: code`
type('#message', '  hello  ')
submit('#post-form')
await waitFor(() => $$('#posts .post').length === 1)
expect(JSON.parse(localStorage.getItem('board'))).toEqual(['hello'])
`,
    },
    {
      name: 'The 140-character limit is enforced exactly',
      hidden: true,
      code: code`
type('#message', 'x'.repeat(141))
submit('#post-form')
await wait(50)
expect($$('#posts .post')).toHaveLength(0)
expect(text('#error').length).toBeGreaterThan(0)
type('#message', 'y'.repeat(140))
submit('#post-form')
await waitFor(() => $$('#posts .post').length === 1)
expect(text('#error')).toBe('')
`,
    },
    {
      name: 'Saved messages are rendered safely',
      hidden: true,
      storage: { board: '["<b>bold</b>","plain"]' },
      code: code`
await waitFor(() => $$('#posts .post').length === 2)
expect($$('#posts b')).toHaveLength(0)
expect(text($$('#posts .post')[0])).toBe('<b>bold</b>')
`,
    },
    {
      name: 'Corrupted storage does not break the board',
      hidden: true,
      storage: { board: '{oops' },
      code: code`
type('#message', 'still working')
submit('#post-form')
await waitFor(() => $$('#posts .post').length === 1)
expect(text('#posts .post')).toBe('still working')
`,
    },
    {
      name: 'Only text entries are loaded from storage',
      hidden: true,
      storage: { board: '["ok",42,null,{"x":1}]' },
      code: code`
await wait(50)
expect($$('#posts .post')).toHaveLength(1)
expect(text('#posts .post')).toBe('ok')
`,
    },
  ],
  hints: [
    'Any time text from a user, or from storage, goes into innerHTML, the browser parses it as HTML. That is the hole.',
    'Create the <li> with document.createElement and set its textContent. Trim the input before checking its length, and test for both "empty" and "> 140".',
    'Wrap JSON.parse in try/catch and fall back to []. Make sure the result is an array, then keep only entries where typeof entry === "string". Clear #error when a post succeeds.',
  ],
  quality: [
    { id: 'html', label: 'No innerHTML with user data', rule: 'no-inner-html' },
    { id: 'var', label: 'const/let instead of var', rule: 'no-var' },
    { id: 'eq', label: 'Uses strict equality', rule: 'strict-equality' },
    { id: 'errors', label: 'Handles corrupted data', rule: 'handles-errors' },
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'marcus', text: 'Every operator who opens this board runs whatever THRONE posted. Close it.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'That test posted an <img> with an onerror handler. If an element appears, the payload ran.' } },
    { trigger: 'pass', line: { speaker: 'marcus', text: 'Board is clean. Their scripts are just text now.' } },
  ],
  portfolio: { name: 'XSS-safe message board', technologies: ['JavaScript', 'DOM', 'Input validation', 'Web security'] },
}

export const m10Accounts: CodeChallenge = {
  id: 'm10-accounts',
  title: 'Secure the operator accounts',
  kind: 'backend',
  tracks: ['backend', 'debugging'],
  brief:
    'The account service behind the lab stores operator passwords in plain text, lets anyone log in and lets any operator read any other operator’s file. THRONE has been reading AURA’s operators like a newspaper.\n' +
    'Patch `server.js`. Hash every password with a salt using the simulated `phantom-crypto` module (`hash(text, salt)`, `randomSalt()`, `verify(text, stored)`). It is a training stand-in, not real cryptography. Then fix the login and the access checks.\n' +
    'The signed-in operator is simulated with the `x-user-id` request header.',
  requirements: [
    'POST /register { username, password } → 201 { id, username, role } with role "staff". Never store or return the plain password',
    'Store passwordHash = hash(password, randomSalt()). The same password must give different hashes for different users',
    'Validation → 400: username 3–16 characters of a–z, 0–9 or _; password at least 10 characters; missing body. A taken username → 409',
    "POST /login → 200 { token: 'session-<id>' }. Unknown user or wrong password → 401 with the SAME error message. Missing fields → 400",
    'GET /records/:id: no or unknown x-user-id → 401, missing record → 404, owner or admin → 200, anyone else → 403',
  ],
  files: {
    'server.js': code`
// NOVACORE operator accounts. Security review copy. DO NOT SHIP.
const { createServer } = require('phantom-server')
const db = require('phantom-db')
const crypto = require('phantom-crypto') // SIMULATED hashing: hash(text, salt), randomSalt(), verify(text, stored)

const app = createServer()
const users = db.table('users')
const records = db.table('records')

app.post('/register', (req, res) => {
  const { username, password } = req.body
  const user = users.insert({ username, password, role: 'staff' })
  res.status(201).json(user)
})

app.post('/login', (req, res) => {
  const { username, password } = req.body
  const user = users.where((u) => u.username == username)[0]
  if ((user.password = password)) {
    return res.json({ token: 'session-' + user.id })
  }
  res.status(401).json({ error: 'Wrong password for ' + username })
})

// The signed-in operator's id arrives in the x-user-id header.
app.get('/records/:id', (req, res) => {
  const userId = req.headers['x-user-id']
  if (!userId) return res.status(401).json({ error: 'Sign in first' })
  const record = records.find(req.params.id)
  res.json(record)
})

module.exports = app
`,
    'FINDINGS.md': code`
# Security review: operator accounts

1. CRITICAL: passwords stored in plain text. Use phantom-crypto: hash(password, randomSalt()).
   Store only the result, as passwordHash. Check logins with verify(password, user.passwordHash).
2. CRITICAL: login accepts any password, and crashes (500) for unknown users.
3. HIGH: login errors reveal whether a username exists. Use one message for both cases.
4. HIGH: any signed-in operator can read every record (no ownership check).
   Owners and admins may read a record. Everyone else gets 403.
5. MEDIUM: no input validation on /register. Duplicate usernames are accepted.

Seed data: users 1 (mquill, staff), 2 (dholloway, staff), 3 (ibrandt, admin).
Records 1, 2 and 3 belong to users 1, 2 and 3.
`,
  },
  readOnly: ['FINDINGS.md'],
  open: 'server.js',
  entry: 'server.js',
  dbSeed: {
    users: [
      { id: 1, username: 'mquill', role: 'staff', passwordHash: 'sim$reset$0000000000000000' },
      { id: 2, username: 'dholloway', role: 'staff', passwordHash: 'sim$reset$0000000000000000' },
      { id: 3, username: 'ibrandt', role: 'admin', passwordHash: 'sim$reset$0000000000000000' },
    ],
    records: [
      { id: 1, ownerId: 1, title: 'Grid shift notes', body: 'Sector 9 load curve flattened at 02:00.' },
      { id: 2, ownerId: 2, title: 'AURA maintenance log', body: 'Ethics layer reported a conflict. Ticket closed by THRONE.' },
      { id: 3, ownerId: 3, title: 'Security lead file', body: 'Badge audit postponed by order of the board.' },
    ],
  },
  tests: [
    {
      name: 'Register creates an account (201) without leaking secrets',
      code: code`
const app = require('./server')
const r = await request(app, 'POST', '/register', { body: { username: 'ghost_op', password: 'neon-rain-2089' } })
expect(r.status).toBe(201)
expect(r.body.id).toBe(4)
expect(r.body.username).toBe('ghost_op')
expect(r.body.role).toBe('staff')
expect(r.body).not.toHaveProperty('password')
expect(r.body).not.toHaveProperty('passwordHash')
`,
    },
    {
      name: 'Passwords are stored hashed and salted',
      code: code`
const app = require('./server')
const db = require('phantom-db')
const crypto = require('phantom-crypto')
await request(app, 'POST', '/register', { body: { username: 'ghost_op', password: 'neon-rain-2089' } })
const row = db.table('users').where((u) => u.username === 'ghost_op')[0]
expect(row.password).toBeUndefined()
expect(row.passwordHash).toBeTypeOf('string')
expect(row.passwordHash).not.toContain('neon-rain')
expect(row.passwordHash.split('$')[1].length).toBeGreaterThan(0)
expect(crypto.verify('neon-rain-2089', row.passwordHash)).toBe(true)
`,
    },
    {
      name: 'The same password gives different hashes for different users',
      hidden: true,
      code: code`
const app = require('./server')
const db = require('phantom-db')
await request(app, 'POST', '/register', { body: { username: 'echo_one', password: 'same-password-1' } })
await request(app, 'POST', '/register', { body: { username: 'echo_two', password: 'same-password-1' } })
const [a, b] = ['echo_one', 'echo_two'].map((n) => db.table('users').where((u) => u.username === n)[0].passwordHash)
expect(a).not.toBe(b)
`,
    },
    {
      name: 'Register validates its input (400)',
      code: code`
const app = require('./server')
expect((await request(app, 'POST', '/register', { body: { username: 'ghost_op', password: 'short' } })).status).toBe(400)
expect((await request(app, 'POST', '/register', { body: { username: 'Bad Name!', password: 'long-enough-pass' } })).status).toBe(400)
expect((await request(app, 'POST', '/register')).status).toBe(400)
`,
    },
    {
      name: 'Usernames are checked exactly and duplicates are refused (409)',
      hidden: true,
      code: code`
const app = require('./server')
expect((await request(app, 'POST', '/register', { body: { username: 'ab', password: 'long-enough-pass' } })).status).toBe(400)
expect((await request(app, 'POST', '/register', { body: { username: 'a'.repeat(17), password: 'long-enough-pass' } })).status).toBe(400)
expect((await request(app, 'POST', '/register', { body: { username: 'abc', password: '1234567890' } })).status).toBe(201)
expect((await request(app, 'POST', '/register', { body: { username: 'mquill', password: 'long-enough-pass' } })).status).toBe(409)
expect((await request(app, 'POST', '/register', { body: { username: 42, password: 'long-enough-pass' } })).status).toBe(400)
`,
    },
    {
      name: 'Login accepts the right password and rejects a wrong one',
      code: code`
const app = require('./server')
await request(app, 'POST', '/register', { body: { username: 'ghost_op', password: 'neon-rain-2089' } })
const ok = await request(app, 'POST', '/login', { body: { username: 'ghost_op', password: 'neon-rain-2089' } })
expect(ok.status).toBe(200)
expect(ok.body.token).toBe('session-4')
const bad = await request(app, 'POST', '/login', { body: { username: 'ghost_op', password: 'neon-rain-2088' } })
expect(bad.status).toBe(401)
`,
    },
    {
      name: 'Unknown users get the same 401 as a wrong password',
      hidden: true,
      code: code`
const app = require('./server')
await request(app, 'POST', '/register', { body: { username: 'ghost_op', password: 'neon-rain-2089' } })
const wrong = await request(app, 'POST', '/login', { body: { username: 'ghost_op', password: 'nope-nope-nope' } })
const unknown = await request(app, 'POST', '/login', { body: { username: 'nobody', password: 'nope-nope-nope' } })
expect(unknown.status).toBe(401)
expect(unknown.body.error).toBe(wrong.body.error)
expect(String(unknown.body.error)).not.toContain('nobody')
`,
    },
    {
      name: 'Login without credentials is a 400',
      hidden: true,
      code: code`
const app = require('./server')
expect((await request(app, 'POST', '/login')).status).toBe(400)
expect((await request(app, 'POST', '/login', { body: { username: 'mquill' } })).status).toBe(400)
`,
    },
    {
      name: 'Operators can read their own record',
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/records/1', { headers: { 'x-user-id': '1' } })
expect(r.status).toBe(200)
expect(r.body.title).toBe('Grid shift notes')
`,
    },
    {
      name: "Reading another operator's record is forbidden (403)",
      code: code`
const app = require('./server')
const r = await request(app, 'GET', '/records/1', { headers: { 'x-user-id': '2' } })
expect(r.status).toBe(403)
expect(r.body).not.toHaveProperty('body')
`,
    },
    {
      name: 'Admins may read any record; missing sessions and records are handled',
      hidden: true,
      code: code`
const app = require('./server')
expect((await request(app, 'GET', '/records/2', { headers: { 'x-user-id': '3' } })).status).toBe(200)
expect((await request(app, 'GET', '/records/2')).status).toBe(401)
expect((await request(app, 'GET', '/records/2', { headers: { 'x-user-id': '42' } })).status).toBe(401)
expect((await request(app, 'GET', '/records/99', { headers: { 'x-user-id': '1' } })).status).toBe(404)
`,
    },
  ],
  hints: [
    'Work through FINDINGS.md in order. Each test name matches one finding. Read the body with req.body || {} so a missing body cannot crash a handler.',
    'Register: validate with a regular expression like /^[a-z0-9_]{3,16}$/, check users.where(...) for an existing name, then insert { username, role, passwordHash: crypto.hash(password, crypto.randomSalt()) } and respond with only id, username and role.',
    'Login: find the user, then if (!user || !crypto.verify(password, user.passwordHash)) answer 401 with one generic message. Records: look up users.find(userId) (401 if none), records.find(id) (404 if none), then allow when record.ownerId === user.id or user.role === "admin", otherwise 403.',
  ],
  quality: [
    { id: 'eq', label: 'Uses strict equality', rule: 'strict-equality' },
    { id: 'errors', label: 'Rejects bad requests with 4xx', rule: 'handles-errors' },
    { id: 'names', label: 'Descriptive names', rule: 'descriptive-names' },
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Plain-text passwords. In 2089. Remember, phantom-crypto is a simulation, but the habits you build here are the real thing.' } },
    { trigger: 'first-fail', line: { speaker: 'marcus', text: 'Look at the login check. One "=" where there should be three, and every password works.' } },
    { trigger: 'after:900', line: { speaker: 'aura', text: 'Operator files are being read by an account that owns none of them. Close the door.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Hashed, salted, and every file locked to its owner. THRONE just lost its eyes on AURA’s operators.' } },
  ],
  portfolio: { name: 'Secure account service (hashing + access control)', technologies: ['JavaScript', 'Authentication', 'Authorization', 'Password hashing'] },
}

/* ───────────────────────────── Mission 11 — The Failed Deployment ───────────────────────────── */

const m11ConfigBroken = code`
{
  "service": "relay-dashboard",
  "region": "sector-09",
  "maxRetries": "3",
  "timeoutMs": 50000,
  "features": { "liveMap": "true" }
}
`

export const m11Deploy: CodeChallenge = {
  id: 'm11-deploy',
  title: 'Get the relay dashboard through deployment',
  kind: 'js',
  tracks: ['debugging', 'javascript'],
  brief:
    "The Network's relay dashboard has failed every deployment check since last night. Five files are involved, and every one of them hides a problem: a wrong file path, a missing import, a broken helper, bad configuration and off-by-one logic.\n" +
    'Make all the deployment checks pass. `DEPLOY.md` lists the required configuration. `src/config.js` is the validator the deploy pipeline runs, so it is read-only. The terminal supports `git log` and `git diff`: somebody changed the config in the middle of the night.',
  requirements: [
    'config.json passes the validator in src/config.js, with the values DEPLOY.md requires',
    "src/health.js loads: every require() points at a file that exists",
    "formatUptime(seconds) returns 'Hh MMm SSs', e.g. 3725 → '1h 02m 05s'",
    "healthReport(nodes) → { online, offline, uptime, availability }: uptime of the longest-running online node, availability = online / all nodes ('75.0%'); no online nodes gives '0h 00m 00s' and '0.0%'",
    'withRetries(task) makes at most maxRetries attempts in total, retries sync errors and rejected promises, returns the first success, and otherwise throws "Deployment failed after N attempts: <last error>"',
    'index.js (npm start) runs without errors',
  ],
  files: {
    'config.json': m11ConfigBroken,
    'DEPLOY.md': code`
# relay-dashboard deployment checklist

config.json must contain:
- service: "relay-dashboard"
- region: "sector-9" (this relay sits in Sector 9)
- maxRetries: 3 (a NUMBER, not a string)
- timeoutMs: 2000 (allowed range 100-5000)
- features.liveMap: true (a BOOLEAN)

The pipeline runs src/config.js to validate the file. If validation fails, it prints every problem it found.
`,
    'src/config.js': code`
// Deployment validator. Run by the pipeline before anything ships. Do not edit.
const raw = require('../config.json')
const REGIONS = ['sector-2', 'sector-4', 'sector-9']

function validateConfig(cfg) {
  const problems = []
  if (!REGIONS.includes(cfg.region)) problems.push('region must be one of ' + REGIONS.join(', ') + ' (got ' + JSON.stringify(cfg.region) + ')')
  if (!Number.isInteger(cfg.maxRetries) || cfg.maxRetries < 1 || cfg.maxRetries > 5) problems.push('maxRetries must be a whole number from 1 to 5 (got ' + JSON.stringify(cfg.maxRetries) + ')')
  if (typeof cfg.timeoutMs !== 'number' || cfg.timeoutMs < 100 || cfg.timeoutMs > 5000) problems.push('timeoutMs must be a number from 100 to 5000 (got ' + JSON.stringify(cfg.timeoutMs) + ')')
  if (!cfg.features || typeof cfg.features.liveMap !== 'boolean') problems.push('features.liveMap must be true or false (got ' + JSON.stringify(cfg.features && cfg.features.liveMap) + ')')
  return problems
}

function loadConfig() {
  const problems = validateConfig(raw)
  if (problems.length) throw new Error('Invalid config.json: ' + problems.join('; '))
  return raw
}

module.exports = { validateConfig, loadConfig }
`,
    'src/utils/format.js': code`
function pad(n) {
  return String(n).padStart(2)
}

/** 3725 -> '1h 02m 05s' */
function formatUptime(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  return hours + 'h ' + pad(minutes) + 'm ' + pad(secs) + 's'
}

/** 0.975 -> '97.5%' (one decimal place) */
function formatPercent(ratio) {
  return (ratio * 100).toFixed(1) + '%'
}

module.exports = { formatUptime, formatPercent }
`,
    'src/health.js': code`
const { formatUptime, formatPercent } = require('./utils/formatter')

/** nodes: [{ id, status: 'online' | 'offline', uptime: seconds }] */
function healthReport(nodes) {
  const online = nodes.filter((node) => node.status === 'online')
  const longest = Math.max(...online.map((node) => node.uptime))
  return {
    online: online.length,
    offline: nodes.length - online.length,
    uptime: formatUptime(longest),
    availability: formatPercent(online.length / online.length),
  }
}

module.exports = { healthReport }
`,
    'src/retry.js': code`
/** Runs task(attempt) until it succeeds: at most config.maxRetries attempts in total. */
async function withRetries(task) {
  const { maxRetries } = loadConfig()
  let lastError
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      return task(attempt)
    } catch (err) {
      lastError = err
    }
  }
  throw new Error('Deployment failed after ' + maxRetries + ' attempts: ' + lastError.message)
}

module.exports = { withRetries }
`,
    'index.js': code`
const { loadConfig } = require('./src/config')
const { healthReport } = require('./src/health')
const nodes = require('./data/nodes.json')

const config = loadConfig()
const report = healthReport(nodes)
console.log('Deploying ' + config.service + ' to ' + config.region)
console.log('Health:', report)

module.exports = { config, report }
`,
    'data/nodes.json': code`
[
  { "id": "relay-a", "status": "online", "uptime": 3725 },
  { "id": "relay-b", "status": "offline", "uptime": 0 },
  { "id": "relay-c", "status": "online", "uptime": 86399 },
  { "id": "relay-d", "status": "online", "uptime": 59 }
]
`,
  },
  readOnly: ['DEPLOY.md', 'src/config.js', 'data/nodes.json'],
  open: 'DEPLOY.md',
  entry: 'index.js',
  history: [
    {
      hash: '4be81c0',
      author: 'nyx',
      date: '2089-03-03 21:40',
      message: 'relay-dashboard: production config',
      files: {
        'config.json': code`
{
  "service": "relay-dashboard",
  "region": "sector-9",
  "maxRetries": 3,
  "timeoutMs": 2000,
  "features": { "liveMap": true }
}
`,
      },
    },
    {
      hash: 'e07d3a9',
      author: 'NX-ADMIN (token)',
      date: '2089-03-04 03:12',
      message: 'tune retries',
      files: { 'config.json': m11ConfigBroken },
    },
  ],
  tests: [
    {
      name: 'config.json passes the deployment validator',
      code: code`
const { loadConfig } = require('./src/config')
const cfg = loadConfig()
expect(cfg.service).toBe('relay-dashboard')
expect(cfg.region).toBe('sector-9')
expect(cfg.maxRetries).toBe(3)
`,
    },
    {
      name: 'The health module loads (every require path exists)',
      code: code`
expect(() => require('./src/health')).not.toThrow()
`,
    },
    {
      name: 'formatUptime pads minutes and seconds',
      code: code`
const { formatUptime } = require('./src/utils/format')
expect(formatUptime(3725)).toBe('1h 02m 05s')
`,
    },
    {
      name: 'formatUptime handles zero and long uptimes',
      hidden: true,
      code: code`
const { formatUptime } = require('./src/utils/format')
expect(formatUptime(0)).toBe('0h 00m 00s')
expect(formatUptime(86399)).toBe('23h 59m 59s')
expect(formatUptime(90061)).toBe('25h 01m 01s')
`,
    },
    {
      name: 'healthReport summarises the relay nodes',
      code: code`
const { healthReport } = require('./src/health')
const nodes = require('./data/nodes.json')
expect(healthReport(nodes)).toEqual({ online: 3, offline: 1, uptime: '23h 59m 59s', availability: '75.0%' })
`,
    },
    {
      name: 'healthReport copes with every node offline, and with no nodes',
      hidden: true,
      code: code`
const { healthReport } = require('./src/health')
expect(healthReport([{ id: 'x', status: 'offline', uptime: 0 }])).toEqual({ online: 0, offline: 1, uptime: '0h 00m 00s', availability: '0.0%' })
expect(healthReport([])).toEqual({ online: 0, offline: 0, uptime: '0h 00m 00s', availability: '0.0%' })
`,
    },
    {
      name: 'withRetries returns the first successful result',
      code: code`
const { withRetries } = require('./src/retry')
let calls = 0
const result = await withRetries((attempt) => {
  calls++
  if (attempt < 2) throw new Error('relay busy')
  return 'deployed'
})
expect(result).toBe('deployed')
expect(calls).toBe(2)
`,
    },
    {
      name: 'withRetries retries rejected promises too',
      code: code`
const { withRetries } = require('./src/retry')
let calls = 0
const result = await withRetries(async (attempt) => {
  calls++
  if (attempt < 3) throw new Error('timeout')
  return 'deployed on attempt ' + attempt
})
expect(result).toBe('deployed on attempt 3')
expect(calls).toBe(3)
`,
    },
    {
      name: 'withRetries gives up after exactly maxRetries attempts',
      hidden: true,
      code: code`
const { withRetries } = require('./src/retry')
let calls = 0
await expect(withRetries(async () => { calls++; throw new Error('relay timeout') })).rejects.toThrow('after 3 attempts: relay timeout')
expect(calls).toBe(3)
`,
    },
    {
      name: 'npm start runs the deployment',
      code: code`
const out = require('./index')
expect(out.config.region).toBe('sector-9')
expect(out.report.online).toBe(3)
`,
    },
  ],
  hints: [
    'Fix the errors that stop files loading first: run the tests and read the error messages. "Cannot find module" names the bad path, and "is not defined" names a missing require. Then use git log / git diff to see what changed in config.json.',
    "JSON types matter: \"3\" is a string and \"true\" is a string. In format.js, padStart takes a second argument (the fill character), and minutes need % 60. In health.js, check what Math.max() returns for an empty list and what you divide by.",
    'In retry.js: require loadConfig from ./config, loop while attempt <= maxRetries, and use return await task(attempt). Without await, a rejected promise escapes the try/catch.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Five files, five ways to fail. Start with whatever stops the code loading, then work inwards.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Type git log in the terminal. That config change at 03:12 was not me. I was asleep.' } },
    { trigger: 'after:900', line: { speaker: 'marcus', text: 'Whoever pushed that commit used an admin token. Not many of those exist, Ghost.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Every check is green. The dashboard can ship, but I want to know who held that token.' } },
  ],
  portfolio: { name: 'Relay dashboard deployment fix', technologies: ['JavaScript', 'Modules', 'JSON config', 'Async error handling'] },
}

const m11Logo =
  'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Ccircle cx=%2216%22 cy=%2216%22 r=%2214%22 fill=%22%2322e4ff%22/%3E%3C/svg%3E'

export const m11Status: CodeChallenge = {
  id: 'm11-status',
  title: 'Fix the deployment status page',
  kind: 'web',
  tracks: ['debugging', 'frontend'],
  brief:
    'The status page for the deployment pipeline renders as an unstyled, empty shell. Open the console: the page asks for files that do not exist, and the script that does load is broken.\n' +
    'Fix the file references in `index.html` (look at the file tree for the real paths), then repair `scripts/status.js` so the checks list, the summary and the details toggle work.',
  requirements: [
    'The stylesheet, the script and the logo load: no 404s in the console',
    'Every check appears as an <li> in #check-list. Failed checks have the class "fail", passing checks "pass"',
    '#summary reads "3 / 4 checks passing"',
    'The #toggle-details button shows and hides #details',
  ],
  files: {
    'index.html': code`
<!doctype html>
<html lang="en">
  <head>
    <title>Deployment Status</title>
    <link rel="stylesheet" href="css/styles.css">
  </head>
  <body>
    <header class="banner">
      <img class="logo" src="img/phantom.svg" alt="Phantom Network">
      <h1>relay-dashboard deployment</h1>
    </header>
    <main>
      <p id="summary"></p>
      <ul id="check-list"></ul>
      <button id="toggle-details" type="button">Show details</button>
      <pre id="details" hidden>Pipeline: build → unit tests → config validation → relay handshake</pre>
    </main>
    <script src="js/status.js"></script>
  </body>
</html>
`,
    'css/style.css': code`
body { font-family: system-ui, sans-serif; background: #05070d; color: #d8f6ff; margin: 0; padding: 24px; }
.banner { display: flex; gap: 12px; align-items: center; }
.logo { width: 32px; height: 32px; }
#check-list { list-style: none; padding: 0; }
.pass { color: rgb(46, 230, 140); }
.fail { color: rgb(255, 77, 109); font-weight: bold; }
`,
    'scripts/status.js': code`
const checks = [
  { name: 'Build', status: 'pass' },
  { name: 'Unit tests', status: 'pass' },
  { name: 'Config validation', status: 'fail' },
  { name: 'Relay handshake', status: 'pass' },
]

function renderChecks() {
  const list = document.getElementById('checks')
  checks.forEach(function (check) {
    const item = document.createElement('li')
    item.textContent = check.name
    if ((check.status = 'pass')) item.className = 'pass'
    else item.className = 'fail'
    list.appendChild(item)
  })
  const passing = checks.filter((check) => check.status === 'pass').length
  document.getElementById('summary').textContent = passing + ' / ' + checks.length + ' checks passing'
}

document.getElementById('toggle-details').addEventListener('clik', function () {
  const details = document.getElementById('details')
  details.hidden = !details.hidden
})

renderChecks()
`,
    'assets/phantom.svg': m11Logo,
  },
  readOnly: ['assets/phantom.svg'],
  open: 'index.html',
  tests: [
    {
      name: 'The stylesheet loads',
      code: code`
expect(style('.banner', 'display')).toBe('flex')
`,
    },
    {
      name: 'The status script loads and lists every check',
      code: code`
expect($$('#check-list li')).toHaveLength(4)
expect(text($$('#check-list li')[0])).toBe('Build')
`,
    },
    {
      name: 'The logo points at a real file',
      code: code`
expect($('img.logo').getAttribute('src')).toMatch(/^data:image/)
`,
    },
    {
      name: 'Failed checks are marked and counted',
      code: code`
const failed = $$('#check-list li.fail')
expect(failed).toHaveLength(1)
expect(text(failed[0])).toBe('Config validation')
expect($$('#check-list li.pass')).toHaveLength(3)
expect(text('#summary')).toBe('3 / 4 checks passing')
`,
    },
    {
      name: 'The details toggle shows and hides the details',
      hidden: true,
      code: code`
expect($('#details').hidden).toBe(true)
click('#toggle-details')
expect($('#details').hidden).toBe(false)
click('#toggle-details')
expect($('#details').hidden).toBe(true)
`,
    },
    {
      name: 'Failed checks are styled red',
      hidden: true,
      code: code`
expect(style('#check-list li.fail', 'color')).toBe('rgb(255, 77, 109)')
`,
    },
  ],
  hints: [
    'The console lists each missing file with a 404. Compare those paths with the files that actually exist in the file tree.',
    'Once the script loads, read the error it throws: getElementById returns null when the id does not match the HTML. Check the spelling of the event name too.',
    'The if statement inside forEach assigns instead of comparing. Use ===. An assignment is always truthy, and it also overwrites the data.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Three 404s before the page has even loaded. Start with the console.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Status page is honest again: one red check, and we know why.' } },
  ],
  portfolio: { name: 'Deployment status page fix', technologies: ['HTML', 'CSS', 'JavaScript', 'Debugging'] },
}

/* ───────────────────────────── Mission 12 — The Ghost Protocol ───────────────────────────── */

const m12Records = {
  records: [
    { id: 'v1', codename: 'LANTERN', sector: 'sector-9', clearance: 5, flagged: true, summary: 'Phantom relay keys mirrored to THRONE from inside the Network.' },
    { id: 'v2', codename: 'GLASS ORCHID', sector: 'sector-2', clearance: 4, flagged: false, summary: 'Executive key phrase for the Ghost Protocol archive.' },
    { id: 'v3', codename: 'AURA MIGRATION', sector: 'sector-9', clearance: 5, flagged: true, summary: 'Move AURA into the Core and lock out its ethics layer.' },
    { id: 'v4', codename: 'NIGHT HERON', sector: 'sector-4', clearance: 2, flagged: false, summary: null },
    { id: 'v5', codename: 'GHOST', sector: 'sector-9', clearance: 3, flagged: true, summary: '<img src=x onerror="window.__breach = true"> Operative located. Hold position.' },
    { id: 'v6', sector: 'sector-4', clearance: 1, summary: 'Corrupted entry' },
    { codename: 'NO ID', sector: 'sector-2', summary: 'Record without an id' },
    'garbage',
  ],
}

export const m12Protocol: CodeChallenge = {
  id: 'm12-protocol',
  title: 'Build the Ghost Protocol viewer',
  kind: 'web',
  tracks: ['frontend', 'javascript'],
  brief:
    'Deep in the Digital Vault sits a hidden service holding THRONE’s intelligence on AURA, and on the Network. It has no front end. Build one.\n' +
    'Write a small but complete application: markup, styling and JavaScript. Fetch the records from `GET /api/vault/records` (the vault only answers requests carrying the key phrase you found), validate the data, render it safely, and let the operator search and filter it.\n' +
    'Some records are corrupted, and at least one is booby-trapped. Treat every field as untrusted.',
  requirements: [
    'On load, send ONE GET /api/vault/records with the header X-Vault-Key set to the key phrase (headers as a plain object)',
    '#status shows "Loading…" while waiting. On an HTTP error it includes the status code; on a network failure it includes "Network error"',
    'Keep only valid records: objects with a string id and a non-empty string codename',
    "Render each record as <article class=\"record\"> in #records with an <h3> codename, a .sector element and a .summary element (missing summary → 'No summary'). Flagged records also get the class \"flagged\"",
    'An <input id="search"> filters live (case-insensitive, trimmed) by codename or summary',
    'A <select id="sector"> with options all, sector-2, sector-4, sector-9 filters by sector, combined with the search',
    'Search may only contain letters, digits, spaces and hyphens. Otherwise show a message in #search-error and leave the list unchanged',
    '#count reads "N of M records" (visible of valid)',
    'style.css lays #records out with CSS grid, styles .flagged and includes an @media rule',
  ],
  files: {
    'index.html': code`
<!doctype html>
<html lang="en">
  <head>
    <title>Ghost Protocol Viewer</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>Ghost Protocol</h1>
      <p id="status" role="status"></p>
    </header>
    <main>
      <!-- TODO: search input (#search), its error message (#search-error) and the sector select (#sector) -->
      <!-- TODO: the record count (#count) and the record container (#records) -->
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': code`
:root { --ink: #d8f6ff; --cyan: #22e4ff; --danger: #ff4d6d; --panel: #0b1220; }
body { font-family: system-ui, sans-serif; background: #03050a; color: var(--ink); margin: 0; padding: 24px; }
h1 { color: var(--cyan); letter-spacing: 0.08em; }

/* TODO: lay out #records as a grid of cards */
/* TODO: make .flagged records stand out */
/* TODO: a @media rule for narrow screens */
`,
    'app.js': code`
// Ghost Protocol viewer. The vault exposes GET /api/vault/records → { records: [...] }.
// Every field is untrusted: validate it, and render it as text.

const VAULT_KEY = '' // TODO: the key phrase you found in the vault

// TODO: return true only for objects with a string id and a non-empty string codename
function isValidRecord(record) {}

// TODO: does this record match the search text and the selected sector?
function matchesFilters(record, query, sector) {}

// TODO: build one <article class="record"> for a record
function renderRecord(record) {}

// TODO: show the filtered records and update #count
function renderList() {}

// TODO: fetch the records (with the X-Vault-Key header), handle errors, then render
async function loadRecords() {}

loadRecords()
`,
    'README.md': code`
# Ghost Protocol viewer

GET /api/vault/records
Header: X-Vault-Key: <key phrase>

Response: { "records": [ { "id": "v1", "codename": "...", "sector": "sector-9",
                           "clearance": 5, "flagged": true, "summary": "..." }, ... ] }

Not every entry is a valid record. Some summaries contain hostile markup.
Elements the checks look for: #status, #search, #search-error, #sector, #count, #records, article.record
`,
  },
  readOnly: ['README.md'],
  open: 'app.js',
  mockApi: {
    routes: { 'GET /api/vault/records': { status: 200, body: m12Records } },
    scenarios: {
      slow: { 'GET /api/vault/records': { status: 200, body: m12Records, delayMs: 500 } },
      down: { 'GET /api/vault/records': { status: 503, body: { error: 'Vault sealed' } } },
      offline: { 'GET /api/vault/records': { status: 0, body: null } },
    },
  },
  tests: [
    {
      name: 'Requests the vault records once, with the vault key',
      code: code`
await waitFor(() => api.calls.length > 0)
await wait(150)
expect(api.calls).toHaveLength(1)
expect(api.calls[0].method).toBe('GET')
expect(api.calls[0].path).toBe('/api/vault/records')
const headers = api.calls[0].headers || {}
const key = Object.keys(headers).find((k) => k.toLowerCase() === 'x-vault-key')
expect(key).toBeDefined()
expect(String(headers[key]).toUpperCase()).toBe('GLASS ORCHID')
`,
    },
    {
      name: 'Shows a loading message while waiting',
      scenario: 'slow',
      code: code`
expect(text('#status')).toMatch(/loading/i)
await waitFor(() => $$('#records article.record').length === 5, 2000)
expect(text('#status')).not.toMatch(/loading/i)
`,
    },
    {
      name: 'Renders every valid record',
      code: code`
await waitFor(() => $$('#records article.record').length > 0)
const names = $$('#records article.record').map((a) => text(a.querySelector('h3')))
expect(names).toEqual(['LANTERN', 'GLASS ORCHID', 'AURA MIGRATION', 'NIGHT HERON', 'GHOST'])
expect(text($$('#records article.record')[0].querySelector('.sector'))).toBe('sector-9')
`,
    },
    {
      name: 'Skips malformed records and fills in missing summaries',
      hidden: true,
      code: code`
await waitFor(() => $$('#records article.record').length > 0)
await wait(50)
const cards = $$('#records article.record')
expect(cards).toHaveLength(5)
expect(text(cards[3].querySelector('.summary'))).toBe('No summary')
`,
    },
    {
      name: 'Booby-trapped summaries are shown as text',
      hidden: true,
      code: code`
await waitFor(() => $$('#records article.record').length === 5)
expect($$('#records img')).toHaveLength(0)
expect(window.__breach).toBeUndefined()
expect(text($$('#records article.record')[4].querySelector('.summary'))).toContain('<img')
`,
    },
    {
      name: 'Flags dangerous records',
      code: code`
await waitFor(() => $$('#records article.record').length === 5)
const flagged = $$('#records article.record.flagged').map((a) => text(a.querySelector('h3')))
expect(flagged).toEqual(['LANTERN', 'AURA MIGRATION', 'GHOST'])
`,
    },
    {
      name: 'Counts the visible records',
      code: code`
await waitFor(() => text('#count') === '5 of 5 records')
`,
    },
    {
      name: 'Search filters by codename, ignoring case',
      code: code`
await waitFor(() => $$('#records article.record').length === 5)
type('#search', 'lantern')
await waitFor(() => $$('#records article.record').length === 1)
expect(text('#records article.record h3')).toBe('LANTERN')
expect(text('#count')).toBe('1 of 5 records')
`,
    },
    {
      name: 'Search also matches summaries and ignores surrounding spaces',
      hidden: true,
      code: code`
await waitFor(() => $$('#records article.record').length === 5)
type('#search', '  ETHICS ')
await waitFor(() => $$('#records article.record').length === 1)
expect(text('#records article.record h3')).toBe('AURA MIGRATION')
type('#search', 'zzz-no-match')
await waitFor(() => $$('#records article.record').length === 0)
expect(text('#count')).toBe('0 of 5 records')
`,
    },
    {
      name: 'The sector filter combines with the search',
      hidden: true,
      code: code`
await waitFor(() => $$('#records article.record').length === 5)
type('#sector', 'sector-9')
await waitFor(() => $$('#records article.record').length === 3)
type('#search', 'ghost')
await waitFor(() => $$('#records article.record').length === 1)
expect(text('#records article.record h3')).toBe('GHOST')
type('#sector', 'all')
await waitFor(() => $$('#records article.record').length === 2)
`,
    },
    {
      name: 'Rejects unsafe search input',
      hidden: true,
      code: code`
await waitFor(() => $$('#records article.record').length === 5)
type('#search', '<script>')
await wait(50)
expect(text('#search-error').length).toBeGreaterThan(0)
expect($$('#records article.record')).toHaveLength(5)
type('#search', 'heron')
await waitFor(() => $$('#records article.record').length === 1)
expect(text('#search-error')).toBe('')
`,
    },
    {
      name: 'Reports a vault outage with its status code',
      scenario: 'down',
      code: code`
await waitFor(() => text('#status').includes('503'))
expect($$('#records article.record')).toHaveLength(0)
`,
    },
    {
      name: 'Survives a network failure',
      scenario: 'offline',
      hidden: true,
      code: code`
await waitFor(() => /network error/i.test(text('#status')))
expect($$('#records article.record')).toHaveLength(0)
`,
    },
    {
      name: 'Lays the records out with CSS grid and responsive rules',
      code: code`
expect(style('#records', 'display')).toBe('grid')
const css = source('style.css')
expect(css).toMatch(/\.flagged\s*[{,]/)
expect(css).toMatch(/@media/)
`,
    },
  ],
  hints: [
    'Build it in layers: first the HTML elements the README lists, then loadRecords() logging the response, then rendering, then filtering. Keep all records in one array and redraw from it on every change.',
    "fetch(url, { headers: { 'X-Vault-Key': VAULT_KEY } }). Check response.ok, then data.records.filter(isValidRecord). Wrap the whole thing in try/catch for network failures. Build cards with createElement and textContent, never innerHTML.",
    "Filtering: const q = search.value.trim().toLowerCase(); validate it with /^[a-z0-9 -]*$/i first. A record matches when (sector === 'all' || record.sector === sector) and its codename or summary (lower-cased, summary may be null) includes q. Listen for 'input' on #search and 'change' on #sector.",
  ],
  quality: [
    { id: 'html', label: 'No innerHTML: untrusted data rendered as text', rule: 'no-inner-html' },
    { id: 'var', label: 'const/let instead of var', rule: 'no-var' },
    { id: 'eq', label: 'Uses strict equality', rule: 'strict-equality' },
    { id: 'fns', label: 'Split into at least 5 functions', rule: 'has-functions', value: 5 },
    { id: 'short', label: 'Functions under 25 lines', rule: 'max-function-lines', value: 25 },
    { id: 'names', label: 'Descriptive names', rule: 'descriptive-names' },
    { id: 'errors', label: 'Handles failed requests', rule: 'handles-errors' },
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'No front end, no docs, just an endpoint and a key phrase. Build the viewer, Ghost. We need to read this.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Work through the failing checks one at a time. Get the request right first, because everything else depends on it.' } },
    { trigger: 'after:900', line: { speaker: 'aura', text: 'One of these records is shaped to hurt whoever reads it. Do not let it speak as code.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'It works. Ghost… search for LANTERN. Read what it says.' } },
  ],
  portfolio: { name: 'Ghost Protocol intelligence viewer', technologies: ['HTML', 'CSS Grid', 'JavaScript', 'Fetch API', 'Input validation'] },
}
