import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group, MeshStandardMaterial } from 'three'
import type { GraphicsQuality } from '../../core/types'
import { box, setColliders } from '../../engine/colliders'
import { Interactable, Occluder } from '../../engine/Interactable'
import type { Spawn } from '../../engine/PlayerController'
import { equipped } from '../../game/progression/cosmetics'
import { useGame } from '../../state/gameStore'
import { useMission } from '../../state/missionStore'
import { B, HitBox, Panel } from '../primitives'
import { noiseTexture, paperTexture, screenTexture, tileTexture } from '../textures'
import { HideoutCity } from './HideoutCity'

/*
 * Layout (metres). Room x −5..5, z −4..4, height 3.2. Player spawns at (0, 2.2) facing −z.
 *   back wall (z −4):  workstation (centre), mission board (left), server rack (right corner)
 *   left wall (x −5):  window to the city, couch
 *   right wall (x 5):  storage locker, comm device table (back right)
 *   front wall (z 4):  door → vestibule + elevator (x≈2.5), breaker panel (x 4), records shelf (x −3)
 */
export const HIDEOUT_SPAWN: Spawn = { position: [0, 2.2], yaw: 0 }

const H = 3.2

export function Hideout({ quality }: { quality: GraphicsQuality }) {
  const flags = useMission((s) => s.flags)
  const spawns = useMission((s) => s.mission?.spawns ?? [])
  const has = (f: string) => flags.includes(f)
  const powered = has('sw1') && has('sw2') && has('sw3')
  const doorOpen = has('door-open')

  useEffect(() => {
    const walls = [
      box(0, -4.1, 10.4, 0.2),
      box(-5.1, 0, 0.2, 8.4),
      box(5.1, 0, 0.2, 8.4),
      box(-1.525, 4.1, 6.95, 0.2),
      box(4.025, 4.1, 1.95, 0.2),
      box(1.85, 4.9, 0.2, 1.8),
      box(3.15, 4.9, 0.2, 1.8),
      box(2.5, 5.7, 1.5, 0.2),
    ]
    const furniture = [
      box(0, -3.4, 2.9, 1.0), // desk
      box(3.6, -2.6, 0.8, 0.8), // comm table
      box(4.3, -3.4, 0.9, 0.9), // server rack
      box(4.65, 0.8, 0.75, 0.9), // locker
      box(-4.45, 1.1, 1.0, 2.3), // couch
      box(-2.9, 1.1, 1.1, 0.7), // coffee table
      box(-3, 3.75, 1.7, 0.5), // shelf
    ]
    setColliders([...walls, ...furniture, ...(doorOpen ? [] : [box(2.5, 4.05, 1.1, 0.15)])])
  }, [doorOpen])

  const wallTex = useMemo(() => noiseTexture('#4a4f5c', 18, 256, 3), [])
  const floorTex = useMemo(() => tileTexture(), [])

  return (
    <group>
      <Lighting powered={powered} quality={quality} />
      <Occluder>
        {/* Floor & ceiling */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.8]} receiveShadow>
          <planeGeometry args={[10, 9.6]} />
          <meshStandardMaterial map={floorTex} roughness={0.35} metalness={0.3} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0.8]}>
          <planeGeometry args={[10, 9.6]} />
          <meshStandardMaterial color="#111318" roughness={0.9} />
        </mesh>
        {/* Back wall */}
        <B p={[0, H / 2, -4.1]} s={[10.4, H, 0.2]} map={wallTex} />
        {/* Right wall */}
        <B p={[5.1, H / 2, 0]} s={[0.2, H, 8.4]} map={wallTex} />
        {/* Left wall with window hole (z −3.2..−0.4, y 0.8..2.6) */}
        <B p={[-5.1, 0.4, 0]} s={[0.2, 0.8, 8.4]} map={wallTex} />
        <B p={[-5.1, 2.9, 0]} s={[0.2, 0.6, 8.4]} map={wallTex} />
        <B p={[-5.1, 1.7, -3.6]} s={[0.2, 1.8, 0.8]} map={wallTex} />
        <B p={[-5.1, 1.7, 1.8]} s={[0.2, 1.8, 4.4]} map={wallTex} />
        {/* Front wall with door hole (x 1.95..3.05) */}
        <B p={[-1.525, H / 2, 4.1]} s={[6.95, H, 0.2]} map={wallTex} />
        <B p={[4.025, H / 2, 4.1]} s={[1.95, H, 0.2]} map={wallTex} />
        <B p={[2.5, 2.75, 4.1]} s={[1.1, 0.9, 0.2]} map={wallTex} />
        {/* Vestibule */}
        <B p={[1.85, H / 2, 4.9]} s={[0.2, H, 1.8]} c="#1b1d24" />
        <B p={[3.15, H / 2, 4.9]} s={[0.2, H, 1.8]} c="#1b1d24" />
        <B p={[2.5, 2.9, 4.9]} s={[1.5, 0.2, 1.8]} c="#15171c" />
        {/* Neon trim */}
        <B p={[0, H - 0.05, -3.98]} s={[10, 0.04, 0.04]} c="#000" e="#ff2bd6" ei={powered ? 3 : 0.4} cast={false} />
        <B p={[4.98, H - 0.05, 0]} s={[0.04, 0.04, 8]} c="#000" e="#22e4ff" ei={powered ? 3 : 0.4} cast={false} />
        <B p={[0, 0.03, -3.98]} s={[10, 0.03, 0.03]} c="#000" e="#22e4ff" ei={powered ? 1.5 : 0.2} cast={false} />
      </Occluder>

      <Workstation powered={powered} emergency={has('ws-emergency')} />
      <Chair />
      <CommDevice />
      <ServerRack powered={powered} />
      <Locker open={has('locker-open')} card={spawns.includes('access-card') && !has('card-taken')} note={spawns.includes('note-4')} />
      <PowerPanel s1={has('sw1')} s2={has('sw2')} s3={has('sw3')} sticky={spawns.includes('note-5')} />
      <Door open={doorOpen} />
      <Lounge locked={spawns.includes('note-1')} />
      <MissionBoard note={spawns.includes('note-2')} />
      <RecordsShelf note={spawns.includes('note-3')} />
      {spawns.includes('note-1') && (
        <Interactable id="note-1" position={[1.05, 0.79, -3.05]}>
          <Paper lines={['RULE I', '1st > 3']} r={[-Math.PI / 2, 0, 0.3]} />
        </Interactable>
      )}

      {/* Window */}
      <Interactable id="city-window">
        <mesh position={[-5.05, 1.7, -1.8]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.8, 1.8]} />
          <meshStandardMaterial color="#5a7aa8" transparent opacity={0.12} roughness={0.05} metalness={0.9} />
        </mesh>
        <B p={[-5.02, 1.7, -1.8]} s={[0.06, 0.05, 2.8]} c="#0d0f14" metal={0.8} />
      </Interactable>
      <HideoutCity quality={quality} />
    </group>
  )
}

