import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BackSide, MeshStandardMaterial, type Group, type Mesh } from 'three'
import type { GraphicsQuality } from '../../core/types'
import { box, setColliders } from '../../engine/colliders'
import { Interactable, Occluder } from '../../engine/Interactable'
import type { Spawn } from '../../engine/PlayerController'
import { B, Panel } from '../primitives'
import { screenTexture } from '../textures'
import { AlarmLight, Beacon, circleWall, CommLed, Evidence, faceTo, GREEN, MAGENTA, RED, Sign, SlidingDoor, Terminal, useFacility, type Theme } from './Facility'

/*
 * AURA's chamber. Circular platform r 8 (railing at the rim), wall r 10, dome at 6.5 m. Spawn (0, 6.2) facing −z.
 *   centre:   AURA core (centerpiece) — pedestal r 1.2 with an interface band at 0.9–1.3 m, sphere at 3 m,
 *             three counter-rotating rings
 *   modules:  terminal-1..4 at r 4.3 on the diagonals, facing the core:
 *             1 (−3.04, 3.04), 2 (3.04, 3.04), 3 (3.04, −3.04), 4 (−3.04, −3.04)
 *   archive:  memory lattice (−6.6, 0) facing +x;  comm: Phantom relay (6.6, 0) facing −x
 *   exit:     heavy core gate at (0, −7.75) facing +z, corridor behind it
 * Evidence on lecterns facing the core: 1 (−5.6, 3.4), 2 (5.6, 3.4), 3 (5.6, −3.4), 4 (−5.6, −3.4),
 * 5 (−2.6, −6.3), 6 (2.6, −6.3).
 */
export const CORE_SPAWN: Spawn = { position: [0, 6.2], yaw: 0 }

const THEME: Theme = { accent: MAGENTA, accent2: '#ffffff', screenBg: '#16031a', body: '#e6e4ec', trim: '#2a2030' }
const R = 4.3 / Math.SQRT2
const MODULES: [number, number][] = [
  [-R, R],
  [R, R],
  [R, -R],
  [-R, -R],
]
const LECTERNS: [number, number][] = [
  [-5.6, 3.4],
  [5.6, 3.4],
  [5.6, -3.4],
  [-5.6, -3.4],
  [-2.6, -6.3],
  [2.6, -6.3],
]
const MODULE_NAMES = ['ACCESS I', 'ACCESS II', 'ACCESS III', 'OVERRIDE']

export function Core({ quality }: { quality: GraphicsQuality }) {
  const { exitOpen, lockdown, aura } = useFacility()

  useEffect(() => {
    setColliders([
      ...circleWall(7.9, 36, 0.6, (a) => Math.abs(a - Math.PI) < 0.3),
      box(-2.3, -8.1, 1.8, 0.6),
      box(2.3, -8.1, 1.8, 0.6),
      // gate corridor
      box(-1.45, -8.9, 0.2, 2.2),
      box(1.45, -8.9, 0.2, 2.2),
      box(0, -10.0, 3.1, 0.2),
      box(0, 0, 3.4, 3.4), // core pedestal
      ...MODULES.map(([x, z]) => box(x, z, 0.75, 0.75)),
      box(-6.75, 0, 0.8, 1.6), // archive
      box(6.7, 0, 0.7, 0.8), // comm
      ...LECTERNS.map(([x, z]) => box(x, z, 0.4, 0.4)),
      ...(exitOpen ? [] : [box(0, -7.75, 2.6, 0.4)]),
    ])
  }, [exitOpen])

  const accent = lockdown && !aura ? RED : MAGENTA

  return (
    <group>
      <Lighting quality={quality} lockdown={lockdown} aura={aura} />
      <Chamber accent={accent} lockdown={lockdown} />
      <AuraCore aura={aura} lockdown={lockdown} />
      {MODULES.map(([x, z], i) => (
        <Terminal
          key={i}
          n={i + 1}
          p={[x, 0, z]}
          rotY={faceTo(x, z, 0, 0)}
          theme={THEME}
          variant="module"
          title={MODULE_NAMES[i]}
          lines={[`MODULE ${i + 1} / 4`, 'integrity 100%', '> AURA SUBSYSTEM', '> awaiting key_']}
        />
      ))}
      <MemoryLattice accent={accent} />
      <Relay />
      {LECTERNS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, faceTo(x, z, 0, 0), 0]}>
          <B p={[0, 0.47, 0]} s={[0.36, 0.94, 0.36]} c="#e6e4ec" metal={0.3} rough={0.3} />
          <B p={[0, 0.94, 0]} s={[0.42, 0.03, 0.42]} c="#000" e={accent} ei={2} cast={false} />
          <B p={[0, 0.5, 0.185]} s={[0.04, 0.8, 0.01]} c="#000" e={accent} ei={1.5} cast={false} />
        </group>
      ))}
      {LECTERNS.map(([x, z], i) => (
        <Evidence key={i} n={i + 1} p={[x, 0.955, z]} rotY={faceTo(x, z, 0, 0)} kind={i % 3 === 2 ? 'paper' : i % 2 ? 'chip' : 'datapad'} color={i % 2 ? '#ffffff' : MAGENTA} lines={i % 3 === 2 ? ['AURA LOG', '', 'directive 0:', 'preserve', 'the lattice'] : undefined} />
      ))}
      <SlidingDoor p={[0, 0, -7.75]} w={2.4} h={3.4} open={exitOpen} body="#d6d4de" frame="#2a2030" accent={lockdown ? RED : MAGENTA} thickness={0.3}>
        <Sign p={[0, 4.0, 0.25]} text={exitOpen ? 'CORE GATE · OPEN' : 'CORE GATE · SEALED'} color={exitOpen ? GREEN : accent} w={1.8} h={0.36} />
      </SlidingDoor>
      {lockdown && (
        <>
          <Beacon p={[-1.9, 3.6, -7.6]} />
          <Beacon p={[1.9, 3.6, -7.6]} />
        </>
      )}
    </group>
  )
}

