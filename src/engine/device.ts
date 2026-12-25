import { useEffect, useState } from 'react'

/**
 * Touch-first device = the primary pointer is coarse (a finger). Touchscreen laptops
 * with a mouse report a fine primary pointer, so they keep keyboard/mouse controls.
 */
export function isTouchDevice(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(pointer: coarse)').matches
}

export function useIsTouch(): boolean {
  const [touch, setTouch] = useState(isTouchDevice)
  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(pointer: coarse)')
    const on = () => setTouch(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return touch
}

export function useIsPortrait(): boolean {
  const get = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth
  const [portrait, setPortrait] = useState(get)
  useEffect(() => {
    const on = () => setPortrait(get())
    window.addEventListener('resize', on)
    window.addEventListener('orientationchange', on)
    return () => {
      window.removeEventListener('resize', on)
      window.removeEventListener('orientationchange', on)
    }
  }, [])
  return portrait
}
