/// <reference lib="webworker" />
import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { runSqlFile, runSqlTests, type SqlLib } from '../sqlCore'

/** SQL runs here, off the main thread, so a runaway query can be killed without freezing the game. */
const ready = initSqlJs({ locateFile: () => wasmUrl }) as unknown as Promise<SqlLib>

self.onmessage = async (ev: MessageEvent) => {
  const { id, schema, files, tests, file } = ev.data
  try {
    const SQL = await ready
    const run = file ? runSqlFile(SQL, schema, files[file] ?? '') : null
    const results = tests ? runSqlTests(SQL, schema, files, tests) : []
    ;(self as unknown as Worker).postMessage({ id, run, results })
  } catch (e) {
    ;(self as unknown as Worker).postMessage({ id, fatal: (e as Error).message })
  }
}
