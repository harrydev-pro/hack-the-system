import type { ProjectFiles } from '../types'

/** TEST-ONLY reference solutions for Chapter 2 challenges. Never imported by the game. */
const code = (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v).replace(/^\n/, '')

export const ch2Solutions: Record<string, ProjectFiles> = {
  'm06-intel': {
    'intel.js': code`
// Phantom intel module v2.4 — repaired.

function normalizeCodename(name) {
  if (typeof name !== 'string') return ''
  return name.trim().split(/\s+/).join(' ').toUpperCase()
}

function activeAgents(reports) {
  return reports.filter((report) => report.status === 'active')
}

function rankByThreat(reports) {
  return [...reports].sort((a, b) => b.threat - a.threat || String(a.codename).localeCompare(String(b.codename)))
}

function countBySector(reports) {
  const counts = {}
  for (const report of reports) counts[report.sector] = (counts[report.sector] || 0) + 1
  return counts
}

function lastSeen(log, n) {
  if (n <= 0) return []
  return log.slice(Math.max(0, log.length - n))
}

function buildDigest(reports) {
  const active = activeAgents(reports)
  return {
    total: reports.length,
    active: active.length,
    bySector: countBySector(reports),
    top: rankByThreat(active).slice(0, 3).map((report) => normalizeCodename(report.codename)),
  }
}

module.exports = { normalizeCodename, activeAgents, rankByThreat, countBySector, lastSeen, buildDigest }
`,
  },

  'm07-records': {
    'task1.sql': code`
SELECT name, clearance
FROM employees
WHERE status = 'active' AND clearance >= 4
ORDER BY clearance DESC, name;
`,
    'task2.sql': code`
SELECT e.name, d.name
FROM employees e
JOIN departments d ON d.id = e.dept_id
WHERE e.status = 'active'
ORDER BY d.name, e.name;
`,
    'task3.sql': code`
INSERT INTO employees (id, name, dept_id, role, clearance, email, status, terminated_on)
VALUES (12, 'Rook Calder', (SELECT id FROM departments WHERE name = 'Archives'), 'Contract Archivist', 2, 'rook.calder@novacore.example', 'active', NULL);
`,
    'task4.sql': code`
UPDATE employees SET email = REPLACE(email, '@novacore.exarnple', '@novacore.example') WHERE email LIKE '%@novacore.exarnple';
UPDATE employees SET clearance = 5 WHERE clearance > 5;
`,
    'task5.sql': code`
SELECT e.name, a.room, a.at
FROM access_log a
JOIN employees e ON e.id = a.employee_id
WHERE e.status = 'terminated' AND date(a.at) >= e.terminated_on
ORDER BY a.at;
`,
    'task6.sql': code`
SELECT d.name, COUNT(e.id) AS active_staff
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id AND e.status = 'active'
GROUP BY d.id, d.name
ORDER BY d.name;
`,
  },

  'm08-feed': {
    'app.js': code`
const statusEl = document.getElementById('status')
const list = document.getElementById('intel-list')

function field(className, value) {
  const span = document.createElement('span')
  span.className = className
  span.textContent = value
  return span
}

function renderRecord(record) {
  const item = document.createElement('li')
  item.className = 'intel'
  item.append(
    field('codename', record.codename || 'UNKNOWN'),
    field('sector', record.sector || 'Unknown sector'),
    field('threat', record.threat === null || record.threat === undefined ? 'n/a' : String(record.threat)),
  )
  return item
}

async function loadIntel() {
  statusEl.textContent = 'Loading…'
  list.replaceChildren()
  try {
    const response = await fetch('/api/intel')
    if (!response.ok) {
      statusEl.textContent = 'Request failed (' + response.status + ')'
      return
    }
    const data = await response.json()
    const records = Array.isArray(data.records) ? data.records : []
    list.replaceChildren(...records.map(renderRecord))
    statusEl.textContent = records.length === 0 ? 'No records found' : records.length + ' records loaded'
  } catch (err) {
    statusEl.textContent = 'Network error — check the uplink'
  }
}

document.getElementById('retry').addEventListener('click', loadIntel)
loadIntel()
`,
  },

  'm09-reports': {
    'server.js': code`
const { createServer } = require('phantom-server')
const db = require('phantom-db')

const app = createServer()
const reports = db.table('reports')
const SECTORS = ['sector-2', 'sector-4', 'sector-9']

function validationError(body) {
  const { title, sector, threat } = body
  if (typeof title !== 'string' || title.trim() === '') return 'title is required'
  if (title.trim().length > 80) return 'title must be at most 80 characters'
  if (!SECTORS.includes(sector)) return 'sector must be one of ' + SECTORS.join(', ')
  if (!Number.isInteger(threat) || threat < 1 || threat > 5) return 'threat must be a whole number from 1 to 5'
  return null
}

app.get('/reports', (req, res) => {
  let list = reports.all()
  if (req.query.sector) list = list.filter((report) => report.sector === req.query.sector)
  res.status(200).json(list)
})

app.get('/reports/:id', (req, res) => {
  const report = reports.find(req.params.id)
  if (!report) return res.status(404).json({ error: 'Report not found' })
  res.status(200).json(report)
})

app.post('/reports', (req, res) => {
  const body = req.body || {}
  const error = validationError(body)
  if (error) return res.status(400).json({ error })
  const report = reports.insert({ title: body.title.trim(), sector: body.sector, threat: body.threat, status: 'open' })
  res.status(201).json(report)
})

module.exports = app
`,
  },

  'm10-board': {
    'board.js': code`
const MAX_LENGTH = 140
const form = document.getElementById('post-form')
const input = document.getElementById('message')
const posts = document.getElementById('posts')
const errorBox = document.getElementById('error')

function loadSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem('board'))
    return Array.isArray(parsed) ? parsed.filter((entry) => typeof entry === 'string') : []
  } catch (err) {
    return []
  }
}

function render(message) {
  const item = document.createElement('li')
  item.className = 'post'
  item.textContent = message
  posts.appendChild(item)
}

const saved = loadSaved()
saved.forEach(render)

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const message = input.value.trim()
  if (message.length === 0) {
    errorBox.textContent = 'Write something first.'
    return
  }
  if (message.length > MAX_LENGTH) {
    errorBox.textContent = 'Messages are limited to ' + MAX_LENGTH + ' characters.'
    return
  }
  errorBox.textContent = ''
  render(message)
  saved.push(message)
  localStorage.setItem('board', JSON.stringify(saved))
  input.value = ''
})
`,
  },

  'm10-accounts': {
    'server.js': code`
const { createServer } = require('phantom-server')
const db = require('phantom-db')
const crypto = require('phantom-crypto')

const app = createServer()
const users = db.table('users')
const records = db.table('records')
const USERNAME = /^[a-z0-9_]{3,16}$/
const LOGIN_FAILED = 'Invalid username or password'

function findByName(username) {
  return users.where((user) => user.username === username)[0] || null
}

app.post('/register', (req, res) => {
  const { username, password } = req.body || {}
  if (typeof username !== 'string' || !USERNAME.test(username)) return res.status(400).json({ error: 'Username must be 3-16 characters: a-z, 0-9 or _' })
  if (typeof password !== 'string' || password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' })
  if (findByName(username)) return res.status(409).json({ error: 'Username taken' })
  const user = users.insert({ username, role: 'staff', passwordHash: crypto.hash(password, crypto.randomSalt()) })
  res.status(201).json({ id: user.id, username: user.username, role: user.role })
})

app.post('/login', (req, res) => {
  const { username, password } = req.body || {}
  if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Username and password are required' })
  const user = findByName(username)
  if (!user || !crypto.verify(password, user.passwordHash)) return res.status(401).json({ error: LOGIN_FAILED })
  res.status(200).json({ token: 'session-' + user.id })
})

app.get('/records/:id', (req, res) => {
  const userId = req.headers['x-user-id']
  const user = userId ? users.find(userId) : null
  if (!user) return res.status(401).json({ error: 'Sign in first' })
  const record = records.find(req.params.id)
  if (!record) return res.status(404).json({ error: 'Record not found' })
  if (record.ownerId !== user.id && user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' })
  res.status(200).json(record)
})

module.exports = app
`,
  },

  'm11-deploy': {
    'config.json': code`
{
  "service": "relay-dashboard",
  "region": "sector-9",
  "maxRetries": 3,
  "timeoutMs": 2000,
  "features": { "liveMap": true }
}
`,
    'src/utils/format.js': code`
function pad(n) {
  return String(n).padStart(2, '0')
}

function formatUptime(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return hours + 'h ' + pad(minutes) + 'm ' + pad(secs) + 's'
}

function formatPercent(ratio) {
  return (ratio * 100).toFixed(1) + '%'
}

module.exports = { formatUptime, formatPercent }
`,
    'src/health.js': code`
const { formatUptime, formatPercent } = require('./utils/format')

function healthReport(nodes) {
  const online = nodes.filter((node) => node.status === 'online')
  const longest = online.reduce((max, node) => Math.max(max, node.uptime), 0)
  return {
    online: online.length,
    offline: nodes.length - online.length,
    uptime: formatUptime(longest),
    availability: formatPercent(nodes.length ? online.length / nodes.length : 0),
  }
}

module.exports = { healthReport }
`,
    'src/retry.js': code`
const { loadConfig } = require('./config')

async function withRetries(task) {
  const { maxRetries } = loadConfig()
  let lastError
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await task(attempt)
    } catch (err) {
      lastError = err
    }
  }
  throw new Error('Deployment failed after ' + maxRetries + ' attempts: ' + (lastError && lastError.message))
}

module.exports = { withRetries }
`,
  },

  'm11-status': {
    'index.html': code`
<!doctype html>
<html lang="en">
  <head>
    <title>Deployment Status</title>
    <link rel="stylesheet" href="css/style.css">
  </head>
  <body>
    <header class="banner">
      <img class="logo" src="assets/phantom.svg" alt="Phantom Network">
      <h1>relay-dashboard deployment</h1>
    </header>
    <main>
      <p id="summary"></p>
      <ul id="check-list"></ul>
      <button id="toggle-details" type="button">Show details</button>
      <pre id="details" hidden>Pipeline: build → unit tests → config validation → relay handshake</pre>
    </main>
    <script src="scripts/status.js"></script>
  </body>
</html>
`,
    'scripts/status.js': code`
const checks = [
  { name: 'Build', status: 'pass' },
  { name: 'Unit tests', status: 'pass' },
  { name: 'Config validation', status: 'fail' },
  { name: 'Relay handshake', status: 'pass' },
]

function renderChecks() {
  const list = document.getElementById('check-list')
  checks.forEach(function (check) {
    const item = document.createElement('li')
    item.textContent = check.name
    item.className = check.status === 'pass' ? 'pass' : 'fail'
    list.appendChild(item)
  })
  const passing = checks.filter((check) => check.status === 'pass').length
  document.getElementById('summary').textContent = passing + ' / ' + checks.length + ' checks passing'
}

document.getElementById('toggle-details').addEventListener('click', function () {
  const details = document.getElementById('details')
  details.hidden = !details.hidden
})

renderChecks()
`,
  },

  'm12-protocol': {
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
      <div class="filters">
        <label>Search <input id="search" type="search" autocomplete="off"></label>
        <label>Sector
          <select id="sector">
            <option value="all">All sectors</option>
            <option value="sector-2">Sector 2</option>
            <option value="sector-4">Sector 4</option>
            <option value="sector-9">Sector 9</option>
          </select>
        </label>
        <p id="search-error" role="alert"></p>
      </div>
      <p id="count"></p>
      <section id="records"></section>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': code`
:root { --ink: #d8f6ff; --cyan: #22e4ff; --danger: #ff4d6d; --panel: #0b1220; }
body { font-family: system-ui, sans-serif; background: #03050a; color: var(--ink); margin: 0; padding: 24px; }
h1 { color: var(--cyan); letter-spacing: 0.08em; }
.filters { display: flex; gap: 12px; align-items: center; }
#search-error { color: var(--danger); }
#records { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.record { background: var(--panel); border: 1px solid #1b3a4a; padding: 12px; }
.flagged { border-color: var(--danger); box-shadow: 0 0 8px var(--danger); }
@media (max-width: 700px) {
  #records { grid-template-columns: 1fr; }
}
`,
    'app.js': code`
const VAULT_KEY = 'GLASS ORCHID'
const SAFE_QUERY = /^[a-z0-9 -]*$/i

const statusEl = document.getElementById('status')
const searchInput = document.getElementById('search')
const searchError = document.getElementById('search-error')
const sectorSelect = document.getElementById('sector')
const countEl = document.getElementById('count')
const recordsEl = document.getElementById('records')

let allRecords = []

function isValidRecord(record) {
  return typeof record === 'object' && record !== null && typeof record.id === 'string' && typeof record.codename === 'string' && record.codename.trim() !== ''
}

function matchesFilters(record, query, sector) {
  if (sector !== 'all' && record.sector !== sector) return false
  const haystack = (record.codename + ' ' + (record.summary || '')).toLowerCase()
  return haystack.includes(query)
}

function textElement(tag, className, value) {
  const element = document.createElement(tag)
  if (className) element.className = className
  element.textContent = value
  return element
}

function renderRecord(record) {
  const card = document.createElement('article')
  card.className = record.flagged === true ? 'record flagged' : 'record'
  card.append(textElement('h3', '', record.codename), textElement('p', 'sector', record.sector || 'Unknown sector'), textElement('p', 'summary', record.summary || 'No summary'))
  return card
}

function renderList() {
  const query = searchInput.value.trim().toLowerCase()
  if (!SAFE_QUERY.test(query)) {
    searchError.textContent = 'Search may only contain letters, digits, spaces and hyphens.'
    return
  }
  searchError.textContent = ''
  const visible = allRecords.filter((record) => matchesFilters(record, query, sectorSelect.value))
  recordsEl.replaceChildren(...visible.map(renderRecord))
  countEl.textContent = visible.length + ' of ' + allRecords.length + ' records'
}

async function loadRecords() {
  statusEl.textContent = 'Loading…'
  try {
    const response = await fetch('/api/vault/records', { headers: { 'X-Vault-Key': VAULT_KEY } })
    if (!response.ok) {
      statusEl.textContent = 'Vault unavailable (' + response.status + ')'
      return
    }
    const data = await response.json()
    allRecords = Array.isArray(data.records) ? data.records.filter(isValidRecord) : []
    statusEl.textContent = 'Vault open'
    renderList()
  } catch (err) {
    statusEl.textContent = 'Network error — vault unreachable'
  }
}

searchInput.addEventListener('input', renderList)
sectorSelect.addEventListener('change', renderList)
loadRecords()
`,
  },
}
