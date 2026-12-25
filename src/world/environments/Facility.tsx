import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import { DoubleSide, type Group, type MeshStandardMaterial, type PointLight } from 'three'
import { box, type Box2 } from '../../engine/colliders'
import { Interactable } from '../../engine/Interactable'
import { useMission } from '../../state/missionStore'
import { B, HitBox, Panel } from '../primitives'
import { paperTexture, screenTexture } from '../textures'

/*
 * Shared station pieces for the four facility environments (PhantomHQ, DigitalVault, Corporate, Core).
 * Station contract (see game/missions/environmentDefaults.ts → facility()):
 *   terminal-1..4, centerpiece, archive, comm, exit, evidence-1..6 (evidence only when listed in mission spawns).
 * Flags the scene reacts to: solved-terminal-N, exit-open, lockdown, aura-awake, read-evidence-N,
 * firewall-down (digital vault, with the 'firewall' spawn).
 *
 * Every piece is authored facing local +z; rotate it with rotY (0 → faces +z, π → faces −z,
 * π/2 → faces +x, −π/2 → faces −x). Interaction targets sit between ~0.7 m and ~1.7 m.
 */

export type V3 = [number, number, number]

export const GREEN = '#3dff9a'
export const MAGENTA = '#ff2bd6'
export const RED = '#ff3040'
export const AMBER = '#ffb020'
export const CYAN = '#22e4ff'

export interface Theme {
  /** Main accent (screens, trims). */
  accent: string
  /** Secondary accent. */
  accent2: string
  /** Screen background colour. */
  screenBg: string
  /** Console body colour. */
  body: string
  /** Darker trim / frame colour. */
  trim: string
}

const EMPTY: string[] = []

/** Flag/spawn state every facility component needs. */
export function useFacility() {
  const flags = useMission((s) => s.flags)
  const spawns = useMission((s) => s.mission?.spawns ?? EMPTY)
  const has = (f: string) => flags.includes(f)
  return {
    flags,
    spawns,
    has,
    lockdown: has('lockdown'),
    aura: has('aura-awake'),
    exitOpen: has('exit-open'),
  }
}

/** Yaw that makes a +z-facing piece at (x, z) face the point (tx, tz). */
export const faceTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z)

/** Collider for a w×d footprint rotated by rotY (axis-aligned approximation). */
export function footprint(x: number, z: number, w: number, d: number, rotY = 0): Box2 {
  const s = Math.abs(Math.sin(rotY))
  const c = Math.abs(Math.cos(rotY))
  if (s > 0.9) return box(x, z, d, w)
  if (c > 0.9) return box(x, z, w, d)
  const m = Math.max(w, d) * 0.8
  return box(x, z, m, m)
}

/** Ring of small boxes approximating a circular wall of radius r (for round rooms). */
export function circleWall(r: number, segments = 28, thickness = 0.6, skip?: (angle: number) => boolean): Box2[] {
  const out: Box2[] = []
  const seg = ((2 * Math.PI * r) / segments) * 1.1
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2
    if (skip?.(a)) continue
    out.push(box(Math.sin(a) * (r + thickness / 2), Math.cos(a) * (r + thickness / 2), seg, seg))
  }
  return out
}

/** Pulses a material's emissive intensity (or a light's intensity) every frame. */
export function usePulse<T extends { emissiveIntensity?: number; intensity?: number }>(
  fn: (t: number) => number,
  key: 'emissiveIntensity' | 'intensity' = 'emissiveIntensity',
) {
  const ref = useRef<T>(null)
  useFrame(({ clock }) => {
    if (ref.current) (ref.current as unknown as Record<string, number>)[key] = fn(clock.elapsedTime)
  })
  return ref
}

/** Red pulsing point light for lockdown. */
export function AlarmLight({ p, intensity = 30, distance = 14, phase = 0 }: { p: V3; intensity?: number; distance?: number; phase?: number }) {
  const ref = usePulse<PointLight>((t) => intensity * (0.35 + 0.65 * Math.max(0, Math.sin(t * 4 + phase))), 'intensity')
  return <pointLight ref={ref} position={p} color={RED} intensity={intensity} distance={distance} decay={1.6} />
}

