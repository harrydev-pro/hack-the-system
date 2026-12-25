import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group } from 'three'
import type { GraphicsQuality } from '../../core/types'
import { box, setColliders } from '../../engine/colliders'
import { Interactable, Occluder } from '../../engine/Interactable'
import type { Spawn } from '../../engine/PlayerController'
import { B, HitBox, Panel } from '../primitives'
import { noiseTexture, screenTexture } from '../textures'
import { AMBER, AlarmLight, Beacon, CommLed, CYAN, Evidence, Glass, MAGENTA, RED, Sign, SlidingDoor, Terminal, useFacility, type Theme } from './Facility'

/*
 * Phantom Network ops centre, underground. Room x −8..8, z −7..7, height 4. Spawn (0, 4.5) facing −z.
 *   centre:            holographic briefing table (centerpiece) at (0, −0.5), r 1.4, top 0.9 m
 *   back wall (z −7):  monitor wall; comm hub (−2.2, −6.4); low cabinet (0, −6.5); terminal-2 signal array (2.2, −6.3)
 *   left wall (x −8):  terminal-1 Nyx's tech bench (bench z −5..−1); records cabinet = archive (z 1.3..3.7); crates (z 5.6)
 *   right (x 4.5..8):  glass offices — security office (z −7..−1, terminal-3 on desk) and director's office
 *                      (z −1..7, terminal-4 on desk at x 6.9, z 4). Doorways at z −4.4..−3.2 and z 1.0..2.2.
 *   front wall (z 7):  lift (exit) at x −5, alcove behind it.
 * Evidence: 1 table rim, 2 tech bench, 3 security desk, 4 director's desk, 5 crates by the lift, 6 back cabinet.
 */
export const PHANTOM_HQ_SPAWN: Spawn = { position: [0, 4.5], yaw: 0 }

const H = 4
const THEME: Theme = { accent: CYAN, accent2: AMBER, screenBg: '#02121a', body: '#2a2c31', trim: '#16171b' }

