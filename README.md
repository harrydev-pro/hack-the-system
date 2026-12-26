# HACK THE SYSTEM

An immersive 3D first-person coding adventure for the browser. Year 2089: you are **Ghost**, a new developer-operative of the Phantom Network, investigating NOVACORE and its AI, **AURA**. You progress by **writing real HTML, CSS, JavaScript, backend logic and SQL** at in-game workstations. Puzzles are optional side activities.

This build follows **PRD v2.0** (coding adventure).

**Phase 1** is frontend only — no backend, database or accounts. Progress is saved in the browser.

> All hacking in the game is fictional simulation. Nothing touches real networks, accounts or devices.

## Status

| Area | State |
| --- | --- |
| Project setup, layered architecture, service interfaces | ✅ Done |
| Boot screen (WebGL check), main menu with 3D skyline backdrop | ✅ Done |
| Local profiles (create, load, delete, reset), versioned + validated saves | ✅ Done |
| First-person controller (mouse look, WASD, jump, collision, interaction ray) | ✅ Done |
| Environments: The Hideout, Phantom HQ, Digital Vault, NOVACORE facility, The Core | ✅ Done |
| Mission engine (objectives, conditions, dialogue, documents, timer, fail/retry) | ✅ Done |
| **Phantom IDE** (Computer Mode): CodeMirror 6 editor, multi-file tabs, search/replace, lint, shortcuts, file explorer (create, rename, delete), autosave | ✅ Done |
| Sandboxed live preview (HTML/CSS/JS in an iframe with a strict CSP), console with file:line links | ✅ Done |
| Isolated JS / backend runner (Web Worker, network APIs removed, infinite-loop guard, time limits) | ✅ Done |
| Simulated backend (`phantom-server`, `phantom-db`, `phantom-crypto`), mock API for `fetch`, SQL via sql.js (WASM) | ✅ Done |
| Automated tests with hidden tests, expected/actual output, code-quality review | ✅ Done |
| Simulated terminal (ls, cat, mkdir, mv, npm test, node, sql, git log/show/diff) and commit history viewer | ✅ Done |
| Sit-at-workstation camera transition, in-IDE comms from the team | ✅ Done |
| 20 coding missions across 3 chapters (frontend, JavaScript, backend, database, debugging, full-stack) | ✅ Done |
| Puzzle engine and 12 puzzle types, kept as optional side activities | ✅ Done |
| Command Centre, Mission Select, Results (3 stars), Settings, Achievements, Credits | ✅ Done |
| XP, credits, 7 ranks, the 12 PRD v2 achievements | ✅ Done |
| Scoring: tests, time, failed test runs, hints, code quality; 3 stars | ✅ Done |
| Project portfolio (code and live preview of everything you shipped) | ✅ Done |
| Phone and tablet support (touch joystick, look, JUMP/USE, rotate prompt, phone graphics defaults) | ✅ Done (tested in mobile emulation, not yet on a real phone) |
| Original melodic electronic soundtrack, ambience and sound effects — all synthesised live, no audio files | ✅ Done |
| Story decisions (Missions 13, 18, 20) and three endings: Liberation, Shadow, Rebirth | ✅ Done |
| Workstation upgrades: keyboard, monitor/IDE, terminal, lighting, desk, headphones, decorations (cosmetic only) | ✅ Done |

## Campaign

| Chapter | Missions | Environments |
| --- | --- | --- |
| 1 · The Awakening | 1 First Contact · 2 The First Password · 3 The Lost Message · 4 The Digital Path · 5 The Hidden Archive | Hideout, Digital Vault, Phantom HQ |
| 2 · Ghost in the Network | 6 Ghost Signal · 7 The Firewall · 8 The Memory Fragments · 9 The False Identity · 10 The Network Maze · 11 The Data Collision · 12 The Ghost Protocol | Phantom HQ, Digital Vault, NOVACORE facility |
| 3 · System Overlord | 13 The Broken Trust · 14 The Silent Server · 15 The Encryption Chamber · 16 The AI Trap · 17 The Core Access · 18 The Phantom Betrayal · 19 The Last Firewall · 20 System Overlord | Phantom HQ, NOVACORE facility, Digital Vault, The Core |

