import type { ProjectFiles } from '../types'
import { M15_REF, M18_FILES } from './chapter3'

/** TEST-ONLY reference solutions for Chapter 3 challenges (Missions 13–20). Never imported by the game. */
const src = (s: TemplateStringsArray, ...v: unknown[]) => String.raw(s, ...v).replace(/^\n/, '')

export const ch3Solutions: Record<string, ProjectFiles> = {
  /* ───────── m13 ───────── */
  'm13-sentinel': {
    'src/parse.js': src`
// Sentinel log format: "HH:MM | BADGE | DOOR | DEVICE"
function parseLine(line) {
  const [time, badge, door, device] = line.split('|').map((field) => field.trim())
  return { time, badge, door, device }
}

function isEntry(line) {
  const trimmed = line.trim()
  return trimmed !== '' && !trimmed.startsWith('#')
}

function parseLog(text) {
  return text.split('\n').filter(isEntry).map(parseLine)
}

module.exports = { parseLine, parseLog }
`,
    'src/badges.js': src`
const badges = require('../data/badges.json')

function findBadge(id) {
  const badge = badges.find((entry) => entry.id === id)
  if (!badge) return { holder: 'UNKNOWN', clearance: 'none' }
  return { holder: badge.holder, clearance: badge.clearance }
}

module.exports = { findBadge }
`,
    'src/timeline.js': src`
// Times are "HH:MM" strings from a single night (no midnight wrap).
function toMinutes(time) {
  const [hours, minutes] = time.split(':')
  return Number(hours) * 60 + Number(minutes)
}

function sortByTime(entries) {
  return [...entries].sort((first, second) => toMinutes(first.time) - toMinutes(second.time))
}

function inWindow(entries, from, to) {
  const start = toMinutes(from)
  const end = toMinutes(to)
  return entries.filter((entry) => toMinutes(entry.time) >= start && toMinutes(entry.time) <= end)
}

module.exports = { toMinutes, sortByTime, inWindow }
`,
    'src/report.js': src`
const { parseLog } = require('./parse')
const { findBadge } = require('./badges')
const { sortByTime, inWindow } = require('./timeline')

function withHolder(entry) {
  return { ...entry, holder: findBadge(entry.badge).holder }
}

function holdersByDevice(entries) {
  const devices = {}
  for (const entry of entries) {
    if (!devices[entry.device]) devices[entry.device] = []
    if (!devices[entry.device].includes(entry.holder)) devices[entry.device].push(entry.holder)
  }
  return devices
}

function buildReport(logText, from, to) {
  const entries = sortByTime(inWindow(parseLog(logText), from, to)).map(withHolder)
  const devices = holdersByDevice(entries)
  const sharedDevices = Object.keys(devices).filter((device) => devices[device].length >= 2)
  return { entries, devices, sharedDevices }
}

module.exports = { buildReport }
`,
  },

  /* ───────── m14 ───────── */
  'm14-override': {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')
const { validateOverride, parseId } = require('./validate')

const app = createServer()
const doors = db.table('doors')
const overrides = db.table('overrides')
const PHANTOM_KEY = 'GHOST-7'

app.use((req, res, next) => {
  if (req.headers['x-phantom-key'] !== PHANTOM_KEY) return res.status(401).json({ error: 'Unauthorized' })
  return next()
})

app.get('/doors', (req, res) => {
  let list = doors.all()
  if (req.query.zone) list = list.filter((door) => door.zone === req.query.zone)
  if (req.query.locked === 'true' || req.query.locked === 'false') list = list.filter((door) => String(door.locked) === req.query.locked)
  res.json(list)
})

app.get('/doors/:id', (req, res) => {
  const id = parseId(req.params.id)
  if (id === null) return res.status(400).json({ error: 'id must be a positive integer' })
  const door = doors.find(id)
  if (!door) return res.status(404).json({ error: 'Door not found' })
  return res.json(door)
})

app.post('/overrides', (req, res) => {
  const problem = validateOverride(req.body)
  if (problem) return res.status(400).json({ error: problem })
  const door = doors.find(req.body.doorId)
  if (!door) return res.status(404).json({ error: 'Door not found' })
  if (!door.locked) return res.status(409).json({ error: 'Door is already unlocked' })
  doors.update(door.id, { locked: false })
  const record = overrides.insert({ doorId: door.id, operator: req.body.operator.trim() })
  return res.status(201).json(record)
})

app.get('/overrides', (req, res) => {
  const list = overrides.all().map((override) => {
    const door = doors.find(override.doorId)
    return { ...override, doorName: door ? door.name : null }
  })
  res.json(list)
})

app.get('/stats', (req, res) => {
  const all = doors.all()
  const byZone = {}
  for (const door of all) byZone[door.zone] = (byZone[door.zone] || 0) + (door.locked ? 1 : 0)
  const locked = all.filter((door) => door.locked).length
  res.json({ total: all.length, locked, unlocked: all.length - locked, byZone })
})

module.exports = app
`,
    'validate.js': src`
// Returns a positive integer id, or null when the raw value is not one.
function parseId(raw) {
  return /^[1-9]\d*$/.test(String(raw)) ? Number(raw) : null
}

// Returns an error message (string) when the override body is invalid, or null when it is valid.
function validateOverride(body) {
  if (!body || typeof body !== 'object') return 'body must be a JSON object'
  if (!Number.isInteger(body.doorId) || body.doorId < 1) return 'doorId must be a positive integer'
  if (typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) return 'code must be exactly 6 digits'
  if (typeof body.operator !== 'string' || body.operator.trim() === '') return 'operator is required'
  return null
}

module.exports = { parseId, validateOverride }
`,
  },

  /* ───────── m15 ───────── */
  'm15-vault': {
    'task1.sql': M15_REF.task1,
    'task2.sql': M15_REF.task2,
    'task3.sql': M15_REF.task3,
    'task4.sql': M15_REF.task4,
    'task5.sql': M15_REF.task5,
  },

  /* ───────── m16 ───────── */
  'm16-patterns': {
    'patterns.js': src`
function compress(signal) {
  const runs = []
  for (const value of signal) {
    const last = runs[runs.length - 1]
    if (last && last[0] === value) last[1] += 1
    else runs.push([value, 1])
  }
  return runs
}

function expand(runs) {
  const signal = []
  for (const [value, count] of runs) {
    if (!Number.isInteger(count) || count < 1) throw new RangeError('expand: count must be a positive integer, got ' + count)
    for (let i = 0; i < count; i++) signal.push(value)
  }
  return signal
}

function period(sequence) {
  for (let size = 1; size <= sequence.length; size++) {
    if (sequence.every((value, i) => value === sequence[i % size])) return size
  }
  return 0
}

function isArithmetic(sequence) {
  const step = sequence[1] - sequence[0]
  return sequence.every((value, i) => i === 0 || value - sequence[i - 1] === step)
}

function nextValue(sequence) {
  const size = period(sequence)
  if (size > 0 && size < sequence.length) return sequence[sequence.length % size]
  if (sequence.length >= 2 && isArithmetic(sequence)) return sequence[sequence.length - 1] + (sequence[1] - sequence[0])
  return null
}

module.exports = { compress, expand, period, nextValue }
`,
  },
  'm16-pool': {
    'queue.js': src`
function assertPositiveInteger(value, name) {
  if (!Number.isInteger(value) || value < 1) throw new RangeError(name + ' must be a positive integer')
}

async function runLimited(tasks, limit) {
  assertPositiveInteger(limit, 'limit')
  const results = new Array(tasks.length)
  let nextIndex = 0
  async function worker() {
    while (nextIndex < tasks.length) {
      const index = nextIndex++
      results[index] = await tasks[index]()
    }
  }
  const workers = []
  for (let i = 0; i < Math.min(limit, tasks.length); i++) workers.push(worker())
  await Promise.all(workers)
  return results
}

async function retry(fn, attempts) {
  assertPositiveInteger(attempts, 'attempts')
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn(attempt)
    } catch (err) {
      lastError = err
    }
  }
  throw lastError
}

