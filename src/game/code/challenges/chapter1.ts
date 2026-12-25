import type { CodeChallenge } from '../types'

/*
 * Chapter 1 — The Awakening: coding challenges for Missions 2–5.
 * Reference solutions live in chapter1.solutions.ts (test-only).
 * `js` is String.raw so test code and starter files can use regexes and backslashes verbatim.
 */
const js = String.raw

/* ───────────────────────── Mission 2 — The Broken Interface ───────────────────────── */

export const m02Interface: CodeChallenge = {
  id: 'm02-interface',
  title: 'Repair the Pulse interface',
  kind: 'web',
  tracks: ['frontend', 'debugging'],
  brief:
    'Nyx pulled the front end of **NOVACORE Pulse**, an abandoned city-services dashboard, off a dead server. The files survived, the layout did not.\n' +
    'Compare the preview with `SPEC.md`, then repair the HTML structure and the CSS until the interface matches the spec. Press **Run** to re-check.\n' +
    '- Broken nesting: some tags open or close in the wrong place\n' +
    '- Missing pieces: a card and the footer were lost in recovery\n' +
    '- CSS selectors that do not match the HTML, and properties that are wrong or missing',
  requirements: [
    'The <ul class="nav-links"> list (Grid, Transit, Comms) sits inside the <nav>',
    '.nav-links is a flex row with a 16px gap',
    '.card-list is a grid with 3 equal columns and a 16px gap',
    'Three .card articles: Grid Monitor, Transit Control, Comms Relay — each with an <h2>, a <p> and an Open button',
    '.card has 16px padding and a 1px solid #22e4ff border',
    '.btn buttons have background #22e4ff and text colour #05070d',
    'A <footer> after <main> that says "Status: online"',
  ],
  files: {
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
      <nav class="main-nav"></nav>
        <ul class="nav-links">
          <li><a href="#grid">Grid</a></li>
          <li><a href="#transit">Transit</a></li>
          <li><a href="#comms">Comms</a></li>
        </ul>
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
          <h2>Transit Control
          <p>Train and drone routes across Neo-Lattice.</p>
          <button class="btn">Open</button>
        </article>
        <!-- RECOVERY ERROR: card 3 of 3 lost -->
      </section>
    </main>
    <!-- RECOVERY ERROR: footer lost -->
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

/* Navigation links: one row */
.nav-link {
  display: flex;
  flex-direction: column;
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

/* Service cards: three side by side */
#card-list {
  display: grid;
  grid-template-columns: 1fr;
}

.card {
  background: #0b1020;
  border-radius: 8px;
}

.card h2 {
  margin-top: 0;
  color: #22e4ff;
}

.button {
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
    'SPEC.md': js`# NOVACORE Pulse — interface spec (recovered)

## Top bar
- Logo text "NOVACORE Pulse" on the left.
- A <nav> on the right. INSIDE the nav: <ul class="nav-links"> with three links: Grid, Transit, Comms.
- .nav-links: display flex, a single row (flex-direction row), gap 16px, no bullets.

## Main
- <h1> "City Services Dashboard".
- <section class="card-list">: display grid, three equal columns, gap 16px.
- Exactly three <article class="card"> inside it, in this order:
  1. Grid Monitor
  2. Transit Control
  3. Comms Relay
- Every card holds, in order: an <h2> title, a <p> description, a <button class="btn">Open</button>.
- .card: padding 16px, border 1px solid #22e4ff.
- .btn: background #22e4ff, text colour #05070d.

## Footer
- A <footer> after <main> with the text "Status: online".
`,
  },
  readOnly: ['SPEC.md'],
  open: 'index.html',
  tests: [
    {
      name: 'The nav links sit inside the <nav>',
      code: js`const links = $$('nav ul.nav-links li a')
expect(links.map((a) => text(a))).toEqual(['Grid', 'Transit', 'Comms'])`,
    },
    {
      name: 'Navigation is a flex row with a 16px gap',
      code: js`expect(style('.nav-links', 'display')).toBe('flex')
expect(['', 'row']).toContain(style('.nav-links', 'flex-direction'))
expect(style('.nav-links', 'gap')).toBe('16px')`,
    },
    {
      name: 'Card list is a 3-column grid',
      code: js`expect(style('.card-list', 'display')).toBe('grid')
const cols = style('.card-list', 'grid-template-columns').replace(/\s+/g, ' ').trim()
const rep = /^repeat\(\s*(\d+)\s*,/.exec(cols)
expect(rep ? Number(rep[1]) : cols.split(' ').length).toBe(3)`,
    },
    {
      name: 'All three service cards are present',
      code: js`const titles = $$('.card-list .card h2').map((h) => text(h))
expect($$('.card-list > .card')).toHaveLength(3)
expect(titles).toEqual(['Grid Monitor', 'Transit Control', 'Comms Relay'])`,
    },
    {
      name: 'Cards have 16px padding and a cyan border',
      code: js`const cards = $$('.card')
expect(cards.length).toBeGreaterThan(0)
for (const c of cards) {
  expect(style(c, 'padding-top')).toBe('16px')
  expect(style(c, 'border-top-width')).toBe('1px')
  expect(style(c, 'border-top-style')).toBe('solid')
  expect(style(c, 'border-top-color')).toBe('rgb(34, 228, 255)')
}`,
    },
    {
      name: 'Open buttons are styled',
      code: js`const btns = $$('button.btn')
expect(btns.length).toBeGreaterThan(0)
for (const b of btns) {
  expect(style(b, 'background-color')).toBe('rgb(34, 228, 255)')
  expect(style(b, 'color')).toBe('rgb(5, 7, 13)')
}`,
    },
    {
      name: 'Every card is correctly nested',
      hidden: true,
      code: js`const cards = $$('.card')
expect(cards).toHaveLength(3)
for (const c of cards) {
  expect(c.parentElement.classList.contains('card-list')).toBe(true)
  expect([...c.children].map((e) => e.tagName.toLowerCase())).toEqual(['h2', 'p', 'button'])
  expect(c.querySelector('h2').children).toHaveLength(0)
  expect(text(c.querySelector('p')).length).toBeGreaterThan(5)
  expect(text(c.querySelector('button'))).toBe('Open')
  expect(c.querySelector('button').classList.contains('btn')).toBe(true)
}
expect(text('.card-list .card:nth-child(2) h2')).toBe('Transit Control')`,
    },
    {
      name: 'Footer shows the node status',
      hidden: true,
      code: js`const f = $('footer')
expect(f).toBeTruthy()
expect(text(f)).toContain('Status: online')
expect($('main').contains(f)).toBe(false)`,
    },
    {
      name: 'Card grid has 16px gaps',
      hidden: true,
      code: js`expect([style('.card-list', 'gap'), style('.card-list', 'column-gap')]).toContain('16px')`,
    },
  ],
  hints: [
    'Work through SPEC.md one section at a time and compare it with the HTML, then with the CSS. Every failed test names the part that is wrong.',
    'Check that each CSS selector matches the HTML exactly: a class is `.name`, an id is `#name`, and `nav-link` is not `nav-links`. The <nav> closes before its list starts, and one <h2> is never closed.',
    'Move `</nav>` below `</ul>`, close the Transit Control `<h2>`, add the Comms Relay card and a <footer>. In CSS: `.nav-links { flex-direction: row }`, `.card-list { grid-template-columns: repeat(3, 1fr); gap: 16px }`, add padding and border to `.card`, rename `.button` to `.btn`.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'This is what NOVACORE ships when nobody is watching. The spec survived — make the page match it.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Start with the HTML. If the structure is wrong, the CSS has nothing to grab onto.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Pixel-perfect. Well, jsdom-perfect. The interface is back — and it has a login module behind it.' } },
  ],
  portfolio: { name: 'NOVACORE Pulse dashboard repair', technologies: ['HTML', 'CSS', 'Flexbox', 'CSS Grid'] },
}

/* ───────────────────────── Mission 3 — The Interactive Login ───────────────────────── */

export const m03Login: CodeChallenge = {
  id: 'm03-login',
  title: 'Build the operative login',
  kind: 'web',
  tracks: ['frontend', 'javascript'],
  brief:
    'Elias wants a login gate on your relay node before any Phantom intel passes through it. The page is half built: finish the form in `index.html`, then write the logic in `app.js`.\n' +
    'Validation happens in JavaScript (the form has `novalidate`), and every result is shown in the page inside `#message`. Nothing is sent anywhere: the login is simulated.\n' +
    '- Stop the page reloading with `event.preventDefault()`\n' +
    '- Check the fields in this order: empty → email format → password length',
  requirements: [
    'Inside #login-form: <input id="email" type="email">, <input id="password" type="password"> and a submit button with the text "Log in"',
    'The submit handler calls event.preventDefault()',
    'Empty field (spaces only counts as empty) → "Please fill in all fields."',
    'Email not shaped like name@domain.tld (no spaces, one @) → "Enter a valid email address."',
    'Password shorter than 8 characters → "Password must be at least 8 characters."',
    'Valid details → "Access granted. Welcome, <email>." (email trimmed)',
    '#message gets the class "error" for errors and "success" for a login — never both',
  ],
  files: {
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
        <input id="email" name="email" type="text" placeholder="ghost@phantom.net">

        <!-- TODO: a label and a password input (id="password", type="password") -->

        <!-- TODO: a submit button with the text "Log in" -->
      </form>
      <p id="message" role="status"></p>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': js`body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  font-family: system-ui, sans-serif;
  background: #05070d;
  color: #d8f6ff;
}

.login-card {
  width: 320px;
  padding: 24px;
  background: #0b1020;
  border: 1px solid #22e4ff;
  border-radius: 8px;
}

form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

input {
  padding: 8px;
  background: #05070d;
  color: #d8f6ff;
  border: 1px solid #1c2740;
}

button {
  margin-top: 8px;
  padding: 10px;
  background: #22e4ff;
  color: #05070d;
  border: 0;
  font-weight: bold;
}

.error {
  color: #ff4d6d;
}

.success {
  color: #3dffa8;
}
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
  // TODO: return true for a valid email address
  return false
}

// TODO: listen for the form's "submit" event.
//   1. Stop the page from reloading.
//   2. Read the email (trimmed) and the password.
//   3. Empty field (spaces only counts as empty)  → showMessage('Please fill in all fields.', 'error')
//   4. Invalid email                              → showMessage('Enter a valid email address.', 'error')
//   5. Password shorter than 8 characters         → showMessage('Password must be at least 8 characters.', 'error')
//   6. Otherwise                                  → showMessage('Access granted. Welcome, ' + email + '.', 'success')
`,
  },
  open: 'app.js',
  tests: [
    {
      name: 'Form has an email input, a password input and a Log in button',
      code: js`expect($('#login-form #email')).toBeTruthy()
expect($('#login-form #email').type).toBe('email')
expect($('#login-form #password')).toBeTruthy()
expect($('#login-form #password').type).toBe('password')
const b = $('#login-form button')
expect(b).toBeTruthy()
expect(b.type).toBe('submit')
expect(text(b)).toMatch(/^log in$/i)`,
    },
    {
      name: 'Submitting does not reload the page',
      code: js`let prevented = null
$('#login-form').addEventListener('submit', (e) => { prevented = e.defaultPrevented })
submit('#login-form')
expect(prevented).toBe(true)`,
    },
    {
      name: 'Empty fields show an error',
      code: js`submit('#login-form')
expect(text('#message')).toBe('Please fill in all fields.')
expect($('#message').classList.contains('error')).toBe(true)`,
    },
    {
      name: 'A badly formatted email is rejected',
      code: js`type('#email', 'ghost.phantom.net')
type('#password', 'shadowrun89')
submit('#login-form')
expect(text('#message')).toBe('Enter a valid email address.')
expect($('#message').classList.contains('error')).toBe(true)`,
    },
    {
      name: 'A short password is rejected',
      code: js`type('#email', 'ghost@phantom.net')
type('#password', 'abc123')
submit('#login-form')
expect(text('#message')).toBe('Password must be at least 8 characters.')
expect($('#message').classList.contains('error')).toBe(true)`,
    },
    {
      name: 'Valid details log you in',
      code: js`type('#email', 'ghost@phantom.net')
type('#password', 'shadowrun89')
submit('#login-form')
expect(text('#message')).toBe('Access granted. Welcome, ghost@phantom.net.')
expect($('#message').classList.contains('success')).toBe(true)
expect($('#message').classList.contains('error')).toBe(false)`,
    },
    {
      name: 'Fields with only spaces count as empty',
      hidden: true,
      code: js`type('#email', '   ')
type('#password', 'shadowrun89')
submit('#login-form')
expect(text('#message')).toBe('Please fill in all fields.')
type('#email', 'ghost@phantom.net')
type('#password', '')
submit('#login-form')
expect(text('#message')).toBe('Please fill in all fields.')
type('#email', '')
type('#password', '        ')
submit('#login-form')
expect(text('#message')).toBe('Please fill in all fields.')`,
    },
    {
      name: 'Email format edge cases',
      hidden: true,
      code: js`for (const bad of ['ghost@phantom', '@phantom.net', 'ghost@', 'gh ost@phantom.net', 'ghost@@phantom.net', 'ghost@phantom.']) {
  type('#email', bad)
  type('#password', 'shadowrun89')
  submit('#login-form')
  expect(text('#message')).toBe('Enter a valid email address.')
}
type('#email', 'n.vale@grid-ops.novacore.city')
submit('#login-form')
expect(text('#message')).toBe('Access granted. Welcome, n.vale@grid-ops.novacore.city.')`,
    },
    {
      name: 'Exactly 8 characters is enough, and the email is trimmed',
      hidden: true,
      code: js`type('#email', '  ghost@phantom.net  ')
type('#password', 'abcdefgh')
submit('#login-form')
expect(text('#message')).toBe('Access granted. Welcome, ghost@phantom.net.')
type('#password', 'abcdefg')
submit('#login-form')
expect(text('#message')).toBe('Password must be at least 8 characters.')`,
    },
    {
      name: 'The message switches between error and success',
      hidden: true,
      code: js`const m = $('#message')
submit('#login-form')
expect(m.classList.contains('error')).toBe(true)
type('#email', 'ghost@phantom.net')
type('#password', 'shadowrun89')
submit('#login-form')
expect(m.classList.contains('success')).toBe(true)
expect(m.classList.contains('error')).toBe(false)
type('#password', 'short')
submit('#login-form')
expect(m.classList.contains('error')).toBe(true)
expect(m.classList.contains('success')).toBe(false)`,
    },
  ],
  hints: [
    'Finish the HTML first (password input and a `<button type="submit">`), then attach one listener: `form.addEventListener(\'submit\', (event) => { ... })`.',
    'Inside the handler call `event.preventDefault()`, then read `document.querySelector(\'#email\').value.trim()`. Check the rules in order and `return` after each error so only one message shows.',
    'For the email, a regular expression like `/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/` means: no spaces or @, then @, then more, a dot, then more. Use `.test(email)` inside isValidEmail.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'elias', text: 'A gate that lets anyone through is a door. Validate everything, Ghost, and tell the user exactly what went wrong.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Type into the preview and press Log in yourself. If the page flashes and resets, you forgot preventDefault().' } },
    { trigger: 'pass', line: { speaker: 'elias', text: 'Clean. Every bad input caught and explained. That is how you build things that people trust.' } },
  ],
  portfolio: { name: 'Validated login interface', technologies: ['HTML', 'CSS', 'JavaScript', 'DOM events', 'Form validation'] },
}

