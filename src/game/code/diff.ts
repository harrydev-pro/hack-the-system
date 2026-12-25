/** Line diff (LCS) used by the terminal's git commands and the History panel. */

export interface DiffLine {
  kind: ' ' | '+' | '-'
  text: string
  /** 1-based line number in the old / new text. */
  a?: number
  b?: number
}

export function diffLines(oldText: string, newText: string): DiffLine[] {
  const a = oldText === '' ? [] : oldText.replace(/\n$/, '').split('\n')
  const b = newText === '' ? [] : newText.replace(/\n$/, '').split('\n')
  const n = a.length
  const m = b.length
  // LCS table; projects are small (a few hundred lines) so O(n·m) is fine.
  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ kind: ' ', text: a[i], a: i + 1, b: j + 1 })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: '-', text: a[i], a: i + 1 })
      i++
    } else {
      out.push({ kind: '+', text: b[j], b: j + 1 })
      j++
    }
  }
  while (i < n) out.push({ kind: '-', text: a[i], a: ++i })
  while (j < m) out.push({ kind: '+', text: b[j], b: ++j })
  return out
}

/** Unified-diff style text with `context` unchanged lines around each change. */
export function unifiedDiff(file: string, oldText: string, newText: string, context = 2): string[] {
  const lines = diffLines(oldText, newText)
  if (!lines.some((l) => l.kind !== ' ')) return []
  const keep = new Set<number>()
  lines.forEach((l, i) => {
    if (l.kind === ' ') return
    for (let k = i - context; k <= i + context; k++) keep.add(k)
  })
  const out = [`--- a/${file}`, `+++ b/${file}`]
  let last = -2
  lines.forEach((l, i) => {
    if (!keep.has(i)) return
    if (i !== last + 1) out.push(`@@ line ${l.a ?? l.b ?? 1} @@`)
    out.push(`${l.kind}${l.text}`)
    last = i
  })
  return out
}
