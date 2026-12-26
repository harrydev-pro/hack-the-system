import { Canvas, useThree } from '@react-three/fiber'
import { Suspense, useEffect, type ComponentType, useState } from 'react'
import { ACESFilmicToneMapping, Color, FogExp2 } from 'three'
import type { EnvironmentId, GraphicsQuality } from '../core/types'
import { PlayerController, type Spawn } from '../engine/PlayerController'
import { services } from '../services'
import { useGame } from '../state/gameStore'
import { useMission } from '../state/missionStore'
import { CORE_SPAWN, Core } from './environments/Core'
import { CORPORATE_SPAWN, Corporate } from './environments/Corporate'
import { DIGITAL_VAULT_SPAWN, DigitalVault } from './environments/DigitalVault'
import { HIDEOUT_SPAWN, Hideout } from './environments/Hideout'
import { PHANTOM_HQ_SPAWN, PhantomHQ } from './environments/PhantomHQ'

interface EnvEntry {
  Component: ComponentType<{ quality: GraphicsQuality }>
  spawn: Spawn
  /** Fog / clear colour and FogExp2 density. */
  fog: [string, number]
}

const ENVIRONMENTS: Record<EnvironmentId, EnvEntry> = {
  hideout: { Component: Hideout, spawn: HIDEOUT_SPAWN, fog: ['#070912', 0.02] },
  'phantom-hq': { Component: PhantomHQ, spawn: PHANTOM_HQ_SPAWN, fog: ['#0b0a0b', 0.02] },
  'digital-vault': { Component: DigitalVault, spawn: DIGITAL_VAULT_SPAWN, fog: ['#02030b', 0.012] },
  corporate: { Component: Corporate, spawn: CORPORATE_SPAWN, fog: ['#0d1422', 0.012] },
  core: { Component: Core, spawn: CORE_SPAWN, fog: ['#0a0410', 0.016] },
}

/** Keeps scene fog and the clear colour in step with the environment. */
function EnvFog({ color, density }: { color: string; density: number }) {
  const { scene, gl } = useThree()
  useEffect(() => {
    scene.fog = new FogExp2(color, density)
    scene.background = new Color(color)
    gl.setClearColor(color)
  }, [scene, gl, color, density])
  return null
}

/** Mounts the 3D world for the active mission's environment. */
export function GameScene() {
  const env = useMission((s) => s.mission?.environment)
  const quality = useGame((s) => s.settings.graphics)
  const dpr: [number, number] = quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.25] : [1, 2]
  const music = useMission((s) => s.mission?.music ?? 'explore')
  const entry = env ? ENVIRONMENTS[env] : undefined
  // While the player sits at the IDE the screen is covered, so stop rendering the world
  // (after the sit-down camera move finishes) to give the code sandboxes the CPU.
  const coding = useMission((s) => s.code !== null)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (!coding) return setPaused(false)
    let iv: ReturnType<typeof setInterval> | undefined
    const t = setTimeout(() => {
      setPaused(true)
      // The mission clock normally advances in the render loop; keep it running while paused.
      let last = performance.now()
      iv = setInterval(() => {
        const now = performance.now()
        useMission.getState().tick(Math.min(now - last, 1000))
        last = now
      }, 250)
    }, 1200)
    return () => {
      clearTimeout(t)
      clearInterval(iv)
    }
  }, [coding])

  useEffect(() => {
    services.audio.startAmbience(env ?? 'hideout')
    services.audio.startMusic(music)
    return () => {
      services.audio.stopAmbience()
      services.audio.stopMusic()
    }
  }, [env, music])

  return (
    <Canvas
      frameloop={paused ? 'never' : 'always'}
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
        {entry && (
          // Keyed by environment so switching remounts the world and re-runs the spawn.
          <group key={env}>
            <EnvFog color={entry.fog[0]} density={entry.fog[1]} />
            <entry.Component quality={quality} />
            <PlayerController spawn={entry.spawn} />
          </group>
        )}
      </Suspense>
    </Canvas>
  )
}