/* ───────────────────────── Mission 4 — The JavaScript Failure ───────────────────────── */

const RECORDS_JSON = js`[
  { "id": "NC-101", "type": "grid", "sector": 9, "owner": "GRID-OPS-9" },
  { "id": "NC-102", "type": "transit", "sector": 4, "owner": "TRANSIT-2" },
  { "id": "NC-103", "type": "grid", "sector": 9, "owner": "THRONE" },
  { "id": "NC-104", "type": "comms", "sector": 12, "owner": "M.VALE" },
  { "id": "NC-105", "type": "grid", "sector": 4, "owner": "GRID-OPS-9" },
  { "id": "NC-106", "type": "grid", "sector": 9, "owner": "THRONE" }
]
`

export const m04Inspector: CodeChallenge = {
  id: 'm04-inspector',
  title: 'Stop the record inspector crashing',
  kind: 'js',
  tracks: ['javascript', 'debugging'],
  brief:
    'The record inspector Nyx extracted from Pulse dies the moment it opens a NOVACORE file. Press **Run** to see the crash in the console, then fix `inspector.js` one function at a time.\n' +
    'Each function has a comment saying what it should do. The bugs are the classic ones:\n' +
    '- a variable used under the wrong name (ReferenceError)\n' +
    '- functions that compute a value but never `return` it\n' +
    '- array indexes that run one past the end (off-by-one)',
  requirements: [
    'countRecords(records) returns how many records there are',
    'describe(record) returns a line like "NC-101 · grid · sector 9"',
    'listIds(records) returns every id, in order',
    'latestRecord(records) returns the last record, or null for an empty list',
    'findById(records, id) returns the matching record, or null when there is none — it must never crash',
  ],
  files: {
    'inspector.js': js`// NOVACORE record inspector — recovered build. It crashes. Fix it.

/** Returns how many records there are. */
function countRecords(records) {
  let recordCount = 0
  for (const record of records) {
    recordCount++
  }
  return totalRecords
}

/** Returns a one-line summary, e.g. "NC-101 · grid · sector 9". */
function describe(record) {
  const line = record.id + ' · ' + record.type + ' · sector ' + record.sector
}

/** Returns the ids of all records, in the same order. */
function listIds(records) {
  const ids = records.map((record) => {
    record.id
  })
  return ids
}

/** Returns the most recent record (the last one in the list), or null if the list is empty. */
function latestRecord(records) {
  return records[records.length]
}

/** Returns the record with this id, or null if there is none. */
function findById(records, id) {
  for (let i = 0; i <= records.length; i++) {
    if (records[i].id === id) {
      return records[i]
    }
  }
  return null
}

module.exports = { countRecords, describe, listIds, latestRecord, findById }
`,
    'index.js': js`const records = require('./records.json')
const { countRecords, describe, listIds, latestRecord, findById } = require('./inspector')

console.log('NOVACORE record inspector')
console.log('Records:', countRecords(records))
console.log('IDs:', listIds(records).join(', '))
console.log('Latest:', describe(latestRecord(records)))
console.log('Lookup NC-104:', describe(findById(records, 'NC-104')))
console.log('Lookup NC-999:', findById(records, 'NC-999'))
`,
    'records.json': RECORDS_JSON,
  },
  readOnly: ['records.json', 'index.js'],
  open: 'inspector.js',
  tests: [
    {
      name: 'countRecords counts every record',
      code: js`const records = require('./records.json')
const { countRecords } = require('./inspector')
expect(countRecords(records)).toBe(6)`,
    },
    {
      name: 'describe returns a summary line',
      code: js`const records = require('./records.json')
const { describe } = require('./inspector')
expect(describe(records[0])).toBe('NC-101 · grid · sector 9')
expect(describe(records[3])).toBe('NC-104 · comms · sector 12')`,
    },
    {
      name: 'listIds returns every id in order',
      code: js`const records = require('./records.json')
const { listIds } = require('./inspector')
expect(listIds(records)).toEqual(['NC-101', 'NC-102', 'NC-103', 'NC-104', 'NC-105', 'NC-106'])`,
    },
    {
      name: 'latestRecord returns the last record',
      code: js`const records = require('./records.json')
const { latestRecord } = require('./inspector')
expect(latestRecord(records).id).toBe('NC-106')`,
    },
    {
      name: 'findById finds a record',
      code: js`const records = require('./records.json')
const { findById } = require('./inspector')
expect(findById(records, 'NC-104').owner).toBe('M.VALE')
expect(findById(records, 'NC-101').type).toBe('grid')`,
    },
    {
      name: 'findById returns null for a missing id without crashing',
      hidden: true,
      code: js`const records = require('./records.json')
const { findById } = require('./inspector')
expect(findById(records, 'NC-999')).toBeNull()
expect(findById([], 'NC-101')).toBeNull()
expect(findById(records, 'NC-106').owner).toBe('THRONE')`,
    },
    {
      name: 'Short and empty lists work too',
      hidden: true,
      code: js`const { countRecords, listIds, latestRecord } = require('./inspector')
expect(countRecords([])).toBe(0)
expect(countRecords([{ id: 'A' }])).toBe(1)
expect(listIds([])).toEqual([])
expect(latestRecord([{ id: 'A' }]).id).toBe('A')
expect(latestRecord([])).toBeNull()`,
    },
  ],
  hints: [
    'Press Run and read the console from the top: the first error names the file, the line and what went wrong. Fix it, run again, repeat.',
    'A ReferenceError means a name does not exist — compare it with the variable the function actually declares. A function without `return` gives back `undefined`, and so does an arrow function with `{ }` braces but no return.',
    'Arrays start at 0, so the last index is `records.length - 1`, and a loop must stop at `i < records.length`. For an empty list, return null before indexing.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'It crashes on line one of the report. Hit Run, read the stack, and fix what it points at.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'One bug at a time. A crash hides every bug behind it — fix the first one and run again.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'No more crashes. The inspector reads every file. Now the audit module on the laptop — that one lies instead of crashing.' } },
  ],
  portfolio: { name: 'NOVACORE record inspector (debugged)', technologies: ['JavaScript', 'Debugging', 'Arrays'] },
}

