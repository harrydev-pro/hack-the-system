import { useEffect, useMemo, useState } from 'react'
import { applyDecodeStack, CIPHER_METHODS, defaultLayer, encodeCipher, isCipherSolved, isValidKey, MODULAR_MULTIPLIERS, sameLayer } from '../../game/puzzles/cipher'
import type { CipherLayer, CipherMethod, PuzzleApi, PuzzleDefinition } from '../../game/puzzles/types'
import { services } from '../../services'
import { Button } from '../common/Button'

const MAX_TOOLS = 6

/** Cryptography workbench: stack decode tools, read the live output, submit the plaintext. Strong hint auto-applies the first decode layer. */
export function CipherPuzzle({ def, api }: { def: PuzzleDefinition; api: PuzzleApi }) {
  if (def.config.kind !== 'cipher') throw new Error('wrong puzzle kind')
  const { plaintext, layers, clue } = def.config
  const ciphertext = useMemo(() => encodeCipher(plaintext, layers), [plaintext, layers])
  const [stack, setStack] = useState<CipherLayer[]>([])
  const [answer, setAnswer] = useState('')
  const [rejected, setRejected] = useState<string | null>(null)
  const output = useMemo(() => applyDecodeStack(ciphertext, stack), [ciphertext, stack])

  useEffect(() => {
    if (api.hintLevel < 3 || layers.length === 0) return
    const first = layers[layers.length - 1]
    setStack((s) => (s[0] && sameLayer(s[0], first) ? s : [first, ...s].slice(0, MAX_TOOLS)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api.hintLevel])

  const add = (m: CipherMethod) => {
    services.audio.playSfx('switch')
    setStack((s) => (s.length < MAX_TOOLS ? [...s, defaultLayer(m)] : s))
  }
  const update = (i: number, l: CipherLayer) => setStack((s) => s.map((x, k) => (k === i ? l : x)))
  const remove = (i: number) => setStack((s) => s.filter((_, k) => k !== i))
  const move = (i: number, d: -1 | 1) =>
    setStack((s) => {
      const j = i + d
      if (j < 0 || j >= s.length) return s
      const n = [...s]
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })

  const submit = () => {
    if (!answer.trim()) return
    if (isCipherSolved(answer, plaintext)) {
      api.reportCorrect()
      api.solve()
      return
    }
    setRejected(answer)
    setAnswer('')
    api.reportMistake()
  }

  return (
    <div className="space-y-4 short:space-y-2">
      {clue && <p className="border-l-2 border-neon-magenta/60 pl-2 text-sm italic text-white/70 short:text-xs">{clue}</p>}
      <div>
        <div className="label mb-1">Intercepted ciphertext</div>
        <div className="max-h-28 overflow-y-auto break-all border border-neon-cyan/30 bg-black/40 p-2 font-mono text-sm text-neon-cyan">{ciphertext}</div>
      </div>

      <div>
        <div className="label mb-1">Add decode tool {stack.length >= MAX_TOOLS && <span className="text-neon-amber">(stack full)</span>}</div>
        <div className="flex flex-wrap gap-2">
          {CIPHER_METHODS.map((m) => (
            <button key={m.method} onClick={() => add(m.method)} disabled={stack.length >= MAX_TOOLS} className="min-h-[40px] border border-neon-cyan/40 px-3 text-xs text-neon-cyan short:min-h-[32px] transition hover:bg-neon-cyan/10 disabled:opacity-30">
              + {m.label}
            </button>
          ))}
        </div>
      </div>

      {stack.length > 0 && (
        <ol className="space-y-2">
          {stack.map((l, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 border border-white/15 bg-white/[0.03] p-2 short:p-1">
              <span className="font-display text-xs text-white/40">{i + 1}</span>
              <span className="text-sm text-white">{CIPHER_METHODS.find((m) => m.method === l.method)?.label}</span>
              <ToolParams layer={l} onChange={(n) => update(i, n)} />
              <div className="ml-auto flex gap-1">
                <Mini onClick={() => move(i, -1)} disabled={i === 0} label="Move up">↑</Mini>
                <Mini onClick={() => move(i, 1)} disabled={i === stack.length - 1} label="Move down">↓</Mini>
                <Mini onClick={() => remove(i)} label="Remove tool" danger>✕</Mini>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div>
        <div className="label mb-1">Live output</div>
        <div className="max-h-28 min-h-[2.5rem] overflow-y-auto break-all border border-neon-green/30 bg-black/40 p-2 font-mono text-sm text-neon-green">{output}</div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Type the decrypted message"
          aria-label="Decrypted message"
          className="min-h-[44px] min-w-0 flex-1 border border-neon-cyan/40 short:min-h-[36px] bg-black/50 px-3 font-mono text-white outline-none focus:border-neon-cyan"
        />
        <Button onClick={submit} disabled={!answer.trim()}>
          Submit
        </Button>
      </div>
      {rejected && <p className="text-xs text-neon-red/80">“{rejected}” rejected — plaintext does not verify.</p>}
    </div>
  )
}

function ToolParams({ layer, onChange }: { layer: CipherLayer; onChange: (l: CipherLayer) => void }) {
  if (layer.method === 'caesar')
    return <Stepper label="shift" value={layer.shift} onDec={() => onChange({ ...layer, shift: (layer.shift + 25) % 26 })} onInc={() => onChange({ ...layer, shift: (layer.shift + 1) % 26 })} />
  if (layer.method === 'modular') {
    const idx = Math.max(0, MODULAR_MULTIPLIERS.indexOf(layer.multiplier))
    const at = (d: number) => MODULAR_MULTIPLIERS[(idx + d + MODULAR_MULTIPLIERS.length) % MODULAR_MULTIPLIERS.length]
    return (
      <span className="flex flex-wrap gap-2">
        <Stepper label="×" value={layer.multiplier} onDec={() => onChange({ ...layer, multiplier: at(-1) })} onInc={() => onChange({ ...layer, multiplier: at(1) })} />
        <Stepper label="+" value={layer.offset} onDec={() => onChange({ ...layer, offset: (layer.offset + 25) % 26 })} onInc={() => onChange({ ...layer, offset: (layer.offset + 1) % 26 })} />
      </span>
    )
  }
  if (layer.method === 'substitution') {
    const ok = isValidKey(layer.key)
    return (
      <label className="flex w-full flex-col gap-1 text-[10px] text-white/40 sm:w-auto">
        key for A–Z {ok ? '' : <span className="text-neon-amber">needs all 26 letters once</span>}
        <input
          value={layer.key}
          maxLength={26}
          onChange={(e) => onChange({ ...layer, key: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })}
          className={`min-h-[40px] w-full border bg-black/50 px-2 font-mono text-sm tracking-widest text-white outline-none sm:w-[22rem] ${ok ? 'border-neon-cyan/40' : 'border-neon-amber/60'}`}
          aria-label="Substitution key"
        />
      </label>
    )
  }
  return null
}

function Stepper({ label, value, onDec, onInc }: { label: string; value: number; onDec: () => void; onInc: () => void }) {
  return (
    <span className="flex items-center gap-1 font-mono text-sm">
      <span className="text-white/40">{label}</span>
      <Mini onClick={onDec} label={`Decrease ${label}`}>−</Mini>
      <span className="w-7 text-center text-neon-cyan">{value}</span>
      <Mini onClick={onInc} label={`Increase ${label}`}>+</Mini>
    </span>
  )
}

export function Mini({ children, onClick, disabled, label, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label: string; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`flex h-10 w-10 items-center justify-center border font-display short:h-8 short:w-8 transition disabled:opacity-25 ${danger ? 'border-neon-red/40 text-neon-red hover:bg-neon-red/10' : 'border-neon-cyan/40 text-neon-cyan hover:bg-neon-cyan/10'}`}
    >
      {children}
    </button>
  )
}