function Lighting({ powered, quality }: { powered: boolean; quality: GraphicsQuality }) {
  // Point-light shadows render six passes, so they are reserved for High quality.
  const shadows = quality === 'high'
  return (
    <>
      {/* three r155+ uses physical light units (inverse-square falloff), hence the large intensities. */}
      <ambientLight intensity={powered ? 1.0 : 0.75} color="#7a86c8" />
      <hemisphereLight args={['#5a6ac0', '#2a1a2e', powered ? 1.4 : 1.0]} />
      {/* City light through the window */}
      <pointLight position={[-4.4, 1.8, -1.8]} intensity={18} color="#5b8cff" distance={9} decay={1.6} />
      {powered ? (
        <>
          <pointLight position={[0, 2.9, 0]} intensity={45} color="#d9e0ff" distance={12} decay={1.6} castShadow={shadows} shadow-mapSize={[1024, 1024]} />
          <pointLight position={[0, 1.5, -2.9]} intensity={14} color="#22e4ff" distance={5} decay={1.6} />
          <pointLight position={[-4.2, 1.7, -0.2]} intensity={10} color="#ffb070" distance={5} decay={1.6} />
          <pointLight position={[3.5, 2.6, 2]} intensity={12} color="#ff2bd6" distance={6} decay={1.6} />
        </>
      ) : (
        <>
          <pointLight position={[3, 2.8, 2.5]} intensity={22} color="#ff3040" distance={10} decay={1.6} />
          <pointLight position={[-4.2, 1.7, -0.2]} intensity={6} color="#ffb070" distance={4} decay={1.6} />
        </>
      )}
    </>
  )
}

