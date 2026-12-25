/**
 * Original melodic electronic soundtrack, synthesised live with Web Audio.
 *
 * Style: melodic/progressive house, 100 BPM, F minor, i–VI–III–VII progression
 * (Fm – Db – Ab – Eb), supersaw chords pumped by the kick, offbeat bass and a plucky
 * lead with dotted-eighth echo. The melody is written for this game.
 *
 * Timing uses a look-ahead scheduler (notes are queued slightly ahead on the audio clock),
 * so the beat stays steady even when the main thread is busy rendering 3D.
 */

export type Track = 'menu' | 'explore' | 'tension'

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12)

/** Chord voicings (MIDI) and bass roots per bar. */
const CHORDS = [
  { pad: [53, 56, 60, 65], bass: 41 }, // Fm
  { pad: [49, 53, 56, 61], bass: 37 }, // Db
  { pad: [56, 60, 63, 68], bass: 44 }, // Ab
  { pad: [51, 55, 58, 63], bass: 39 }, // Eb
]

const _ = null
/** Lead melody, one entry per 16th note, 4 bars. Original composition. */
const LEAD_A: (number | null)[] = [
  72, _, 75, _, 77, _, _, 75, 77, _, 80, _, 79, _, 77, _,
  _, _, 77, _, 80, _, _, 77, 85, _, 84, _, 80, _, _, _,
  72, _, 75, _, 80, _, _, 79, 80, _, 84, _, 87, _, 84, _,
  82, _, _, 79, _, _, 75, _, 79, _, 77, _, 75, _, _, _,
]
/** Answer phrase — same rhythm family, resolves down to F. */
const LEAD_B: (number | null)[] = [
  84, _, 82, _, 80, _, _, 77, 80, _, 82, _, 84, _, _, _,
  85, _, 84, _, 80, _, _, 77, 80, _, _, 77, 73, _, _, _,
  72, _, 75, _, 80, _, 84, _, 87, _, _, 84, 82, _, 80, _,
  79, _, 75, _, 77, _, _, _, _, _, 72, _, 77, _, _, _,
]

interface Profile {
  bpm: number
  kick: boolean
  clap: boolean
  hats: boolean
  bass: boolean
  /** Lead plays from this phrase onward (each phrase = 4 bars); -1 = never. */
  leadFrom: number
  leadLevel: number
  padLevel: number
  padCutoff: number
  /** Extra low-pass on the whole mix, keeps gameplay music out of the way. */
  mixCutoff: number
}

const PROFILES: Record<Track, Profile> = {
  // Full track behind the menus.
  menu: { bpm: 100, kick: true, clap: true, hats: true, bass: true, leadFrom: 1, leadLevel: 0.11, padLevel: 0.05, padCutoff: 2600, mixCutoff: 16000 },
  // Gameplay: same song, lighter — no clap, lead every other phrase, softer top end.
  explore: { bpm: 100, kick: true, clap: false, hats: true, bass: true, leadFrom: 1, leadLevel: 0.07, padLevel: 0.04, padCutoff: 1600, mixCutoff: 5000 },
  // Timers and lockdowns: half-time pulse, dark pad, no lead.
  tension: { bpm: 120, kick: true, clap: false, hats: true, bass: true, leadFrom: -1, leadLevel: 0, padLevel: 0.045, padCutoff: 900, mixCutoff: 3500 },
}