export function PhantomHQ({ quality }: { quality: GraphicsQuality }) {
  const { exitOpen, lockdown, aura } = useFacility()

  useEffect(() => {
    const walls = [
      box(0, -7.1, 16.4, 0.2),
      box(-8.1, 0, 0.2, 14.4),
      box(8.1, 0, 0.2, 14.4),
      box(-6.9, 7.1, 2.2, 0.2),
      box(1.9, 7.1, 12.2, 0.2),
      // lift alcove
      box(-6.0, 7.95, 0.2, 1.9),
      box(-4.0, 7.95, 0.2, 1.9),
      box(-5, 8.9, 2.2, 0.2),
      // glass offices
      box(4.5, -5.7, 0.14, 2.6),
      box(4.5, -1.1, 0.14, 4.2),
      box(4.5, 4.6, 0.14, 4.8),
      box(6.25, -1.0, 3.5, 0.14),
    ]
    const furniture = [
      box(0, -0.5, 2.5, 2.5), // briefing table
      box(-7.55, -3, 0.9, 4.0), // tech bench
      box(-7.65, 2.5, 0.7, 2.4), // records cabinet
      box(-7.5, 5.6, 1.0, 1.0), // crates
      box(-7.45, 4.6, 0.7, 0.7),
      box(-2.2, -6.5, 0.9, 0.6), // comm hub
      box(0, -6.6, 1.6, 0.6), // low cabinet
      box(2.2, -6.45, 0.9, 0.6), // terminal-2
      box(7.55, -5, 0.9, 3.0), // security desk
      box(6.9, 4, 0.9, 2.0), // director desk
      box(7.65, 4, 0.5, 0.6), // director chair
      box(-3.8, -3.6, 0.5, 0.5), // pillars
      box(-3.8, 3.4, 0.5, 0.5),
      box(2.6, 3.4, 0.5, 0.5),
    ]
    setColliders([...walls, ...furniture, ...(exitOpen ? [] : [box(-5, 7.0, 1.7, 0.3)])])
  }, [exitOpen])

  const floorTex = useMemo(() => noiseTexture('#55565a', 14, 256, 6), [])
  const wallTex = useMemo(() => noiseTexture('#4a4843', 20, 256, 4), [])
  const accent = aura ? MAGENTA : lockdown ? RED : CYAN
  const warm = lockdown ? RED : AMBER

  return (
    <group>
      <Lighting quality={quality} lockdown={lockdown} aura={aura} />
      <Occluder>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[16, 14]} />
          <meshStandardMaterial map={floorTex} roughness={0.6} metalness={0.2} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0]}>
          <planeGeometry args={[16, 14]} />
          <meshStandardMaterial color="#121315" roughness={0.9} />
        </mesh>
        <B p={[0, H / 2, -7.1]} s={[16.4, H, 0.2]} map={wallTex} />
        <B p={[-8.1, H / 2, 0]} s={[0.2, H, 14.4]} map={wallTex} />
        <B p={[8.1, H / 2, 0]} s={[0.2, H, 14.4]} map={wallTex} />
        <B p={[-6.9, H / 2, 7.1]} s={[2.2, H, 0.2]} map={wallTex} />
        <B p={[1.9, H / 2, 7.1]} s={[12.2, H, 0.2]} map={wallTex} />
        <B p={[-5, 3.3, 7.1]} s={[1.6, 1.4, 0.2]} map={wallTex} />
        {/* lift alcove */}
        <B p={[-6.0, 1.5, 7.95]} s={[0.2, 3, 1.9]} c="#2b2d33" metal={0.7} />
        <B p={[-4.0, 1.5, 7.95]} s={[0.2, 3, 1.9]} c="#2b2d33" metal={0.7} />
        <B p={[-5, 1.5, 8.9]} s={[2.2, 3, 0.2]} c="#2b2d33" metal={0.7} />
        <B p={[-5, 3.0, 7.95]} s={[2.2, 0.1, 1.9]} c="#1c1d22" />
        <B p={[-5, 2.9, 7.95]} s={[1.2, 0.02, 0.6]} c="#000" e="#fff1d6" ei={2} cast={false} />
        <B p={[-4.15, 1.3, 8.4]} s={[0.04, 0.4, 0.2]} c="#111" e={AMBER} ei={1.5} cast={false} />
        {/* steel ceiling beams + pillars */}
        {[-5, -1.5, 2, 5.5].map((z) => (
          <B key={z} p={[0, H - 0.15, z]} s={[16, 0.3, 0.3]} c="#26282d" metal={0.8} rough={0.4} cast={false} />
        ))}
        {[
          [-3.8, -3.6],
          [-3.8, 3.4],
          [2.6, 3.4],
        ].map(([x, z]) => (
          <B key={`${x}${z}`} p={[x, H / 2, z]} s={[0.5, H, 0.5]} c="#303238" metal={0.7} rough={0.45} />
        ))}
        {/* office bulkhead above the glass */}
        <B p={[4.5, 3.4, 0]} s={[0.2, 1.2, 14]} c="#3a3936" />
        <B p={[6.25, 3.4, -1.0]} s={[3.5, 1.2, 0.2]} c="#3a3936" />
      </Occluder>

      {/* ceiling light strips (emissive only) */}
      {[-4, 0, 4].map((z) => (
        <B key={z} p={[-1.5, H - 0.32, z]} s={[6, 0.04, 0.25]} c="#000" e={lockdown ? '#5a1010' : '#ffe0b0'} ei={lockdown ? 1 : 2.2} cast={false} />
      ))}
      <B p={[0, 0.03, -6.95]} s={[16, 0.03, 0.03]} c="#000" e={accent} ei={1.5} cast={false} />
      <B p={[-7.95, 0.03, 0]} s={[0.03, 0.03, 14]} c="#000" e={warm} ei={1.5} cast={false} />
      <B p={[-7.95, H - 0.5, 0]} s={[0.03, 0.03, 14]} c="#000" e={accent} ei={2} cast={false} />
      {lockdown && (
        <>
          <Beacon p={[-5, 2.75, 6.8]} r={[Math.PI, 0, 0]} />
          <Beacon p={[0, H - 0.05, -6.6]} r={[Math.PI, 0, 0]} />
          <Beacon p={[6.25, 2.75, -1.15]} r={[Math.PI, 0, 0]} />
        </>
      )}

      <BriefingTable quality={quality} accent={accent} />
      <MonitorWall accent={accent} lockdown={lockdown} aura={aura} />
      <TechBench />
      <RecordsCabinet warm={warm} />
      <CommHub accent={accent} />
      <Offices accent={accent} />

      <Terminal n={1} p={[-7.45, 0.9, -3.6]} rotY={Math.PI / 2} theme={THEME} variant="monitor" title="NYX // BENCH" lines={['> drone_diag.sh', '> firmware 4.1.7', '> soldering iron: HOT']} />
      <Terminal n={2} p={[2.2, 0, -6.45]} rotY={0} theme={THEME} variant="console" title="SIGNAL ARRAY" lines={['band  2.4  ▂▃▅▇', 'band  5.8  ▅▃▂▁', 'NOVACORE chatter: HIGH', '> tune_']} />
      <Terminal n={3} p={[7.45, 0.9, -5.2]} rotY={-Math.PI / 2} theme={THEME} variant="monitor" title="SECURITY" lines={['CAM 01  lift     OK', 'CAM 02  street   OK', 'CAM 03  tunnel   --', '> perimeter armed']} />
      <Terminal n={4} p={[6.85, 0.9, 4.4]} rotY={-Math.PI / 2} theme={THEME} variant="monitor" title="DIRECTOR" lines={['> eyes only', '> operation files', '> passphrase:____']} />

      <Evidence n={1} p={[0.6, 0.9, 0.6]} rotY={0} kind="datapad" color={CYAN} />
      <Evidence n={2} p={[-7.3, 0.9, -1.7]} rotY={Math.PI / 2} kind="chip" color={GREEN_SOFT} />
      <Evidence n={3} p={[7.3, 0.9, -4.0]} rotY={-Math.PI / 2} kind="paper" />
      <Evidence n={4} p={[6.6, 0.9, 3.45]} rotY={-Math.PI / 2} kind="datapad" color={AMBER} />
      <Evidence n={5} p={[-7.15, 1.0, 5.6]} rotY={Math.PI / 2} kind="paper" />
      <Evidence n={6} p={[0.2, 0.9, -6.42]} rotY={0} kind="chip" color={CYAN} />

      {/* Exit: lift door in the front wall, facing into the room */}
      <SlidingDoor p={[-5, 0, 6.95]} rotY={Math.PI} w={1.6} h={2.4} open={exitOpen} body="#3b4049" frame="#24262c" accent={lockdown ? RED : AMBER}>
        <Sign p={[0, 2.85, 0.15]} text="LIFT ▲ STREET" color={AMBER} w={1.1} h={0.28} />
      </SlidingDoor>
    </group>
  )
}

