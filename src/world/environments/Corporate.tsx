import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, DoubleSide, InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, type Group } from 'three'
import type { GraphicsQuality } from '../../core/types'
import { box, setColliders } from '../../engine/colliders'
import { Interactable, Occluder } from '../../engine/Interactable'
import type { Spawn } from '../../engine/PlayerController'
import { B, HitBox, Panel } from '../primitives'
import { logoTexture, noiseTexture, screenTexture } from '../textures'
import { AlarmLight, Beacon, CommLed, Evidence, Glass, GREEN, MAGENTA, RED, Sign, SlidingDoor, Terminal, useFacility, type Theme } from './Facility'

/*
 * NOVACORE facility. x −8..8, z −8..8. Lobby z −1..8 (height 4.5), server hall z −8..−1 behind a partition
 * at z −1 with a 3 m opening (x −1.5..1.5). Spawn (0, 7) facing −z.
 *   lobby:   NOVACORE logo hologram (centerpiece) at (0, 3.0); reception desk x −6..−3, z 4.2 with
 *            terminal-1 on it facing +z; waiting area right of the entrance; service exit (exit) in the
 *            left wall at z 1.2, facing +x.
 *   offices: glass wall at x 4 (doorways z 2.2..3.3 and 4.6..5.7). Executive office z −1..4 with terminal-4
 *            on the desk at x 7.2, z 1; security office z 4..8 with terminal-3 (security console) at x 7.2, z 6.3.
 *   servers: rack rows at x ±2.5 and ±5.5 (z −7..−2.5); terminal-2 at the end of the centre aisle (0, −7.3);
 *            records server (archive) at (−4, −7.4); Phantom relay (comm) at (4, −7.3).
 * Evidence: 1 reception desk, 2 executive desk, 3 security desk, 4 lobby side table (2.6, 6.3),
 * 5 cart in the centre aisle (1.1, −4.2), 6 crate in the left aisle (−4, −2.6).
 * Lockdown drops red shutters over the windows and the office glass (never over a doorway) and turns lights red.
 */
export const CORPORATE_SPAWN: Spawn = { position: [0, 7], yaw: 0 }

const H = 4.5
const BLUE = '#3aa8ff'
const THEME: Theme = { accent: BLUE, accent2: '#9fe0ff', screenBg: '#020a16', body: '#d9dee6', trim: '#2a3240' }
const RACK_X = [-5.5, -2.5, 2.5, 5.5]

