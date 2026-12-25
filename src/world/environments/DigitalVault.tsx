import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, type Group, type Mesh, type Points } from 'three'
import type { GraphicsQuality } from '../../core/types'
import { box, setColliders } from '../../engine/colliders'
import { Interactable } from '../../engine/Interactable'
import type { Spawn } from '../../engine/PlayerController'
import { B, HitBox, Panel } from '../primitives'
import { gridTexture, screenTexture } from '../textures'
import { CommLed, CYAN, Evidence, faceTo, footprint, GREEN, MAGENTA, Sign, Terminal, TERMINAL_FOOTPRINT, useFacility, usePulse, type Theme } from './Facility'

/*
 * Cyberspace inside NOVACORE's network. Walkable square x −8..8, z −8..8 (bounded by faint grid walls),
 * open void above. Spawn (0, 6.5) facing −z.
 *   centre:     data monolith (centerpiece) floating over a dais at (0, 1.0)
 *   front half: terminal-1 node pylon (−6.6, 3.0) → +x, terminal-2 (6.6, 3.0) → −x,
 *               comm relay beacon (−6.6, 6.6), archive memory stack (6.6, 6.6)
 *   firewall:   z −2 across the whole width while spawns include 'firewall' and flag 'firewall-down' is unset
 *   back half:  terminal-3 (−4, −6.2) and terminal-4 (4, −6.2) facing +z, exit portal ring (0, −6.9)
 * Evidence on floating plinths (all in the front half): 1 (−2.8, 4.4), 2 (2.8, 4.4), 3 (−6.2, 0.2), 4 (6.2, 0.2),
 * 5 (−3.4, −0.9), 6 (3.4, −0.9).
 */
export const DIGITAL_VAULT_SPAWN: Spawn = { position: [0, 6.5], yaw: 0 }

const THEME: Theme = { accent: CYAN, accent2: MAGENTA, screenBg: '#010812', body: '#05060c', trim: '#0a0c16' }
const PLINTHS: [number, number][] = [
  [-2.8, 4.4],
  [2.8, 4.4],
  [-6.2, 0.2],
  [6.2, 0.2],
  [-3.4, -0.9],
  [3.4, -0.9],
]
const TERMINALS: { n: number; x: number; z: number; rot: number; title: string }[] = [
  { n: 1, x: -6.6, z: 3.0, rot: Math.PI / 2, title: 'NODE A' },
  { n: 2, x: 6.6, z: 3.0, rot: -Math.PI / 2, title: 'NODE B' },
  { n: 3, x: -4, z: -6.2, rot: 0, title: 'NODE C' },
  { n: 4, x: 4, z: -6.2, rot: 0, title: 'NODE D' },
]

