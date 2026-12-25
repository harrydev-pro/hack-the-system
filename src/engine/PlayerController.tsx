import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Euler, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three'
import { services } from '../services'
import { useGame } from '../state/gameStore'
import { isUiBlocking, useMission } from '../state/missionStore'
import { getColliders, resolveCircle } from './colliders'
import { interactIdOf, interactables, occluders } from './Interactable'
import { isTouchDevice } from './device'
import { requestLock } from './pointerLock'
import { touchInput } from './touchInput'

const EYE = 1.65
const RADIUS = 0.32
const SPEED = 3.2
const GRAVITY = -18
const JUMP = 5.2
const REACH = 2.6
const MAX_PITCH = Math.PI / 2 - 0.05

export interface Spawn {
  position: [number, number]
  yaw: number
}

/** First-person controller: pointer-lock mouse look, WASD + jump, collision, interaction ray. */
export function PlayerController({ spawn }: { spawn: Spawn }) {
  const { camera, gl } = useThree()
  const keys = useRef(new Set<string>())
  const look = useRef({ yaw: spawn.yaw, pitch: 0 })
  const vel = useRef({ y: 0 })
  const feetY = useRef(0)
  const stepDist = useRef(0)
  const ray = useRef(new Raycaster())
  const center = useRef(new Vector2(0, 0))
  const settings = useGame((s) => s.settings)

  // Spawn.
  useEffect(() => {
    camera.position.set(spawn.position[0], EYE, spawn.position[1])
    look.current = { yaw: spawn.yaw, pitch: 0 }
  }, [camera, spawn])

  useEffect(() => {
    const cam = camera as PerspectiveCamera
    cam.fov = settings.fov
    cam.near = 0.05
    cam.updateProjectionMatrix()
  }, [camera, settings.fov])

  // Input.
  useEffect(() => {
    const canvas = gl.domElement
    const locked = () => document.pointerLockElement === canvas

    const onMouseMove = (e: MouseEvent) => {
      // Pointer lock normally; click-and-drag fallback where the browser refuses the lock (e.g. embedded frames).
      const dragging = !locked() && (e.buttons & 1) === 1 && e.target === canvas && !isUiBlocking(useMission.getState())
      if (!locked() && !dragging) return
      const s = useGame.getState().settings
      const k = 0.0022 * s.mouseSensitivity
      look.current.yaw -= e.movementX * k
      look.current.pitch -= e.movementY * k * (s.invertY ? -1 : 1)
      look.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, look.current.pitch))
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const b = useGame.getState().settings.keybindings
      const m = useMission.getState()
      if (e.code === b.interact && !isUiBlocking(m) && m.focus) {
        services.audio.playSfx('click')
        m.interact(m.focus.id)
        return
      }
      if (e.code === b.pause && !locked() && m.status === 'active' && !isUiBlocking(m) && !m.paused) {
        m.setPaused(true)
        return
      }
      keys.current.add(e.code)
    }
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code)
    const onClick = () => {
      // Phones use the on-screen controls; mouse capture does not apply.
      if (isTouchDevice()) return
      if (!isUiBlocking(useMission.getState()) && !locked()) requestLock(canvas)
    }
    const onLockChange = () => {
      const m = useMission.getState()
      if (!locked()) {
        keys.current.clear()
        // Browser released the lock (Escape) during free play → pause.
        if (m.status === 'active' && !isUiBlocking(m)) m.setPaused(true)
      }
    }
    const onBlur = () => keys.current.clear()

    document.addEventListener('mousemove', onMouseMove)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    canvas.addEventListener('click', onClick)
    document.addEventListener('pointerlockchange', onLockChange)
    return () => {
      document.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      canvas.removeEventListener('click', onClick)
      document.removeEventListener('pointerlockchange', onLockChange)
    }
  }, [gl])

  // Release the mouse whenever an overlay opens.
  useEffect(
    () =>
      useMission.subscribe((s, prev) => {
        if (isUiBlocking(s) && !isUiBlocking(prev) && document.pointerLockElement) document.exitPointerLock()
      }),
    [],
  )

  const fwd = useRef(new Vector3())
  const right = useRef(new Vector3())
  const euler = useRef(new Euler(0, 0, 0, 'YXZ'))

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const m = useMission.getState()
    m.tick(dt * 1000)
    const blocked = isUiBlocking(m)

    // Touch look: consume the drag accumulated since the last frame.
    if (touchInput.look.dx || touchInput.look.dy) {
      if (!blocked) {
        const s = useGame.getState().settings
        const tk = 0.0045 * s.mouseSensitivity
        look.current.yaw -= touchInput.look.dx * tk
        look.current.pitch -= touchInput.look.dy * tk * (s.invertY ? -1 : 1)
        look.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, look.current.pitch))
      }
      touchInput.look.dx = 0
      touchInput.look.dy = 0
    }

    euler.current.set(look.current.pitch, look.current.yaw, 0)
    camera.quaternion.setFromEuler(euler.current)

    const b = useGame.getState().settings.keybindings
    const k = keys.current
    let mx = 0
    let mz = 0
    if (!blocked) {
      if (k.has(b.forward)) mz += 1
      if (k.has(b.backward)) mz -= 1
      if (k.has(b.right)) mx += 1
      if (k.has(b.left)) mx -= 1
      // Analog joystick (screen-up = forward).
      mx += touchInput.move.x
      mz -= touchInput.move.y
    }
    const yaw = look.current.yaw
    fwd.current.set(-Math.sin(yaw), 0, -Math.cos(yaw))
    right.current.set(Math.cos(yaw), 0, -Math.sin(yaw))
    // Normalise only above 1 so a half-pushed joystick walks slowly.
    const len = Math.max(1, Math.hypot(mx, mz))
    const dx = ((fwd.current.x * mz + right.current.x * mx) / len) * SPEED * dt
    const dz = ((fwd.current.z * mz + right.current.z * mx) / len) * SPEED * dt

    const [nx, nz] = resolveCircle(camera.position.x + dx, camera.position.z + dz, RADIUS, getColliders())
    const moved = Math.hypot(nx - camera.position.x, nz - camera.position.z)
    camera.position.x = nx
    camera.position.z = nz

    // Vertical: gravity + jump, ground at y = 0.
    const grounded = feetY.current <= 0.0001
    if (!blocked && grounded && (k.has(b.jump) || touchInput.jump)) vel.current.y = JUMP
    vel.current.y += GRAVITY * dt
    feetY.current = Math.max(0, feetY.current + vel.current.y * dt)
    if (feetY.current === 0) vel.current.y = 0
    const bob = grounded && moved > 0.0005 ? Math.sin(performance.now() / 110) * 0.025 : 0
    camera.position.y = EYE + feetY.current + bob

    if (grounded && moved > 0) {
      stepDist.current += moved
      if (stepDist.current > 0.6) {
        stepDist.current = 0
        services.audio.playSfx('footstep')
      }
    }

    // Interaction ray.
    if (blocked) return
    ray.current.setFromCamera(center.current, camera)
    ray.current.far = REACH
    const hits = ray.current.intersectObjects([...interactables, ...occluders], true)
    m.setFocus(hits.length ? interactIdOf(hits[0].object) : null)
  })

  return null
}