export function Corporate({ quality }: { quality: GraphicsQuality }) {
  const { exitOpen, lockdown, aura } = useFacility()

  useEffect(() => {
    setColliders([
      box(0, -8.1, 16.4, 0.2),
      box(0, 8.1, 16.4, 0.2),
      box(8.1, 0, 0.2, 16.4),
      box(-8.1, -3.7, 0.2, 8.8), // left wall below the exit (z −8..0.6)
      box(-8.1, 4.95, 0.2, 6.3), // left wall above the exit (z 1.8..8)
      box(-8.9, 1.2, 0.2, 1.6), // exit corridor end
      box(-8.5, 0.5, 0.8, 0.1),
      box(-8.5, 1.9, 0.8, 0.1),
      // partition between lobby and server hall
      box(-4.75, -1, 6.5, 0.2),
      box(4.75, -1, 6.5, 0.2),
      // office glass + divider
      box(4, 0.6, 0.14, 3.2),
      box(4, 3.95, 0.14, 1.3),
      box(4, 6.85, 0.14, 2.3),
      box(6, 4, 4, 0.14),
      // furniture
      box(-4.5, 4.2, 3.0, 0.8), // reception desk
      box(0, 3, 1.6, 1.6), // hologram plinth
      box(7.2, 1, 0.9, 2.0), // executive desk
      box(7.75, 1, 0.5, 0.6), // exec chair
      box(7.3, 6.3, 0.9, 2.2), // security desk
      box(2.6, 6.3, 0.6, 0.6), // side table
      box(4.0 - 1.6, 7.6, 2.4, 0.6), // waiting bench (x 1.2..3.6)
      ...RACK_X.map((x) => box(x, -4.75, 0.7, 4.5)),
      box(0, -7.55, 0.9, 0.6), // terminal-2
      box(-4, -7.6, 1.0, 0.7), // archive
      box(4, -7.55, 0.8, 0.7), // comm
      box(1.1, -4.2, 0.6, 0.9), // cart
      box(-4, -2.6, 0.6, 0.6), // crate
      ...(exitOpen ? [] : [box(-8.0, 1.2, 0.3, 1.3)]),
    ])
  }, [exitOpen])

  const floorTex = useMemo(() => noiseTexture('#cfd5de', 5, 256, 6), [])
  const wallTex = useMemo(() => noiseTexture('#d6dbe3', 6, 256, 4), [])
  const accent = aura ? MAGENTA : lockdown ? RED : BLUE
  const strip = lockdown ? '#ff6060' : '#eef4ff'

  return (
    <group>
      <Lighting quality={quality} lockdown={lockdown} aura={aura} />
      <Occluder>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial map={floorTex} color="#ffffff" roughness={0.15} metalness={0.25} />
        </mesh>
        {/* lighter lobby floor overlay */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 3.5]} receiveShadow>
          <planeGeometry args={[16, 9]} />
          <meshStandardMaterial color="#c9ced8" roughness={0.12} metalness={0.3} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, 0]}>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial color="#e6eaf0" roughness={0.9} />
        </mesh>
        <B p={[0, H / 2, -8.1]} s={[16.4, H, 0.2]} map={wallTex} />
        <B p={[8.1, H / 2, 0]} s={[0.2, H, 16.4]} map={wallTex} />
        {/* front wall with windows */}
        <B p={[0, 0.5, 8.1]} s={[16.4, 1.0, 0.2]} map={wallTex} />
        <B p={[0, 3.9, 8.1]} s={[16.4, 1.2, 0.2]} map={wallTex} />
        {[-8.1, -2.7, 2.7, 8.1].map((x) => (
          <B key={x} p={[x, 2.15, 8.1]} s={[0.6, 2.3, 0.2]} map={wallTex} />
        ))}
        {/* left wall with service exit opening (z 0.6..1.8) */}
        <B p={[-8.1, H / 2, -3.7]} s={[0.2, H, 8.8]} map={wallTex} />
        <B p={[-8.1, H / 2, 4.9]} s={[0.2, H, 6.2]} map={wallTex} />
        <B p={[-8.1, 3.45, 1.2]} s={[0.2, 2.1, 1.2]} map={wallTex} />
        <B p={[-8.5, 1.2, 0.5]} s={[0.8, 2.4, 0.1]} c="#5a6070" />
        <B p={[-8.5, 1.2, 1.9]} s={[0.8, 2.4, 0.1]} c="#5a6070" />
        <B p={[-8.95, 1.2, 1.2]} s={[0.1, 2.4, 1.5]} c="#3a404c" />
        <B p={[-8.5, 2.45, 1.2]} s={[0.9, 0.1, 1.5]} c="#3a404c" />
        {/* partition (opening x −1.5..1.5, header above 3 m) */}
        <B p={[-4.75, H / 2, -1]} s={[6.5, H, 0.2]} map={wallTex} />
        <B p={[4.75, H / 2, -1]} s={[6.5, H, 0.2]} map={wallTex} />
        <B p={[0, 3.75, -1]} s={[3, 1.5, 0.2]} map={wallTex} />
        {/* server hall: dark ceiling panel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H - 0.01, -4.5]}>
          <planeGeometry args={[16, 7]} />
          <meshStandardMaterial color="#1a1f28" roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, -4.5]}>
          <planeGeometry args={[16, 7]} />
          <meshStandardMaterial color="#1c222c" roughness={0.4} metalness={0.5} />
        </mesh>
      </Occluder>

      {/* city glow through the windows */}
      <mesh position={[0, 2.15, 8.3]}>
        <planeGeometry args={[16, 2.4]} />
        <meshStandardMaterial color="#000" emissive="#4a6aa8" emissiveIntensity={0.6} />
      </mesh>
      <Glass p={[0, 2.15, 8.08]} s={[16, 2.3, 0.04]} tint="#a8c8ff" opacity={0.12} />
      {/* ceiling light panels */}
      {[-3, 0, 3].map((x) =>
        [1.5, 5].map((z) => <B key={`${x}${z}`} p={[x, H - 0.03, z]} s={[2, 0.04, 0.6]} c="#000" e={strip} ei={lockdown ? 0.8 : 1.4} cast={false} />),
      )}
      {[-4, 0, 4].map((x) => (
        <B key={x} p={[x, H - 0.05, -4.5]} s={[0.3, 0.04, 6]} c="#000" e={lockdown ? '#ff4040' : '#7fc0ff'} ei={1.5} cast={false} />
      ))}
      <B p={[0, 0.02, -0.88]} s={[16, 0.03, 0.03]} c="#000" e={accent} ei={2} cast={false} />
      <Sign p={[0, 3.25, -0.89]} text="SERVER HALL  ·  AUTHORISED ONLY" color={accent} w={2.6} h={0.3} />

      {lockdown && (
        <>
          <Beacon p={[0, H - 0.05, 2]} r={[Math.PI, 0, 0]} />
          <Beacon p={[0, H - 0.05, -4.5]} r={[Math.PI, 0, 0]} />
          <Beacon p={[-7.9, 2.7, 1.2]} r={[0, 0, -Math.PI / 2]} />
        </>
      )}

      <LogoHologram accent={accent} aura={aura} />
      <Reception accent={accent} />
      <Offices accent={accent} />
      <ServerHall quality={quality} lockdown={lockdown} aura={aura} />
      <Shutters down={lockdown} />

      <Terminal n={1} p={[-4.5, 0.95, 4.25]} rotY={0} theme={THEME} variant="monitor" title="RECEPTION" lines={['VISITOR LOG', '08:02  K. Ashe', '08:15  courier', '> badge check_']} />
      <Terminal n={2} p={[0, 0, -7.55]} rotY={0} theme={THEME} variant="console" title="ROW CONTROL" lines={['RACKS 01-48  OK', 'temp 21.4°C', 'AURA load 74%', '> diag_']} />
      <Terminal n={3} p={[7.4, 0.9, 6.7]} rotY={-Math.PI / 2} theme={THEME} variant="monitor" title="SECURITY" lines={['DOORS   LOCKED', 'CAMS    48/48', 'GUARDS  6', '> override_']} />
      <Terminal n={4} p={[7.3, 0.9, 1.4]} rotY={-Math.PI / 2} theme={THEME} variant="monitor" title="EXECUTIVE" lines={['K. ASHE // C-SUITE', 'PROJECT LATTICE', '> eyes only_']} />

      <Evidence n={1} p={[-3.4, 0.95, 4.45]} rotY={0} kind="paper" />
      <Evidence n={2} p={[6.9, 0.9, 0.4]} rotY={-Math.PI / 2} kind="datapad" color={BLUE} />
      <Evidence n={3} p={[7.0, 0.9, 5.6]} rotY={-Math.PI / 2} kind="paper" />
      <Evidence n={4} p={[2.6, 0.8, 6.3]} rotY={-Math.PI / 2} kind="datapad" color={BLUE} />
      <Evidence n={5} p={[1.1, 0.9, -4.2]} rotY={-Math.PI / 2} kind="chip" color={GREEN} />
      <Evidence n={6} p={[-4, 0.8, -2.4]} rotY={0} kind="datapad" color={BLUE} />

      {/* Service exit: left wall, facing into the lobby (+x) */}
      <SlidingDoor p={[-8.0, 0, 1.2]} rotY={Math.PI / 2} w={1.2} h={2.4} open={exitOpen} split={false} body="#8a93a3" frame="#4a5260" accent={lockdown ? RED : '#ffb020'}>
        <Sign p={[0, 2.85, 0.16]} text="SERVICE EXIT" color="#ffb020" w={1.0} h={0.24} />
      </SlidingDoor>
    </group>
  )
}