export function DigitalVault({ quality }: { quality: GraphicsQuality }) {
  const { exitOpen, aura, spawns, has } = useFacility()
  const firewall = spawns.includes('firewall') && !has('firewall-down')

  useEffect(() => {
    const [tw, td] = TERMINAL_FOOTPRINT.pylon
    setColliders([
      box(0, -8.1, 16.4, 0.2),
      box(0, 8.1, 16.4, 0.2),
      box(-8.1, 0, 0.2, 16.4),
      box(8.1, 0, 0.2, 16.4),
      box(0, 1.0, 2.0, 2.0), // monolith dais
      ...TERMINALS.map((t) => footprint(t.x, t.z, tw, td, t.rot)),
      box(-6.6, 6.6, 0.8, 0.8), // comm
      box(6.6, 6.6, 0.9, 0.9), // archive
      ...PLINTHS.map(([x, z]) => box(x, z, 0.5, 0.5)),
      box(-1.45, -6.9, 0.4, 0.4), // portal ring feet
      box(1.45, -6.9, 0.4, 0.4),
      ...(exitOpen ? [] : [box(0, -6.9, 2.5, 0.3)]),
      ...(firewall ? [box(0, -2, 16, 0.3)] : []),
    ])
  }, [exitOpen, firewall])

  const accent = aura ? MAGENTA : CYAN
  const accent2 = aura ? '#ff6ae8' : MAGENTA

  return (
    <group>
      <ambientLight intensity={0.7} color="#5060b0" />
      <hemisphereLight args={['#4050c0', '#140018', 0.9]} />
      <pointLight position={[0, 3.2, 1.6]} intensity={30} color={accent} distance={12} decay={1.6} />
      <pointLight position={[0, 3.5, 6]} intensity={16} color="#9fb0ff" distance={10} decay={1.6} />
      <pointLight position={[-5, 2.6, -5]} intensity={16} color={accent2} distance={9} decay={1.6} />
      {quality !== 'low' && <pointLight position={[5, 2.6, -5]} intensity={16} color={accent} distance={9} decay={1.6} />}
      {firewall && <pointLight position={[0, 2, -1.5]} intensity={14} color="#ff5a2a" distance={8} decay={1.6} />}

      <GridWorld accent={accent} accent2={accent2} />
      <Floaters quality={quality} accent={accent} accent2={accent2} />
      <DataParticles quality={quality} color={accent} />

      <Monolith accent={accent} accent2={accent2} aura={aura} />
      {TERMINALS.map((t) => (
        <Terminal
          key={t.n}
          n={t.n}
          p={[t.x, 0, t.z]}
          rotY={t.rot}
          theme={THEME}
          variant="pylon"
          title={t.title}
          lines={[`> ${t.title.toLowerCase().replace(' ', '_')}`, '> handshake: PENDING', '> ice: ACTIVE', '> ▒▒▒▒▒▓▓▒']}
        />
      ))}
      <RelayBeacon accent={accent} />
      <MemoryStack accent={accent} accent2={accent2} />
      {PLINTHS.map(([x, z], i) => (
        <Plinth key={i} x={x} z={z} color={i % 2 ? accent2 : accent} />
      ))}
      {PLINTHS.map(([x, z], i) => (
        <Evidence key={i} n={i + 1} p={[x, 0.95, z]} rotY={faceTo(x, z, 0, 4)} kind={i === 2 || i === 5 ? 'chip' : 'datapad'} color={i % 2 ? MAGENTA : CYAN} lines={['FRAGMENT', `0x${(0xa3 + i * 17).toString(16).toUpperCase()}`, '▒▓▒░▒▓']} />
      ))}
      <Firewall active={firewall} />
      <Portal open={exitOpen} accent={accent} />
    </group>
  )
}

function GridWorld({ accent, accent2 }: { accent: string; accent2: string }) {
  const floor = useMemo(() => gridTexture('#22e4ff', '#000000', 4, 15, 3), [])
  const wall = useMemo(() => {
    const t = gridTexture('#ffffff', '#000000', 8, 1, 2).clone()
    t.repeat.set(4, 1.25)
    t.needsUpdate = true
    return t
  }, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#03040a" emissive="#ffffff" emissiveMap={floor} emissiveIntensity={0.9} metalness={0.6} roughness={0.35} />
      </mesh>
      {/* bright boundary line + translucent grid walls */}
      {(
        [
          [0, -8, 0],
          [0, 8, Math.PI],
          [-8, 0, Math.PI / 2],
          [8, 0, -Math.PI / 2],
        ] as [number, number, number][]
      ).map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <mesh position={[0, 2.5, 0]}>
            <planeGeometry args={[16, 5]} />
            <meshStandardMaterial color="#000" emissive={i % 2 ? accent2 : accent} emissiveMap={wall} emissiveIntensity={0.7} transparent opacity={0.28} side={DoubleSide} depthWrite={false} blending={AdditiveBlending} />
          </mesh>
          <B p={[0, 0.02, 0.02]} s={[16, 0.04, 0.04]} c="#000" e={accent} ei={3} cast={false} />
          <B p={[0, 5, 0.02]} s={[16, 0.03, 0.03]} c="#000" e={accent2} ei={2} cast={false} />
        </group>
      ))}
    </group>
  )
}