const GREEN_SOFT = '#7dffb8'

function Lighting({ quality, lockdown, aura }: { quality: GraphicsQuality; lockdown: boolean; aura: boolean }) {
  const shadows = quality === 'high'
  const holo = aura ? MAGENTA : CYAN
  return (
    <>
      <ambientLight intensity={lockdown ? 0.55 : 1.0} color={lockdown ? '#8a6a6a' : '#9a8f86'} />
      <hemisphereLight args={[lockdown ? '#804040' : '#b0a090', '#2a2620', lockdown ? 0.8 : 1.4]} />
      <pointLight position={[0, 1.7, -0.5]} intensity={16} color={holo} distance={7} decay={1.6} />
      {lockdown ? (
        <>
          <AlarmLight p={[0, 3.6, 0]} intensity={40} distance={16} />
          <AlarmLight p={[-5, 2.6, 5.5]} intensity={18} distance={8} phase={1.6} />
          <pointLight position={[6.2, 3.0, 1]} intensity={8} color="#ffd0c0" distance={8} decay={1.6} />
        </>
      ) : (
        <>
          <pointLight position={[-1, 3.6, 0]} intensity={42} color="#ffd9a8" distance={16} decay={1.6} castShadow={shadows} shadow-mapSize={[1024, 1024]} />
          <pointLight position={[-6, 3.2, 1]} intensity={16} color="#ffb070" distance={9} decay={1.6} />
          {quality !== 'low' && <pointLight position={[6.2, 3.0, -4]} intensity={14} color="#cfe6ff" distance={7} decay={1.6} />}
          <pointLight position={[6.2, 3.0, 3.5]} intensity={14} color="#ffc890" distance={7} decay={1.6} />
        </>
      )}
    </>
  )
}