Mission 5 takes place at Phantom HQ rather than the Hideout, so the archive can be laid out as physical evidence.

**Story decisions** are saved to the profile and change later dialogue:
- Mission 13: trust Nyx or Marcus.
- Mission 18: expose, confront or silence Director Elias.
- Mission 20: the ending, which is Liberation, Shadow or Rebirth.

## Coding gameplay

Walk up to a workstation and press **E**. The camera sits you down at the monitor and the **Phantom IDE** opens:

- **Explorer** (left): the project files. Create, rename and delete files and folders. Files marked 🔒 are read-only.
- **Editor** (centre): CodeMirror with syntax highlighting, autocomplete, bracket matching and live error marks. **Ctrl+F** find, **Ctrl+H** replace, **Shift+Alt+F** re-indent.
- **Mission / Preview / History** (right): the brief and requirements, hints, the live sandboxed preview (or SQL result tables), and the project's commit history.
- **Console / Tests / Terminal** (bottom).

| Action | Keys |
| --- | --- |
| Run | Ctrl+Enter |
| Run tests | Ctrl+Shift+Enter |
| Save (also autosaves) | Ctrl+S |
| Stand up | Esc or the STAND UP button |

Pass every test, then **Submit**. Some tests are hidden and check edge cases. Score depends on tests, time, failed test runs (the first two are free), hints and a code-quality review. Your project is saved to the portfolio.

All code runs in the browser sandbox. Previews run in an iframe without same-origin access and with a CSP that blocks network requests. JavaScript runs in a Web Worker with `fetch`, sockets and storage removed. Infinite loops stop after 2 seconds with the line number. The "backend" is a simulation. See [docs/CODING_CHALLENGES.md](docs/CODING_CHALLENGES.md).

### Puzzle types (optional side activities)

| Category | Puzzle types |
| --- | --- |
| Password | Logic lock (rule-based code), logic gates |
| Cryptography | Cipher workbench: Caesar, Atbash, reverse, binary, modular (affine), keyword substitution, stackable |
| Network | Pipe rotation, route planning (firewalls cost double, one-way nodes) |
| Pattern | Sequence completion (numbers and symbols) |
| Memory | Symbol pairs, sequence recall |
| Investigation | Evidence deduction, timeline ordering |
| Data | Data audit: flag altered values, rebuild missing ones |
| AI simulation | Adaptive sequence prediction (rules get harder as you succeed) |

## Run it

Requires Node 18+.

```powershell
npm install
```

```powershell
npm run dev
```

