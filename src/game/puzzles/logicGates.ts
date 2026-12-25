import type { GateDef } from './types'

export interface CircuitConfig {
  inputs: string[]
  gates: GateDef[]
  output: string
  target?: boolean
}

export type Assignment = Record<string, boolean>

export function applyGate(op: GateDef['op'], vals: boolean[]): boolean {
  switch (op) {
    case 'AND':
      return vals.every(Boolean)
    case 'OR':
      return vals.some(Boolean)
    case 'XOR':
      return vals.filter(Boolean).length % 2 === 1
    case 'NOT':
      return !vals[0]
    case 'NAND':
      return !vals.every(Boolean)
    case 'NOR':
      return !vals.some(Boolean)
  }
}

/** Value of every input and gate. Unknown references evaluate to false; cycles throw. */
export function evaluateAll(cfg: CircuitConfig, inputs: Assignment): Record<string, boolean> {
  const byId = new Map(cfg.gates.map((g) => [g.id, g]))
  const out: Record<string, boolean> = {}
  cfg.inputs.forEach((n) => (out[n] = !!inputs[n]))
  const visiting = new Set<string>()
  const val = (id: string): boolean => {
    if (id in out) return out[id]
    const g = byId.get(id)
    if (!g) return false
    if (visiting.has(id)) throw new Error(`Circuit cycle at ${id}`)
    visiting.add(id)
    out[id] = applyGate(g.op, g.in.map(val))
    visiting.delete(id)
    return out[id]
  }
  cfg.gates.forEach((g) => val(g.id))
  val(cfg.output)
  return out
}

export function evaluateCircuit(cfg: CircuitConfig, inputs: Assignment): boolean {
  return evaluateAll(cfg, inputs)[cfg.output] ?? false
}

/** Brute-force an input assignment that makes the output equal `target` (default true). */
export function solveCircuit(cfg: CircuitConfig): Assignment | null {
  const target = cfg.target ?? true
  const n = cfg.inputs.length
  for (let m = 0; m < 1 << n; m++) {
    const a: Assignment = {}
    cfg.inputs.forEach((name, i) => (a[name] = ((m >> i) & 1) === 1))
    if (evaluateCircuit(cfg, a) === target) return a
  }
  return null
}

/** Number of input assignments that satisfy the target (useful for authoring checks). */
export function countSolutions(cfg: CircuitConfig): number {
  const target = cfg.target ?? true
  let count = 0
  for (let m = 0; m < 1 << cfg.inputs.length; m++) {
    const a: Assignment = {}
    cfg.inputs.forEach((name, i) => (a[name] = ((m >> i) & 1) === 1))
    if (evaluateCircuit(cfg, a) === target) count++
  }
  return count
}