function BriefingTable({ quality, accent }: { quality: GraphicsQuality; accent: string }) {
  const holo = useRef<Group>(null)
  const mat = useMemo(() => new MeshStandardMaterial({ color: '#000000', emissive: accent, emissiveIntensity: 1.6, wireframe: true, toneMapped: false }), [accent])
  const solid = useMemo(() => new MeshStandardMaterial({ color: '#000000', emissive: accent, emissiveIntensity: 0.35, transparent: true, opacity: 0.35, depthWrite: false }), [accent])
  const blocks = useMemo(() => {
    let s = 3
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    const n = quality === 'low' ? 16 : 30
    return Array.from({ length: n }, (_, i) => {
      const a = rnd() * Math.PI * 2
      const r = 0.15 + rnd() * 0.75
      return { key: i, x: Math.cos(a) * r, z: Math.sin(a) * r, w: 0.08 + rnd() * 0.1, h: 0.1 + rnd() * (r < 0.35 ? 0.7 : 0.35) }
    })
  }, [quality])
  useFrame((_, dt) => {
    if (holo.current) holo.current.rotation.y += dt * 0.15
  })
  return (
    <Interactable id="centerpiece" position={[0, 0, -0.5]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.2, 1.3, 0.84, 32]} />
        <meshStandardMaterial color="#4a4d55" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.87, 0]} receiveShadow>
        <cylinderGeometry args={[1.4, 1.4, 0.06, 40]} />
        <meshStandardMaterial color="#15161a" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.905, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.25, 1.33, 48]} />
        <meshStandardMaterial color="#000" emissive={AMBER} emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.905, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.0, 40]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={0.5} transparent opacity={0.7} toneMapped={false} />
      </mesh>
      {/* rotating city hologram */}
      <group ref={holo} position={[0, 0.95, 0]}>
        {blocks.map((b) => (
          <group key={b.key} position={[b.x, b.h / 2, b.z]}>
            <mesh material={mat}>
              <boxGeometry args={[b.w, b.h, b.w]} />
            </mesh>
            <mesh material={solid}>
              <boxGeometry args={[b.w * 0.95, b.h * 0.98, b.w * 0.95]} />
            </mesh>
          </group>
        ))}
        {/* NOVACORE spire */}
        <mesh position={[0, 0.55, 0]} material={mat}>
          <cylinderGeometry args={[0.03, 0.09, 1.1, 6]} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.92, 0.95, 48]} />
          <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={2} toneMapped={false} side={2} />
        </mesh>
      </group>
      {/* projector cone (light shaft) */}
      <mesh position={[0, 1.45, 0]}>
        <cylinderGeometry args={[0.95, 1.0, 1.0, 32, 1, true]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={0.25} transparent opacity={0.08} depthWrite={false} side={2} />
      </mesh>
      {/* Hologram volume target (kept inside the rim so evidence on the rim stays aimable) */}
      <HitBox p={[0, 1.4, 0]} s={[1.6, 1.0, 1.6]} />
    </Interactable>
  )
}