export function playTrack(ctx: AudioContext, dest: AudioNode, noise: AudioBuffer, track: Track): () => void {
  const p = PROFILES[track]
  const sixteenth = 60 / p.bpm / 4

  // Master for this track, with a fade-in and a gentle overall low-pass.
  const out = ctx.createGain()
  out.gain.value = 0
  out.gain.setTargetAtTime(1, ctx.currentTime, 1.5)
  const mixLp = ctx.createBiquadFilter()
  mixLp.type = 'lowpass'
  mixLp.frequency.value = p.mixCutoff
  out.connect(mixLp).connect(dest)

  // Sidechain-style pump: pad + bass go through this, which dips on every kick.
  const pump = ctx.createGain()
  pump.connect(out)

  // Echo bus for the lead (dotted eighth).
  const echo = ctx.createDelay(2)
  echo.delayTime.value = sixteenth * 3
  const echoFb = ctx.createGain()
  echoFb.gain.value = 0.38
  const echoLp = ctx.createBiquadFilter()
  echoLp.type = 'lowpass'
  echoLp.frequency.value = 3000
  echo.connect(echoLp).connect(echoFb).connect(echo)
  const echoOut = ctx.createGain()
  echoOut.gain.value = 0.5
  echoLp.connect(echoOut).connect(out)

  const env = (g: GainNode, t: number, peak: number, attack: number, decay: number) => {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  }

  const kick = (t: number) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(140, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12)
    env(g, t, 0.55, 0.003, 0.32)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + 0.4)
    // Pump the pad/bass.
    pump.gain.cancelScheduledValues(t)
    pump.gain.setValueAtTime(0.3, t)
    pump.gain.linearRampToValueAtTime(1, t + sixteenth * 3)
  }

  const noiseHit = (t: number, type: BiquadFilterType, freq: number, peak: number, decay: number) => {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    const g = ctx.createGain()
    env(g, t, peak, 0.002, decay)
    src.connect(f).connect(g).connect(out)
    src.start(t, Math.random() * 1.5)
    src.stop(t + decay + 0.05)
  }

  /** Supersaw chord for one bar: three detuned saws per note. */
  const pad = (t: number, notes: number[], dur: number) => {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 1.5
    f.frequency.setValueAtTime(p.padCutoff * 0.6, t)
    f.frequency.linearRampToValueAtTime(p.padCutoff, t + dur * 0.5)
    f.frequency.linearRampToValueAtTime(p.padCutoff * 0.7, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(p.padLevel, t + 0.08)
    g.gain.setValueAtTime(p.padLevel, t + dur - 0.05)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25)
    f.connect(g).connect(pump)
    for (const n of notes) {
      for (const detune of [-14, 0, 14]) {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = midi(n)
        o.detune.value = detune
        o.connect(f)
        o.start(t)
        o.stop(t + dur + 0.3)
      }
    }
  }

  const bass = (t: number, note: number) => {
    const o = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o.type = 'sawtooth'
    o2.type = 'sine'
    o.frequency.value = midi(note)
    o2.frequency.value = midi(note - 12)
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(900, t)
    f.frequency.exponentialRampToValueAtTime(200, t + sixteenth * 1.8)
    const g = ctx.createGain()
    env(g, t, 0.16, 0.005, sixteenth * 1.8)
    o.connect(f)
    o2.connect(f)
    f.connect(g).connect(pump)
    o.start(t)
    o2.start(t)
    o.stop(t + sixteenth * 2)
    o2.stop(t + sixteenth * 2)
  }

  /** Pluck lead: square + detuned saw through a closing filter. */
  const lead = (t: number, note: number) => {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 4
    f.frequency.setValueAtTime(5500, t)
    f.frequency.exponentialRampToValueAtTime(900, t + 0.28)
    const g = ctx.createGain()
    env(g, t, p.leadLevel, 0.004, 0.42)
    f.connect(g)
    g.connect(out)
    g.connect(echo)
    for (const [type, detune] of [['square', 0], ['sawtooth', 9]] as const) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = midi(note)
      o.detune.value = detune
      o.connect(f)
      o.start(t)
      o.stop(t + 0.5)
    }
  }

  // Look-ahead scheduler.
  let step = 0
  let next = ctx.currentTime + 0.1
  const schedule = () => {
    while (next < ctx.currentTime + 0.15) {
      const t = next
      const inBar = step % 16
      const bar = Math.floor(step / 16)
      const phrase = Math.floor(bar / 4)
      const chord = CHORDS[bar % 4]
      const half = track === 'tension'

      if (inBar === 0) pad(t, chord.pad, sixteenth * 16)
      if (p.kick && (half ? inBar % 8 === 0 : inBar % 4 === 0) && phrase > 0) kick(t)
      if (p.clap && (inBar === 4 || inBar === 12) && phrase > 0) noiseHit(t, 'bandpass', 1500, 0.22, 0.14)
      if (p.hats && inBar % 4 === 2) noiseHit(t, 'highpass', 8000, half ? 0.05 : 0.08, 0.05)
      if (p.hats && !half && phrase > 1 && inBar % 2 === 1) noiseHit(t, 'highpass', 10000, 0.025, 0.03)
      if (p.bass && inBar % 4 === 2) bass(t, chord.bass)

      const leadOn = p.leadFrom >= 0 && phrase >= p.leadFrom && (track !== 'explore' || phrase % 2 === 1)
      if (leadOn) {
        const melody = phrase % 4 === 3 ? LEAD_B : LEAD_A
        const n = melody[(bar % 4) * 16 + inBar]
        if (n !== null) lead(t, n)
      }

      step++
      next += sixteenth
    }
  }
  schedule()
  const timer = window.setInterval(schedule, 25)

  return () => {
    window.clearInterval(timer)
    const t = ctx.currentTime
    out.gain.cancelScheduledValues(t)
    out.gain.setValueAtTime(out.gain.value, t)
    out.gain.linearRampToValueAtTime(0, t + 0.8)
    window.setTimeout(() => {
      out.disconnect()
      echoOut.disconnect()
    }, 1500)
  }
}