function Lighting({ quality, lockdown, aura }: { quality: GraphicsQuality; lockdown: boolean; aura: boolean }) {
  const shadows = quality === 'high'
  return (
    <>
      <ambientLight intensity={lockdown ? 0.4 : 0.55} color={lockdown ? '#a07070' : '#c8d4e8'} />
      <hemisphereLight args={[lockdown ? '#a05050' : '#e0ecff', '#303848', lockdown ? 0.5 : 0.8]} />
      <pointLight position={[0, 3.2, 3]} intensity={20} color={aura ? MAGENTA : BLUE} distance={8} decay={1.6} />
      {lockdown ? (
        <>
          <AlarmLight p={[0, 4.0, 3]} intensity={40} distance={16} />
          <AlarmLight p={[0, 3.6, -4.5]} intensity={30} distance={12} phase={1.6} />
          <pointLight position={[6, 3.4, 3]} intensity={8} color="#ffd0d0" distance={8} decay={1.6} />
        </>
      ) : (
        <>
          <pointLight position={[-2, 4.1, 4]} intensity={30} color="#f4f8ff" distance={16} decay={1.6} castShadow={shadows} shadow-mapSize={[1024, 1024]} />
          <pointLight position={[0, 3.8, -4.5]} intensity={26} color="#9cc8ff" distance={12} decay={1.6} />
          {quality !== 'low' && <pointLight position={[6, 3.6, 3]} intensity={20} color="#f0f4ff" distance={9} decay={1.6} />}
        </>
      )}
    </>
  )
}

