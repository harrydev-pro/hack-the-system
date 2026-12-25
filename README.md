# HACK THE SYSTEM

A 3D first-person cyberpunk puzzle adventure for the browser. Year 2089: you are **Ghost**, a new operative of the Phantom Network, investigating NOVACORE and its AI, **AURA**.

**Phase 1** is frontend only — no backend, database or accounts. Progress is saved in the browser.

> All hacking in the game is fictional simulation. Nothing touches real networks, accounts or devices.

## Status

| Area | State |
| --- | --- |
| Project setup, layered architecture, service interfaces | ✅ Done |
| Boot screen (WebGL check), main menu with 3D skyline backdrop | ✅ Done |
| Local profiles (create, load, delete, reset), versioned + validated saves | ✅ Done |
| First-person controller (mouse look, WASD, jump, collision, interaction ray) | ✅ Done |
| The Hideout environment (rainy city view, workstation, locker, breakers, door) | ✅ Done |
| Mission engine (objectives, conditions, dialogue, documents, timer, fail/retry) | ✅ Done |
| Puzzle engine shell (instructions, timer, attempts, 3-level hints, scoring) | ✅ Done |
| Puzzles: memory (symbol match), password logic | ✅ Done |
| Missions 1–2 fully playable | ✅ Done |
| Command Centre, Mission Select, Results (3 stars), Settings, Achievements, Credits | ✅ Done |
| XP, credits, 7 ranks, 8 achievements | ✅ Done |
| Phone and tablet support (touch joystick, look, JUMP/USE, rotate prompt, phone graphics defaults) | ✅ Done (tested in mobile emulation, not yet on a real phone) |
| Original melodic electronic soundtrack, ambience and sound effects — all synthesised live, no audio files | ✅ Done |
| Missions 3–20 | 📋 Catalogued (title, rewards, objectives) — gameplay in later stages |
| Puzzle categories: cryptography, network, pattern, investigation, data, AI-simulation | 📋 Next |
| Phantom HQ, Digital Vault, Corporate Facilities, The Core | 📋 Next |
| Story decisions + three endings, cosmetics shop | 📋 Next (save format already stores decisions and cosmetics) |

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
| `npm test` | Unit tests (puzzle solvability, catalog integrity) |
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

- Missions play in **landscape**; in portrait the game pauses and asks you to rotate.
- On first launch a touch device starts on **Low** graphics, FOV 80 and look sensitivity 1.4 (change them in Settings).
- Menus compact for short landscape screens (Tailwind `short:` breakpoint, max-height 500px), and the HUD moves the equipment bar up out of the way of the buttons.
- To test on your phone, run `npm run dev -- --host` and open the Network URL on a phone on the same Wi-Fi.

## Saves

- Each profile is one IndexedDB record (falls back to LocalStorage). Settings live in LocalStorage.
- Saves are versioned (`SAVE_VERSION` in `src/game/progression/saveSchema.ts`) and validated on load; corrupt fields are repaired or the save is rejected.
- **Local only:** clearing browser data, private windows or switching devices loses progress. The game says so on profile creation.

## Project structure

```
src/
  core/types.ts            Shared domain types (no React / Three / storage imports)
  services/                Service interfaces + Phase 1 local implementations
    interfaces.ts          SaveService, SettingsService, AudioService
    local/                 IndexedDB saves, LocalStorage settings, Web Audio synth
    index.ts               Registry — the one place to swap in Phase 2 implementations
  game/                    Pure game logic (unit-testable, no UI)
    missions/              Mission data (catalog.ts), documents, environment defaults
    puzzles/               Puzzle types + logic (passwordLogic, symbolMatch)
    progression/           Save schema/migrations, ranks, achievements, scoring
  state/                   Zustand stores: game (profile/screens), mission engine, toasts
  engine/                  First-person controller, colliders, interactables
  world/                   3D scenes: environments, menu backdrop, procedural textures
  ui/                      Screens, HUD, workstation OS, puzzle UIs
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how missions, puzzles and services fit together, and how to add a mission.

## Phase 2 readiness

Game code only talks to the interfaces in `src/services/interfaces.ts`. Phase 2 adds e.g. an `ApiSaveService` implementing `SaveService` and swaps it in `src/services/index.ts`. Missions and puzzles are plain data, so they can later be served from a backend without code changes.

Not in Phase 1 (by design): backend, database, online accounts, cloud saves, admin dashboard, leaderboards, multiplayer, server-side reward validation.