function Paper({ lines, r, size = [0.21, 0.28] }: { lines: string[]; r?: [number, number, number]; size?: [number, number] }) {
  const map = useMemo(() => paperTexture(lines), [lines])
  return (
    <mesh rotation={r}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} roughness={0.9} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.25} />
    </mesh>
  )
}

function Workstation({ powered, emergency }: { powered: boolean; emergency: boolean }) {
  const eq = useGame((g) => g.save?.cosmetics.equipped)
  const look = {
    desk: equipped(eq, 'desk').color,
    light: equipped(eq, 'lighting').color,
    keyboard: equipped(eq, 'keyboard').color,
    headphones: equipped(eq, 'headphones').id === 'hp-none' ? null : equipped(eq, 'headphones').color,
    decoration: equipped(eq, 'decoration').id,
  }
  const tex = useMemo(() => {
    if (powered)
      return {
        main: screenTexture(['> uplink: STANDBY', '> nodes: 3 online', '> AURA traffic: ███▒▒', '> awaiting handshake_'], '#22e4ff', '#02121a', 'PHANTOM OS'),
        side: screenTexture(['NET  ▂▃▅▇▅▃▂', 'CPU  ▃▃▄▅▆', 'SIG  -63 dBm'], '#3dff9a', '#021a0e'),
        top: screenTexture(['NOVACORE  ▲ 4.2%', 'AURA uptime 99.999%'], '#ff2bd6', '#16031a'),
      }
    if (emergency)
      return {
        main: screenTexture(['EMERGENCY POWER', 'AUX BREAKER OFFLINE', 'access card required'], '#ffb020', '#1a0f02', '! WARNING'),
        side: screenTexture(['--', '--'], '#ffb020', '#120a02'),
        top: screenTexture(['LOW POWER'], '#ffb020', '#120a02'),
      }
    return null
  }, [powered, emergency])

  const screen = (key: 'main' | 'side' | 'top', p: [number, number, number], s: [number, number], r?: [number, number, number]) => (
    <group position={p} rotation={r}>
      <B p={[0, 0, -0.03]} s={[s[0] + 0.05, s[1] + 0.05, 0.04]} c="#0b0c10" metal={0.6} rough={0.4} />
      {tex ? <Panel p={[0, 0, -0.005]} s={s} map={tex[key]} intensity={powered ? 1.3 : 0.7} /> : <B p={[0, 0, -0.008]} s={[s[0], s[1], 0.005]} c="#050506" rough={0.2} metal={0.5} />}
    </group>
  )

  return (
    <Interactable id="workstation">
      {/* Desk */}
      <B p={[0, 0.75, -3.4]} s={[2.8, 0.06, 0.9]} c={look.desk} metal={0.6} rough={0.35} />
      <B p={[-1.3, 0.37, -3.4]} s={[0.08, 0.74, 0.8]} c="#111" metal={0.8} />
      <B p={[1.3, 0.37, -3.4]} s={[0.08, 0.74, 0.8]} c="#111" metal={0.8} />
      <B p={[0, 0.785, -3.25]} s={[1.6, 0.01, 0.5]} c="#000" e={look.light} ei={powered ? 0.25 : 0} cast={false} />
      <B p={[0, 0.72, -2.96]} s={[2.7, 0.015, 0.015]} c="#000" e={look.light} ei={powered ? 2 : 0.2} cast={false} />
      {/* Keyboard */}
      <B p={[0, 0.8, -3.1]} s={[0.6, 0.025, 0.18]} c="#15161b" e={look.keyboard} ei={powered ? 0.35 : 0} />
      {/* Cosmetic upgrades (bought in Workstation Upgrades) */}
      {look.headphones && (
        <group position={[0.95, 0.8, -3.2]} rotation={[0, -0.5, 0]}>
          <B p={[0, 0.09, 0]} s={[0.2, 0.025, 0.04]} c="#111" />
          <B p={[-0.1, 0.03, 0]} s={[0.05, 0.09, 0.07]} c="#161616" e={look.headphones} ei={0.6} />
          <B p={[0.1, 0.03, 0]} s={[0.05, 0.09, 0.07]} c="#161616" e={look.headphones} ei={0.6} />
        </group>
      )}
      {look.decoration === 'deco-plant' && (
        <group position={[-1.05, 0.78, -3.55]}>
          <B p={[0, 0.07, 0]} s={[0.14, 0.14, 0.14]} c="#2a2a30" />
          <B p={[0, 0.24, 0]} s={[0.22, 0.22, 0.22]} c="#1f7a3a" rough={0.9} />
          <B p={[0.05, 0.36, 0.02]} s={[0.12, 0.14, 0.12]} c="#2b9a4c" rough={0.9} />
        </group>
      )}
      {look.decoration === 'deco-sign' && <B p={[0, 2.25, -3.9]} s={[0.9, 0.05, 0.02]} c="#000" e="#ff2bd6" ei={3} cast={false} />}
      {look.decoration === 'deco-sign' && <B p={[0, 2.45, -3.9]} s={[0.05, 0.4, 0.02]} c="#000" e="#ff2bd6" ei={3} cast={false} />}
      {/* Five screens: three main + two top — Mission 2 clue counts these. */}
      {screen('side', [-0.82, 1.18, -3.6], [0.62, 0.38], [0, 0.35, 0])}
      {screen('main', [0, 1.2, -3.7], [0.9, 0.52])}
      {screen('side', [0.82, 1.18, -3.6], [0.62, 0.38], [0, -0.35, 0])}
      {screen('top', [-0.42, 1.68, -3.75], [0.68, 0.34])}
      {screen('top', [0.42, 1.68, -3.75], [0.68, 0.34])}
      <B p={[0, 1.0, -3.78]} s={[0.06, 0.45, 0.06]} c="#111" metal={0.8} />
      {/* Covers the gaps between the five screens so aiming anywhere at them works. */}
      <HitBox p={[0, 1.35, -3.62]} s={[2.3, 1.0, 0.3]} />
    </Interactable>
  )
}

