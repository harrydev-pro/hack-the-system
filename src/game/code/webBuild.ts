import { guardLoops } from './analysis'
import testkitSrc from './sandbox/testkit.js?raw'
import webSandboxSrc from './sandbox/webSandbox.js?raw'
import type { MockApi, ProjectFiles } from './types'

/**
 * Turns a player's web project into ONE self-contained HTML document for the sandboxed iframe:
 * linked CSS/JS files are inlined (with sourceURL so errors point at the right file and line),
 * assets become data URLs, and a CSP + the harness are injected before anything else runs.
 */

export const SANDBOX_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; worker-src 'none'"

/** sandbox attribute for every player iframe: scripts and form events only — no same-origin, no popups, no top navigation. */
export const SANDBOX_ATTR = 'allow-scripts allow-forms'

export interface WebBuildConfig {
  token: string
  mode: 'preview' | 'test'
  storage?: Record<string, string>
  mockApi?: MockApi
  scenario?: string
  testName?: string
  hidden?: boolean
}

function dirOf(p: string) {
  const i = p.lastIndexOf('/')
  return i === -1 ? '' : p.slice(0, i + 1)
}

function resolvePath(base: string, ref: string): string {
  const clean = ref.split(/[?#]/)[0].replace(/^\.\//, '')
  if (/^(https?:|data:|blob:|\/\/)/.test(clean)) return clean
  const parts = (clean.startsWith('/') ? clean.slice(1) : dirOf(base) + clean).split('/')
  const out: string[] = []
  for (const p of parts) {
    if (p === '..') out.pop()
    else if (p && p !== '.') out.push(p)
  }
  return out.join('/')
}

/** Safe inside a <script> element. */
function scriptSafe(s: string) {
  return s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
}

function jsonForScript(v: unknown) {
  return JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
}

function inlineAssets(text: string, from: string, files: ProjectFiles): string {
  return text.replace(/(["'(])([^"'()\s]+\.(?:png|jpe?g|gif|svg|webp|ico))(["')])/gi, (m, a, ref, b) => {
    const p = resolvePath(from, ref)
    const data = files[p]
    return data && data.startsWith('data:') ? `${a}${data}${b}` : m
  })
}

export function buildWebDocument(files: ProjectFiles, entry: string, cfg: WebBuildConfig, testCode?: string): string {
  const missing: string[] = []
  let html = files[entry] ?? `<!doctype html><html><body><p>${entry} not found</p></body></html>`

  // <link rel="stylesheet" href="x.css">
  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/rel\s*=\s*["']?stylesheet/i.test(tag)) return tag
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]
    if (!href) return tag
    const p = resolvePath(entry, href)
    if (/^(https?:|\/\/)/.test(p)) return `<!-- external stylesheet blocked: ${href} -->`
    if (files[p] === undefined) {
      missing.push(href)
      return `<!-- missing: ${href} -->`
    }
    return `<style data-file="${p}">${inlineAssets(files[p], p, files).replace(/<\/style/gi, '<\\/style')}</style>`
  })

  // <script src="x.js"></script>
  html = html.replace(/<script\b([^>]*)\bsrc\s*=\s*["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (_tag, pre, src, post) => {
    const p = resolvePath(entry, src)
    if (/^(https?:|\/\/)/.test(p)) return `<!-- external script blocked: ${src} -->`
    if (files[p] === undefined) {
      missing.push(src)
      return `<!-- missing: ${src} -->`
    }
    const attrs = `${pre} ${post}`.replace(/\s(defer|async)\b(=["'][^"']*["'])?/gi, '').trim()
    // Content starts on the same line as the tag so line numbers match the editor.
    return `<script ${attrs} data-file="${p}">${scriptSafe(guardLoops(files[p]))}\n//# sourceURL=hts:///${p}\n</script>`
  })

  // Inline <script> blocks written directly in the HTML get loop guards too.
  html = html.replace(/<script\b(?![^>]*\bsrc=)(?![^>]*data-file)([^>]*)>([\s\S]*?)<\/script>/gi, (_m, attrs, body) => `<script${attrs}>${guardLoops(body)}</script>`)
  html = inlineAssets(html, entry, files)

  const config = { ...cfg, files, missing }
  const head =
    `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP}">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<script>window.__HTS_CONFIG=${jsonForScript(config)};</script>` +
    `<script>${scriptSafe(testkitSrc)}</script><script>${scriptSafe(webSandboxSrc)}</script>`

  const doctype = /^\s*<!doctype[^>]*>/i.exec(html)
  html = doctype ? doctype[0] + head + html.slice(doctype[0].length) : '<!doctype html>' + head + html

  if (testCode !== undefined) {
    const t =
      `<script>window.__HTS_TEST=async function(__h){const {expect,$,$$,text,style,type,click,submit,wait,waitFor,source,files,logs,api}=__h;\n` +
      `${scriptSafe(testCode)}\n};</script>`
    html = /<\/body\s*>/i.test(html) ? html.replace(/<\/body\s*>(?![\s\S]*<\/body)/i, () => `${t}</body>`) : html + t
  }
  return html
}
