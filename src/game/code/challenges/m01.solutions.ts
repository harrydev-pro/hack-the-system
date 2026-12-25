import type { ProjectFiles } from '../types'

/** TEST-ONLY reference solutions: imported by the test suite, never by the game. */
export const m01Solutions: Record<string, ProjectFiles> = {
  'm01-page': {
    'index.html':
      '<!doctype html>\n<html lang="en">\n  <head>\n    <title>Ghost Node</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <header>\n      <nav>\n        <a href="#status">Status</a>\n        <a href="#relay">Relay</a>\n      </nav>\n    </header>\n    <main>\n      <h1>Ghost Node Online</h1>\n      <p>This workstation is a Phantom relay node.</p>\n      <button>Connect</button>\n    </main>\n  </body>\n</html>\n',
  },
}