function Chair() {
  return (
    <group position={[0, 0, -2.5]}>
      <B p={[0, 0.48, 0]} s={[0.55, 0.08, 0.55]} c="#1a1a20" />
      <B p={[0, 0.85, 0.25]} s={[0.55, 0.7, 0.08]} c="#1a1a20" />
      <B p={[0, 0.24, 0]} s={[0.06, 0.46, 0.06]} c="#333" metal={0.9} />
    </group>
  )
}

function CommDevice() {
  const led = useRef<MeshStandardMaterial>(null)
  // Blinks while a mission has an unanswered "comm" objective.
  const shouldBlink = useMission((s) => s.objectives.comm !== undefined && !s.objectives.comm.done)
  useFrame(({ clock }) => {
    if (led.current) led.current.emissiveIntensity = shouldBlink ? (Math.sin(clock.elapsedTime * 8) > 0 ? 4 : 0.2) : 1
  })
  return (
    <group>
      <B p={[3.6, 0.35, -2.6]} s={[0.7, 0.7, 0.7]} c="#1a1c22" metal={0.5} />
      <Interactable id="comm-device">
        <B p={[3.6, 0.78, -2.6]} s={[0.36, 0.16, 0.24]} c="#24262e" metal={0.7} rough={0.3} />
        <B p={[3.6, 0.95, -2.66]} s={[0.02, 0.22, 0.02]} c="#555" metal={1} />
        <mesh position={[3.48, 0.79, -2.47]}>
          <sphereGeometry args={[0.025, 12, 12]} />
          <meshStandardMaterial ref={led} color="#000" emissive="#3dff9a" emissiveIntensity={1} toneMapped={false} />
        </mesh>
        <B p={[3.65, 0.79, -2.475]} s={[0.16, 0.08, 0.005]} c="#000" e="#22e4ff" ei={0.8} cast={false} />
      </Interactable>
    </group>
  )
}