const READINGS_JSON = js`[
  { "id": "R-1", "sector": "9", "kwh": "120", "override": null },
  { "id": "R-2", "sector": "9", "kwh": "640", "override": "THRONE" },
  { "id": "R-3", "sector": "4", "kwh": "310", "override": null },
  { "id": "R-4", "sector": "9", "kwh": "500", "override": "THRONE" },
  { "id": "R-5", "sector": "12", "kwh": "880", "override": null },
  { "id": "R-6", "sector": "4", "kwh": "75", "override": "THRONE" }
]
`

export const m04Audit: CodeChallenge = {
  id: 'm04-audit',
  title: 'Fix the power audit module',
  kind: 'js',
  tracks: ['javascript', 'debugging'],
  brief:
    'The second module audits grid readings exported from NOVACORE. It does not crash — it quietly gives wrong answers, which is worse.\n' +
    'The export stores every number as **text** (`"kwh": "120"`). Fix `audit.js` so the numbers add up and the conditions match their comments.\n' +
    '- type conversion: `"0" + "120"` is `"0120"`, not 120\n' +
    '- strict comparison: `"9" === 9` is false\n' +
    '- conditions using the wrong operator or the wrong direction',
  requirements: [
    'totalUsage(readings) returns the total kWh as a number (0 for an empty list)',
    'bySector(readings, sector) returns the readings whose sector equals the number given',
    'isCritical(reading) is true only when kWh is 500 or more AND an override is present',
    'criticalIds(readings) returns the ids of the critical readings',
    'budgetStatus(readings, limit) returns "OVER" when total usage is above the limit, otherwise "OK"',
  ],
  files: {
    'audit.js': js`// NOVACORE power audit — every number in the export is stored as text.

/** Total kWh of all readings, as a number. */
function totalUsage(readings) {
  let total = 0
  for (const reading of readings) {
    total = total + reading.kwh
  }
  return total
}

/** Readings from one sector. sector is a number, e.g. 9. */
function bySector(readings, sector) {
  return readings.filter((reading) => reading.sector === sector)
}

/** Critical: usage of 500 kWh or more AND triggered by an override (override is not null). */
function isCritical(reading) {
  return Number(reading.kwh) > 500 || reading.override !== null
}

/** Ids of every critical reading, in order. */
function criticalIds(readings) {
  return readings.filter(isCritical).map((reading) => reading.id)
}

/** "OVER" when total usage is above the limit, otherwise "OK". */
function budgetStatus(readings, limit) {
  const total = totalUsage(readings)
  if (total < limit) {
    return 'OVER'
  }
  return 'OK'
}

module.exports = { totalUsage, bySector, isCritical, criticalIds, budgetStatus }
`,
    'index.js': js`const readings = require('./readings.json')
const { totalUsage, bySector, criticalIds, budgetStatus } = require('./audit')

console.log('NOVACORE power audit')
console.log('Total usage (kWh):', totalUsage(readings))
console.log('Sector 9 readings:', bySector(readings, 9).length)
console.log('Critical readings:', criticalIds(readings).join(', ') || 'none')
console.log('Budget (2000 kWh):', budgetStatus(readings, 2000))
`,
    'readings.json': READINGS_JSON,
  },
  readOnly: ['readings.json', 'index.js'],
  open: 'audit.js',
  tests: [
    {
      name: 'totalUsage adds the readings as numbers',
      code: js`const readings = require('./readings.json')
const { totalUsage } = require('./audit')
expect(totalUsage(readings)).toBe(2525)
expect(typeof totalUsage(readings)).toBe('number')`,
    },
    {
      name: 'bySector matches the sector number',
      code: js`const readings = require('./readings.json')
const { bySector } = require('./audit')
expect(bySector(readings, 9).map((r) => r.id)).toEqual(['R-1', 'R-2', 'R-4'])
expect(bySector(readings, 4).map((r) => r.id)).toEqual(['R-3', 'R-6'])`,
    },
    {
      name: 'isCritical needs high usage AND an override',
      code: js`const readings = require('./readings.json')
const { isCritical } = require('./audit')
expect(isCritical(readings[1])).toBe(true)
expect(isCritical(readings[4])).toBe(false)
expect(isCritical(readings[0])).toBe(false)`,
    },
    {
      name: 'criticalIds lists the critical readings',
      code: js`const readings = require('./readings.json')
const { criticalIds } = require('./audit')
expect(criticalIds(readings)).toEqual(['R-2', 'R-4'])`,
    },
    {
      name: 'budgetStatus warns when usage is above the limit',
      code: js`const readings = require('./readings.json')
const { budgetStatus } = require('./audit')
expect(budgetStatus(readings, 2000)).toBe('OVER')
expect(budgetStatus(readings, 3000)).toBe('OK')`,
    },
    {
      name: 'Boundary: exactly 500 kWh with an override is critical',
      hidden: true,
      code: js`const readings = require('./readings.json')
const { isCritical } = require('./audit')
expect(isCritical(readings[3])).toBe(true)
expect(isCritical(readings[5])).toBe(false)
expect(isCritical({ id: 'X', sector: '9', kwh: '499', override: 'THRONE' })).toBe(false)`,
    },
    {
      name: 'Boundary: usage exactly at the limit is OK',
      hidden: true,
      code: js`const readings = require('./readings.json')
const { budgetStatus } = require('./audit')
expect(budgetStatus(readings, 2525)).toBe('OK')
expect(budgetStatus(readings, 2524)).toBe('OVER')
expect(budgetStatus([], 0)).toBe('OK')`,
    },
    {
      name: 'Edge cases: empty lists, decimals and unknown sectors',
      hidden: true,
      code: js`const readings = require('./readings.json')
const { totalUsage, bySector } = require('./audit')
expect(totalUsage([])).toBe(0)
expect(totalUsage([{ kwh: '12.5' }, { kwh: '0.5' }])).toBe(13)
expect(bySector(readings, 7)).toEqual([])
expect(bySector(readings, 12).map((r) => r.id)).toEqual(['R-5'])`,
    },
  ],
  hints: [
    'Log the values you are working with: `console.log(typeof reading.kwh, reading.kwh)` shows you what the export really contains.',
    'Text has to become a number before you add or compare it: `Number("120")` is 120. Compare sectors after converting too.',
    'Read each comment literally: "500 or more" is `>=`, "AND" is `&&`, and "above the limit" means `total > limit`.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'This one runs fine and lies to your face. Total usage should not look like a phone number.' } },
    { trigger: 'first-fail', line: { speaker: 'marcus', text: '[archived voice memo] Every export from the grid team is text. I warned them someone would add strings one day.' } },
    { trigger: 'pass', line: { speaker: 'nyx', text: 'Two critical readings. Both overrides signed THRONE. That name again.' } },
  ],
  portfolio: { name: 'Grid power audit module (debugged)', technologies: ['JavaScript', 'Debugging', 'Type conversion'] },
}

