# Writing coding challenges

Coding is the core of every mission. A mission's required objectives are completed by
**coding challenges** opened at a workstation. Puzzles (memory grids, ciphers, keypads)
may still appear, but only as optional side objectives. The test suite enforces this.

A challenge is plain data (`CodeChallenge` in `src/game/code/types.ts`). The in-game IDE
edits its project. The runners execute the project in a sandbox and run its tests.

## Where things live

| What | Where |
| --- | --- |
| Challenge type definitions | `src/game/code/types.ts` |
| Mission 1 challenge (worked example) | `src/game/code/challenges/m01.ts` |
| Chapter challenges | `src/game/code/challenges/chapter{1,2,3}.ts` |
| Reference solutions (test-only, never shipped) | `src/game/code/challenges/*.solutions.ts`, collected in `solutions.ts` |
| Mission definitions that use them | `src/game/missions/catalog.ts` (m01), `chapter1.ts` (m02–m05), `chapter2.ts` (m06–m12), `chapter3.ts` (m13–m20) |
| Verification suite | `src/game/code/challenges.test.ts`, `src/game/missions/missions.test.ts` |

`npm test` proves two things for every challenge:

- The **reference solution passes every test**.
- The **starter project fails at least one test**.

## Opening a challenge from a mission

```ts
import { codeStation } from './builders'

interactions: {
  'terminal-1': codeStation({ label: 'Sit at terminal — repair the parser', challenge: 'm06-parser', objective: 'parser', requires: ['briefed'] }),
}
challenges: { 'm06-parser': m06Parser },
```

The `code` effect is `{ type: 'code', challenge, objective?, onSolved? }`.

- When every test passes and the player submits, `objective` completes and `onSolved` runs.
- A `code` effect with neither field reopens a solved project for review.
- Every key in `challenges` must be used by a `code` effect.
- Every `code` effect with an objective must complete a required (non-optional) objective.

**Adaptive difficulty (Mission 16).** The condition `failedRuns: { min?, max? }` matches on
failed test runs so far in the mission. AURA uses it to route the player to a harder or
easier challenge.

## Challenge kinds

### `web`: HTML/CSS/JS in a sandboxed iframe

- Files are inlined into one document: `<link rel="stylesheet">`, `<script src>`, and
  `assets/*.png|svg` as `data:` URLs.
- A missing referenced file logs a 404 in the console. Use this for "incorrect file
  reference" bugs.
- **Each test loads a fresh copy of the page**, waits for `load` plus 40 ms, then runs its
  `code`. Test code is an async function body.
- Helpers available in test code:

| Helper | Does |
| --- | --- |
| `expect(v)` | Jest-style assertions; see below |
| `$(sel)`, `$$(sel)` | `querySelector`, and `querySelectorAll` as an array |
| `text(selOrEl)` | Trimmed `textContent` with whitespace collapsed |
| `style(selOrEl, 'display')` | Computed style value |
| `type(selOrEl, 'value')` | Sets an input value and fires `input` and `change` |
| `click(selOrEl)` | Clicks |
| `submit(selOrForm)` | `requestSubmit()` |
| `wait(ms)` | Waits `ms` |
| `await waitFor(() => cond, ms?)` | Polls until truthy, 1.5 s default |
| `source('index.html')`, `files` | Raw project source |
| `logs` | `console.log` lines from the page |
| `api.calls` | Requests made to the mock API: `{ method, path, body, headers }` |

- Per-test options:
  - `storage`: initial `localStorage` contents (the sandbox emulates it).
  - `scenario`: a named mock-API scenario.
- **Mock API.** `mockApi: { routes: { 'GET /api/agents': { status, body, delayMs } }, scenarios: { error: {...} } }`.
  - `fetch('/api/...')` is answered inside the sandbox.
  - `status: 0` simulates a network error.
  - Real network access is blocked by CSP.
- **The verification suite runs web tests in jsdom, which has no layout.** Assert on
  computed values of declared CSS properties (`display`, `flex-direction`, `color`,
  `grid-template-columns`, `font-weight`, `gap`, …), the DOM, and the source. Do not assert
  on `offsetWidth`, `getBoundingClientRect` or media queries. To check responsive CSS,
  inspect `source('style.css')`.

### `js`: JavaScript modules in a locked-down Worker

- Files are CommonJS: `module.exports = { fn }` and `const { fn } = require('./utils')`.
- `.json` files can be required.
- Test code is an async function body with `require`, `expect` and `console` in scope:

```js
const { calculateTotal } = require('./cart')
expect(calculateTotal([{ price: 2, qty: 3 }])).toBe(6)
```