function Lighting({ quality, lockdown, aura }: { quality: GraphicsQuality; lockdown: boolean; aura: boolean }) {
  const shadows = quality === 'high'
  return (
    <>
      <ambientLight intensity={lockdown ? 0.5 : 0.9} color={lockdown ? '#a07080' : '#b0a0c0'} />
      <hemisphereLight args={[lockdown ? '#a04050' : '#e8e0ff', '#2a1030', lockdown ? 0.7 : 1.3]} />
      <pointLight position={[0, 3.0, 0]} intensity={aura ? 55 : 40} color={aura ? MAGENTA : '#f4eeff'} distance={14} decay={1.6} castShadow={shadows} shadow-mapSize={[1024, 1024]} />
      {lockdown ? (
        <>
          <AlarmLight p={[0, 5.5, 4]} intensity={40} distance={16} />
          <AlarmLight p={[0, 4, -6.5]} intensity={24} distance={10} phase={1.6} />
        </>
      ) : (
        <>
          <pointLight position={[0, 5.8, 5]} intensity={28} color="#ffffff" distance={14} decay={1.6} />
          <pointLight position={[-5.5, 3, -4]} intensity={18} color={MAGENTA} distance={10} decay={1.6} />
          {quality !== 'low' && <pointLight position={[5.5, 3, -4]} intensity={18} color={MAGENTA} distance={10} decay={1.6} />}
        </>
      )}
    </>
  )
}

