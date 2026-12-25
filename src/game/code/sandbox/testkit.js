/* HACK THE SYSTEM — sandbox test kit.
 * Plain script (no imports). Loaded as raw text into the JS Worker, the web iframe and the
 * Node verification tests. Defines globalThis.__hts with expect() and runTests().
 */
;(function () {
  'use strict'
  var G = typeof globalThis !== 'undefined' ? globalThis : self

  function fmt(v, depth) {
    depth = depth || 0
    if (v === undefined) return 'undefined'
    if (v === null) return 'null'
    if (typeof v === 'string') return JSON.stringify(v)
    if (typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return String(v)
    if (typeof v === 'function') return '[Function ' + (v.name || 'anonymous') + ']'
    if (typeof v === 'symbol') return v.toString()
    if (depth > 3) return Array.isArray(v) ? '[…]' : '{…}'
    if (Array.isArray(v)) {
      var items = v.slice(0, 20).map(function (x) { return fmt(x, depth + 1) })
      if (v.length > 20) items.push('… ' + (v.length - 20) + ' more')
      return '[' + items.join(', ') + ']'
    }
    if (typeof Element !== 'undefined' && v instanceof Element) return '<' + v.tagName.toLowerCase() + (v.id ? '#' + v.id : '') + '>'
    if (v instanceof Error) return v.name + ': ' + v.message
    if (v instanceof Date) return 'Date(' + (isNaN(v) ? 'Invalid' : v.toISOString()) + ')'
    if (v instanceof Map) return 'Map(' + v.size + ')'
    if (v instanceof Set) return 'Set(' + v.size + ')'
    try {
      var keys = Object.keys(v)
      var parts = keys.slice(0, 20).map(function (k) { return k + ': ' + fmt(v[k], depth + 1) })
      if (keys.length > 20) parts.push('…')
      return '{ ' + parts.join(', ') + ' }'
    } catch (e) {
      return String(v)
    }
  }

  function deepEqual(a, b) {
    if (Object.is(a, b)) return true
    if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false
    if (Array.isArray(a) !== Array.isArray(b)) return false
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
    var ka = Object.keys(a).filter(function (k) { return a[k] !== undefined })
    var kb = Object.keys(b).filter(function (k) { return b[k] !== undefined })
    if (ka.length !== kb.length) return false
    for (var i = 0; i < ka.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(b, ka[i]) || !deepEqual(a[ka[i]], b[ka[i]])) return false
    }
    return true
  }

  /** Assertion failure: carries expected/actual so visible tests can show a diff. */
  function Fail(message, expected, actual) {
    var e = new Error(message)
    e.__htsFail = true
    if (arguments.length > 1) e.expected = fmt(expected)
    if (arguments.length > 2) e.actual = fmt(actual)
    return e
  }

  function expect(actual) {
    function make(negate) {
      function check(pass, message, expected, actualShown) {
        if (pass === negate) {
          var msg = (negate ? 'Expected NOT: ' : '') + message
          throw arguments.length > 2 ? Fail(msg, expected, actualShown === undefined ? actual : actualShown) : Fail(msg)
        }
      }
      var m = {
        toBe: function (e) { check(Object.is(actual, e), 'values to be identical (===)', e) },
        toEqual: function (e) { check(deepEqual(actual, e), 'values to be equal', e) },
        toStrictEqual: function (e) { check(deepEqual(actual, e), 'values to be equal', e) },
        toBeTruthy: function () { check(!!actual, 'a truthy value', 'truthy') },
        toBeFalsy: function () { check(!actual, 'a falsy value', 'falsy') },
        toBeNull: function () { check(actual === null, 'null', null) },
        toBeUndefined: function () { check(actual === undefined, 'undefined', undefined) },
        toBeDefined: function () { check(actual !== undefined, 'a defined value', 'defined') },
        toBeNaN: function () { check(Number.isNaN(actual), 'NaN', NaN) },
        toBeGreaterThan: function (n) { check(actual > n, 'a value greater than ' + fmt(n), '> ' + n) },
        toBeGreaterThanOrEqual: function (n) { check(actual >= n, 'a value ≥ ' + fmt(n), '>= ' + n) },
        toBeLessThan: function (n) { check(actual < n, 'a value less than ' + fmt(n), '< ' + n) },
        toBeLessThanOrEqual: function (n) { check(actual <= n, 'a value ≤ ' + fmt(n), '<= ' + n) },
        toBeCloseTo: function (n, digits) {
          var d = digits === undefined ? 2 : digits
          check(typeof actual === 'number' && Math.abs(actual - n) < Math.pow(10, -d) / 2, 'a number close to ' + n, n)
        },
        toContain: function (x) {
          var ok = typeof actual === 'string' ? actual.indexOf(x) !== -1 : !!actual && typeof actual.indexOf === 'function' && actual.indexOf(x) !== -1
          check(ok, 'value to contain ' + fmt(x), 'contains ' + fmt(x))
        },
        toContainEqual: function (x) {
          check(Array.isArray(actual) && actual.some(function (y) { return deepEqual(y, x) }), 'array to contain an item equal to ' + fmt(x), 'contains ' + fmt(x))
        },
        toMatch: function (re) {
          var r = typeof re === 'string' ? new RegExp(re) : re
          check(typeof actual === 'string' && r.test(actual), 'string to match ' + String(r), String(r))
        },
        toHaveLength: function (n) {
          var len = actual == null ? undefined : actual.length
          check(len === n, 'length ' + n, n, len)
        },
        toHaveProperty: function (k, v) {
          var has = actual != null && Object.prototype.hasOwnProperty.call(Object(actual), k)
          if (arguments.length > 1) check(has && deepEqual(actual[k], v), 'property "' + k + '" equal to ' + fmt(v), v, has ? actual[k] : undefined)
          else check(has, 'property "' + k + '"', k)
        },
        toBeInstanceOf: function (C) { check(actual instanceof C, 'an instance of ' + (C && C.name), C && C.name) },
        toBeTypeOf: function (t) { check(typeof actual === t, 'typeof ' + t, t, typeof actual) },
        toThrow: function (match) {
          if (typeof actual !== 'function') throw Fail('expect(fn).toThrow() needs a function')
          var threw = false
          var err
          try { actual() } catch (e) { threw = true; err = e }
          var msg = String(err && err.message)
          var ok = threw && (match === undefined || (match instanceof RegExp ? match.test(msg) : msg.indexOf(match) !== -1))
          check(ok, 'function to throw' + (match ? ' ' + fmt(match) : ''), 'throws', threw ? 'threw ' + fmt(err) : 'did not throw')
        },
      }
      return m
    }
    var api = make(false)
    api.not = make(true)
    function asyncWrap(wantReject) {
      var out = {}
      ;['toBe', 'toEqual', 'toBeTruthy', 'toBeFalsy', 'toContain', 'toMatch', 'toHaveLength', 'toHaveProperty', 'toBeNull', 'toBeDefined'].forEach(function (k) {
        out[k] = function () {
          var args = arguments
          return Promise.resolve(actual).then(
            function (v) {
              if (wantReject) throw Fail('promise to reject', 'rejected', 'resolved ' + fmt(v))
              var e = expect(v)
              return e[k].apply(e, args)
            },
            function (err) {
              if (!wantReject) throw Fail('promise to resolve', 'resolved', 'rejected ' + fmt(err))
              var e = expect(err && err.message !== undefined ? err.message : err)
              return e[k].apply(e, args)
            },
          )
        }
      })
      out.toThrow = function (match) {
        return Promise.resolve(actual).then(
          function () { throw Fail('promise to reject', 'rejected', 'resolved') },
          function (err) {
            if (match && String(err && err.message).indexOf(match) === -1) throw Fail('rejection message to contain ' + fmt(match), match, err && err.message)
          },
        )
      }
      return out
    }
    api.resolves = asyncWrap(false)
    api.rejects = asyncWrap(true)
    return api
  }

  function withTimeout(p, ms, label) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('Timed out after ' + ms / 1000 + 's — ' + label)) }, ms)
      Promise.resolve(p).then(
        function (v) { clearTimeout(t); resolve(v) },
        function (e) { clearTimeout(t); reject(e) },
      )
    })
  }

  /** Turns a thrown value into a test result. `locate` maps a stack to "file:line". */
  function failure(name, hidden, err, locate) {
    var r = { name: name, passed: false, hidden: !!hidden }
    if (err && err.__htsFail) {
      r.message = err.message
      if (err.expected !== undefined) r.expected = err.expected
      if (err.actual !== undefined) r.actual = err.actual
      r.assertion = true
    } else {
      var where = err && err.stack && locate ? locate(err.stack) : ''
      r.message = (err && err.name ? err.name + ': ' + err.message : 'Thrown: ' + fmt(err)) + (where ? ' (' + where + ')' : '')
    }
    return r
  }

  G.__hts = G.__hts || {}
  G.__hts.fmt = fmt
  G.__hts.deepEqual = deepEqual
  G.__hts.expect = expect
  G.__hts.Fail = Fail
  G.__hts.withTimeout = withTimeout
  G.__hts.failure = failure
})()
