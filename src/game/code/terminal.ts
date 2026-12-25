import { unifiedDiff } from './diff'
import type { CommitDef, ProjectFiles } from './types'

/**
 * The in-game developer terminal: a small command interpreter over the virtual project.
 * It never touches the player's real computer — every command works on in-memory files.
 */

export interface TermContext {
  files: ProjectFiles
  cwd: string
  starter: ProjectFiles
  readOnly: string[]
  history?: CommitDef[]
  kind: 'web' | 'js' | 'backend' | 'sql'
  user: string
}

export type TermAction = { type: 'run' } | { type: 'test' } | { type: 'open'; path: string } | { type: 'clear' } | { type: 'node'; path: string } | { type: 'sql'; path: string }

export interface TermResult {
  out: string[]
  files?: ProjectFiles
  cwd?: string
  action?: TermAction
}

/** Empty folders are kept alive with a hidden marker file. */
export const KEEP = '.keep'

const HELP = [
  'Commands (simulated — they only affect this project):',
  '  ls [dir]            list files          cd <dir>        change directory',
  '  pwd                 current directory   cat <file>      print a file',
  '  touch <file>        create a file       mkdir <dir>     create a folder',
  '  rm <path>           delete              mv <from> <to>  move / rename',
  '  open <file>         open in the editor  clear           clear the screen',
  '  npm install         install packages    npm run dev     run / preview the project',
  '  npm test            run the test suite  node <file>     run a JavaScript file',
  '  sql <file>          run a SQL file      git status | log | show <hash> | diff [hash] [file]',
]

export function resolve(cwd: string, p: string): string {
  const parts = (p.startsWith('/') || p.startsWith('~') ? p.replace(/^~\/?/, '') : `${cwd}/${p}`).split('/')
  const out: string[] = []
  for (const s of parts) {
    if (!s || s === '.') continue
    if (s === '..') out.pop()
    else out.push(s)
  }
  return out.join('/')
}

export function isDir(files: ProjectFiles, path: string): boolean {
  if (path === '') return true
  return Object.keys(files).some((f) => f.startsWith(`${path}/`))
}

export function listDir(files: ProjectFiles, dir: string): { name: string; dir: boolean }[] {
  const prefix = dir ? `${dir}/` : ''
  const seen = new Map<string, boolean>()
  for (const f of Object.keys(files)) {
    if (!f.startsWith(prefix)) continue
    const rest = f.slice(prefix.length)
    const [head, ...tail] = rest.split('/')
    if (head === KEEP) continue
    seen.set(head, (seen.get(head) ?? false) || tail.length > 0)
  }
  return [...seen.entries()].map(([name, d]) => ({ name, dir: d })).sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1))
}

/** File contents as of commit `index` (history is oldest → newest; each commit lists the files it changed). */
export function snapshotAt(history: CommitDef[], index: number): ProjectFiles {
  const snap: ProjectFiles = {}
  for (let i = 0; i <= index && i < history.length; i++) Object.assign(snap, history[i].files)
  return snap
}

function findCommit(history: CommitDef[] | undefined, ref: string) {
  if (!history) return -1
  return history.findIndex((c) => c.hash === ref || c.hash.startsWith(ref))
}

