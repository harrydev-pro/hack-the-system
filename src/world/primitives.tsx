import type { ReactNode } from 'react'
import type { Texture } from 'three'

type V3 = [number, number, number]

/** A box mesh with a standard PBR material. Position is the box centre. */
export function B({
  p,
  s,
  c = '#2a2d36',
  r,
  rough = 0.8,
  metal = 0.1,
  e,
  ei = 1,
  map,
  emap,
  cast = true,
  receive = true,
  children,
}: {
  p: V3
  s: V3
  c?: string
  r?: V3
  rough?: number
  metal?: number
  e?: string
  ei?: number
  map?: Texture
  emap?: Texture
  cast?: boolean
  receive?: boolean
  children?: ReactNode
}) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow={receive}>
      <boxGeometry args={s} />
      <meshStandardMaterial
        // A texture map multiplies the base colour, so textured boxes use white to show the map as-is.
        color={map ? '#ffffff' : c}
        roughness={rough}
        metalness={metal}
        emissive={e ?? (emap ? '#ffffff' : '#000000')}
        emissiveIntensity={e || emap ? ei : 0}
        map={map}
        emissiveMap={emap}
      />
      {children}
    </mesh>
  )
}

/**
 * Invisible box that still catches the interaction ray (three.js raycasts ignore material
 * visibility). Use it to fill gaps in multi-part props so aiming "at" them always works.
 */
export function HitBox({ p, s }: { p: V3; s: V3 }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshBasicMaterial visible={false} />
    </mesh>
  )
}

/** A flat emissive panel (screens, neon signs). Faces +Z by default. */
export function Panel({ p, s, r, map, color = '#ffffff', intensity = 1.2 }: { p: V3; s: [number, number]; r?: V3; map?: Texture; color?: string; intensity?: number }) {
  return (
    <mesh position={p} rotation={r}>
      <planeGeometry args={s} />
      <meshStandardMaterial color="#000000" emissive={color} emissiveMap={map} emissiveIntensity={intensity} roughness={0.3} toneMapped={false} />
    </mesh>
  )
}
