/**
 * Shared touch input state. The on-screen controls (ui/hud/TouchControls.tsx) write here;
 * the PlayerController reads it every frame alongside keyboard and mouse input.
 * Kept outside React state so updates never cause re-renders.
 */
export const touchInput = {
  /** Joystick vector, each axis −1..1. y = −1 is forward (screen up). */
  move: { x: 0, y: 0 },
  /** Look drag in pixels accumulated since the last frame. */
  look: { dx: 0, dy: 0 },
  /** True while the jump button is held. */
  jump: false,
}

export function resetTouchInput() {
  touchInput.move.x = 0
  touchInput.move.y = 0
  touchInput.look.dx = 0
  touchInput.look.dy = 0
  touchInput.jump = false
}