function ServerRack({ powered }: { powered: boolean }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    ref.current?.children.forEach((c, i) => {
      const m = (c as unknown as { material: MeshStandardMaterial }).material
      if (m) m.emissiveIntensity = powered ? (Math.sin(clock.elapsedTime * (2 + (i % 5)) + i) > 0.3 ? 3 : 0.3) : 0.1
    })
  })
  return (
    <group>
      <B p={[4.3, 1.0, -3.4]} s={[0.8, 2.0, 0.8]} c="#101217" metal={0.7} rough={0.4} />
      <group ref={ref}>
        {Array.from({ length: 14 }, (_, i) => (
          <B key={i} p={[3.88, 0.3 + i * 0.12, -3.6 + (i % 3) * 0.18]} s={[0.01, 0.02, 0.06]} c="#000" e={i % 4 === 0 ? '#ffb020' : '#3dff9a'} cast={false} />
        ))}
      </group>
    </group>
  )
}

function Locker({ open, card, note }: { open: boolean; card: boolean; note: boolean }) {
  const door = useRef<Group>(null)
  useFrame((_, dt) => {
    if (door.current) door.current.rotation.y += ((open ? -1.9 : 0) - door.current.rotation.y) * Math.min(1, dt * 6)
  })
  return (
    <group>
      <Interactable id="storage-locker">
        {/* Body: open on the −x face */}
        <B p={[4.95, 1.0, 0.8]} s={[0.1, 2.0, 0.8]} c="#2a3038" metal={0.6} />
        <B p={[4.65, 1.0, 0.42]} s={[0.7, 2.0, 0.04]} c="#2a3038" metal={0.6} />
        <B p={[4.65, 1.0, 1.18]} s={[0.7, 2.0, 0.04]} c="#2a3038" metal={0.6} />
        <B p={[4.65, 2.0, 0.8]} s={[0.7, 0.04, 0.8]} c="#2a3038" metal={0.6} />
        <B p={[4.65, 0.02, 0.8]} s={[0.7, 0.04, 0.8]} c="#2a3038" metal={0.6} />
        <B p={[4.65, 0.95, 0.8]} s={[0.66, 0.03, 0.74]} c="#1d2228" metal={0.6} />
        {/* Hinged door at (4.3, z 0.42) */}
        <group ref={door} position={[4.3, 1.0, 0.42]}>
          <B p={[0, 0, 0.38]} s={[0.04, 1.98, 0.76]} c="#3a424d" metal={0.7} rough={0.35} />
          <B p={[-0.03, 0, 0.66]} s={[0.02, 0.2, 0.03]} c="#999" metal={1} />
          <B p={[-0.025, 0.6, 0.38]} s={[0.005, 0.1, 0.4]} c="#000" e="#22e4ff" ei={0.6} cast={false} />
        </group>
      </Interactable>
      {card && (
        <Interactable id="access-card">
          <B p={[4.6, 1.0, 0.7]} s={[0.12, 0.01, 0.19]} c="#111" e="#ff2bd6" ei={1.6} />
        </Interactable>
      )}
      {note && (
        <Interactable id="note-4" position={[4.62, 1.15, 0.95]}>
          <Paper lines={['RULE IV', '4th = 2nd-1']} r={[0, -Math.PI / 2, 0]} size={[0.18, 0.24]} />
        </Interactable>
      )}
    </group>
  )
}