function Chamber({ accent, lockdown }: { accent: string; lockdown: boolean }) {
  const strip = useMemo(() => new MeshStandardMaterial({ color: '#000', emissive: accent, emissiveIntensity: 1.6, toneMapped: false }), [accent])
  return (
    <group>
      <Occluder>
        {/* platform */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[8.1, 64]} />
          <meshStandardMaterial color="#d9d6e2" roughness={0.18} metalness={0.45} />
        </mesh>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[8.1, 7.6, 0.5, 64, 1, true]} />
          <meshStandardMaterial color="#2a2030" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* gate wall (opening x −1.2..1.2, 3.4 m high) */}
        <B p={[-2.6, 3, -8.05]} s={[2.8, 6, 0.5]} c="#1c1622" metal={0.6} rough={0.4} />
        <B p={[2.6, 3, -8.05]} s={[2.8, 6, 0.5]} c="#1c1622" metal={0.6} rough={0.4} />
        <B p={[0, 4.9, -8.05]} s={[2.4, 2.2, 0.5]} c="#1c1622" metal={0.6} rough={0.4} />
        {/* corridor */}
        <B p={[-1.45, 1.8, -8.95]} s={[0.2, 3.6, 2.1]} c="#24202c" metal={0.6} />
        <B p={[1.45, 1.8, -8.95]} s={[0.2, 3.6, 2.1]} c="#24202c" metal={0.6} />
        <B p={[0, 1.8, -10.0]} s={[3.1, 3.6, 0.2]} c="#24202c" metal={0.6} />
        <B p={[0, 3.6, -8.95]} s={[3.1, 0.1, 2.1]} c="#1a1620" />
      </Occluder>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, -8.95]}>
        <planeGeometry args={[2.8, 2.1]} />
        <meshStandardMaterial color="#2a2430" roughness={0.5} />
      </mesh>
      <B p={[0, 3.5, -8.95]} s={[1.2, 0.04, 1.2]} c="#000" e="#ffffff" ei={2} cast={false} />
      {/* floor rings + radial lines */}
      {[2.2, 3.6, 5.0, 6.6].map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <ringGeometry args={[r - 0.03, r + 0.03, 96]} />
          <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} rotation={[0, (i / 8) * Math.PI * 2 + Math.PI / 8, 0]}>
          <B p={[0, 0.004, 5]} s={[0.03, 0.006, 5.6]} c="#000" e={accent} ei={0.8} cast={false} receive={false} />
        </group>
      ))}
      {/* railing */}
      <group rotation={[0, Math.PI / 2 - 0.31, 0]}>
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[7.85, 0.035, 8, 128, Math.PI * 2 - 0.62]} />
        <meshStandardMaterial color="#c8c4d2" metalness={0.9} roughness={0.2} />
      </mesh>
      </group>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[7.95, 0.04, 6, 128]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      {Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * Math.PI * 2
        if (Math.abs(a - Math.PI) < 0.35) return null
        return <B key={i} p={[Math.sin(a) * 7.85, 0.52, Math.cos(a) * 7.85]} s={[0.05, 1.05, 0.05]} c="#c8c4d2" metal={0.9} rough={0.2} />
      })}
      {/* outer wall, dome and oculus */}
      <mesh position={[0, 2, 0]}>
        <cylinderGeometry args={[10.5, 10.5, 12, 48, 1, true]} />
        <meshStandardMaterial color="#120a18" roughness={0.8} side={BackSide} />
      </mesh>
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.sin(a) * 10.3, 2.5, Math.cos(a) * 10.3]} rotation={[0, a, 0]} material={strip}>
            <boxGeometry args={[0.08, 9, 0.08]} />
          </mesh>
        )
      })}
      <mesh position={[0, 6.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[10.5, 48]} />
        <meshStandardMaterial color="#0e0814" roughness={0.9} />
      </mesh>
      <mesh position={[0, 6.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.15, 64]} />
        <meshStandardMaterial color="#000" emissive={lockdown ? RED : '#ffffff'} emissiveIntensity={2} toneMapped={false} side={2} />
      </mesh>
      {/* abyss glow below the platform */}
      <mesh position={[0, -6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[10.5, 48]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

function AuraCore({ aura, lockdown }: { aura: boolean; lockdown: boolean }) {
  const sphere = useRef<MeshStandardMaterial>(null)
  const inner = useRef<Mesh>(null)
  const r1 = useRef<Group>(null)
  const r2 = useRef<Group>(null)
  const r3 = useRef<Group>(null)
  const band = useRef<MeshStandardMaterial>(null)
  const coreColor = aura ? MAGENTA : lockdown ? '#ff6070' : '#f4eeff'
  const tex = useMemo(() => screenTexture(aura ? ['AURA :: AWAKE', 'hello, ghost.'] : ['AURA CORE', 'interface ready'], aura ? MAGENTA : '#ffffff', '#120414'), [aura])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const k = aura ? 3.5 : 1
    if (sphere.current) sphere.current.emissiveIntensity = aura ? 2.2 + Math.sin(t * 5) * 1.2 : 1.6 + Math.sin(t * 1.2) * 0.3
    if (inner.current) inner.current.rotation.y += dt * 0.6 * k
    if (r1.current) r1.current.rotation.y += dt * 0.5 * k
    if (r2.current) r2.current.rotation.y -= dt * 0.7 * k
    if (r3.current) r3.current.rotation.z += dt * 0.4 * k
    if (band.current) band.current.emissiveIntensity = 1.5 + Math.sin(t * 2) * 0.5
  })
  return (
    <Interactable id="centerpiece">
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <cylinderGeometry args={[1.8, 1.9, 0.3, 48]} />
        <meshStandardMaterial color="#e6e4ec" metalness={0.4} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[1.0, 1.25, 1.4, 48]} />
        <meshStandardMaterial color="#d2cfdc" metalness={0.5} roughness={0.25} />
      </mesh>
      {/* interface band (the part you aim at) */}
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[1.14, 1.17, 0.4, 48, 1, true]} />
        <meshStandardMaterial ref={band} color="#000" emissive={aura ? MAGENTA : '#c890ff'} emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => (
        <Panel key={a} p={[Math.sin(a) * 1.18, 1.1, Math.cos(a) * 1.18]} r={[0, a, 0]} s={[0.6, 0.36]} map={tex} intensity={1.4} />
      ))}
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.35, 0.6, 0.4, 24]} />
        <meshStandardMaterial color="#2a2030" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* sphere */}
      <group position={[0, 3.0, 0]}>
        <mesh>
          <sphereGeometry args={[1.0, 48, 32]} />
          <meshStandardMaterial ref={sphere} color="#000" emissive={coreColor} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
        <mesh ref={inner}>
          <icosahedronGeometry args={[1.08, 1]} />
          <meshStandardMaterial color="#000" emissive={aura ? '#ffffff' : MAGENTA} emissiveIntensity={1.2} wireframe toneMapped={false} />
        </mesh>
        <group ref={r1}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <torusGeometry args={[1.5, 0.05, 8, 96]} />
              <meshStandardMaterial color="#e6e4ec" metalness={0.9} roughness={0.2} emissive={MAGENTA} emissiveIntensity={0.3} />
            </mesh>
          </group>
        </group>
        <group ref={r2} rotation={[0.5, 0, 0]}>
          <group rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <torusGeometry args={[1.8, 0.04, 8, 96]} />
              <meshStandardMaterial color="#000" emissive={MAGENTA} emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
          </group>
        </group>
        <group ref={r3} rotation={[0, 0, 0.3]}>
          <mesh>
            <torusGeometry args={[2.1, 0.03, 8, 96]} />
            <meshStandardMaterial color="#000" emissive="#ffffff" emissiveIntensity={2} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {/* light shaft from the oculus */}
      <mesh position={[0, 4.8, 0]}>
        <cylinderGeometry args={[2.0, 1.2, 3.6, 32, 1, true]} />
        <meshStandardMaterial color="#000" emissive={aura ? MAGENTA : '#ffffff'} emissiveIntensity={0.25} transparent opacity={0.07} depthWrite={false} side={2} />
      </mesh>
      {/* invisible target around the pedestal */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 2.2, 16]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </Interactable>
  )
}