/** Rotating red beacon (emissive only, no light). */
export function Beacon({ p, r }: { p: V3; r?: V3 }) {
  const g = useRef<Group>(null)
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 5
  })
  return (
    <group position={p} rotation={r}>
      <B p={[0, 0, 0]} s={[0.22, 0.08, 0.22]} c="#222" cast={false} />
      <group ref={g} position={[0, 0.1, 0]}>
        <B p={[0, 0, 0]} s={[0.16, 0.14, 0.16]} c="#300" e={RED} ei={1.2} cast={false} />
        <B p={[0.1, 0, 0]} s={[0.04, 0.1, 0.12]} c="#000" e={RED} ei={5} cast={false} />
      </group>
    </group>
  )
}

/** A transparent glass pane (offices, cases). Not an occluder — the interaction ray passes through. */
export function Glass({ p, s, tint = '#9fd8ff', opacity = 0.16 }: { p: V3; s: V3; tint?: string; opacity?: number }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={tint} transparent opacity={opacity} roughness={0.05} metalness={0.6} depthWrite={false} side={DoubleSide} />
    </mesh>
  )
}

/** Small screen-texture sign. */
export function Sign({ p, r, text, color, w = 1.2, h = 0.3, intensity = 1.4 }: { p: V3; r?: V3; text: string; color: string; w?: number; h?: number; intensity?: number }) {
  const map = useMemo(() => screenTexture([], color, '#000000', text), [color, text])
  return <Panel p={p} r={r} s={[w, h]} map={map} intensity={intensity} />
}

// ---------------------------------------------------------------------------------------------
// Terminals
// ---------------------------------------------------------------------------------------------

export type TerminalVariant = 'console' | 'monitor' | 'pylon' | 'module'

/** Footprint (w, d) of each terminal variant, for colliders. Monitors sit on furniture. */
export const TERMINAL_FOOTPRINT: Record<TerminalVariant, [number, number]> = {
  console: [0.9, 0.6],
  monitor: [0, 0],
  pylon: [0.7, 0.7],
  module: [0.85, 0.65],
}

/**
 * terminal-N. Screen turns green on `solved-terminal-N`, magenta on `aura-awake`.
 * `p` is the floor point (or the desk-top point for the 'monitor' variant).
 */