function Lever({ id, on, x }: { id: string; on: boolean; x: number }) {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.x += ((on ? -0.7 : 0.7) - ref.current.rotation.x) * Math.min(1, dt * 10)
  })
  return (
    <Interactable id={id} position={[x, 1.4, 3.93]}>
      <B p={[0, 0, 0.02]} s={[0.12, 0.2, 0.04]} c="#15171c" metal={0.6} />
      <group ref={ref} position={[0, 0, -0.01]}>
        <B p={[0, 0, -0.08]} s={[0.04, 0.04, 0.16]} c={on ? '#3dff9a' : '#ff3b5c'} e={on ? '#3dff9a' : '#ff3b5c'} ei={1.2} />
      </group>
    </Interactable>
  )
}

function PowerPanel({ s1, s2, s3, sticky }: { s1: boolean; s2: boolean; s3: boolean; sticky: boolean }) {
  return (
    <group>
      <B p={[4.0, 1.45, 3.97]} s={[0.75, 0.7, 0.06]} c="#2b2f38" metal={0.7} rough={0.4} />
      <Panel p={[4.0, 1.72, 3.935]} s={[0.4, 0.07]} r={[0, Math.PI, 0]} map={screenTexture(['BREAKERS'], '#ffb020', '#120a02')} intensity={0.8} />
      <Lever id="power-switch-1" on={s1} x={3.78} />
      <Lever id="power-switch-2" on={s2} x={4.0} />
      <Lever id="power-switch-3" on={s3} x={4.22} />
      {sticky && (
        <Interactable id="note-5" position={[4.3, 1.15, 3.93]}>
          <mesh rotation={[0, Math.PI, 0.1]}>
            <planeGeometry args={[0.12, 0.12]} />
            <meshStandardMaterial color="#ffe14a" emissive="#ffe14a" emissiveIntensity={0.35} />
          </mesh>
        </Interactable>
      )}
    </group>
  )
}

function Door({ open }: { open: boolean }) {
  const ref = useRef<Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.x += ((open ? 1.1 : 0) - ref.current.position.x) * Math.min(1, dt * 5)
  })
  return (
    <group>
      <Interactable id="door">
        {/* Sliding door: slides into the wall towards +x */}
        <group ref={ref}>
          <B p={[2.5, 1.15, 4.05]} s={[1.1, 2.3, 0.08]} c="#2d333d" metal={0.75} rough={0.3} />
          <B p={[2.5, 1.15, 4.0]} s={[0.04, 1.8, 0.01]} c="#000" e="#22e4ff" ei={1.5} cast={false} />
        </group>
      </Interactable>
      <Interactable id="elevator">
        <B p={[2.5, 1.2, 5.58]} s={[1.2, 2.4, 0.06]} c="#3b414c" metal={0.8} rough={0.25} />
        <B p={[2.5, 1.2, 5.54]} s={[0.02, 2.4, 0.02]} c="#111" />
        <B p={[3.0, 1.3, 5.54]} s={[0.08, 0.14, 0.02]} c="#000" e="#ff3b5c" ei={2} cast={false} />
      </Interactable>
      <pointLight position={[2.5, 2.6, 5]} intensity={1.5} color="#ff3b5c" distance={3} />
    </group>
  )
}

