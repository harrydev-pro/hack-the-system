import type { CodeChallenge } from '../types'

export const m01Page: CodeChallenge = {
  id: 'm01-page',
  title: 'Bring the terminal page online',
  kind: 'web',
  tracks: ['frontend'],
  brief:
    'The abandoned workstation boots into an empty page. Phantom relays only accept a node that serves a valid status page.\n' +
    'Write the markup in `index.html` using semantic HTML, then press **Run** to preview it and run the checks.',
  requirements: [
    'A <nav> containing at least two links',
    'One <h1> heading that contains the word "Ghost"',
    'A <p> paragraph describing the node',
    'A <button> with the text "Connect"',
    'Wrap the page content in <header> and <main>',
    'Valid structure: every tag you open is closed in the right order',
  ],
  files: {
    'index.html':
      '<!doctype html>\n<html lang="en">\n  <head>\n    <title>Ghost Node</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <!-- Build the status page here -->\n\n  </body>\n</html>\n',
    'style.css':
      'body {\n  font-family: system-ui, sans-serif;\n  background: #05070d;\n  color: #d8f6ff;\n  margin: 0;\n  padding: 24px;\n}\n\nnav a {\n  color: #22e4ff;\n  margin-right: 12px;\n}\n\nbutton {\n  background: #22e4ff;\n  color: #05070d;\n  border: 0;\n  padding: 8px 16px;\n  font-weight: bold;\n}\n',
    'README.md':
      '# Ghost node\n\nThe relay checks your page for a navigation bar, a heading, a paragraph and a Connect button.\nOpen `index.html`, write the markup, then press Run.\n',
  },
  readOnly: ['README.md'],
  open: 'index.html',
  tests: [
    { name: 'Page has a <nav> with at least two links', code: "expect($$('nav a').length).toBeGreaterThanOrEqual(2)" },
    { name: 'One <h1> mentioning Ghost', code: "expect($$('h1')).toHaveLength(1)\nexpect(text('h1').toLowerCase()).toContain('ghost')" },
    { name: 'A paragraph with real content', code: "const p = $$('p').map((e) => text(e)).filter((t) => t.length >= 10)\nexpect(p.length).toBeGreaterThanOrEqual(1)" },
    { name: 'A Connect button', code: "expect($$('button').some((b) => /connect/i.test(text(b)))).toBe(true)" },
    {
      name: 'Semantic structure: header and main',
      hidden: true,
      code: "expect($('header')).toBeTruthy()\nexpect($('main')).toBeTruthy()\nexpect($('main').contains($('h1')) || $('header').contains($('h1'))).toBe(true)",
    },
    {
      name: 'Every tag is closed in the right order',
      hidden: true,
      code:
        "const src = source('index.html').replace(/<!--[\\s\\S]*?-->/g, '')\n" +
        "for (const t of ['nav', 'header', 'main', 'button', 'h1', 'p']) {\n" +
        "  const open = (src.match(new RegExp('<' + t + '[\\\\s>]', 'gi')) || []).length\n" +
        "  const close = (src.match(new RegExp('</' + t + '\\\\s*>', 'gi')) || []).length\n" +
        '  expect(close).toBe(open)\n}',
    },
  ],
  hints: [
    'Start inside <body>: a <header> for the top of the page and a <main> for the content.',
    'Navigation is a <nav> element holding links, e.g. <a href="#status">Status</a>. You need two.',
    'The heading looks like <h1>Ghost Node Online</h1> and the button like <button>Connect</button>. Check every tag has a matching closing tag.',
  ],
  messages: [
    { trigger: 'open', line: { speaker: 'nyx', text: 'Blank page. Classic. Give it a nav, a heading, a paragraph and a Connect button — semantic tags, please.' } },
    { trigger: 'first-fail', line: { speaker: 'nyx', text: 'Check the Tests tab — each failed line tells you which part of the page the relay could not find.' } },
    { trigger: 'pass', line: { speaker: 'elias', text: 'The relay accepted your node. Nicely done, Ghost.' } },
  ],
  portfolio: { name: 'Ghost Node status page', technologies: ['HTML', 'CSS'] },
}
