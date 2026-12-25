import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { FogExp2, RepeatWrapping, type Group } from 'three'
import { useGame } from '../state/gameStore'
import { cityTexture } from './textures'

/** Cinematic slow fly-over of the Neo-Lattice skyline behind every menu screen. */
export default function MenuBackdrop() {
  const quality = useGame((s) => s.settings.graphics)
  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={quality === 'high' ? [1, 1.5] : [0.75, 1]}
        camera={{ fov: 55, position: [0, 14, 40], near: 0.1, far: 400 }}
        onCreated={({ scene }) => {
          scene.fog = new FogExp2('#090616', 0.012)
        }}
        style={{ background: 'linear-gradient(#0b0620, #05060d)' }}
      >
        <Skyline />
      </Canvas>
      <div className="absolute inset-0 bg-gradient-to-r from-void/90 via-void/40 to-transparent" />
    </div>
  )
}

function Skyline() {
  const group = useRef<Group>(null)
  const towers = useMemo(() => {
    let s = 3
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: 120 }, (_, i) => {
      const r = 20 + rnd() * 110
      const a = rnd() * Math.PI * 2
      const w = 3 + rnd() * 7
      const h = 8 + rnd() * 70
      const tex = cityTexture(1 + (i % 4)).clone()
      tex.wrapS = tex.wrapT = RepeatWrapping
      tex.repeat.set(Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 22)))
      tex.needsUpdate = true
      return { i, x: Math.cos(a) * r, z: Math.sin(a) * r, w, h, tex }
    })
  }, [])

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime * 0.03
    camera.position.set(Math.cos(t) * 60, 22 + Math.sin(t * 2) * 4, Math.sin(t) * 60)
    camera.lookAt(0, 18, 0)
    if (group.current) group.current.rotation.y = clock.elapsedTime * 0.05
  })

  return (
    <>
      <ambientLight intensity={0.2} />
      <gridHelper args={[400, 80, '#ff2bd6', '#1b1240']} position={[0, 0.01, 0]} />
      {towers.map((t) => (
        <mesh key={t.i} position={[t.x, t.h / 2, t.z]}>
          <boxGeometry args={[t.w, t.h, t.w]} />
          <meshStandardMaterial color="#06070c" emissive="#ffffff" emissiveMap={t.tex} emissiveIntensity={1} />
        </mesh>
      ))}
      {/* NOVACORE spire + AURA crown */}
      <mesh position={[0, 45, 0]}>
        <cylinderGeometry args={[2, 7, 90, 8]} />
        <meshStandardMaterial color="#0b1020" metalness={0.8} roughness={0.3} />
      </mesh>
      <group ref={group} position={[0, 95, 0]}>
        <mesh>
          <octahedronGeometry args={[6]} />
          <meshBasicMaterial color="#2f8bff" wireframe />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[3.5]} />
          <meshBasicMaterial color="#ff2bd6" toneMapped={false} />
        </mesh>
      </group>
    </>
  )
}