function Lounge({ locked }: { locked: boolean }) {
  const laptopTex = useMemo(
    () =>
      locked
        ? screenTexture(['LOGIC LOCK', '_ _ _ _', 'attempts logged'], '#ff3b5c', '#1a0206', 'LOCKED')
        : screenTexture(['idle'], '#3a4a5a', '#05080c'),
    [locked],
  )
  return (
    <group>
      {/* Couch */}
      <B p={[-4.45, 0.25, 1.1]} s={[0.9, 0.5, 2.2]} c="#2b1e2e" rough={0.95} />
      <B p={[-4.85, 0.7, 1.1]} s={[0.2, 0.6, 2.2]} c="#2b1e2e" rough={0.95} />
      {/* Coffee table + laptop */}
      <B p={[-2.9, 0.42, 1.1]} s={[1.0, 0.05, 0.6]} c="#16181e" metal={0.7} rough={0.2} />
      <B p={[-2.9, 0.2, 1.1]} s={[0.9, 0.4, 0.5]} c="#0e0f13" />
      <Interactable id="laptop">
        <B p={[-2.9, 0.46, 1.12]} s={[0.36, 0.02, 0.25]} c="#2a2c33" metal={0.8} rough={0.3} />
        <group position={[-2.9, 0.47, 0.995]} rotation={[-0.25, 0, 0]}>
          <B p={[0, 0.12, 0]} s={[0.36, 0.24, 0.015]} c="#2a2c33" metal={0.8} rough={0.3} />
          <Panel p={[0, 0.12, 0.009]} s={[0.32, 0.2]} map={laptopTex} intensity={1.2} />
        </group>
      </Interactable>
      {/* Lamp */}
      <B p={[-4.6, 0.9, -0.2]} s={[0.04, 1.8, 0.04]} c="#222" metal={0.9} />
      <mesh position={[-4.6, 1.85, -0.2]}>
        <coneGeometry args={[0.18, 0.22, 16, 1, true]} />
        <meshStandardMaterial color="#000" emissive="#ffb070" emissiveIntensity={1.5} side={2} />
      </mesh>
    </group>
  )
}

function MissionBoard({ note }: { note: boolean }) {
  const board = useMemo(() => paperTexture(['NOVACORE', '', '  AURA ?', '', 'blackouts x3', '', 'WHO BENEFITS?'], '#5a0b0b'), [])
  return (
    <group>
      <Interactable id="mission-board">
        <B p={[-3.2, 1.65, -3.96]} s={[1.8, 1.1, 0.05]} c="#3c2b1f" rough={1} />
        <mesh position={[-3.45, 1.65, -3.93]}>
          <planeGeometry args={[0.6, 0.75]} />
          <meshStandardMaterial map={board} roughness={1} />
        </mesh>
        {/* red string */}
        <B p={[-2.85, 1.75, -3.925]} s={[0.7, 0.008, 0.005]} r={[0, 0, 0.3]} c="#c01818" e="#c01818" ei={0.5} cast={false} />
        <B p={[-2.75, 1.5, -3.925]} s={[0.6, 0.008, 0.005]} r={[0, 0, -0.4]} c="#c01818" e="#c01818" ei={0.5} cast={false} />
      </Interactable>
      {note && (
        <Interactable id="note-2" position={[-2.55, 1.6, -3.925]}>
          <Paper lines={['RULE II', '2nd even']} size={[0.18, 0.22]} />
        </Interactable>
      )}
    </group>
  )
}

function RecordsShelf({ note }: { note: boolean }) {
  const colors = ['#4a1f2a', '#1f3a4a', '#2a4a1f', '#4a3f1f', '#2e1f4a']
  return (
    <group>
      <Interactable id="records-shelf">
        <B p={[-3, 0.9, 3.8]} s={[1.6, 1.8, 0.4]} c="#1a1c22" />
        {[0.45, 0.95, 1.45].map((y) => (
          <group key={y}>
            <B p={[-3, y - 0.2, 3.62]} s={[1.5, 0.03, 0.05]} c="#0f1014" />
            {Array.from({ length: 9 }, (_, i) => (
              <B key={i} p={[-3.65 + i * 0.15, y, 3.6]} s={[0.1, 0.36, 0.25]} c={colors[(i + y * 10) % colors.length]} />
            ))}
          </group>
        ))}
      </Interactable>
      {note && (
        // Tucked against the top row of books at eye height, facing the room. (It used to lie flat on
        // top of the shelf, above eye level, where the interaction ray could never hit it.)
        <Interactable id="note-3" position={[-2.55, 1.42, 3.45]}>
          <Paper lines={['RULE III', '3rd=(1+2)%10']} r={[0, Math.PI, 0.06]} size={[0.18, 0.22]} />
          <HitBox p={[0, 0, 0.02]} s={[0.34, 0.38, 0.08]} />
        </Interactable>
      )}
    </group>
  )
}
