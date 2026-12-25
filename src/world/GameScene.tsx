import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect } from 'react'
import { ACESFilmicToneMapping, FogExp2 } from 'three'
import { PlayerController } from '../engine/PlayerController'
import { services } from '../services'
import { useGame } from '../state/gameStore'
import { useMission } from '../state/missionStore'
import { HIDEOUT_SPAWN, Hideout } from './environments/Hideout'

/** Mounts the 3D world for the active mission's environment. */
export function GameScene() {
  const env = useMission((s) => s.mission?.environment)
  const quality = useGame((s) => s.settings.graphics)
  const dpr: [number, number] = quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.25] : [1, 2]

  useEffect(() => {
    services.audio.startAmbience(env ?? 'hideout')
    services.audio.startMusic('explore')
    return () => {
      services.audio.stopAmbience()
      services.audio.stopMusic()
    }
  }, [env])

  return (
    <Canvas
      shadows={quality === 'high'}
      dpr={dpr}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ fov: 75, near: 0.05, far: 250, position: [0, 1.65, 2.2] }}
      onCreated={(state) => {
        const { gl, scene } = state
        if (import.meta.env.DEV) Object.assign((window as unknown as { __hts: object }).__hts ?? {}, { r3f: state })
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1.1
        scene.fog = new FogExp2('#070912', 0.02)
      }}
      style={{ position: 'absolute', inset: 0, background: '#05060d' }}
    >
      <Suspense fallback={null}>
        {env === 'hideout' && (
          <>
            <Hideout quality={quality} />
            <PlayerController spawn={HIDEOUT_SPAWN} />
          </>
        )}
      </Suspense>
    </Canvas>
  )
}