/** Big rotating data monoliths and cubes floating in the void outside the walkable square. */
function Floaters({ quality, accent, accent2 }: { quality: GraphicsQuality; accent: string; accent2: string }) {
  const g = useRef<Group>(null)
  const wire = useMemo(() => new MeshStandardMaterial({ color: '#000', emissive: accent, emissiveIntensity: 1.4, wireframe: true, toneMapped: false }), [accent])
  const wire2 = useMemo(() => new MeshStandardMaterial({ color: '#000', emissive: accent2, emissiveIntensity: 1.4, wireframe: true, toneMapped: false }), [accent2])
  const dark = useMemo(() => new MeshStandardMaterial({ color: '#05060e', metalness: 0.8, roughness: 0.3 }), [])
  const items = useMemo(() => {
    let s = 11
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const n = quality === 'low' ? 12 : 24
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.3
      const r = 13 + rnd() * 14
      return { key: i, x: Math.sin(a) * r, z: Math.cos(a) * r, y: 2 + rnd() * 10, h: 2 + rnd() * 7, w: 0.6 + rnd() * 1.6, spin: (rnd() - 0.5) * 0.4, mono: i % 3 !== 0 }
    })
  }, [quality])
  useFrame((_, dt) => {
    g.current?.children.forEach((c, i) => {
      c.rotation.y += dt * items[i].spin
      if (!items[i].mono) c.rotation.x += dt * items[i].spin
    })
  })
  return (
    <group ref={g}>
      {items.map((it) => (
        <group key={it.key} position={[it.x, it.y, it.z]}>
          <mesh material={dark}>
            <boxGeometry args={it.mono ? [it.w, it.h, it.w * 0.3] : [it.w, it.w, it.w]} />
          </mesh>
          <mesh material={it.key % 2 ? wire2 : wire}>
            <boxGeometry args={it.mono ? [it.w * 1.02, it.h * 1.01, it.w * 0.32] : [it.w * 1.02, it.w * 1.02, it.w * 1.02]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function DataParticles({ quality, color }: { quality: GraphicsQuality; color: string }) {
  const ref = useRef<Points>(null)
  const count = quality === 'low' ? 300 : quality === 'medium' ? 800 : 1500
  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 40
      pos[i * 3 + 1] = Math.random() * 12
      pos[i * 3 + 2] = (Math.random() - 0.5) * 40
    }
    g.setAttribute('position', new BufferAttribute(pos, 3))
    return g
  }, [count])
  useFrame((_, dt) => {
    const p = ref.current?.geometry.getAttribute('position') as BufferAttribute | undefined
    if (!p) return
    const a = p.array as Float32Array
    for (let i = 1; i < a.length; i += 3) {
      a[i] += dt * (0.3 + (i % 7) * 0.08)
      if (a[i] > 12) a[i] = 0
    }
    p.needsUpdate = true
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color={color} size={0.06} transparent opacity={0.8} blending={AdditiveBlending} depthWrite={false} />
    </points>
  )
}

function Monolith({ accent, accent2, aura }: { accent: string; accent2: string; aura: boolean }) {
  const slab = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const glyphs = useMemo(() => screenTexture(['01101 NOVA', '11010 CORE', 'ΣΔ∴ AURA', '0x7F3A...', '▓▒░▒▓▒░'], accent, '#000000'), [accent])
  useFrame(({ clock }, dt) => {
    if (slab.current) {
      slab.current.rotation.y += dt * (aura ? 0.6 : 0.2)
      slab.current.position.y = 2.55 + Math.sin(clock.elapsedTime * 0.8) * 0.08
    }
    if (ring.current) ring.current.rotation.z += dt * 0.5
  })
  return (
    <Interactable id="centerpiece" position={[0, 0, 1.0]}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[1.1, 1.2, 0.3, 8]} />
        <meshStandardMaterial color="#04050b" emissive={accent} emissiveIntensity={0.15} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.0, 8]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
      <group ref={slab} position={[0, 2.55, 0]}>
        <B p={[0, 0, 0]} s={[1.0, 3.2, 0.4]} c="#05060d" metal={0.9} rough={0.2} />
        <Panel p={[0, 0, 0.205]} s={[0.9, 3.0]} map={glyphs} intensity={1.1} />
        <Panel p={[0, 0, -0.205]} r={[0, Math.PI, 0]} s={[0.9, 3.0]} map={glyphs} intensity={1.1} />
        <mesh>
          <boxGeometry args={[1.04, 3.24, 0.44]} />
          <meshStandardMaterial color="#000" emissive={accent2} emissiveIntensity={1.5} wireframe toneMapped={false} />
        </mesh>
      </group>
      <group ref={ring} position={[0, 2.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.35, 0.025, 6, 48]} />
          <meshStandardMaterial color="#000" emissive={accent2} emissiveIntensity={2.5} toneMapped={false} />
        </mesh>
      </group>
      <HitBox p={[0, 1.3, 0]} s={[1.6, 2.0, 1.6]} />
    </Interactable>
  )
}

function Plinth({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0.47, 0]} s={[0.42, 0.94, 0.42]} c="#05060c" metal={0.8} rough={0.3} />
      <B p={[0, 0.94, 0]} s={[0.5, 0.02, 0.5]} c="#000" e={color} ei={2} cast={false} />
      <B p={[0, 0.02, 0]} s={[0.5, 0.04, 0.5]} c="#000" e={color} ei={1.5} cast={false} />
    </group>
  )
}

