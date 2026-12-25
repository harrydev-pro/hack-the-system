import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, BufferAttribute, RepeatWrapping, BufferGeometry, type MeshStandardMaterial, type Points } from 'three'
import type { GraphicsQuality } from '../../core/types'
import { cityTexture } from '../textures'

/** The rainy Neo-Lattice skyline seen through the hideout window (outside x < -5). */
export function HideoutCity({ quality }: { quality: GraphicsQuality }) {
  const buildings = useMemo(() => {
    let s = 7
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: 46 }, (_, i) => {
      const x = -16 - rnd() * 55
      const z = -45 + rnd() * 80
      const w = 4 + rnd() * 8
      const d = 4 + rnd() * 8
      const h = 25 + rnd() * 60
      const tex = cityTexture(1 + (i % 4)).clone()
      tex.wrapS = tex.wrapT = RepeatWrapping
      tex.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 25)))
      tex.needsUpdate = true
      return { key: i, x, z, w, d, h, tex }
    })
  }, [])
  const crown = useRef<MeshStandardMaterial>(null)
  useFrame(({ clock }) => {
    if (crown.current) crown.current.emissiveIntensity = 2 + Math.sin(clock.elapsedTime * 0.8) * 1.2
  })

  return (
    <group>
      {buildings.map((b) => (
        <mesh key={b.key} position={[b.x, b.h / 2 - 30, b.z]}>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial color="#07090f" emissive="#ffffff" emissiveMap={b.tex} emissiveIntensity={0.9} roughness={0.9} />
        </mesh>
      ))}
      {/* NOVACORE spire */}
      <mesh position={[-40, 25, -12]}>
        <cylinderGeometry args={[2.5, 6, 110, 8]} />
        <meshStandardMaterial color="#0a0e1a" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[-40, 82, -12]}>
        <octahedronGeometry args={[5]} />
        <meshStandardMaterial ref={crown} color="#000" emissive="#2f8bff" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      {/* Neon signs */}
      <mesh position={[-17.5, 6, -6]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[6, 1.6]} />
        <meshBasicMaterial color="#ff2bd6" toneMapped={false} />
      </mesh>
      <mesh position={[-20, 1.5, 4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3, 4]} />
        <meshBasicMaterial color="#22e4ff" toneMapped={false} />
      </mesh>
      <mesh position={[-24, 10, -20]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2, 7]} />
        <meshBasicMaterial color="#ffb020" toneMapped={false} />
      </mesh>
      {/* Sky glow */}
      <mesh position={[-90, 20, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[260, 120]} />
        <meshBasicMaterial color="#120a24" />
      </mesh>
      <Rain count={quality === 'low' ? 500 : quality === 'medium' ? 1400 : 2800} />
    </group>
  )
}

function Rain({ count }: { count: number }) {
  const ref = useRef<Points>(null)
  const geo = useMemo(() => {
    const g = new BufferGeometry()
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = -5.4 - Math.random() * 14
      pos[i * 3 + 1] = -6 + Math.random() * 16
      pos[i * 3 + 2] = -10 + Math.random() * 18
    }
    g.setAttribute('position', new BufferAttribute(pos, 3))
    return g
  }, [count])
  useFrame((_, dt) => {
    const attr = geo.getAttribute('position') as BufferAttribute
    const a = attr.array as Float32Array
    for (let i = 0; i < count; i++) {
      a[i * 3 + 1] -= dt * 14
      if (a[i * 3 + 1] < -6) a[i * 3 + 1] = 10
    }
    attr.needsUpdate = true
  })
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#9ad8ff" size={0.05} transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
    </points>
  )
}
