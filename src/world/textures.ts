import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Procedural textures drawn to canvas — no image assets required for Phase 1. */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

const cache = new Map<string, CanvasTexture>()

export function screenTexture(lines: string[], color = '#22e4ff', bg = '#03121a', title?: string): CanvasTexture {
  const key = `s|${lines.join('\n')}|${color}|${bg}|${title}`
  const hit = cache.get(key)
  if (hit) return hit
  const [c, g] = canvas(512, 320)
  g.fillStyle = bg
  g.fillRect(0, 0, 512, 320)
  // Scanlines.
  g.fillStyle = 'rgba(255,255,255,0.03)'
  for (let y = 0; y < 320; y += 3) g.fillRect(0, y, 512, 1)
  g.fillStyle = color
  g.shadowColor = color
  g.shadowBlur = 8
  let y = 34
  if (title) {
    g.font = 'bold 26px monospace'
    g.fillText(title, 22, y)
    g.fillRect(22, y + 10, 468, 2)
    y += 44
  }
  g.font = '20px monospace'
  for (const l of lines) {
    g.fillText(l, 22, y)
    y += 28
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  cache.set(key, t)
  return t
}

export function cityTexture(seed = 1): CanvasTexture {
  const key = `city|${seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const [c, g] = canvas(128, 512)
  g.fillStyle = '#05070d'
  g.fillRect(0, 0, 128, 512)
  let s = seed * 9301
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  const palette = ['#ffd38a', '#8fe9ff', '#ff7ad9', '#fff3d6']
  for (let y = 8; y < 512; y += 10) {
    for (let x = 6; x < 122; x += 10) {
      if (rnd() < 0.38) {
        g.fillStyle = palette[Math.floor(rnd() * palette.length)]
        g.globalAlpha = 0.35 + rnd() * 0.65
        g.fillRect(x, y, 6, 5)
      }
    }
  }
  g.globalAlpha = 1
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  cache.set(key, t)
  return t
}

export function noiseTexture(base: string, variance = 18, size = 256, repeat = 4): CanvasTexture {
  const key = `n|${base}|${variance}|${repeat}`
  const hit = cache.get(key)
  if (hit) return hit
  const [c, g] = canvas(size, size)
  g.fillStyle = base
  g.fillRect(0, 0, size, size)
  const img = g.getImageData(0, 0, size, size)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * variance
    img.data[i] += n
    img.data[i + 1] += n
    img.data[i + 2] += n
  }
  g.putImageData(img, 0, 0)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.colorSpace = SRGBColorSpace
  cache.set(key, t)
  return t
}

export function tileTexture(): CanvasTexture {
  const hit = cache.get('tiles')
  if (hit) return hit
  const [c, g] = canvas(256, 256)
  g.fillStyle = '#20232c'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const v = 58 + Math.floor(Math.random() * 14)
      g.fillStyle = `rgb(${v},${v + 2},${v + 8})`
      g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62)
    }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(5, 4)
  t.colorSpace = SRGBColorSpace
  cache.set('tiles', t)
  return t
}

export function paperTexture(lines: string[], ink = '#1a1a22'): CanvasTexture {
  const key = `p|${lines.join('|')}`
  const hit = cache.get(key)
  if (hit) return hit
  const [c, g] = canvas(256, 320)
  g.fillStyle = '#e9e4d6'
  g.fillRect(0, 0, 256, 320)
  g.fillStyle = ink
  g.font = '22px monospace'
  lines.forEach((l, i) => g.fillText(l, 16, 40 + i * 30))
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  cache.set(key, t)
  return t
}
