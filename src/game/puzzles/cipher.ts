import type { CipherLayer, CipherMethod } from './types'

/** Cryptography helpers. Letter ciphers work in uppercase and leave non-letters untouched. */

const A = 65
const mod = (n: number, m: number) => ((n % m) + m) % m
const isLetter = (ch: string) => ch >= 'A' && ch <= 'Z'
const mapLetters = (text: string, f: (x: number) => number) =>
  text
    .toUpperCase()
    .split('')
    .map((ch) => (isLetter(ch) ? String.fromCharCode(A + mod(f(ch.charCodeAt(0) - A), 26)) : ch))
    .join('')

/** Multipliers coprime with 26 (valid for the modular/affine cipher). */
export const MODULAR_MULTIPLIERS = [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25]

export function modInverse26(a: number): number | null {
  for (let x = 1; x < 26; x++) if (mod(a * x, 26) === 1) return x
  return null
}

export const IDENTITY_KEY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** A substitution key is valid when it is a permutation of A–Z. */
export function isValidKey(key: string): boolean {
  const k = key.toUpperCase()
  return k.length === 26 && new Set(k).size === 26 && /^[A-Z]+$/.test(k)
}

export function encodeLayer(text: string, layer: CipherLayer): string {
  switch (layer.method) {
    case 'caesar':
      return mapLetters(text, (x) => x + layer.shift)
    case 'atbash':
      return mapLetters(text, (x) => 25 - x)
    case 'reverse':
      return text.split('').reverse().join('')
    case 'binary':
      return text
        .split('')
        .map((ch) => (ch.charCodeAt(0) & 0xff).toString(2).padStart(8, '0'))
        .join(' ')
    case 'modular':
      return mapLetters(text, (x) => layer.multiplier * x + layer.offset)
    case 'substitution': {
      if (!isValidKey(layer.key)) return text.toUpperCase()
      const key = layer.key.toUpperCase()
      return mapLetters(text, (x) => key.charCodeAt(x) - A)
    }
  }
}

/** Reverse one encryption layer. Invalid parameters / non-binary input pass through unchanged. */
export function decodeLayer(text: string, layer: CipherLayer): string {
  switch (layer.method) {
    case 'caesar':
      return mapLetters(text, (x) => x - layer.shift)
    case 'atbash':
    case 'reverse':
      return encodeLayer(text, layer)
    case 'binary': {
      const t = text.trim()
      if (!/^[01\s]+$/.test(t)) return text
      const bits = t.replace(/\s+/g, '')
      if (bits.length % 8 !== 0) return text
      let out = ''
      for (let i = 0; i < bits.length; i += 8) out += String.fromCharCode(parseInt(bits.slice(i, i + 8), 2))
      return out
    }
    case 'modular': {
      const inv = modInverse26(layer.multiplier)
      if (inv === null) return text.toUpperCase()
      return mapLetters(text, (y) => inv * (y - layer.offset))
    }
    case 'substitution': {
      if (!isValidKey(layer.key)) return text.toUpperCase()
      const key = layer.key.toUpperCase()
      return mapLetters(text, (y) => key.indexOf(String.fromCharCode(A + y)))
    }
  }
}

/** Ciphertext = plaintext encoded through `layers` in order. */
export function encodeCipher(plaintext: string, layers: CipherLayer[]): string {
  return layers.reduce((t, l) => encodeLayer(t, l), plaintext.toUpperCase())
}

/** Apply decode tools in the order given (the player's workbench stack). */
export function applyDecodeStack(ciphertext: string, stack: CipherLayer[]): string {
  return stack.reduce((t, l) => decodeLayer(t, l), ciphertext)
}

/** Full decryption: the encode layers reversed. */
export function decodeCipher(ciphertext: string, layers: CipherLayer[]): string {
  return applyDecodeStack(ciphertext, [...layers].reverse())
}

/** Uppercase and strip everything that is not A–Z / 0–9. */
export function normalizeAnswer(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function isCipherSolved(input: string, plaintext: string): boolean {
  const n = normalizeAnswer(input)
  return n.length > 0 && n === normalizeAnswer(plaintext)
}

export const CIPHER_METHODS: { method: CipherMethod; label: string }[] = [
  { method: 'caesar', label: 'Caesar shift' },
  { method: 'atbash', label: 'Atbash mirror' },
  { method: 'reverse', label: 'Reverse' },
  { method: 'binary', label: 'Binary → Text' },
  { method: 'modular', label: 'Modular (affine)' },
  { method: 'substitution', label: 'Substitution key' },
]

export function defaultLayer(method: CipherMethod): CipherLayer {
  switch (method) {
    case 'caesar':
      return { method, shift: 1 }
    case 'modular':
      return { method, multiplier: 1, offset: 0 }
    case 'substitution':
      return { method, key: IDENTITY_KEY }
    default:
      return { method }
  }
}

export function sameLayer(a: CipherLayer, b: CipherLayer): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
