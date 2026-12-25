/**
 * Pointer lock ("mouse capture") helpers.
 *
 * Some contexts refuse the lock — embedded browser panes, some iframes, a few browsers.
 * When that happens we remember it, and the player controller falls back to
 * click-and-drag mouse look; the HUD shows drag instructions instead of "click to take control".
 */

let unsupported = false
const listeners = new Set<(v: boolean) => void>()

export const isLockUnsupported = () => unsupported

export function onLockSupportChange(fn: (unsupported: boolean) => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function markUnsupported() {
  if (unsupported) return
  unsupported = true
  listeners.forEach((fn) => fn(true))
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerlockerror', markUnsupported)
}

export function requestLock(el: Element | null | undefined): void {
  if (unsupported) return
  if (!el?.requestPointerLock) {
    markUnsupported()
    return
  }
  try {
    const p = el.requestPointerLock() as unknown as Promise<void> | undefined
    p?.catch?.(markUnsupported)
  } catch {
    markUnsupported()
  }
}