function MonitorWall({ accent, lockdown, aura }: { accent: string; lockdown: boolean; aura: boolean }) {
  const texes = useMemo(() => {
    if (aura) return Array.from({ length: 8 }, (_, i) => screenTexture(['AURA', '▒▒▒▒▒▒▒', `watching ${i}`], MAGENTA, '#16031a'))
    if (lockdown) return Array.from({ length: 8 }, () => screenTexture(['LOCKDOWN', 'SEAL BREACH', 'stay put'], RED, '#1a0206', '!'))
    return [
      screenTexture(['GRID LOAD 87%', '▂▃▅▇▇▅▃'], CYAN, '#02121a', 'POWER'),
      screenTexture(['NOVACORE TOWER', 'floors 1-140'], AMBER, '#1a0f02', 'TARGET'),
      screenTexture(['drone traffic', '▃▅▂▇▃'], CYAN, '#02121a', 'SKY'),
      screenTexture(['ops online: 4', 'nyx · vex · ghost'], '#3dff9a', '#021a0e', 'PHANTOM'),
      screenTexture(['AURA uptime', '99.9999%'], MAGENTA, '#16031a', 'AURA'),
      screenTexture(['sector 7 blackout', 'sector 9 blackout'], AMBER, '#1a0f02', 'NEWS'),
      screenTexture(['encrypted feed', '▒▓▒░▒▓▒'], CYAN, '#02121a', 'INTERCEPT'),
      screenTexture(['street cams', 'patrols: 12'], CYAN, '#02121a', 'CITY'),
    ]
  }, [lockdown, aura])
  return (
    <group>
      <B p={[0, 2.6, -6.97]} s={[7.4, 2.1, 0.08]} c="#0c0d10" metal={0.6} rough={0.4} />
      {texes.map((t, i) => (
        <Panel key={i} p={[-2.7 + (i % 4) * 1.8, 3.1 - Math.floor(i / 4) * 1.0, -6.92]} s={[1.7, 0.92]} map={t} intensity={1.1} />
      ))}
      <B p={[0, 1.52, -6.93]} s={[7.4, 0.03, 0.03]} c="#000" e={accent} ei={2} cast={false} />
      {/* low cabinet between comm hub and terminal-2 (evidence-6 sits on it) */}
      <B p={[0, 0.45, -6.6]} s={[1.6, 0.9, 0.6]} c="#2a2b30" metal={0.5} rough={0.5} />
      <B p={[0, 0.5, -6.295]} s={[1.4, 0.02, 0.01]} c="#000" e={AMBER} ei={1} cast={false} />
    </group>
  )
}

function TechBench() {
  return (
    <group>
      <B p={[-7.55, 0.88, -3]} s={[0.9, 0.05, 4.0]} c="#3a3229" rough={0.7} />
      {[-4.85, -1.15].map((z) => (
        <B key={z} p={[-7.55, 0.43, z]} s={[0.8, 0.86, 0.08]} c="#1a1b1f" metal={0.7} />
      ))}
      <B p={[-7.95, 1.9, -3]} s={[0.1, 1.6, 3.8]} c="#2a2c31" metal={0.4} />
      {/* pegboard tools */}
      {Array.from({ length: 10 }, (_, i) => (
        <B key={i} p={[-7.88, 1.6 + (i % 3) * 0.3, -4.6 + i * 0.35]} s={[0.03, 0.18, 0.05]} c={i % 2 ? '#8a8d95' : AMBER} metal={0.9} rough={0.3} />
      ))}
      {/* half-built drone */}
      <group position={[-7.55, 0.95, -2.5]}>
        <B p={[0, 0.04, 0]} s={[0.25, 0.08, 0.25]} c="#2b2e36" metal={0.7} />
        {[0, 1, 2, 3].map((i) => (
          <B key={i} p={[Math.cos(i * 1.57 + 0.78) * 0.22, 0.05, Math.sin(i * 1.57 + 0.78) * 0.22]} s={[0.12, 0.015, 0.12]} c="#111" e={CYAN} ei={0.4} />
        ))}
      </group>
      <B p={[-7.6, 0.95, -4.6]} s={[0.35, 0.12, 0.25]} c="#1d2026" e={AMBER} ei={0.15} />
      <B p={[-7.55, 2.85, -3]} s={[0.4, 0.04, 3.6]} c="#000" e="#fff1d6" ei={1.4} cast={false} />
    </group>
  )
}

