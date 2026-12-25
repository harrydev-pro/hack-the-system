import type { AudioService, SfxId } from '../interfaces'
import { playTrack, type Track } from './music'

/**
 * Procedural Web Audio implementation: every sound is synthesised at runtime, so Phase 1
 * ships with zero audio files. Replace with a file-based implementation (e.g. Howler.js)
 * behind the same AudioService interface once recorded assets exist.
 */
export class SynthAudioService implements AudioService {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private music!: GainNode
  private sfx!: GainNode
  private ambience: AudioNode[] = []
  private musicNodes: { stop: () => void } | null = null
  private volumes = { master: 0.8, music: 0.5, sfx: 0.8 }
  private noiseBuffer: AudioBuffer | null = null

  /** What the game asked to play, so it can start (or restart) once the browser allows audio. */
  private wantedMusic: Track | null = null
  private wantedAmbience: string | null = null

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    this.ctx = new Ctor()
    this.master = this.ctx.createGain()
    this.music = this.ctx.createGain()
    this.sfx = this.ctx.createGain()
    this.music.connect(this.master)
    this.sfx.connect(this.master)
    this.master.connect(this.ctx.destination)
    this.applyVolumes()
    const len = this.ctx.sampleRate * 2
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const d = this.noiseBuffer.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    // Start anything requested before audio was allowed.
    if (this.wantedAmbience) this.startAmbience(this.wantedAmbience)
    if (this.wantedMusic) this.startMusic(this.wantedMusic)
  }

  setVolumes(master: number, music: number, sfx: number): void {
    this.volumes = { master, music, sfx }
    this.applyVolumes()
  }

  private applyVolumes() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.volumes.master, t, 0.05)
    this.music.gain.setTargetAtTime(this.volumes.music * 0.9, t, 0.05)
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.05)
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0, slideTo?: number) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.sfx)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  private noise(dur: number, freq: number, gain: number, q = 1, delay = 0) {
    const ctx = this.ctx
    if (!ctx || !this.noiseBuffer) return
    const t = ctx.currentTime + delay
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(this.sfx)
    src.start(t, Math.random())
    src.stop(t + dur + 0.05)
  }

  playSfx(id: SfxId): void {
    if (!this.ctx) return
    switch (id) {
      case 'click':
        this.tone(1400, 0.05, 'square', 0.05)
        break
      case 'hover':
        this.tone(2200, 0.03, 'sine', 0.02)
        break
      case 'interact':
        this.tone(660, 0.08, 'triangle', 0.12)
        this.tone(990, 0.1, 'triangle', 0.1, 0.06)
        break
      case 'footstep':
        this.noise(0.09, 180 + Math.random() * 60, 0.35, 0.9)
        break
      case 'success':
        ;[523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, i * 0.08))
        break
      case 'error':
        this.tone(160, 0.25, 'sawtooth', 0.12, 0, 110)
        break
      case 'notify':
        this.tone(880, 0.12, 'sine', 0.12)
        this.tone(1320, 0.18, 'sine', 0.1, 0.1)
        break
      case 'type':
        this.noise(0.025, 3000 + Math.random() * 2000, 0.12, 2)
        break
      case 'unlock':
        this.tone(300, 0.15, 'square', 0.06, 0, 900)
        this.tone(1200, 0.2, 'sine', 0.1, 0.15)
        break
      case 'switch':
        this.noise(0.04, 1800, 0.4, 3)
        this.tone(90, 0.2, 'sine', 0.2, 0.02)
        break
      case 'door':
        this.noise(0.6, 400, 0.25, 0.6)
        this.tone(70, 0.6, 'sawtooth', 0.05, 0, 50)
        break
      case 'comm':
        this.noise(0.25, 2500, 0.15, 0.5)
        this.tone(1760, 0.08, 'sine', 0.08, 0.25)
        this.tone(1760, 0.08, 'sine', 0.08, 0.4)
        break
      case 'alarm':
        for (let i = 0; i < 3; i++) this.tone(740, 0.18, 'square', 0.06, i * 0.3, 520)
        break
    }
  }

  startAmbience(env: string): void {
    this.stopAmbience()
    this.wantedAmbience = env
    const ctx = this.ctx
    if (!ctx || !this.noiseBuffer) return
    // Rain / air: looped low-passed noise.
    const rain = ctx.createBufferSource()
    rain.buffer = this.noiseBuffer
    rain.loop = true
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = env === 'hideout' ? 1600 : 600
    const rg = ctx.createGain()
    rg.gain.value = env === 'hideout' ? 0.09 : 0.04
    rain.connect(lp).connect(rg).connect(this.sfx)
    rain.start()
    // Electrical hum.
    const hum = ctx.createOscillator()
    hum.type = 'sine'
    hum.frequency.value = 55
    const hg = ctx.createGain()
    hg.gain.value = 0.025
    hum.connect(hg).connect(this.sfx)
    hum.start()
    this.ambience = [rain, hum]
  }

  stopAmbience(): void {
    this.wantedAmbience = null
    for (const n of this.ambience) {
      try {
        ;(n as AudioScheduledSourceNode).stop()
      } catch {
        /* already stopped */
      }
    }
    this.ambience = []
  }

  /** Original melodic electronic soundtrack — see music.ts. */
  startMusic(track: Track): void {
    this.stopMusic()
    this.wantedMusic = track
    if (!this.ctx || !this.noiseBuffer) return
    const stop = playTrack(this.ctx, this.music, this.noiseBuffer, track)
    this.musicNodes = { stop }
  }

  stopMusic(): void {
    this.wantedMusic = null
    this.musicNodes?.stop()
    this.musicNodes = null
  }
}