export function Terminal({
  n,
  p,
  rotY = 0,
  theme,
  variant = 'console',
  title,
  lines,
}: {
  n: number
  p: V3
  rotY?: number
  theme: Theme
  variant?: TerminalVariant
  title: string
  lines: string[]
}) {
  const { has, aura, lockdown } = useFacility()
  const solved = has(`solved-terminal-${n}`)
  const color = solved ? GREEN : aura ? MAGENTA : lockdown ? RED : theme.accent
  const linesKey = lines.join('\n')
  const tex = useMemo(() => {
    if (solved) return screenTexture(['ACCESS GRANTED', '', `node ${n} :: unlocked`, '> link stable_'], GREEN, '#021a0e', title)
    if (aura) return screenTexture(['A U R A', '', 'I SEE YOU, GHOST.', '> ...'], MAGENTA, '#16031a', title)
    if (lockdown) return screenTexture(['!! LOCKDOWN !!', '', ...lines.slice(0, 3)], RED, '#1a0206', title)
    return screenTexture(lines, theme.accent, theme.screenBg, title)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solved, aura, lockdown, linesKey, title, n, theme.accent, theme.screenBg])

  const glow = usePulse<MeshStandardMaterial>((t) => (solved ? 2.2 : 1.2 + Math.sin(t * 2 + n) * 0.5))

  let body: ReactNode
  if (variant === 'console') {
    body = (
      <>
        <B p={[0, 0.45, 0]} s={[0.9, 0.9, 0.55]} c={theme.body} metal={0.6} rough={0.4} />
        <B p={[0, 0.92, 0.1]} s={[0.84, 0.04, 0.32]} c={theme.trim} metal={0.7} rough={0.3} />
        <B p={[0, 0.945, 0.14]} s={[0.5, 0.015, 0.14]} c="#0c0d12" e={color} ei={0.4} cast={false} />
        <B p={[0, 1.22, -0.2]} s={[0.9, 0.62, 0.1]} c={theme.trim} metal={0.6} rough={0.4} />
        <group position={[0, 1.24, -0.145]} rotation={[-0.12, 0, 0]}>
          <Panel p={[0, 0, 0]} s={[0.8, 0.5]} map={tex} intensity={1.3} />
        </group>
        <mesh position={[0, 0.6, 0.281]}>
          <boxGeometry args={[0.7, 0.03, 0.01]} />
          <meshStandardMaterial ref={glow} color="#000" emissive={color} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <HitBox p={[0, 1.05, 0]} s={[1.0, 1.0, 0.75]} />
      </>
    )
  } else if (variant === 'monitor') {
    body = (
      <>
        <B p={[0, 0.1, -0.08]} s={[0.06, 0.2, 0.06]} c="#111" metal={0.8} />
        <B p={[0, 0.38, -0.08]} s={[0.72, 0.44, 0.04]} c={theme.trim} metal={0.6} rough={0.4} />
        <Panel p={[0, 0.38, -0.055]} s={[0.66, 0.38]} map={tex} intensity={1.3} />
        <mesh position={[0, 0.015, 0.16]}>
          <boxGeometry args={[0.45, 0.02, 0.15]} />
          <meshStandardMaterial ref={glow} color="#15161b" emissive={color} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <HitBox p={[0, 0.3, 0.04]} s={[0.85, 0.65, 0.45]} />
      </>
    )
  } else if (variant === 'pylon') {
    body = (
      <>
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.38, 0.45, 0.16, 6]} />
          <meshStandardMaterial color="#05060c" emissive={color} emissiveIntensity={0.25} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.6, -0.12]}>
          <boxGeometry args={[0.22, 1.0, 0.22]} />
          <meshStandardMaterial ref={glow} color="#000" emissive={color} emissiveIntensity={1.2} wireframe toneMapped={false} />
        </mesh>
        <B p={[0, 0.6, -0.12]} s={[0.16, 0.96, 0.16]} c="#03040a" cast={false} />
        <group position={[0, 1.25, 0.02]} rotation={[-0.12, 0, 0]}>
          <B p={[0, 0, -0.02]} s={[0.78, 0.5, 0.02]} c="#000" e={color} ei={0.6} cast={false} />
          <Panel p={[0, 0, 0]} s={[0.72, 0.44]} map={tex} intensity={1.5} />
        </group>
        <Spinner p={[0, 1.75, -0.05]} color={color} />
        <HitBox p={[0, 1.0, 0]} s={[0.95, 1.4, 0.75]} />
      </>
    )
  } else {
    body = (
      <>
        <B p={[0, 0.4, 0]} s={[0.8, 0.8, 0.6]} c={theme.body} metal={0.3} rough={0.35} />
        <B p={[0, 0.03, 0]} s={[0.9, 0.06, 0.7]} c={theme.trim} metal={0.6} />
        <group position={[0, 1.0, 0.02]} rotation={[-0.75, 0, 0]}>
          <B p={[0, 0, -0.035]} s={[0.84, 0.54, 0.06]} c={theme.trim} metal={0.5} rough={0.3} />
          <Panel p={[0, 0, 0]} s={[0.76, 0.46]} map={tex} intensity={1.4} />
        </group>
        <mesh position={[0, 1.4, -0.3]}>
          <boxGeometry args={[0.06, 1.0, 0.06]} />
          <meshStandardMaterial ref={glow} color="#000" emissive={color} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <B p={[0, 0.5, 0.305]} s={[0.6, 0.03, 0.01]} c="#000" e={color} ei={1.5} cast={false} />
        <HitBox p={[0, 0.95, 0.05]} s={[0.95, 1.0, 0.8]} />
      </>
    )
  }

  return (
    <Interactable id={`terminal-${n}`} position={p} rotation={[0, rotY, 0]}>
      {body}
    </Interactable>
  )
}