function RelayBeacon({ accent }: { accent: string }) {
  const orb = usePulse<MeshStandardMaterial>((t) => 2 + Math.sin(t * 3) * 1.2)
  const tex = useMemo(() => screenTexture(['RELAY → PHANTOM', 'uplink ▂▃▅▇', 'ghost@vault'], GREEN, '#021a0e'), [])
  return (
    <Interactable id="comm" position={[-6.6, 0, 6.6]} rotation={[0, faceTo(-6.6, 6.6, 0, 3), 0]}>
      <B p={[0, 0.45, 0]} s={[0.6, 0.9, 0.6]} c="#05060c" metal={0.8} rough={0.3} />
      <B p={[0, 1.6, -0.15]} s={[0.08, 2.4, 0.08]} c="#000" e={GREEN} ei={1.2} cast={false} />
      <mesh position={[0, 2.9, -0.15]}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshStandardMaterial ref={orb} color="#000" emissive={GREEN} emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <group position={[0, 1.2, 0.12]} rotation={[-0.15, 0, 0]}>
        <B p={[0, 0, -0.02]} s={[0.62, 0.4, 0.02]} c="#000" e={accent} ei={0.5} cast={false} />
        <Panel p={[0, 0, 0]} s={[0.56, 0.34]} map={tex} intensity={1.4} />
      </group>
      <CommLed p={[0.24, 0.95, 0.31]} />
      <HitBox p={[0, 1.05, 0.05]} s={[0.8, 1.1, 0.8]} />
    </Interactable>
  )
}

function MemoryStack({ accent, accent2 }: { accent: string; accent2: string }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      c.rotation.y = Math.sin(clock.elapsedTime * 0.4 + i) * 0.35
    })
  })
  const tex = useMemo(() => screenTexture(['MEMORY STACK', 'blocks: 4096', '> query_'], accent, '#010812'), [accent])
  return (
    <Interactable id="archive" position={[6.6, 0, 6.6]} rotation={[0, faceTo(6.6, 6.6, 0, 3), 0]}>
      <group ref={g}>
        {Array.from({ length: 7 }, (_, i) => (
          <group key={i} position={[0, 0.25 + i * 0.3, -0.05]}>
            <B p={[0, 0, 0]} s={[0.8, 0.12, 0.8]} c="#060812" metal={0.8} rough={0.2} />
            <B p={[0, 0, 0]} s={[0.82, 0.03, 0.82]} c="#000" e={i % 2 ? accent2 : accent} ei={2} cast={false} />
          </group>
        ))}
      </group>
      <group position={[0, 1.2, 0.48]} rotation={[-0.1, 0, 0]}>
        <Panel p={[0, 0, 0]} s={[0.6, 0.36]} map={tex} intensity={1.4} />
      </group>
      <HitBox p={[0, 1.1, 0.1]} s={[0.95, 1.8, 0.95]} />
    </Interactable>
  )
}

