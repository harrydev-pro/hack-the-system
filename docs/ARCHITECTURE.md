# Architecture

## Layers

```
 UI (React + Tailwind)  ─┐
 3D world (R3F + Three) ─┼─▶ state/ (Zustand) ─▶ game/ (pure logic + data)
 engine/ (controller)   ─┘            │
                                      └──▶ services/ (interfaces) ─▶ local/ implementations
```

- **game/** has no React, Three.js or storage imports. It is the part that gets unit-tested and could run on a server.
- **state/missionStore.ts** is the mission engine. It reads a `MissionDefinition` and decides everything that happens.
- **world/** environments only report "the player pressed E on object X" (`useMission.interact(id)`) and render from mission **flags**. They hold no mission logic.
- **services/** is the swap point for Phase 2.

## Missions are data

A mission (`src/game/missions/types.ts`) declares:

- `objectives` — ids, text, optional `target` count, `requires` (prerequisite objectives), `onComplete` effects.
- `interactions` — for each environment object id, a list of scripts. The **first script whose `when` condition matches** runs. Conditions check completed objectives, flags and saved story `decisions`. If none match, the environment default in `environmentDefaults.ts` runs.
- `effects`:
  - `complete`, and `progress` (counted by unique key)
  - `dialogue`, `document`, `toast`, `workstation`, `sfx`
  - `code`: opens the Phantom IDE on a coding challenge, with optional `objective` and `onSolved` effects. Every required objective in a mission comes from code.
  - `puzzle`: optional `objective` to complete and `onSolved` effects. Puzzle objectives must be optional (side activities).
  - `setFlag`, `toggleFlag`
  - `choice`: a story decision; see below
- `spawns`: mission-only props the environment should show (clue notes, `evidence-1..6`, the vault `firewall`).
- `initialFlags`: flags set at mission start, e.g. `lockdown` or `aura-awake`.
- `music`: `explore` (default) or `tension`.
- `challenges`: coding challenge definitions referenced by `code` effects.
- `tracks`: the coding tracks the mission teaches (frontend, javascript, backend, database, debugging, fullstack).
- `puzzles`: puzzle definitions referenced by `puzzle` effects.
- `debriefVariants`: extra debrief lines, added when their condition (usually a past decision) matches.
- `endings`: Mission 20 only. Maps the `ending` decision to the title and epilogue on the results screen.

The mission completes when every non-optional objective is done; then the `debrief` dialogue plays and the results screen opens.

It fails when the mission timer runs out, when a puzzle runs out of attempts or time, or when the player abandons it. Failure never removes campaign progress.

### Where missions live

- Missions 1–2 are in `catalog.ts`.
- Missions 3–20 are in `chapter1.ts`, `chapter2.ts` and `chapter3.ts`, each with its documents.
- `builders.ts` has helpers that only build plain data: `puzzleStation`, `action`, `evidence`, `read`, `exitStation`, `puzzle`, `keywordAlphabet`.

### Stations

The Hideout has its own objects: `workstation`, `laptop`, `comm-device`, `note-1..5` and others. The four facility environments share one station contract:

- **Stations:** `terminal-1..4`, `centerpiece`, `archive`, `comm`, `exit`, and `evidence-1..6` (shown only when listed in `spawns`).
- **Flags they react to:**
  - `solved-terminal-N`: the terminal turns green.
  - `exit-open`, `lockdown`, `aura-awake`, `read-evidence-N`.
  - `firewall-down`: Digital Vault only.

Because of this contract, a mission can move to another environment by changing one field.

### Story decisions

A `choice` effect opens `ui/hud/ChoiceBox.tsx` once any queued dialogue has finished. The player selects an option and confirms it, so a stray tap never commits. The chosen option id is saved to `save.decisions[decision]` through `recordDecision`, then the option's effects run.

| Decision | Values |
| --- | --- |
| `m13.trust` | `nyx`, `marcus` |
| `m18.elias` | `expose`, `confront`, `silence` |
| `ending` | `liberation`, `shadow`, `rebirth` |

### Adding a mission

1. Add a `MissionDefinition` to a chapter file and include it in that chapter's export.
2. Use station ids the environment already exposes.
3. Put its documents in the same chapter file.
4. Run `npm test`. `missions.test.ts` checks every reference (objectives, puzzles, documents, station ids, spawned evidence). It then **plays the mission** with the engine's rules, once for each choice option, and checks every puzzle's answer: unique password codes, cipher round-trips, route budgets within 2 moves of the best path, solvable circuits.

## Coding challenges and Computer Mode

A `code` effect sets `useMission.code`. Three things react to it:

1. `engine/PlayerController` moves the camera to the workstation's screens over 0.65 s (sit), and moves it back when `code` clears (stand).
2. `ui/ide/IdeOverlay` opens `state/ideStore` with the challenge. The store loads the saved draft from `services.projects`; read-only files always come from the starter.
3. `isUiBlocking` stops movement and the mission timer's input.

Pressing **Submit** after all tests pass calls `useMission.finishCode({ failedRuns, hintLevels, quality })`. It completes the objective, runs `onSolved` and saves the project to the portfolio. Standing up calls `closeCode` and keeps the draft.

Runners (`game/code/runners/browser.ts`, behind `CodeRunnerService`):

| Kind | Where it runs | Isolation |
| --- | --- | --- |
| `web` | iframe, `sandbox="allow-scripts allow-forms"` (no same-origin) | CSP meta blocks network, forms and frames. `fetch` is a mock API. localStorage is emulated. One fresh iframe per test. |
| `js` | Web Worker (CommonJS modules) | `fetch`, XHR, WebSocket, indexedDB, caches and importScripts are removed. Loops are guarded by acorn instrumentation (2 s). The whole run has a time budget. |
| `backend` | as `js`, plus simulated `phantom-server` / `phantom-db` / `phantom-crypto` | Nothing listens on a real port. |
| `sql` | sql.js (WASM) in a module Worker | Each test builds a fresh DB from `schema.sql`. The result is compared with a hidden reference query. |

Hidden tests show pass/fail only. Errors thrown by the player's own code stay visible. `game/code/quality.ts` gives a 0–100 code review that feeds scoring. See [CODING_CHALLENGES.md](CODING_CHALLENGES.md) for the authoring format. Reference solutions live in `*.solutions.ts` files that only tests import, and `challenges.test.ts` proves each starter fails and each solution passes.

## Puzzles (side activities)

`PuzzleHost` (UI) provides the shared shell: instructions, timer, attempt limit, three hint levels, success/failure screens, and a `PuzzleResult` back to the mission engine.

Each puzzle kind needs:

1. A config variant in `PuzzleConfig` (`game/puzzles/types.ts`).
2. Pure logic in `game/puzzles/<kind>.ts`, with tests proving solvability. For example, Mission 2's password test asserts exactly one solution: `5493`.

Kinds: `symbol-match`, `password-logic`, `cipher`, `pipes`, `route`, `sequence`, `recall`, `deduction`, `timeline`, `data-audit`, `ai-predict`, `logic-gates`. Their config shapes are documented in `game/puzzles/types.ts`. Generated puzzles (pipes, recall, AI predict, timeline shuffle) are seeded, so a mission is the same every time it is played.
3. A UI component registered in `COMPONENTS` in `ui/puzzles/PuzzleHost.tsx`. It receives `{ def, api }` and calls `api.reportMistake()`, `api.reportCorrect()` and `api.solve()`.

## Scoring

`game/progression/scoring.ts` scores out of 1000:

| Factor | Effect on score |
| --- | --- |
| Mistake (puzzles) | −60 each |
| Failed test run (after the first two per challenge) | −35 each, at most −300 |
| Code quality below 100 | −1.5 per missing point |
| Hints | −50 / −100 / −200 by level |
| Over par time | up to −200 |
| Optional objective | +50 each |

Stars: ★★★ at 850 or more, ★★ at 600 or more, ★ otherwise.

| Rewards | |
| --- | --- |
| First clear | full mission reward |
| Replay | 20% |
| No hints | +10% |
| Accuracy ≥ 90% | +10% |
| Clean code (quality 100) | +10% |
| Achievements | their own XP |

## Audio

`SynthAudioService` generates every sound with the Web Audio API, so the build ships with no audio files.

The soundtrack (`services/local/music.ts`) is an original melodic house piece at 100 BPM in F minor:
- **Chords:** Fm – Db – Ab – Eb, as supersaw chords that dip ("pump") on every kick.
- **Rhythm:** offbeat bass, hi-hats and claps.
- **Lead:** a plucky melody with a dotted-eighth echo. It is written for this game, not taken from any existing song.

It comes in three versions:

| Version | Where it plays | How it differs |
| --- | --- | --- |
| `menu` | Menus | Full mix |
| `explore` | Missions | Softer and filtered, no clap, lead every other phrase |
| `tension` | Reserved for timed lockdowns | Half-time, dark, no lead |

Notes are queued on the audio clock with a look-ahead scheduler, so the beat stays steady while the 3D scene renders.

To change the melody, edit `LEAD_A` / `LEAD_B`. They are MIDI note numbers, one per 16th note, and `null` is a rest. Browsers require a user gesture before audio can start. `App.tsx` unlocks audio on the first click or keypress, and any music or ambience requested earlier then starts. Swapping in recorded audio means writing another `AudioService` implementation.

## Input: mouse, keyboard and touch

`engine/PlayerController.tsx` reads every input source each frame and adds them together:

- Keyboard: the bound keys from `settings.keybindings`.
- Mouse: pointer lock, or click-and-drag where the browser refuses lock (`engine/pointerLock.ts`).
- Touch: the shared object in `engine/touchInput.ts`, `{ move: {x, y}, look: {dx, dy}, jump }`.

`ui/hud/TouchControls.tsx` is the only writer of `touchInput`:

- The floating joystick on the left half sets `move` (−1..1).
- Drags on the right half add to `look`. The controller consumes `look` and resets it every frame.
- The JUMP button holds `jump`, and USE calls the mission store's `interact()` directly.
- Opening an overlay (dialogue, document, puzzle, pause) hides the controls and resets the input, so the player never keeps walking behind a menu.

Touch detection is `engine/device.ts` (`(pointer: coarse)`). `PlayScreen` mounts `TouchControls` and, in portrait, `RotatePrompt`, which pauses the mission. A touch device with no saved settings gets phone defaults in `LocalSettingsService` (Low graphics, FOV 80, sensitivity 1.4).

Layout for short landscape screens uses the custom Tailwind breakpoint `short:` (max-height 500px). The HUD and touch controls sit inside `.safe-area` (`index.css`) to clear notches.

`HitBox` (`world/primitives.tsx`) is an invisible box that still catches the interaction ray. Use it to fill gaps in props made of several parts (such as the five workstation screens), so aiming at them works without pixel-perfect aim. That matters most on a phone.

## Debugging

In dev builds, `window.__hts` exposes `{ useGame, useMission, services, r3f }` for driving the game from the console. It is stripped from production builds.