function git(args: string[], ctx: TermContext): string[] {
  const hist = ctx.history ?? []
  const sub = args[0]
  if (sub === 'status') {
    const changed: string[] = []
    const all = new Set([...Object.keys(ctx.starter), ...Object.keys(ctx.files)])
    for (const f of [...all].sort()) {
      if (f.endsWith(KEEP)) continue
      if (!(f in ctx.starter)) changed.push(`  new file:   ${f}`)
      else if (!(f in ctx.files)) changed.push(`  deleted:    ${f}`)
      else if (ctx.starter[f] !== ctx.files[f]) changed.push(`  modified:   ${f}`)
    }
    return ['On branch main', ...(changed.length ? ['Changes not staged for commit:', ...changed] : ['nothing to commit, working tree clean'])]
  }
  if (sub === 'log') {
    if (!hist.length) return ['commit 0000000 (HEAD -> main)', 'Author: phantom-relay', '    Initial import of the recovered project']
    const oneline = args.includes('--oneline')
    return [...hist]
      .map((c, i) => ({ c, head: i === hist.length - 1 }))
      .reverse()
      .flatMap(({ c, head }) =>
        oneline ? [`${c.hash.slice(0, 7)} ${c.message}`] : [`commit ${c.hash}${head ? ' (HEAD -> main)' : ''}`, `Author: ${c.author}`, `Date:   ${c.date}`, '', `    ${c.message}`, ''],
      )
  }
  if (sub === 'show') {
    const i = findCommit(hist, args[1] ?? hist[hist.length - 1]?.hash ?? '')
    if (i === -1) return [`fatal: unknown revision '${args[1] ?? 'HEAD'}'`]
    const c = hist[i]
    const prev = snapshotAt(hist, i - 1)
    return [`commit ${c.hash}`, `Author: ${c.author}`, `Date:   ${c.date}`, '', `    ${c.message}`, '', ...Object.keys(c.files).flatMap((f) => unifiedDiff(f, prev[f] ?? '', c.files[f]))]
  }
  if (sub === 'diff') {
    let ref: string | undefined
    let file: string | undefined
    for (const a of args.slice(1)) {
      if (findCommit(hist, a) !== -1 && !ref) ref = a
      else file = resolve(ctx.cwd, a)
    }
    let base = ctx.starter
    if (ref) base = { ...snapshotAt(hist, findCommit(hist, ref)) }
    const names = [...new Set([...Object.keys(base), ...Object.keys(ctx.files)])].filter((f) => !f.endsWith(KEEP) && (!file || f === file)).sort()
    const out = names.flatMap((f) => unifiedDiff(f, base[f] ?? '', ctx.files[f] ?? ''))
    return out.length ? out : ['(no differences)']
  }
  return ['usage: git status | git log [--oneline] | git show <hash> | git diff [hash] [file]']
}