Open the URL Vite prints (default http://localhost:5173).

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build to `dist/` (static files — host anywhere) |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests: the code sandbox pipeline; every coding challenge (the starter code must fail, the reference solution must pass every test, including hidden ones); puzzle logic; and a simulated playthrough of all 20 missions for every story choice |
| `npm run typecheck` | TypeScript only |

## Controls

| Action | Default |
| --- | --- |
| Move | W A S D |
| Look | Mouse (click the view to capture it; if the browser refuses capture, click-and-drag) |
| Jump | Space |
| Interact | E |
| Pause | Esc |
| Advance dialogue | Click / Enter / Space |
| Scroll a letter / document | Mouse wheel, ↑ ↓ (or W S), Page Up / Page Down, Space |
| Close a letter / document | E / Enter / Esc, or the Close button |

**Letters and documents** you pick up in the world always fit on screen. The author, title and Close button stay in place and only the text scrolls, with a visible scrollbar and a "Scroll for more ▾" cue while there is more below. Each letter opens at the top.

Movement, jump and interact keys can be rebound in **Settings**.

### Phones and tablets

Touch controls switch on automatically on touch-screen devices (detected with the `(pointer: coarse)` media query).

| Action | Touch |
| --- | --- |
| Move | Drag anywhere on the left half of the screen (floating joystick) |
| Look | Drag on the right half of the screen |
| Jump | JUMP button (bottom right) |
| Interact | USE button (lights up when something is in reach) |
| Pause | ❚❚ button (top centre) |
| Advance dialogue | Tap |
| Read a long letter / document | Swipe up and down on the text |

- Missions play in **landscape**; in portrait the game pauses and asks you to rotate.
- On first launch a touch device starts on **Low** graphics, FOV 80 and look sensitivity 1.4 (change them in Settings).
- Puzzles are laid out for a 360px-tall landscape phone. Grid puzzles (memory pairs, pipes, routes) size themselves from the screen height, and route and logic gates put their controls beside the board. Cipher, timeline and data-audit puzzles scroll slightly on the smallest phones.
- **Nothing is cut off at the top on short screens.** Screens and pop-ups that are taller than the phone (mission results, pause menu, story decisions, puzzles, main menu, boot screen, dialogue) scroll from their top instead of being centred past the edge of the screen. The outer layer is the scroll container and the card centres itself with auto margins (`m-auto`), so it still sits in the middle when it fits. Letters keep their title and Close button on screen and scroll only the text.
- Menus compact for short landscape screens (Tailwind `short:` breakpoint, max-height 500px), and the HUD moves the equipment bar up out of the way of the buttons.
- To test on your phone, run `npm run dev -- --host` and open the Network URL on a phone on the same Wi-Fi.

## Saves

- Each profile is one IndexedDB record (falls back to LocalStorage). Settings live in LocalStorage.
- Coding projects (drafts) and the portfolio are stored per profile in a separate IndexedDB store (`hack-the-system-projects`). Deleting or resetting a profile clears them.
- Saves are versioned (`SAVE_VERSION` in `src/game/progression/saveSchema.ts`) and validated on load; corrupt fields are repaired or the save is rejected. Version 2 (PRD v2) migrates v1 saves: mission progress, XP and credits are kept, and achievements are re-earned under the new list.
- **Local only:** clearing browser data, private windows or switching devices loses progress. The game says so on profile creation.

## Project structure

```
src/
  core/types.ts            Shared domain types (no React / Three / storage imports)
  services/                Service interfaces + Phase 1 local implementations
    interfaces.ts          SaveService, SettingsService, AudioService, ProjectService, CodeRunnerService
    local/                 IndexedDB saves + projects, LocalStorage settings, Web Audio synth, browser code runner
    index.ts               Registry — the one place to swap in Phase 2 implementations
  game/                    Pure game logic (unit-testable, no UI)
    code/                  Coding challenges, sandboxes (web iframe, JS worker, sql.js worker), terminal, quality review
    missions/              Mission data (catalog.ts, chapter1-3.ts), documents, environment defaults
    puzzles/               Puzzle types + logic (passwordLogic, symbolMatch)
    progression/           Save schema/migrations, ranks, achievements, scoring
  state/                   Zustand stores: game (profile/screens), mission engine, IDE, toasts
  engine/                  First-person controller, colliders, interactables
  world/                   3D scenes: environments, menu backdrop, procedural textures
  ui/                      Screens, HUD, Phantom IDE, workstation OS, puzzle UIs
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how missions, puzzles and services fit together, and how to add a mission.

## Phase 2 readiness

Game code only talks to the interfaces in `src/services/interfaces.ts`. Phase 2 adds e.g. an `ApiSaveService` implementing `SaveService` and swaps it in `src/services/index.ts`. Missions, coding challenges and puzzles are plain data, so they can later be served from a backend without code changes.

Coding challenges are validated in the browser by `CodeRunnerService`. Phase 2 can swap in a server-side validator behind the same interface.

Not in Phase 1 (by design): backend, database, online accounts, cloud saves, admin dashboard, leaderboards, multiplayer, server-side reward validation.
