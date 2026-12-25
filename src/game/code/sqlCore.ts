import type { SqlResultSet, TestDef, TestResult } from './types'

/**
 * SQL challenge logic, independent of where sql.js runs (Worker in the game, Node in tests).
 * Every test starts from a fresh in-memory database built from the challenge schema.
 */

// Minimal structural types for sql.js so this file does not depend on its typings.
export interface SqlDb {
  exec(sql: string): { columns: string[]; values: unknown[][] }[]
  run(sql: string): unknown
  close(): void
}
export interface SqlLib {
  Database: new () => SqlDb
}

function fresh(SQL: SqlLib, schema: string): SqlDb {
  const db = new SQL.Database()
  db.run('PRAGMA foreign_keys = ON;')
  if (schema.trim()) db.exec(schema)
  return db
}

function exec(db: SqlDb, sql: string): SqlResultSet[] {
  if (!sql.trim()) return []
  return db.exec(sql).map((r) => ({ columns: r.columns, values: r.values }))
}

const norm = (v: unknown) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v)
const rowKey = (r: unknown[]) => JSON.stringify(r.map(norm))

function sameRows(a: SqlResultSet | undefined, b: SqlResultSet | undefined, ordered: boolean): string | null {
  if (!a && !b) return null
  if (!a) return 'Your query returned no result set — did it end with a SELECT?'
  if (!b) return 'Expected no result set'
  if (a.columns.length !== b.columns.length) return `Expected ${b.columns.length} column(s), got ${a.columns.length}`
  if (a.values.length !== b.values.length) return `Expected ${b.values.length} row(s), got ${a.values.length}`
  const ka = a.values.map(rowKey)
  const kb = b.values.map(rowKey)
  if (ordered) {
    const i = ka.findIndex((k, j) => k !== kb[j])
    return i === -1 ? null : `Row ${i + 1} differs (check filters and ORDER BY)`
  }
  const sa = [...ka].sort()
  const sb = [...kb].sort()
  return sa.every((k, i) => k === sb[i]) ? null : 'The rows returned do not match the expected result'
}

const preview = (s: SqlResultSet | undefined) =>
  s ? `${s.columns.join(' | ')}\n${s.values.slice(0, 8).map((r) => r.map((v) => (v === null ? 'NULL' : String(v))).join(' | ')).join('\n')}${s.values.length > 8 ? `\n… ${s.values.length - 8} more` : ''}` : '(no rows)'

/** Runs one SQL file against a fresh database and returns its result sets, or the error message. */
export function runSqlFile(SQL: SqlLib, schema: string, sql: string): { sets: SqlResultSet[]; error?: string } {
  const db = fresh(SQL, schema)
  try {
    return { sets: exec(db, sql) }
  } catch (e) {
    return { sets: [], error: (e as Error).message }
  } finally {
    db.close()
  }
}

export function runSqlTests(SQL: SqlLib, schema: string, files: Record<string, string>, tests: TestDef[]): TestResult[] {
  return tests.map((t) => {
    const hidden = !!t.hidden
    const src = files[t.file ?? ''] ?? ''
    if (!src.replace(/--.*$/gm, '').trim()) return { name: t.name, passed: false, hidden, message: `${t.file} is empty — write your query there` }
    let mine: SqlResultSet | undefined
    let ref: SqlResultSet | undefined
    const db = fresh(SQL, schema)
    try {
      const sets = exec(db, src)
      mine = t.check ? exec(db, t.check)[0] ?? { columns: [], values: [] } : sets[sets.length - 1]
    } catch (e) {
      db.close()
      return { name: t.name, passed: false, hidden, message: `SQL error in ${t.file}: ${(e as Error).message}` }
    }
    db.close()
    const rdb = fresh(SQL, schema)
    try {
      const sets = exec(rdb, t.reference ?? '')
      ref = t.check ? exec(rdb, t.check)[0] ?? { columns: [], values: [] } : sets[sets.length - 1]
    } finally {
      rdb.close()
    }
    const diff = sameRows(mine, ref, !!t.ordered)
    if (!diff) return { name: t.name, passed: true, hidden }
    return hidden
      ? { name: t.name, passed: false, hidden, message: diff }
      : { name: t.name, passed: false, hidden, message: diff, expected: preview(ref), actual: preview(mine) }
  })
}