function RecordsCabinet({ warm }: { warm: string }) {
  return (
    <Interactable id="archive" position={[-7.65, 0, 2.5]} rotation={[0, Math.PI / 2, 0]}>
      {[-0.8, 0, 0.8].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <B p={[0, 0.95, 0]} s={[0.78, 1.9, 0.7]} c="#3b3d38" metal={0.6} rough={0.45} />
          {[0.3, 0.72, 1.14, 1.56].map((y) => (
            <group key={y}>
              <B p={[0, y, 0.355]} s={[0.7, 0.36, 0.02]} c="#4a4c46" metal={0.6} rough={0.4} />
              <B p={[0, y + 0.08, 0.37]} s={[0.22, 0.03, 0.03]} c="#999" metal={1} rough={0.2} />
              <B p={[0, y - 0.05, 0.367]} s={[0.16, 0.07, 0.005]} c="#e9e4d6" e={warm} ei={0.15} cast={false} />
            </group>
          ))}
        </group>
      ))}
      <Sign p={[0, 2.05, 0.2]} text="RECORDS" color={AMBER} w={0.9} h={0.22} />
      <HitBox p={[0, 1.05, 0.3]} s={[2.4, 1.5, 0.2]} />
    </Interactable>
  )
}

function CommHub({ accent }: { accent: string }) {
  const wave = useMemo(() => screenTexture(['∿∿∿∿∿∿∿∿∿∿', 'FREQ 147.300', 'PHANTOM-NET'], accent, '#02121a'), [accent])
  const dish = useRef<Group>(null)
  useFrame((_, dt) => {
    if (dish.current) dish.current.rotation.y += dt * 0.4
  })
  return (
    <Interactable id="comm" position={[-2.2, 0, -6.5]}>
      <B p={[0, 0.45, 0]} s={[0.9, 0.9, 0.6]} c="#2a2c31" metal={0.6} rough={0.4} />
      <B p={[0, 1.08, 0.04]} s={[0.76, 0.36, 0.44]} c="#1e2025" metal={0.7} rough={0.3} />
      <Panel p={[-0.08, 1.1, 0.265]} s={[0.46, 0.26]} map={wave} intensity={1.4} />
      <CommLed p={[0.27, 1.16, 0.27]} />
      <B p={[0.27, 1.02, 0.27]} s={[0.07, 0.07, 0.02]} c="#555" metal={0.9} />
      {/* antenna mast + rotating dish */}
      <B p={[0.3, 2.3, -0.2]} s={[0.05, 2.5, 0.05]} c="#777" metal={1} rough={0.3} />
      <group ref={dish} position={[0.3, 3.3, -0.2]}>
        <mesh rotation={[Math.PI / 2.4, 0, 0]} position={[0, 0, 0.12]}>
          <coneGeometry args={[0.3, 0.12, 20, 1, true]} />
          <meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} side={2} />
        </mesh>
      </group>
      <mesh position={[0.3, 3.62, -0.2]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color="#000" emissive={RED} emissiveIntensity={3} toneMapped={false} />
      </mesh>
      <HitBox p={[0, 1.05, 0.05]} s={[1.0, 0.9, 0.75]} />
    </Interactable>
  )
}