- Modules are re-loaded fresh for every test.
- Infinite loops are stopped after 2 s and reported with their line number.
- Uncaught errors report `file:line`.

### `backend`: simulated server, same runtime as `js`

There is no real server. Built-in modules:

- **`phantom-server`**
  - `const app = createServer()`
  - `app.get / post / put / patch / delete(path, ...handlers)`, with `:params`
  - `app.use(mw)`; middleware gets `(req, res, next)`
  - `req`: `{ method, path, url, params, query, body, headers }` (header names lower-cased)
  - `res.status(c).json(o)`, `res.send(x)`, `res.set(k, v)`
  - Unmatched routes return 404. A thrown error returns 500 and logs the stack. A handler
    that never responds returns 500 with a warning.
- **`phantom-db`**: in-memory tables seeded from the challenge's `dbSeed`, fresh per test.
  - `db.table('agents')` gives `.all()`, `.find(id)`, `.where(fn)`, `.insert(row)` (auto
    id), `.update(id, patch)`, `.remove(id)` and `.count()`.
- **`phantom-crypto`**: a SIMULATED hash for the security mission, not real cryptography.
  - `hash(text, salt)`, `randomSalt()`, `verify(text, stored)`.

Tests also get `request(app, method, url, { body, headers, query })`, which returns
`{ status, body, headers }`:

```js
const app = require('./server')
const r = await request(app, 'POST', '/reports', { body: { title: 'x' } })
expect(r.status).toBe(201)
```

### `sql`: SQLite (sql.js, WebAssembly) in a Worker

- `schema` is CREATE plus INSERT SQL, run on a fresh database before every test. Show it to
  the player as a read-only `schema.sql` file in `files` too.
- The player writes one file per task, e.g. `task1.sql`.
- Test fields: `{ name, file, reference, check?, ordered?, hidden? }`.
  - Without `check`: the last result set of the player's file is compared with the last
    result set of `reference`.
  - With `check`: the player's file runs, then `check` runs, and its result is compared with
    the same `check` run after `reference`. Use this for INSERT, UPDATE, DELETE and schema
    changes.
  - The comparison ignores column names and, unless `ordered: true`, row order. Floats are
    rounded to 2 decimal places.
- `PRAGMA foreign_keys = ON` is set.

## Tests, hints and quality

- **Tests.** Write at least 4 per challenge. Mark the edge-case ones `hidden: true`.
  Hidden tests show their name and pass/fail, never expected values.
- **`expect` API.**
  - Equality and truthiness: `toBe`, `toEqual`, `toBeTruthy`, `toBeFalsy`, `toBeNull`,
    `toBeUndefined`, `toBeDefined`, `toBeNaN`.
  - Numbers: `toBeGreaterThan(OrEqual)`, `toBeLessThan(OrEqual)`, `toBeCloseTo`.
  - Contents: `toContain`, `toContainEqual`, `toMatch`, `toHaveLength`, `toHaveProperty`.
  - Types: `toBeInstanceOf`, `toBeTypeOf`.
  - Errors: `toThrow(msg | RegExp)`.
  - Modifiers: `.not`, `await expect(p).resolves.X`, `await expect(p).rejects.toThrow()`.
- **Hints.** Exactly 3, from general to specific. Never paste the full solution.
- **`quality`.** For advanced missions: `no-var`, `no-inner-html`, `no-eval`,
  `max-function-lines` (value), `no-duplicate-lines` (value), `descriptive-names`,
  `has-functions` (value), `handles-errors`, `strict-equality`. The quality score changes
  stars and XP but never blocks completion.
- **`messages`.** In-IDE comms from characters. Triggers: `open`, `first-fail`, `pass`, `after:90`.
- **`history`.** Simulated git commits, for code investigations. The terminal supports
  `git log`, `git show <hash>` and `git diff <hash> [file]`.
- **`readOnly`.** Files the player can read but not change: schemas, fixtures, provided tests.
- **`portfolio`.** `{ name, technologies }` for the player's project portfolio.

## Rules of thumb

- **Real work every time.** The starter is either broken code to debug or a skeleton with
  TODOs. Never a multiple-choice question.
- **Debugging starters** contain the specific bug classes from the PRD for that mission:
  syntax, reference, type and logic errors, wrong conditions, missing returns, off-by-one
  indexes, broken listeners, wrong status codes, bad SQL. Each one should surface as an
  error message, a console entry or a failing test with a useful name.
- **Story first.** The brief explains why Ghost is doing this, in-world.
- **Determinism.** No randomness, current dates or timing races in tests. Use fixed data.
- **Fiction only.** Every system is fictional and simulated; nothing touches real networks.