function MemoryLattice({ accent }: { accent: string }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const m = (c as Mesh).material as MeshStandardMaterial
      if (m) m.emissiveIntensity = Math.sin(clock.elapsedTime * (1.5 + (i % 4) * 0.7) + i) > 0.2 ? 2.2 : 0.4
    })
  })
  const tex = useMemo(() => screenTexture(['MEMORY LATTICE', 'nodes 2^40', '> recall_'], accent, '#16031a'), [accent])
  const cubes = useMemo(() => {
    const out: [number, number, number][] = []
    for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 2; z++) out.push([(x - 1) * 0.42, 1.0 + y * 0.42, -0.3 + z * 0.35])
    return out
  }, [])
  return (
    <Interactable id="archive" position={[-6.75, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <B p={[0, 0.35, -0.12]} s={[1.5, 0.7, 0.6]} c="#e6e4ec" metal={0.3} rough={0.3} />
      {[-0.72, 0.72].map((x) => (
        <B key={x} p={[x, 1.6, -0.12]} s={[0.06, 1.9, 0.06]} c="#c8c4d2" metal={0.9} rough={0.2} />
      ))}
      <B p={[0, 2.55, -0.12]} s={[1.5, 0.06, 0.06]} c="#c8c4d2" metal={0.9} rough={0.2} />
      <group ref={g}>
        {cubes.map((p, i) => (
          <mesh key={i} position={p}>
            <boxGeometry args={[0.16, 0.16, 0.16]} />
            <meshStandardMaterial color="#000" emissive={i % 3 ? accent : '#ffffff'} emissiveIntensity={1} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <group position={[0, 0.85, 0.2]} rotation={[-0.6, 0, 0]}>
        <Panel p={[0, 0, 0]} s={[0.7, 0.36]} map={tex} intensity={1.4} />
      </group>
      <mesh position={[0, 1.4, 0.0]}>
        <boxGeometry args={[1.5, 1.6, 0.8]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </Interactable>
  )
}

function Relay() {
  const tex = useMemo(() => screenTexture(['PHANTOM RELAY', 'spliced into', 'core bus ▂▃▅'], GREEN, '#021a0e'), [])
  return (
    <Interactable id="comm" position={[6.7, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <B p={[0, 0.45, 0]} s={[0.8, 0.9, 0.6]} c="#2a2030" metal={0.6} rough={0.4} />
      <B p={[0, 1.08, 0.04]} s={[0.62, 0.36, 0.4]} c="#14101a" metal={0.7} rough={0.3} />
      <Panel p={[-0.06, 1.1, 0.245]} s={[0.42, 0.26]} map={tex} intensity={1.4} />
      <CommLed p={[0.23, 1.16, 0.25]} />
      <B p={[0.22, 1.6, -0.1]} s={[0.02, 0.7, 0.02]} c="#999" metal={1} />
      {/* cable into the floor */}
      <B p={[-0.3, 0.6, 0.31]} s={[0.04, 1.0, 0.04]} c="#1a1a1e" e={GREEN} ei={0.3} />
      <mesh position={[0, 1.05, 0.05]}>
        <boxGeometry args={[0.9, 0.8, 0.75]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </Interactable>
  )
}