function Offices({ accent }: { accent: string }) {
  const cams = useMemo(() => [0, 1, 2].map((i) => screenTexture([`CAM 0${i + 1}`, '▒▒░░▒▒░'], '#9adfff', '#05080c')), [])
  return (
    <group>
      {/* glass partition x 4.5 with doorways z −4.4..−3.2 and 1.0..2.2 */}
      <Glass p={[4.5, 1.4, -5.7]} s={[0.05, 2.8, 2.6]} />
      <Glass p={[4.5, 1.4, -1.1]} s={[0.05, 2.8, 4.2]} />
      <Glass p={[4.5, 1.4, 4.6]} s={[0.05, 2.8, 4.8]} />
      <Glass p={[6.25, 1.4, -1.0]} s={[3.5, 2.8, 0.05]} />
      {[-7, -4.4, -3.2, 1.0, 2.2, 7].map((z) => (
        <B key={z} p={[4.5, 1.4, z]} s={[0.08, 2.8, 0.08]} c="#2c2e33" metal={0.8} />
      ))}
      <B p={[4.5, 0.03, 0]} s={[0.1, 0.06, 14]} c="#2c2e33" metal={0.8} />
      <Sign p={[4.42, 2.6, -3.8]} r={[0, -Math.PI / 2, 0]} text="SECURITY" color={accent} w={1.0} h={0.24} />
      <Sign p={[4.42, 2.6, 1.6]} r={[0, -Math.PI / 2, 0]} text="DIRECTOR" color={AMBER} w={1.0} h={0.24} />

      {/* security desk along the right wall */}
      <B p={[7.55, 0.88, -5]} s={[0.9, 0.05, 3.0]} c="#2a2c31" metal={0.6} rough={0.4} />
      <B p={[7.55, 0.43, -5]} s={[0.85, 0.86, 2.9]} c="#1b1c20" metal={0.5} />
      {cams.map((t, i) => (
        <group key={i}>
          <B p={[7.98, 2.0, -6.0 + i * 1.0]} s={[0.04, 0.55, 0.9]} c="#0c0d10" />
          <Panel p={[7.95, 2.0, -6.0 + i * 1.0]} r={[0, -Math.PI / 2, 0]} s={[0.84, 0.5]} map={t} intensity={1} />
        </group>
      ))}

      {/* director's desk + chair */}
      <B p={[6.9, 0.88, 4]} s={[0.9, 0.06, 2.0]} c="#4a3524" rough={0.5} metal={0.2} />
      <B p={[6.95, 0.43, 4]} s={[0.7, 0.86, 1.9]} c="#2e2218" rough={0.6} />
      <B p={[7.65, 0.5, 4]} s={[0.5, 0.1, 0.5]} c="#1a1a1e" />
      <B p={[7.88, 0.95, 4]} s={[0.08, 0.8, 0.5]} c="#1a1a1e" />
      <B p={[7.98, 2.0, 4]} s={[0.04, 1.0, 1.6]} c="#2a1f18" />
      <Sign p={[7.95, 2.0, 4]} r={[0, -Math.PI / 2, 0]} text="PHANTOM" color={AMBER} w={1.4} h={0.5} intensity={0.9} />
      {/* plant */}
      <mesh position={[7.5, 0.3, 6.4]}>
        <cylinderGeometry args={[0.22, 0.18, 0.6, 12]} />
        <meshStandardMaterial color="#2a2a2e" />
      </mesh>
      <mesh position={[7.5, 0.95, 6.4]}>
        <icosahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color="#1f4a2a" roughness={0.9} />
      </mesh>

      {/* crates by the lift (evidence-5 on top) */}
      <B p={[-7.5, 0.5, 5.6]} s={[1.0, 1.0, 1.0]} c="#4a4030" rough={0.9} />
      <B p={[-7.45, 0.35, 4.6]} s={[0.7, 0.7, 0.7]} c="#3f3628" rough={0.9} />
      <B p={[-6.99, 0.7, 5.6]} s={[0.01, 0.2, 0.6]} c="#000" e={AMBER} ei={0.6} cast={false} />
    </group>
  )
}
