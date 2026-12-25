import { useEffect, useRef, type ReactNode } from 'react'
import type { Group, Object3D } from 'three'

/** Every interactable root object. The player controller raycasts against these. */
export const interactables = new Set<Object3D>()
/** Solid geometry (walls) that blocks the interaction ray without being interactive. */
export const occluders = new Set<Object3D>()

export function Occluder({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null)
  useEffect(() => {
    const g = ref.current
    if (!g) return
    occluders.add(g)
    return () => {
      occluders.delete(g)
    }
  }, [])
  return <group ref={ref}>{children}</group>
}

/** Walks up from a hit mesh to the nearest interactable id. */
export function interactIdOf(obj: Object3D | null): string | null {
  let o: Object3D | null = obj
  while (o) {
    if (typeof o.userData.interactId === 'string') return o.userData.interactId
    o = o.parent
  }
  return null
}

export function Interactable({
  id,
  children,
  position,
  rotation,
}: {
  id: string
  children: ReactNode
  position?: [number, number, number]
  rotation?: [number, number, number]
}) {
  const ref = useRef<Group>(null)
  useEffect(() => {
    const g = ref.current
    if (!g) return
    g.userData.interactId = id
    interactables.add(g)
    return () => {
      interactables.delete(g)
    }
  }, [id])
  return (
    <group ref={ref} position={position} rotation={rotation}>
      {children}
    </group>
  )
}