export function execTerminal(input: string, ctx: TermContext): TermResult {
  const raw = input.trim()
  if (!raw) return { out: [] }
  const [cmd, ...args] = raw.split(/\s+/)
  const files = ctx.files
  const ro = new Set(ctx.readOnly)
  const path = (p?: string) => resolve(ctx.cwd, p ?? '')

  switch (cmd) {
    case 'help':
      return { out: HELP }
    case 'clear':
      return { out: [], action: { type: 'clear' } }
    case 'pwd':
      return { out: [`/home/${ctx.user}/project${ctx.cwd ? `/${ctx.cwd}` : ''}`] }
    case 'whoami':
      return { out: [ctx.user] }
    case 'echo':
      return { out: [args.join(' ')] }
    case 'ls': {
      const target = path(args.find((a) => !a.startsWith('-')))
      if (files[target] !== undefined) return { out: [target.split('/').pop()!] }
      if (!isDir(files, target)) return { out: [`ls: cannot access '${args[0]}': No such file or directory`] }
      const items = listDir(files, target)
      return { out: items.length ? [items.map((i) => (i.dir ? `${i.name}/` : i.name)).join('  ')] : [] }
    }
    case 'cd': {
      const target = path(args[0] ?? '/')
      if (!isDir(files, target)) return { out: [`cd: ${args[0]}: No such directory`] }
      return { out: [], cwd: target }
    }
    case 'cat': {
      if (!args[0]) return { out: ['usage: cat <file>'] }
      const p = path(args[0])
      return files[p] === undefined ? { out: [`cat: ${args[0]}: No such file`] } : { out: files[p].startsWith('data:') ? ['(binary asset)'] : files[p].replace(/\n$/, '').split('\n') }
    }
    case 'touch': {
      if (!args[0]) return { out: ['usage: touch <file>'] }
      const p = path(args[0])
      if (files[p] !== undefined) return { out: [] }
      return { out: [], files: { ...files, [p]: '' } }
    }
    case 'mkdir': {
      const name = args.find((a) => !a.startsWith('-'))
      if (!name) return { out: ['usage: mkdir <dir>'] }
      const p = path(name)
      if (isDir(files, p)) return { out: [`mkdir: ${name}: already exists`] }
      return { out: [], files: { ...files, [`${p}/${KEEP}`]: '' } }
    }
    case 'rm': {
      const name = args.find((a) => !a.startsWith('-'))
      if (!name) return { out: ['usage: rm <path>'] }
      const p = path(name)
      const hits = Object.keys(files).filter((f) => f === p || f.startsWith(`${p}/`))
      if (!hits.length) return { out: [`rm: ${name}: No such file or directory`] }
      if (hits.some((f) => ro.has(f))) return { out: [`rm: ${name}: read-only file`] }
      if (hits.length > 1 && !args.some((a) => a.includes('r'))) return { out: [`rm: ${name}: is a directory (use rm -r)`] }
      const next = { ...files }
      hits.forEach((f) => delete next[f])
      return { out: [], files: next }
    }
    case 'mv': {
      if (args.length < 2) return { out: ['usage: mv <from> <to>'] }
      const from = path(args[0])
      let to = path(args[1])
      if (files[from] === undefined) return { out: [`mv: ${args[0]}: No such file`] }
      if (ro.has(from)) return { out: [`mv: ${args[0]}: read-only file`] }
      if (isDir(files, to) && files[to] === undefined) to = `${to ? `${to}/` : ''}${from.split('/').pop()}`
      if (files[to] !== undefined) return { out: [`mv: ${args[1]}: already exists`] }
      const next = { ...files, [to]: files[from] }
      delete next[from]
      return { out: [], files: next }
    }
    case 'open': {
      const p = path(args[0])
      return files[p] === undefined ? { out: [`open: ${args[0] ?? ''}: No such file`] } : { out: [], action: { type: 'open', path: p } }
    }
    case 'npm': {
      const sub = args.join(' ')
      if (sub === 'install' || sub === 'i' || sub.startsWith('install ')) {
        return { out: ['', 'up to date, audited 0 packages in 0.4s', 'Everything this project needs is built into the sandbox (phantom-server, phantom-db, phantom-crypto).'] }
      }
      if (sub === 'test' || sub === 'run test' || sub === 't') return { out: ['> project@1.0.0 test', '> phantom-test'], action: { type: 'test' } }
      if (sub === 'run dev' || sub === 'start' || sub === 'run start') return { out: [`> project@1.0.0 ${sub.replace('run ', '')}`, ctx.kind === 'web' ? '> serving preview…' : '> running…'], action: { type: 'run' } }
      return { out: ['Usage: npm install | npm run dev | npm start | npm test'] }
    }
    case 'node': {
      if (ctx.kind !== 'js' && ctx.kind !== 'backend') return { out: ['node: this project runs in the browser preview — use npm run dev'] }
      const p = path(args[0])
      if (!args[0]) return { out: ['usage: node <file>'] }
      return files[p] === undefined ? { out: [`node: cannot find '${args[0]}'`] } : { out: [], action: { type: 'node', path: p } }
    }
    case 'sql':
    case 'sqlite3': {
      if (ctx.kind !== 'sql') return { out: ['sql: no database in this project'] }
      const p = path(args[args.length - 1])
      return files[p] === undefined ? { out: [`sql: cannot find '${args[args.length - 1] ?? ''}'`] } : { out: [], action: { type: 'sql', path: p } }
    }
    case 'git':
      return { out: git(args, ctx) }
    case 'sudo':
      return { out: [`${ctx.user} is not in the sudoers file. This incident will be reported (to Nyx).`] }
    default:
      return { out: [`${cmd}: command not found — type "help"`] }
  }
}