function withTimeout(promise, ms) {
  let timer
  const expiry = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timeout after ' + ms + 'ms')), ms)
  })
  return Promise.race([promise, expiry]).finally(() => clearTimeout(timer))
}

module.exports = { runLimited, retry, withTimeout }
`,
  },
  'm16-loader': {
    'loader.js': src`
async function loadAll(ids, fetchRecord) {
  return Promise.all(ids.map((id) => fetchRecord(id)))
}

async function firstAvailable(ids, fetchRecord) {
  for (const id of ids) {
    try {
      return await fetchRecord(id)
    } catch (err) {
      console.warn('record ' + id + ' unavailable')
    }
  }
  return null
}

async function retry(fn, attempts) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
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

  /* ───────── m17 ───────── */
  'm17-console': {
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

.hidden {
  display: none;
}
`,
    'app.js': src`
const gateList = document.querySelector('#gates')
const summary = document.querySelector('#summary')
const errorBox = document.querySelector('#error')
const zoneSelect = document.querySelector('#zone')
let gates = []

function showError(message) {
  errorBox.textContent = message
  errorBox.classList.remove('hidden')
}

function element(tag, className, text) {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function renderGate(gate) {
  const item = element('li', 'gate ' + gate.status, '')
  item.dataset.id = String(gate.id)
  item.append(element('span', 'name', gate.name), element('span', 'status', gate.status))
  if (gate.status === 'sealed') {
    const button = element('button', 'open-btn', 'Open')
    button.addEventListener('click', () => openGate(gate))
    item.append(button)
  }
  return item
}

function render() {
  const zone = zoneSelect.value
  const visible = gates.filter((gate) => zone === 'all' || gate.zone === zone)
  gateList.replaceChildren(...visible.map(renderGate))
  const openCount = gates.filter((gate) => gate.status === 'open').length
  summary.textContent = openCount + ' of ' + gates.length + ' gates open'
}

async function request(url, options) {
  const response = await fetch(url, options)
  if (!response.ok) throw new Error('HTTP ' + response.status)
  return response.json()
}

async function openGate(gate) {
  try {
    await request('/api/gates/' + gate.id + '/open', { method: 'POST' })
    gate.status = 'open'
    render()
  } catch (err) {
    showError('Gate control unavailable: ' + err.message)
  }
}

async function loadGates() {
  try {
    gates = await request('/api/gates')
    render()
  } catch (err) {
    showError('Gate control unavailable: ' + err.message)
  }
}

zoneSelect.addEventListener('change', render)
loadGates()
`,
  },
  'm17-gate': {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')

const app = createServer()
const requests = db.table('requests')
const MODULES = ['logic', 'routing', 'decoding']
const STATUSES = ['pending', 'approved', 'denied']
const OPERATOR = /^[a-z0-9.-]{2,24}$/

function validationError(body) {
  if (!body || typeof body.operator !== 'string' || !OPERATOR.test(body.operator)) return 'operator must be 2-24 characters: a-z, 0-9, dot or dash'
  if (!MODULES.includes(body.module)) return 'module must be one of ' + MODULES.join(', ')
  return null
}

app.get('/access-requests', (req, res) => {
  const { status } = req.query
  if (status === undefined) return res.json(requests.all())
  if (!STATUSES.includes(status)) return res.status(400).json({ error: 'unknown status' })
  return res.json(requests.where((r) => r.status === status))
})

app.post('/access-requests', (req, res) => {
  const problem = validationError(req.body)
  if (problem) return res.status(400).json({ error: problem })
  const { operator, module } = req.body
  const duplicate = requests.where((r) => r.operator === operator && r.module === module && r.status === 'pending')
  if (duplicate.length) return res.status(409).json({ error: 'a pending request already exists' })
  return res.status(201).json(requests.insert({ operator, module, status: 'pending' }))
})

app.get('/access-requests/:id', (req, res) => {
  const found = requests.find(req.params.id)
  if (!found) return res.status(404).json({ error: 'request not found' })
  return res.json(found)
})

app.patch('/access-requests/:id', (req, res) => {
  const found = requests.find(req.params.id)
  if (!found) return res.status(404).json({ error: 'request not found' })
  const status = req.body && req.body.status
  if (status !== 'approved' && status !== 'denied') return res.status(400).json({ error: 'status must be approved or denied' })
  if (found.status !== 'pending') return res.status(409).json({ error: 'request already ' + found.status })
  return res.json(requests.update(found.id, { status }))
})

module.exports = app
`,
  },
  'm17-keys': {
    'task1.sql': "SELECT f.seq, f.fragment, h.name\nFROM fragments f\nJOIN modules m ON m.id = f.module_id\nJOIN holders h ON h.id = f.holder_id\nWHERE m.name = 'decoding' AND f.revoked = 0\nORDER BY f.seq;\n",
    'task2.sql': 'SELECT m.name, COUNT(f.id) AS valid_fragments, m.required_fragments\nFROM modules m\nLEFT JOIN fragments f ON f.module_id = m.id AND f.revoked = 0\nGROUP BY m.id\nHAVING COUNT(f.id) < m.required_fragments;\n',
    'task3.sql': 'SELECT h.name, COUNT(*) AS revoked_fragments\nFROM holders h\nJOIN fragments f ON f.holder_id = h.id\nWHERE h.clearance >= 4 AND f.revoked = 1\nGROUP BY h.id\nORDER BY h.name;\n',
    'task4.sql': 'UPDATE fragments SET revoked = 1\nWHERE revoked = 0 AND EXISTS (\n  SELECT 1 FROM fragments other\n  WHERE other.module_id = fragments.module_id AND other.seq = fragments.seq AND other.revoked = 0 AND other.id < fragments.id\n);\n',
  },

  /* ───────── m18 ───────── */
  'm18-ledger': {
    'src/registry.js': M18_FILES.registry,
    'src/ledger.js': M18_FILES.ledger,
    'src/retention.js': M18_FILES.retention2,
    'evidence.js': "module.exports = {\n  suspiciousCommit: '7e1a9d4',\n  author: 'e.lantern',\n  affectedRelay: 'PR-01',\n}\n",
  },

  /* ───────── m19 ───────── */
  'm19-dashboard': {
    'index.html': src`
<!doctype html>
<html lang="en">
  <head>
    <title>AURA Firewall</title>
    <link rel="stylesheet" href="css/style.css">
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
    <script src="js/firewall.js"></script>
  </body>
</html>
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
const lockdownButton = document.querySelector('#lockdown')

function cell(className, value) {
  const td = document.createElement('td')
  td.className = className
  td.textContent = value
  return td
}

function renderRules(filter) {
  const needle = filter.toLowerCase()
  table.textContent = ''
  for (const rule of RULES) {
    const row = document.createElement('tr')
    row.className = 'rule ' + rule.action
    row.append(cell('name', rule.name), cell('ports', rule.ports), cell('action', rule.action))
    if (!rule.name.toLowerCase().includes(needle)) row.classList.add('hidden')
    table.appendChild(row)
  }
  const active = RULES.filter((rule) => rule.active)
  counter.textContent = active.length + ' rules active'
}

lockdownButton.addEventListener('click', () => {
  document.body.classList.toggle('locked')
  lockdownButton.textContent = document.body.classList.contains('locked') ? 'Lift lockdown' : 'Engage lockdown'
})

search.addEventListener('input', () => renderRules(search.value))

renderRules('')
`,
  },
  'm19-rules': {
    'engine.js': src`
function matches(rule, packet) {
  const [from, to] = rule.ports
  const portOk = packet.port >= from && packet.port <= to
  const sourceOk = rule.source === 'ANY' || packet.ip.startsWith(rule.source)
  return portOk && sourceOk
}

function evaluate(rules, packet) {
  const ordered = [...rules].sort((first, second) => second.priority - first.priority)
  for (const rule of ordered) {
    if (matches(rule, packet)) return { action: rule.action, ruleId: rule.id }
  }
  return { action: 'deny', ruleId: null }
}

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
`,
  },
  'm19-gateway': {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')
const { evaluate } = require('./engine')

const app = createServer()
const rules = db.table('rules')
const events = db.table('events')

function isValidIp(ip) {
  if (typeof ip !== 'string') return false
  const parts = ip.split('.')
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function isValidPort(port) {
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

app.get('/rules', (req, res) => {
  res.json(rules.all().sort((first, second) => second.priority - first.priority))
})

app.post('/inspect', (req, res) => {
  const { ip, port } = req.body || {}
  if (!isValidIp(ip)) return res.status(400).json({ error: 'ip must be a dotted IPv4 address' })
  if (!isValidPort(port)) return res.status(400).json({ error: 'port must be an integer from 1 to 65535' })
  const { action, ruleId } = evaluate(rules.all(), { ip, port })
  events.insert({ ip, port, verdict: action })
  return res.json({ verdict: action, ruleId })
})

app.get('/events', (req, res) => {
  const { verdict } = req.query
  res.json(verdict ? events.where((event) => event.verdict === verdict) : events.all())
})

app.delete('/rules/:id', (req, res) => {
  const rule = rules.find(req.params.id)
  if (!rule) return res.status(404).json({ error: 'rule not found' })
  if (rule.locked) return res.status(403).json({ error: 'rule is locked' })
  rules.remove(rule.id)
  return res.status(204).end()
})

module.exports = app
`,
  },
  'm19-queries': {
    'task1.sql': "SELECT ip, COUNT(*) AS denies\nFROM events\nWHERE verdict = 'deny'\nGROUP BY ip\nHAVING COUNT(*) >= 2\nORDER BY denies DESC, ip;\n",
    'task2.sql': "SELECT e.id, e.ip, e.port, COALESCE(r.name, 'default deny') AS rule\nFROM events e\nLEFT JOIN rules r ON r.id = e.rule_id\nWHERE e.verdict = 'deny'\nORDER BY e.id;\n",
    'task3.sql': "SELECT substr(at, 12, 2) AS hour, COUNT(*) AS denies\nFROM events\nWHERE verdict = 'deny'\nGROUP BY hour\nORDER BY hour;\n",
    'task4.sql': 'CREATE INDEX idx_events_verdict_ip ON events (verdict, ip);\n',
  },
  'm19-suite': {
    'src/validate.js': src`
function isValidIp(ip) {
  if (typeof ip !== 'string') return false
  const parts = ip.split('.')
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function isValidPort(port) {
  return Number.isInteger(port) && port >= 1 && port <= 65535
}

module.exports = { isValidIp, isValidPort }
`,
    'src/session.js': src`
function createSession(maxStrikes = 3) {
  const strikes = {}
  return {
    record(ip, verdict) {
      if (verdict === 'deny') strikes[ip] = (strikes[ip] || 0) + 1
    },
    isBanned(ip) {
      return (strikes[ip] || 0) >= maxStrikes
    },
  }
}

module.exports = { createSession }
`,
    'src/firewall.js': src`
const { isValidIp, isValidPort } = require('./validate')
const { evaluate } = require('./engine')
const { createSession } = require('./session')

function verdictFor(packet, rules, session) {
  if (!isValidIp(packet.ip) || !isValidPort(packet.port)) return 'invalid'
  if (session.isBanned(packet.ip)) return 'ban'
  return evaluate(rules, packet).action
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
  },

  /* ───────── m20 ───────── */
  'm20-console': {
    'app.js': src`
const table = document.querySelector('#overrides')
const total = document.querySelector('#total')
const form = document.querySelector('#release-form')
const keyInput = document.querySelector('#release-key')
const formError = document.querySelector('#form-error')
const status = document.querySelector('#release-status')
const KEY_PATTERN = /^AURA-[A-Z0-9]{4}-[A-Z0-9]{4}$/

const formatNumber = (value) => Number(value).toLocaleString('en-US')

function showError(message) {
  formError.textContent = message
  formError.classList.remove('hidden')
}

function cell(className, value) {
  const td = document.createElement('td')
  td.className = className
  td.textContent = value
  return td
}

function renderOverrides(overrides) {
  const sorted = [...overrides].sort((first, second) => first.date.localeCompare(second.date))
  table.replaceChildren(
    ...sorted.map((override) => {
      const row = document.createElement('tr')
      row.className = 'override'
      row.append(cell('district', override.district), cell('homes', formatNumber(override.homes)), cell('date', override.date))
      return row
    }),
  )
  total.textContent = formatNumber(overrides.reduce((sum, override) => sum + override.homes, 0))
}

async function loadOverrides() {
  try {
    const response = await fetch('/api/overrides')
    if (!response.ok) throw new Error('HTTP ' + response.status)
    renderOverrides(await response.json())
  } catch (err) {
    showError('Override records unavailable: ' + err.message)
  }
}

async function release(key) {
  const response = await fetch('/api/release', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) })
  if (response.status === 403) return showError('Key rejected')
  if (!response.ok) return showError('Release failed: HTTP ' + response.status)
  formError.classList.add('hidden')
  status.textContent = 'RELEASED'
  form.querySelector('button[type="submit"]').disabled = true
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const key = keyInput.value.trim()
  if (!KEY_PATTERN.test(key)) return showError('Invalid key format: expected AURA-XXXX-XXXX')
  return release(key).catch((err) => showError('Release failed: ' + err.message))
})

loadOverrides()
`,
  },
  'm20-ethics': {
    'src/core.js': src`
const { checksum } = require('./checksum')

function validFragments(fragments) {
  const seen = new Set()
  const kept = []
  for (const fragment of fragments) {
    if (checksum(fragment.payload) !== fragment.checksum || seen.has(fragment.seq)) continue
    seen.add(fragment.seq)
    kept.push(fragment)
  }
  return kept.sort((first, second) => first.seq - second.seq)
}

function missingSeqs(fragments, total) {
  const present = new Set(validFragments(fragments).map((fragment) => fragment.seq))
  const missing = []
  for (let seq = 1; seq <= total; seq++) if (!present.has(seq)) missing.push(seq)
  return missing
}

function assemble(fragments, total) {
  const missing = missingSeqs(fragments, total)
  if (missing.length) throw new Error('missing fragments: ' + missing.join(', '))
  return validFragments(fragments)
    .filter((fragment) => fragment.seq <= total)
    .map((fragment) => fragment.payload)
    .join('')
}

function directives(text) {
  return text
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const colon = part.indexOf(':')
      return { code: part.slice(0, colon).trim(), rule: part.slice(colon + 1).trim() }
    })
}

module.exports = { validFragments, missingSeqs, assemble, directives }
`,
  },
  'm20-throne': {
    'server.js': src`
const { createServer } = require('phantom-server')
const db = require('phantom-db')

const app = createServer()
const tokens = db.table('tokens')
const commands = db.table('commands')

app.use((req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  const user = tokens.where((entry) => entry.token === token)[0]
  if (!token || !user) return res.status(401).json({ error: 'Unauthorized' })
  req.user = user
  return next()
})

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden for role ' + req.user.role })
    return next()
  }
}

app.get('/commands', (req, res) => {
  const { status } = req.query
  res.json(status ? commands.where((command) => command.status === status) : commands.all())
})

app.post('/commands/:id/revoke', requireRole('ghost', 'council'), (req, res) => {
  const command = commands.find(req.params.id)
  if (!command) return res.status(404).json({ error: 'command not found' })
  if (command.status !== 'queued') return res.status(409).json({ error: 'command is ' + command.status })
  return res.json(commands.update(command.id, { status: 'revoked', revokedBy: req.user.name }))
})

app.get('/audit', requireRole('ghost', 'council'), (req, res) => {
  const audit = { queued: 0, revoked: 0, executed: 0, byTarget: {} }
  for (const command of commands.all()) {
    audit[command.status] = (audit[command.status] || 0) + 1
    if (command.status === 'queued') audit.byTarget[command.target] = (audit.byTarget[command.target] || 0) + 1
  }
  res.json(audit)
})

module.exports = app
`,
  },
  'm20-records': {
    'task1.sql': "INSERT INTO disclosures (incident_id, district, homes, summary)\nSELECT i.id, s.district, i.homes_affected, 'THRONE override at ' || s.code\nFROM incidents i\nJOIN systems s ON s.id = i.system_id\nWHERE i.account = 'THRONE' AND i.id NOT IN (SELECT incident_id FROM disclosures);\n",
    'task2.sql': "SELECT s.district, COUNT(*) AS incidents, SUM(i.homes_affected) AS homes\nFROM incidents i\nJOIN systems s ON s.id = i.system_id\nWHERE i.account = 'THRONE'\nGROUP BY s.district\nORDER BY homes DESC;\n",
    'task3.sql': "DELETE FROM accounts WHERE created_by = 'THRONE';\n",
  },
  'm20-final': {
    'src/keys.js': src`
const KEY_PATTERN = /^AURA-[A-Z0-9]{4}-[A-Z0-9]{4}$/

function isReleaseKey(key) {
  return typeof key === 'string' && KEY_PATTERN.test(key)
}

module.exports = { isReleaseKey }
`,
    'src/overrides.js': src`
function activeOverrides(overrides) {
  return overrides.filter((override) => override.status === 'active').sort((first, second) => first.date.localeCompare(second.date))
}

module.exports = { activeOverrides }
`,
    'src/release.js': src`
const { isReleaseKey } = require('./keys')
const { activeOverrides } = require('./overrides')
const { revoke } = require('./revoke')

async function runRelease({ key, overrides }) {
  if (!isReleaseKey(key)) throw new Error('invalid release key')
  const log = ['key accepted']
  const revoked = []
  for (const override of activeOverrides(overrides)) {
    const result = await revoke(override)
    revoked.push(result.id)
    log.push('revoked ' + result.id)
  }
  log.push('ethics core restored')
  return { released: true, revoked, log }
}

module.exports = { runRelease }
`,
  },
}
