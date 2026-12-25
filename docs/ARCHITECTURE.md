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
- `interactions` — for each environment object id, a list of scripts. The **first script whose `when` condition matches** runs (conditions check completed objectives and flags). If none match, the environment default in `environmentDefaults.ts` runs.
- `effects` — `complete`, `progress` (counted by unique key), `dialogue`, `document`, `puzzle`, `toast`, `workstation`, `setFlag`, `toggleFlag`, `sfx`.
- `spawns` — mission-only props the environment should show (e.g. clue notes).
- `puzzles` — puzzle definitions referenced by `puzzle` effects.

The mission completes when every non-optional objective is done; then the `debrief` dialogue plays and the results screen opens.

It fails when the mission timer runs out, when a puzzle runs out of attempts or time, or when the player abandons it. Failure never removes campaign progress.

### Adding a mission

1. Add a `MissionDefinition` to `catalog.ts` (or replace the stub with the same id) and set `playable: true`.
2. Use object ids the environment already exposes, or add new `<Interactable id="…">` props to the environment.
3. Add any documents to `documents.ts`.
4. Run `npm test`. The catalog test checks that every objective and puzzle a script references exists.

## Puzzles

`PuzzleHost` (UI) provides the shared shell: instructions, timer, attempt limit, three hint levels, success/failure screens, and a `PuzzleResult` back to the mission engine.

Each puzzle kind needs:

1. A config variant in `PuzzleConfig` (`game/puzzles/types.ts`).
2. Pure logic in `game/puzzles/<kind>.ts`, with tests proving solvability. For example, Mission 2's password test asserts exactly one solution: `5493`.
3. A UI component registered in `COMPONENTS` in `ui/puzzles/PuzzleHost.tsx`. It receives `{ def, api }` and calls `api.reportMistake()`, `api.reportCorrect()` and `api.solve()`.

## Scoring

`game/progression/scoring.ts` scores out of 1000:

| Factor | Effect on score |
| --- | --- |
| Mistake | −60 each |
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