function Firewall({ active }: { active: boolean }) {
  const g = useRef<Group>(null)
  const plane = useRef<Mesh>(null)
  const tex = useMemo(() => {
    const t = gridTexture('#ff6a2a', '#000000', 6, 1, 3).clone()
    t.repeat.set(8, 2.2)
    t.needsUpdate = true
    return t
  }, [])
  const pulse = usePulse<MeshStandardMaterial>((t) => 1.4 + Math.sin(t * 2.5) * 0.5)
  useFrame((_, dt) => {
    if (!g.current) return
    const target = active ? 1 : 0
    g.current.scale.y += (target - g.current.scale.y) * Math.min(1, dt * 2.5)
    g.current.visible = g.current.scale.y > 0.01
    tex.offset.y -= dt * 0.25
    if (plane.current) plane.current.position.x = 0
  })
  return (
    <group ref={g} position={[0, 0, -2]} scale={[1, active ? 1 : 0, 1]}>
      <mesh ref={plane} position={[0, 2.25, 0]}>
        <planeGeometry args={[16, 4.5]} />
        <meshStandardMaterial ref={pulse} color="#000" emissive="#ffffff" emissiveMap={tex} emissiveIntensity={1.4} transparent opacity={0.85} side={DoubleSide} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <planeGeometry args={[16, 4.5]} />
        <meshStandardMaterial color="#000" emissive="#ff3a10" emissiveIntensity={0.5} transparent opacity={0.12} side={DoubleSide} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
      <B p={[0, 0.03, 0]} s={[16, 0.06, 0.2]} c="#000" e="#ff5a2a" ei={4} cast={false} />
      <B p={[0, 4.5, 0]} s={[16, 0.04, 0.1]} c="#000" e="#ff5a2a" ei={3} cast={false} />
      <Sign p={[0, 3.6, 0.02]} text="FIREWALL // ICE-7" color="#ff6a2a" w={2.4} h={0.5} />
    </group>
  )
}

function Portal({ open, accent }: { open: boolean; accent: string }) {
  const ring = useRef<Group>(null)
  const disc = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }, dt) => {
    if (ring.current) ring.current.rotation.z += dt * (open ? 1.5 : 0.25)
    if (disc.current) {
      const k = open ? 2.2 + Math.sin(clock.elapsedTime * 4) * 0.6 : 0.5
      disc.current.emissiveIntensity += (k - disc.current.emissiveIntensity) * Math.min(1, dt * 3)
      disc.current.opacity += ((open ? 0.85 : 0.35) - disc.current.opacity) * Math.min(1, dt * 3)
    }
  })
  const color = open ? GREEN : accent
  return (
    <Interactable id="exit" position={[0, 0, -6.9]}>
      <group position={[0, 1.55, 0]}>
        <group ref={ring}>
          <mesh>
            <torusGeometry args={[1.3, 0.09, 10, 48]} />
            <meshStandardMaterial color="#000" emissive={color} emissiveIntensity={2.5} toneMapped={false} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <B key={i} p={[Math.cos((i / 8) * Math.PI * 2) * 1.48, Math.sin((i / 8) * Math.PI * 2) * 1.48, 0]} r={[0, 0, (i / 8) * Math.PI * 2]} s={[0.22, 0.1, 0.14]} c="#05060c" e={MAGENTA} ei={1.2} cast={false} />
          ))}
        </group>
        <mesh>
          <circleGeometry args={[1.22, 48]} />
          <meshStandardMaterial ref={disc} color="#000" emissive={open ? '#e8fff4' : accent} emissiveIntensity={0.5} transparent opacity={0.35} side={DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      {[-1.45, 1.45].map((x) => (
        <B key={x} p={[x, 0.2, 0]} s={[0.36, 0.4, 0.36]} c="#05060c" e={color} ei={0.5} />
      ))}
      <Sign p={[0, 3.3, 0]} text={open ? 'EXIT // OPEN' : 'EXIT // SEALED'} color={open ? GREEN : accent} w={1.6} h={0.34} />
      <HitBox p={[0, 1.4, 0.1]} s={[2.4, 1.9, 0.3]} />
    </Interactable>
  )
}