function LogoHologram({ accent, aura }: { accent: string; aura: boolean }) {
  const g = useRef<Group>(null)
  const logo = useMemo(() => logoTexture(aura ? 'AURA' : 'NOVACORE', accent, aura ? 'i am awake' : 'tomorrow, optimised'), [accent, aura])
  useFrame(({ clock }, dt) => {
    if (g.current) {
      g.current.rotation.y += dt * (aura ? 1.2 : 0.4)
      g.current.position.y = 2.3 + Math.sin(clock.elapsedTime) * 0.06
    }
  })
  return (
    <Interactable id="centerpiece" position={[0, 0, 3]}>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.75, 0.8, 0.9, 32]} />
        <meshStandardMaterial color="#e8ecf2" metalness={0.3} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.91, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 32]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <torusGeometry args={[0.78, 0.02, 6, 48]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <group ref={g} position={[0, 2.3, 0]}>
        {/* stylised N-core: hexagonal prism + orbit + logo plates */}
        <mesh>
          <cylinderGeometry args={[0.45, 0.45, 0.9, 6]} />
          <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={1.4} wireframe toneMapped={false} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.42, 0.42, 0.86, 6]} />
          <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={0.4} transparent opacity={0.3} depthWrite={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2.3, 0, 0]}>
          <torusGeometry args={[0.85, 0.015, 6, 64]} />
          <meshStandardMaterial color="#000" emissive="#ffffff" emissiveIntensity={2} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.7, 0]}>
          <planeGeometry args={[1.8, 0.9]} />
          <meshBasicMaterial map={logo} transparent blending={AdditiveBlending} depthWrite={false} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.68, 0.7, 1.6, 32, 1, true]} />
        <meshStandardMaterial color="#000" emissive={accent} emissiveIntensity={0.25} transparent opacity={0.08} depthWrite={false} side={2} />
      </mesh>
      <HitBox p={[0, 1.3, 0]} s={[1.5, 1.6, 1.5]} />
    </Interactable>
  )
}