function Spinner({ p, color }: { p: V3; color: string }) {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 1.2
      ref.current.rotation.x += dt * 0.5
    }
  })
  return (
    <group ref={ref} position={p}>
      <mesh>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color="#000" emissive={color} emissiveIntensity={2} wireframe toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------------------------
// Evidence
// ---------------------------------------------------------------------------------------------

export type EvidenceKind = 'datapad' | 'chip' | 'paper'

/**
 * evidence-N: a small glowing item leaning on a stand so it faces the player (tilted ~35° back from
 * vertical). Renders only when the mission spawns it; stops pulsing once `read-evidence-N` is set.
 * `p` is the point on the supporting surface (put it within ~0.25 m of the furniture edge).
 */
export function Evidence({
  n,
  p,
  rotY = 0,
  kind = 'datapad',
  color = CYAN,
  lines,
}: {
  n: number
  p: V3
  rotY?: number
  kind?: EvidenceKind
  color?: string
  lines?: string[]
}) {
  const { spawns, has } = useFacility()
  const read = has(`read-evidence-${n}`)
  const shown = spawns.includes(`evidence-${n}`)
  const pulse = (t: number) => (read ? 0.25 : 1.3 + Math.sin(t * 3 + n) * 0.9)
  const mat = usePulse<MeshStandardMaterial>(pulse)
  const ring = usePulse<MeshStandardMaterial>((t) => (read ? 0 : 1.2 + Math.sin(t * 3 + n) * 1.0))
  const tex = useMemo(
    () =>
      kind === 'paper'
        ? paperTexture(lines ?? ['CONFIDENTIAL', '', '———— ——', '—— ————', '———'])
        : screenTexture(lines ?? ['DATA FRAGMENT', `#${n.toString().padStart(2, '0')}`, '▒▒▓▒░▒▓'], color, '#020509'),
    [kind, color, n, lines],
  )
  if (!shown) return null

  let item: ReactNode
  if (kind === 'datapad') {
    item = (
      <>
        <B p={[0, 0, -0.01]} s={[0.21, 0.28, 0.016]} c="#111318" metal={0.7} rough={0.3} />
        <mesh position={[0, 0, 0.0]}>
          <planeGeometry args={[0.18, 0.23]} />
          <meshStandardMaterial ref={mat} color="#000" emissive="#ffffff" emissiveMap={tex} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      </>
    )
  } else if (kind === 'chip') {
    item = (
      <>
        <B p={[0, 0, -0.01]} s={[0.16, 0.11, 0.014]} c="#0c2a18" metal={0.4} rough={0.5} />
        <mesh position={[0, 0, 0.0]}>
          <boxGeometry args={[0.07, 0.07, 0.01]} />
          <meshStandardMaterial ref={mat} color="#000" emissive={color} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
        <B p={[0, -0.05, 0]} s={[0.12, 0.012, 0.004]} c="#c9a640" metal={1} rough={0.3} />
      </>
    )
  } else {
    item = (
      <mesh>
        <planeGeometry args={[0.2, 0.26]} />
        <meshStandardMaterial ref={mat} map={tex} roughness={0.9} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={1.0} side={DoubleSide} />
      </mesh>
    )
  }

  return (
    <Interactable id={`evidence-${n}`} position={p} rotation={[0, rotY, 0]}>
      {/* stand */}
      <B p={[0, 0.04, -0.07]} s={[0.05, 0.08, 0.05]} c="#1a1c22" metal={0.6} cast={false} />
      <group position={[0, 0.11, 0]} rotation={[-0.6, 0, 0]}>
        {item}
      </group>
      {/* glow ring on the surface */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.17, 0.2, 28]} />
        <meshStandardMaterial ref={ring} color="#000" emissive={color} emissiveIntensity={1.2} toneMapped={false} transparent opacity={0.9} />
      </mesh>
      <HitBox p={[0, 0.13, 0]} s={[0.46, 0.36, 0.42]} />
    </Interactable>
  )
}

