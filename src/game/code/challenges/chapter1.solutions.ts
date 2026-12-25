import type { ProjectFiles } from '../types'

const js = String.raw

/** TEST-ONLY reference solutions for Chapter 1 challenges. Never imported by the game. */
export const ch1Solutions: Record<string, ProjectFiles> = {
  'm02-interface': {
    'index.html': js`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>NOVACORE Pulse</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header class="topbar">
      <span class="logo">NOVACORE Pulse</span>
      <nav class="main-nav">
        <ul class="nav-links">
          <li><a href="#grid">Grid</a></li>
          <li><a href="#transit">Transit</a></li>
          <li><a href="#comms">Comms</a></li>
        </ul>
      </nav>
    </header>

    <main>
      <h1>City Services Dashboard</h1>
      <section class="card-list">
        <article class="card">
          <h2>Grid Monitor</h2>
          <p>Sector power load in real time.</p>
          <button class="btn">Open</button>
        </article>
        <article class="card">
          <h2>Transit Control</h2>
          <p>Train and drone routes across Neo-Lattice.</p>
          <button class="btn">Open</button>
        </article>
        <article class="card">
          <h2>Comms Relay</h2>
          <p>City-wide broadcast and emergency channels.</p>
          <button class="btn">Open</button>
        </article>
      </section>
    </main>
    <footer>Status: online</footer>
  </body>
</html>
`,
    'style.css': js`* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #05070d;
  color: #d8f6ff;
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 24px;
  background: #0b1020;
}

.logo {
  font-weight: bold;
  color: #22e4ff;
}

.nav-links {
  display: flex;
  flex-direction: row;
  gap: 16px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav-links a {
  color: #d8f6ff;
  text-decoration: none;
}

main {
  padding: 24px;
}

.card-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.card {
  background: #0b1020;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #22e4ff;
}

.card h2 {
  margin-top: 0;
  color: #22e4ff;
}

.btn {
  background: #22e4ff;
  color: #05070d;
  border: 0;
  padding: 8px 16px;
  font-weight: bold;
}

footer {
  padding: 12px 24px;
  color: #7f93a8;
  border-top: 1px solid #1c2740;
}
`,
  },

  'm03-login': {
    'index.html': js`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Phantom Relay · Login</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <main class="login-card">
      <h1>Operative Login</h1>
      <form id="login-form" novalidate>
        <label for="email">Email</label>
        <input id="email" name="email" type="email" placeholder="ghost@phantom.net">

        <label for="password">Password</label>
        <input id="password" name="password" type="password">

        <button type="submit">Log in</button>
      </form>
      <p id="message" role="status"></p>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'app.js': js`// Operative login — validation logic.
const form = document.querySelector('#login-form')
const message = document.querySelector('#message')

/** Shows text in #message. type is 'error' or 'success'. */
function showMessage(text, type) {
  message.textContent = text
  message.className = type
}

/** True when email looks like name@domain.tld: no spaces, exactly one @, a dot after it. */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const email = document.querySelector('#email').value.trim()
  const password = document.querySelector('#password').value

  if (email === '' || password.trim() === '') {
    showMessage('Please fill in all fields.', 'error')
    return
  }
  if (!isValidEmail(email)) {
    showMessage('Enter a valid email address.', 'error')
    return
  }
  if (password.length < 8) {
    showMessage('Password must be at least 8 characters.', 'error')
    return
  }
  showMessage('Access granted. Welcome, ' + email + '.', 'success')
})
`,
  },

  'm04-inspector': {
    'inspector.js': js`// NOVACORE record inspector — repaired.

/** Returns how many records there are. */
function countRecords(records) {
  let recordCount = 0
  for (const record of records) {
    recordCount++
  }
  return recordCount
}

/** Returns a one-line summary, e.g. "NC-101 · grid · sector 9". */
function describe(record) {
  const line = record.id + ' · ' + record.type + ' · sector ' + record.sector
  return line
}

/** Returns the ids of all records, in the same order. */
function listIds(records) {
  const ids = records.map((record) => {
    return record.id
  })
  return ids
}

/** Returns the most recent record (the last one in the list), or null if the list is empty. */
function latestRecord(records) {
  if (records.length === 0) return null
  return records[records.length - 1]
}

/** Returns the record with this id, or null if there is none. */
function findById(records, id) {
  for (let i = 0; i < records.length; i++) {
    if (records[i].id === id) {
      return records[i]
    }
  }
  return null
}

module.exports = { countRecords, describe, listIds, latestRecord, findById }
`,
  },

  'm04-audit': {
    'audit.js': js`// NOVACORE power audit — every number in the export is stored as text.

/** Total kWh of all readings, as a number. */
function totalUsage(readings) {
  let total = 0
  for (const reading of readings) {
    total = total + Number(reading.kwh)
  }
  return total
}

/** Readings from one sector. sector is a number, e.g. 9. */
function bySector(readings, sector) {
  return readings.filter((reading) => Number(reading.sector) === sector)
}

/** Critical: usage of 500 kWh or more AND triggered by an override (override is not null). */
function isCritical(reading) {
  return Number(reading.kwh) >= 500 && reading.override !== null
}

/** Ids of every critical reading, in order. */
function criticalIds(readings) {
  return readings.filter(isCritical).map((reading) => reading.id)
}

/** "OVER" when total usage is above the limit, otherwise "OK". */
function budgetStatus(readings, limit) {
  const total = totalUsage(readings)
  if (total > limit) {
    return 'OVER'
  }
  return 'OK'
}

module.exports = { totalUsage, bySector, isCritical, criticalIds, budgetStatus }
`,
  },

  'm05-reports': {
    'app.js': js`// Phantom report manager.
const STORAGE_KEY = 'phantom-reports'

const form = document.querySelector('#report-form')
const titleInput = document.querySelector('#title')
const detailsInput = document.querySelector('#details')
const errorBox = document.querySelector('#error')
const list = document.querySelector('#report-list')
const countEl = document.querySelector('#count')

let reports = loadReports()

/** Reads the saved reports. Returns [] when nothing is saved yet. */
function loadReports() {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved ? JSON.parse(saved) : []
}

/** Saves the reports array to localStorage as JSON. */
function saveReports() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
}

/** Next free id: one more than the highest id in use. */
function nextId() {
  return reports.reduce((max, report) => Math.max(max, report.id), 0) + 1
}

/** Redraws the list and the counter from the reports array. */
function render() {
  list.textContent = ''
  for (const report of reports) {
    const item = document.createElement('li')
    item.className = 'report'
    const heading = document.createElement('h3')
    heading.textContent = report.title
    const body = document.createElement('p')
    body.textContent = report.details
    const remove = document.createElement('button')
    remove.className = 'delete'
    remove.type = 'button'
    remove.textContent = 'Delete'
    remove.addEventListener('click', () => deleteReport(report.id))
    item.append(heading, body, remove)
    list.append(item)
  }
  countEl.textContent = 'Reports: ' + reports.length
}

function addReport(title, details) {
  reports.push({ id: nextId(), title, details })
  saveReports()
  render()
}

function deleteReport(id) {
  reports = reports.filter((report) => report.id !== id)
  saveReports()
  render()
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const title = titleInput.value.trim()
  const details = detailsInput.value.trim()
  if (title === '' || details === '') {
    errorBox.textContent = 'Title and details are required.'
    return
  }
  errorBox.textContent = ''
  addReport(title, details)
  form.reset()
})

render()
`,
  },
}