function Reception({ accent }: { accent: string }) {
  return (
    <group>
      {/* desk x −6..−3, z 3.8..4.6, top 0.95 */}
      <B p={[-4.5, 0.47, 4.2]} s={[3.0, 0.94, 0.8]} c="#eef1f5" metal={0.2} rough={0.25} />
      <B p={[-4.5, 0.96, 4.2]} s={[3.1, 0.04, 0.9]} c="#2a3240" metal={0.6} rough={0.2} />
      <B p={[-4.5, 0.5, 4.605]} s={[2.8, 0.04, 0.01]} c="#000" e={accent} ei={2} cast={false} />
      <Sign p={[-4.5, 0.72, 4.61]} text="NOVACORE" color={accent} w={1.2} h={0.28} intensity={1.2} />
      {/* back wall logo */}
      <B p={[-7.97, 2.4, 4.9]} s={[0.06, 1.2, 3.2]} c="#1a2230" />
      <Sign p={[-7.93, 2.4, 4.9]} r={[0, Math.PI / 2, 0]} text="NOVACORE · TOMORROW, OPTIMISED" color="#cfe6ff" w={3.0} h={0.9} intensity={1.0} />
      {/* waiting bench + side table */}
      <B p={[2.4, 0.25, 7.6]} s={[2.4, 0.5, 0.6]} c="#2a3240" rough={0.6} />
      <B p={[2.6, 0.39, 6.3]} s={[0.1, 0.78, 0.1]} c="#888" metal={0.9} />
      <B p={[2.6, 0.79, 6.3]} s={[0.6, 0.03, 0.6]} c="#eef1f5" metal={0.3} rough={0.2} />
      {/* planters */}
      {[
        [-7.4, 7.4],
        [7.4, -0.4],
      ].map(([x, z]) => (
        <group key={x} position={[x, 0, z]}>
          <B p={[0, 0.35, 0]} s={[0.6, 0.7, 0.6]} c="#eef1f5" />
          <mesh position={[0, 1.1, 0]}>
            <icosahedronGeometry args={[0.45, 0]} />
            <meshStandardMaterial color="#2a6a3a" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Offices({ accent }: { accent: string }) {
  return (
    <group>
      <Glass p={[4, 1.6, 0.6]} s={[0.05, 3.2, 3.2]} />
      <Glass p={[4, 1.6, 3.95]} s={[0.05, 3.2, 1.3]} />
      <Glass p={[4, 1.6, 6.85]} s={[0.05, 3.2, 2.3]} />
      <Glass p={[6, 1.6, 4]} s={[4, 3.2, 0.05]} />
      {[-1, 2.2, 3.3, 4.6, 5.7, 8].map((z) => (
        <B key={z} p={[4, 1.6, z]} s={[0.07, 3.2, 0.07]} c="#c9d0da" metal={0.8} rough={0.2} />
      ))}
      <B p={[4, 3.85, 3.5]} s={[0.2, 1.3, 9]} c="#d6dbe3" />
      <B p={[6, 3.85, 4]} s={[4, 1.3, 0.2]} c="#d6dbe3" />
      <Sign p={[3.92, 2.95, 2.75]} r={[0, -Math.PI / 2, 0]} text="EXECUTIVE" color={accent} w={1.0} h={0.22} />
      <Sign p={[3.92, 2.95, 5.15]} r={[0, -Math.PI / 2, 0]} text="SECURITY" color={accent} w={1.0} h={0.22} />
      {/* executive desk (x 6.75..7.65, z 0..2) + chair */}
      <B p={[7.2, 0.88, 1]} s={[0.9, 0.05, 2.0]} c="#1c222c" metal={0.6} rough={0.2} />
      <B p={[7.25, 0.43, 1]} s={[0.6, 0.86, 1.8]} c="#eef1f5" />
      <B p={[7.75, 0.5, 1]} s={[0.5, 0.1, 0.5]} c="#222" />
      <B p={[7.95, 1.0, 1]} s={[0.08, 0.9, 0.5]} c="#222" />
      <B p={[7.97, 2.2, 1]} s={[0.04, 1.2, 2.2]} c="#1a2230" />
      <Sign p={[7.94, 2.2, 1]} r={[0, -Math.PI / 2, 0]} text="Q4: +412%" color="#cfe6ff" w={2.0} h={1.0} intensity={0.9} />
      {/* security desk (x 6.85..7.75, z 5.2..7.4) */}
      <B p={[7.3, 0.88, 6.3]} s={[0.9, 0.05, 2.2]} c="#1c222c" metal={0.6} rough={0.2} />
      <B p={[7.35, 0.43, 6.3]} s={[0.7, 0.86, 2.1]} c="#2a3240" />
      {[0, 1, 2, 3].map((i) => (
        <Panel key={i} p={[7.97, 1.75 + Math.floor(i / 2) * 0.55, 5.6 + (i % 2) * 1.2]} r={[0, -Math.PI / 2, 0]} s={[1.0, 0.5]} map={screenTexture([`CAM ${12 + i}`, '▒▒░░▒▒░', 'REC ●'], '#9adfff', '#05080c')} intensity={0.9} />
      ))}
    </group>
  )
}

/** Rows of racks with instanced blinking LEDs, plus terminal-2's aisle props, archive and comm. */
function ServerHall({ quality, lockdown, aura }: { quality: GraphicsQuality; lockdown: boolean; aura: boolean }) {
  const leds = useRef<InstancedMesh>(null)
  const perSide = quality === 'low' ? 24 : 60
  const count = RACK_X.length * 2 * perSide
  // Basic material: instance colours multiply the base colour (they would not tint an emissive).
  const ledMat = useMemo(() => new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), [])
  const palette = useMemo(() => (aura ? [MAGENTA, '#ff7af0', '#ffffff'] : lockdown ? [RED, '#ff8040', RED] : [GREEN, '#3aa8ff', GREEN, '#ffb020']), [aura, lockdown])
  useEffect(() => {
    const m = leds.current
    if (!m) return
    const o = new Object3D()
    const c = new Color()
    let i = 0
    let s = 5
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (const x of RACK_X)
      for (const side of [-1, 1])
        for (let k = 0; k < perSide; k++) {
          o.position.set(x + side * 0.352, 0.3 + rnd() * 1.8, -6.9 + rnd() * 4.3)
          o.rotation.set(0, side * (Math.PI / 2), 0)
          o.updateMatrix()
          m.setMatrixAt(i, o.matrix)
          m.setColorAt(i, c.set(palette[Math.floor(rnd() * palette.length)]))
          i++
        }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [perSide, palette])
  // Blink by flickering the shared material and hiding a rotating slice of instances.
  useFrame(({ clock }) => {
    const m = leds.current
    if (!m) return
    ledMat.color.setScalar(2.2 + Math.sin(clock.elapsedTime * 9) * 0.8)
    m.count = count - Math.floor((Math.sin(clock.elapsedTime * 3) * 0.5 + 0.5) * count * 0.15)
  })
  const archiveTex = useMemo(() => screenTexture(['RECORDS SERVER', 'personnel / finance', 'project LATTICE', '> mount /archive_'], '#ffb020', '#1a0f02'), [])
  const relayTex = useMemo(() => screenTexture(['PHANTOM RELAY', 'piggyback: ON', 'carrier ▂▃▅▇'], GREEN, '#021a0e'), [])
  return (
    <group>
      {RACK_X.map((x) => (
        <group key={x}>
          <B p={[x, 1.1, -4.75]} s={[0.7, 2.2, 4.5]} c="#14181f" metal={0.7} rough={0.35} />
          {[-1, 1].map((side) => (
            <group key={side}>
              {Array.from({ length: 6 }, (_, k) => (
                <B key={k} p={[x + side * 0.351, 1.1, -6.6 + k * 0.75]} s={[0.005, 2.1, 0.03]} c="#2a303a" metal={0.9} cast={false} />
              ))}
            </group>
          ))}
          <B p={[x, 2.24, -4.75]} s={[0.72, 0.04, 4.5]} c="#000" e={lockdown ? RED : '#3aa8ff'} ei={1.2} cast={false} />
        </group>
      ))}
      <instancedMesh ref={leds} args={[undefined, ledMat, count]} frustumCulled={false}>
        <planeGeometry args={[0.03, 0.015]} />
      </instancedMesh>
      {/* cart in the centre aisle (evidence-5) */}
      <B p={[1.1, 0.88, -4.2]} s={[0.6, 0.04, 0.9]} c="#8a93a3" metal={0.8} rough={0.3} />
      <B p={[1.1, 0.45, -4.2]} s={[0.55, 0.04, 0.85]} c="#8a93a3" metal={0.8} rough={0.3} />
      <B p={[1.1, 0.45, -4.2]} s={[0.5, 0.86, 0.8]} c="#2a303a" metal={0.3} rough={0.6} />
      {/* crate in the left aisle (evidence-6) */}
      <B p={[-4, 0.4, -2.6]} s={[0.6, 0.8, 0.6]} c="#4a5260" metal={0.4} />
      {/* records server (archive), facing +z at the end of the left aisle */}
      <Interactable id="archive" position={[-4, 0, -7.6]}>
        <B p={[0, 1.1, 0]} s={[1.0, 2.2, 0.7]} c="#1a1f28" metal={0.7} rough={0.3} />
        <B p={[0, 1.1, 0.355]} s={[0.9, 2.1, 0.01]} c="#000" e="#ffb020" ei={0.3} cast={false} />
        <Panel p={[0, 1.3, 0.365]} s={[0.7, 0.42]} map={archiveTex} intensity={1.3} />
        {[0.5, 0.65, 0.8].map((y) => (
          <B key={y} p={[0, y, 0.365]} s={[0.8, 0.06, 0.01]} c="#2a303a" e="#ffb020" ei={0.4} cast={false} />
        ))}
        <HitBox p={[0, 1.15, 0.3]} s={[1.0, 1.4, 0.2]} />
      </Interactable>
      {/* Phantom relay (comm): a hacked box clipped to a crate at the end of the right aisle */}
      <Interactable id="comm" position={[4, 0, -7.55]}>
        <B p={[0, 0.45, 0]} s={[0.8, 0.9, 0.7]} c="#4a5260" metal={0.4} />
        <B p={[0, 1.08, 0.05]} s={[0.6, 0.36, 0.4]} c="#111418" metal={0.7} rough={0.3} />
        <Panel p={[-0.06, 1.1, 0.255]} s={[0.4, 0.24]} map={relayTex} intensity={1.4} />
        <CommLed p={[0.22, 1.16, 0.26]} />
        <B p={[0.2, 1.55, -0.05]} s={[0.02, 0.6, 0.02]} c="#999" metal={1} />
        <B p={[-0.3, 1.0, 0.36]} s={[0.02, 0.02, 0.4]} r={[0.6, 0, 0]} c="#ffb020" e="#ffb020" ei={0.5} cast={false} />
        <HitBox p={[0, 1.05, 0.05]} s={[0.9, 0.8, 0.8]} />
      </Interactable>
    </group>
  )
}

/** Red security shutters over the front windows and the office glass; they drop on lockdown. */
function Shutters({ down }: { down: boolean }) {
  const g = useRef<Group>(null)
  useFrame((_, dt) => {
    g.current?.children.forEach((c) => {
      const target = down ? c.userData.down : c.userData.up
      c.position.y += (target - c.position.y) * Math.min(1, dt * 3)
    })
  })
  const mat = useMemo(() => new MeshStandardMaterial({ color: '#5a1418', emissive: '#ff2020', emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.5 }), [])
  // [x, z, width, rotY, bottom, height]
  const items: [number, number, number, number, number, number][] = [
    [-5.4, 7.95, 4.8, 0, 1.0, 2.3],
    [0, 7.95, 4.8, 0, 1.0, 2.3],
    [5.4, 7.95, 4.8, 0, 1.0, 2.3],
    [3.9, 0.6, 3.2, Math.PI / 2, 0.9, 2.3],
    [3.9, 6.85, 2.3, Math.PI / 2, 0.9, 2.3],
  ]
  return (
    <group ref={g}>
      {items.map(([x, z, w, r, bottom, h], i) => {
        const downY = bottom + h / 2
        const upY = H + h / 2
        return (
          <group key={i} position={[x, down ? downY : upY, z]} rotation={[0, r, 0]} userData={{ down: downY, up: upY }}>
            <mesh material={mat}>
              <boxGeometry args={[w, h, 0.05]} />
            </mesh>
            {Array.from({ length: 6 }, (_, k) => (
              <B key={k} p={[0, -h / 2 + 0.2 + k * 0.38, 0.03]} s={[w, 0.03, 0.01]} c="#2a0808" cast={false} />
            ))}
          </group>
        )
      })}
    </group>
  )
}