// ---------------------------------------------------------------------------------------------
// Doors
// ---------------------------------------------------------------------------------------------

/**
 * Sliding door in a frame (split = two leaves). `p` is the floor centre of the doorway, facing +z
 * (the side the player approaches from). Leaves slide sideways into the frame when `open`.
 */
export function SlidingDoor({
  id = 'exit',
  p,
  rotY = 0,
  w,
  h,
  open,
  body,
  frame,
  accent,
  split = true,
  thickness = 0.12,
  children,
}: {
  id?: string
  p: V3
  rotY?: number
  w: number
  h: number
  open: boolean
  body: string
  frame: string
  accent: string
  split?: boolean
  thickness?: number
  children?: ReactNode
}) {
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const slide = split ? w / 2 : w
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 3)
    if (left.current) left.current.position.x += ((open ? -slide * 0.95 : 0) - left.current.position.x) * k
    if (right.current) right.current.position.x += ((open ? slide * 0.95 : 0) - right.current.position.x) * k
  })
  const light = open ? GREEN : accent
  const leafW = split ? w / 2 : w
  return (
    <Interactable id={id} position={p} rotation={[0, rotY, 0]}>
      {/* frame */}
      <B p={[-w / 2 - 0.15, h / 2, 0]} s={[0.3, h, thickness + 0.14]} c={frame} metal={0.7} rough={0.35} />
      <B p={[w / 2 + 0.15, h / 2, 0]} s={[0.3, h, thickness + 0.14]} c={frame} metal={0.7} rough={0.35} />
      <B p={[0, h + 0.15, 0]} s={[w + 0.6, 0.3, thickness + 0.14]} c={frame} metal={0.7} rough={0.35} />
      <B p={[0, h + 0.15, thickness / 2 + 0.075]} s={[w * 0.6, 0.05, 0.01]} c="#000" e={light} ei={2.5} cast={false} />
      <B p={[w / 2 + 0.15, 1.3, thickness / 2 + 0.075]} s={[0.12, 0.16, 0.01]} c="#000" e={light} ei={3} cast={false} />
      <group ref={left}>
        <B p={[split ? -leafW / 2 : 0, h / 2, 0]} s={[leafW, h, thickness]} c={body} metal={0.75} rough={0.3} />
        <B p={[split ? -0.06 : w / 2 - 0.08, h / 2, thickness / 2 + 0.003]} s={[0.03, h * 0.8, 0.005]} c="#000" e={light} ei={1.5} cast={false} />
      </group>
      {split && (
        <group ref={right}>
          <B p={[leafW / 2, h / 2, 0]} s={[leafW, h, thickness]} c={body} metal={0.75} rough={0.3} />
          <B p={[0.06, h / 2, thickness / 2 + 0.003]} s={[0.03, h * 0.8, 0.005]} c="#000" e={light} ei={1.5} cast={false} />
        </group>
      )}
      {children}
      <HitBox p={[0, 1.2, 0.1]} s={[w, 1.8, 0.3]} />
    </Interactable>
  )
}

/** Small blinking LED for the comm station: fast blink while the mission has an open "comm" objective. */
export function CommLed({ p, color = GREEN, size = 0.03 }: { p: V3; color?: string; size?: number }) {
  const blink = useMission((s) => s.objectives.comm !== undefined && !s.objectives.comm.done)
  const ref = usePulse<MeshStandardMaterial>((t) => (blink ? (Math.sin(t * 8) > 0 ? 5 : 0.2) : 1.2))
  return (
    <mesh position={p}>
      <sphereGeometry args={[size, 12, 12]} />
      <meshStandardMaterial ref={ref} color="#000" emissive={color} emissiveIntensity={1} toneMapped={false} />
    </mesh>
  )
}