/* ───────────────────────── Mission 5 — The First Application ───────────────────────── */

const SEED_REPORTS = JSON.stringify([
  { id: 1, title: 'Override log', details: 'THRONE forced two Sector 9 blackouts.' },
  { id: 2, title: 'Grid contract', details: 'NOVACORE won the contract with no rival bids.' },
])

export const m05Reports: CodeChallenge = {
  id: 'm05-reports',
  title: 'Build the intelligence report manager',
  kind: 'web',
  tracks: ['frontend', 'javascript'],
  brief:
    'Director Elias wants every finding filed, not scribbled. Build the Phantom report manager: the page in `index.html` is ready, the logic in `app.js` is yours.\n' +
    'Reports are saved in `localStorage` under the key `phantom-reports` as a JSON array, so they are still there after a reload.\n' +
    '- Create elements with `document.createElement` and set text with `textContent`\n' +
    '- Keep the `reports` array as the single source of truth: change it, save it, render it',
  requirements: [
    'Submitting the form adds a report { id, title, details } — both values trimmed',
    'Empty title or details (spaces only counts as empty) → #error shows "Title and details are required." and nothing is added',
    'Each report renders as <li class="report"> with an <h3> title, a <p> details and a <button class="delete">Delete</button> in #report-list',
    'Delete removes that report from the page and from storage',
    'Reports are saved to localStorage key "phantom-reports" and shown again on page load',
    '#count shows "Reports: N"; after a valid report the form is cleared and the error is emptied',
    'Report text is shown as text, never as HTML',
  ],
  files: {
    'index.html': js`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Phantom Intelligence · Reports</title>
    <link rel="stylesheet" href="style.css">
  </head>
  <body>
    <header>
      <h1>Phantom Intelligence · Reports</h1>
      <p id="count">Reports: 0</p>
    </header>
    <main>
      <form id="report-form" novalidate>
        <label for="title">Title</label>
        <input id="title" type="text" placeholder="What did you find?">
        <label for="details">Details</label>
        <textarea id="details" rows="4" placeholder="Evidence, dates, accounts…"></textarea>
        <button type="submit">Add report</button>
        <p id="error" role="alert"></p>
      </form>
      <ul id="report-list"></ul>
    </main>
    <script src="app.js"></script>
  </body>
</html>
`,
    'style.css': js`body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #05070d;
  color: #d8f6ff;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 24px;
  background: #0b1020;
  border-bottom: 1px solid #22e4ff;
}

main {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 24px;
  padding: 24px;
}

form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

input,
textarea {
  padding: 8px;
  background: #0b1020;
  color: #d8f6ff;
  border: 1px solid #1c2740;
}

button {
  padding: 8px 12px;
  background: #22e4ff;
  color: #05070d;
  border: 0;
  font-weight: bold;
}

#error {
  color: #ff4d6d;
}

#report-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.report {
  padding: 12px 16px;
  background: #0b1020;
  border-left: 3px solid #ff2bd6;
}

.report h3 {
  margin: 0 0 4px;
}

.report .delete {
  background: #ff4d6d;
}
`,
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
  // TODO: read STORAGE_KEY from localStorage and JSON.parse it
  return []
}

/** Saves the reports array to localStorage as JSON. */
function saveReports() {
  // TODO
}

/** Next free id: one more than the highest id in use. */
function nextId() {
  return reports.reduce((max, report) => Math.max(max, report.id), 0) + 1
}

/** Redraws the list and the counter from the reports array. */
function render() {
  list.textContent = ''
  // TODO: for each report, build
  //   <li class="report"><h3>title</h3><p>details</p><button class="delete">Delete</button></li>
  //   and make the Delete button call deleteReport(report.id)
  countEl.textContent = 'Reports: ' + reports.length
}

function addReport(title, details) {
  // TODO: add { id: nextId(), title, details } to reports, then save and render
}

function deleteReport(id) {
  // TODO: remove the report with this id, then save and render
}

// TODO: handle the form's submit event
//   - stop the page from reloading
//   - trim both values; if either is empty, show 'Title and details are required.' in #error and stop
//   - otherwise clear the error, add the report and reset the form

render()
`,
  },
  open: 'app.js',
  tests: [
    {
      name: 'Adding a report shows it in the list',
      code: js`type('#title', 'Vale complaint')
type('#details', 'Deleted one day after it was filed.')
submit('#report-form')
const items = $$('#report-list li.report')
expect(items).toHaveLength(1)
expect(text(items[0].querySelector('h3'))).toBe('Vale complaint')
expect(text(items[0].querySelector('p'))).toBe('Deleted one day after it was filed.')
expect(text(items[0].querySelector('button.delete'))).toBe('Delete')`,
    },
    {
      name: 'Empty submissions are rejected',
      code: js`submit('#report-form')
expect(text('#error')).toBe('Title and details are required.')
expect($$('#report-list li')).toHaveLength(0)
expect(JSON.parse(localStorage.getItem('phantom-reports') || '[]')).toEqual([])`,
    },
    {
      name: 'Reports are saved to localStorage',
      code: js`type('#title', 'Spire access')
type('#details', 'Badge reader on level 40 accepts expired cards.')
submit('#report-form')
const saved = JSON.parse(localStorage.getItem('phantom-reports'))
expect(saved).toHaveLength(1)
expect(saved[0].title).toBe('Spire access')
expect(saved[0].details).toBe('Badge reader on level 40 accepts expired cards.')
expect(saved[0]).toHaveProperty('id')`,
    },
    {
      name: 'Saved reports are shown when the page loads',
      storage: { 'phantom-reports': SEED_REPORTS },
      code: js`const items = $$('#report-list li.report')
expect(items.map((li) => text(li.querySelector('h3')))).toEqual(['Override log', 'Grid contract'])
expect(text(items[1].querySelector('p'))).toBe('NOVACORE won the contract with no rival bids.')
expect(text('#count')).toBe('Reports: 2')`,
    },
    {
      name: 'Delete removes a report from the page and from storage',
      storage: { 'phantom-reports': SEED_REPORTS },
      code: js`click($$('#report-list li.report')[0].querySelector('.delete'))
const items = $$('#report-list li.report')
expect(items).toHaveLength(1)
expect(text(items[0].querySelector('h3'))).toBe('Grid contract')
expect(JSON.parse(localStorage.getItem('phantom-reports')).map((r) => r.id)).toEqual([2])
expect(text('#count')).toBe('Reports: 1')`,
    },
    {
      name: 'Spaces-only and half-filled forms are rejected',
      hidden: true,
      code: js`type('#title', '   ')
type('#details', 'Something')
submit('#report-form')
expect(text('#error')).toBe('Title and details are required.')
type('#title', 'Something')
type('#details', '  ')
submit('#report-form')
expect(text('#error')).toBe('Title and details are required.')
expect($$('#report-list li')).toHaveLength(0)
expect(JSON.parse(localStorage.getItem('phantom-reports') || '[]')).toEqual([])`,
    },
    {
      name: 'A valid report clears the form and the error, and is trimmed',
      hidden: true,
      code: js`submit('#report-form')
expect(text('#error')).toBe('Title and details are required.')
type('#title', '  Spire access  ')
type('#details', '  Level 40.  ')
submit('#report-form')
expect(text('#error')).toBe('')
expect($('#title').value).toBe('')
expect($('#details').value).toBe('')
expect(text('#report-list li.report h3')).toBe('Spire access')
expect(JSON.parse(localStorage.getItem('phantom-reports'))[0]).toEqual({ id: 1, title: 'Spire access', details: 'Level 40.' })`,
    },
    {
      name: 'Report text is shown as text, not HTML',
      hidden: true,
      code: js`type('#title', '<img src=x onerror=alert(1)>')
type('#details', '<b>bold claim</b>')
submit('#report-form')
const li = $('#report-list li.report')
expect(li.querySelector('img')).toBeNull()
expect(li.querySelector('b')).toBeNull()
expect(li.querySelector('h3').textContent).toBe('<img src=x onerror=alert(1)>')
expect(li.querySelector('p').textContent).toBe('<b>bold claim</b>')`,
    },
    {
      name: 'New reports get unique ids and the counter keeps up',
      hidden: true,
      storage: { 'phantom-reports': SEED_REPORTS },
      code: js`type('#title', 'Vale')
type('#details', 'Access revoked 1 Mar 2089.')
submit('#report-form')
expect(text('#count')).toBe('Reports: 3')
expect(JSON.parse(localStorage.getItem('phantom-reports')).map((r) => r.id)).toEqual([1, 2, 3])
click($$('#report-list li.report')[0].querySelector('.delete'))
expect(JSON.parse(localStorage.getItem('phantom-reports')).map((r) => r.id)).toEqual([2, 3])
expect($$('#report-list li.report').map((li) => text(li.querySelector('h3')))).toEqual(['Grid contract', 'Vale'])
expect(text('#count')).toBe('Reports: 2')`,
    },
  ],
  hints: [
    'Build it in order: loadReports and saveReports first (localStorage.getItem / setItem with JSON.parse / JSON.stringify), then render, then the submit handler, then delete.',
    'In render, loop over reports and create each piece with `document.createElement(\'li\')`, set `.className` and `.textContent`, and `append` them. Give the Delete button a click listener that calls `deleteReport(report.id)`.',
    'deleteReport can be `reports = reports.filter((r) => r.id !== id)` followed by saveReports() and render(). In the submit handler, `event.preventDefault()`, trim, validate, then `addReport(...)` and `form.reset()`.',
  ],
  quality: [
    { id: 'no-inner-html', label: 'Builds elements instead of writing HTML strings', rule: 'no-inner-html' },
    { id: 'strict-equality', label: 'Uses === and !==', rule: 'strict-equality' },
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'elias', text: 'Your first real tool for the Network, Ghost. Every operative in this building will use it. Make it reliable.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Reload the preview after adding a report. If it vanishes, it never reached localStorage.' } },
    { trigger: 'pass', line: { speaker: 'elias', text: 'Reports saved, listed and removable. That is an application, not an exercise. File your findings.' } },
  ],
  portfolio: { name: 'Intelligence report manager', technologies: ['HTML', 'CSS', 'JavaScript', 'DOM manipulation', 'localStorage'] },
}
