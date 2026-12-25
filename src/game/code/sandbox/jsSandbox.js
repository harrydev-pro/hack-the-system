/* HACK THE SYSTEM — JavaScript / backend sandbox.
 * Plain script, loaded as raw text after testkit.js. In a browser it runs inside a dedicated
 * Worker with network and storage APIs removed; the main thread kills the Worker if it runs
 * too long. The Node verification tests call __htsRunJs directly.
 *
 * Player code is CommonJS style: require('./file') and module.exports.
 * Built-in modules: phantom-server (simulated HTTP routing), phantom-db (in-memory tables),
 * phantom-crypto (SIMULATED hashing for the security mission — not real cryptography).
 */
;(function () {
  'use strict'
  var G = typeof globalThis !== 'undefined' ? globalThis : self
  var H = G.__hts

  /* ───────── loop guard (inserted into player code by loopGuard.ts) ───────── */
  var loops = {}
  G.__htsLoop = function (id, line) {
    var now = Date.now()
    var s = loops[id]
    if (!s || now - s.last > 100) loops[id] = s = { start: now, last: now }
    else s.last = now
    if (now - s.start > 2000) {
      loops[id] = null
      throw new RangeError('Possible infinite loop on line ' + line + ' — stopped after 2 seconds')
    }
  }

  /* ───────── stack → file:line ───────── */
  var FRAME = /hts:\/\/\/([^:)\s]+):(\d+)(?::(\d+))?/
  function locate(stack) {
    var m = FRAME.exec(String(stack || ''))
    return m ? m[1] + ':' + m[2] : ''
  }
  function locObj(stack) {
    var m = FRAME.exec(String(stack || ''))
    return m ? { file: m[1], line: Number(m[2]) } : {}
  }
  function cleanStack(stack) {
    return String(stack || '')
      .split('\n')
      .filter(function (l, i) { return i === 0 || /hts:\/\//.test(l) })
      .map(function (l) { return l.replace(/hts:\/\/\//g, '').replace(/hts-test:\/\/\//g, 'test: ') })
      .join('\n')
  }

  /* ───────── built-in modules ───────── */
  function clone(v) {
    return v === undefined ? undefined : JSON.parse(JSON.stringify(v))
  }

  function phantomServer(log) {
    function compile(path) {
      var keys = []
      var src = '^' + path.replace(/\/+$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\?:([A-Za-z_]\w*)/g, function (_, k) { keys.push(k); return '([^/]+)' }) + '/?$'
      return { re: new RegExp(src), keys: keys }
    }
    function createServer() {
      var routes = []
      var mws = []
      function add(method) {
        return function (path) {
          var handlers = Array.prototype.slice.call(arguments, 1)
          if (typeof path !== 'string' || !handlers.length) throw new TypeError('app.' + method.toLowerCase() + '(path, handler) needs a path string and a handler function')
          var c = compile(path)
          routes.push({ method: method, path: path, re: c.re, keys: c.keys, handlers: handlers })
          return app
        }
      }
      var app = {
        get: add('GET'), post: add('POST'), put: add('PUT'), patch: add('PATCH'), delete: add('DELETE'),
        use: function (fn) { mws.push(fn); return app },
        get routes() { return routes.map(function (r) { return r.method + ' ' + r.path }) },
      }
      app.__handle = function (req, res) {
        var route = null
        var params = {}
        for (var i = 0; i < routes.length && !route; i++) {
          var r = routes[i]
          if (r.method !== req.method) continue
          var m = r.re.exec(req.path)
          if (!m) continue
          route = r
          r.keys.forEach(function (k, j) { params[k] = decodeURIComponent(m[j + 1]) })
        }
        req.params = params
        var chain = mws.slice()
        if (route) chain = chain.concat(route.handlers)
        else chain.push(function (rq, rs) { rs.status(404).json({ error: 'Not found' }) })
        var idx = 0
        function next(err) {
          if (err) return Promise.reject(err)
          var fn = chain[idx++]
          if (!fn || res.sent) return Promise.resolve()
          return Promise.resolve().then(function () { return fn(req, res, next) })
        }
        return next()
      }
      return app
    }

    function request(app, method, url, opts) {
      opts = opts || {}
      if (!app || typeof app.__handle !== 'function') return Promise.reject(new TypeError('request() needs the app created with createServer() — did you forget module.exports = app?'))
      method = String(method || 'GET').toUpperCase()
      var qIdx = url.indexOf('?')
      var path = qIdx === -1 ? url : url.slice(0, qIdx)
      var query = {}
      if (qIdx !== -1) url.slice(qIdx + 1).split('&').forEach(function (p) {
        if (!p) return
        var kv = p.split('=')
        query[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' '))
      })
      var headers = {}
      Object.keys(opts.headers || {}).forEach(function (k) { headers[k.toLowerCase()] = String(opts.headers[k]) })
      var req = { method: method, url: url, path: path, query: Object.assign(query, opts.query || {}), headers: headers, body: clone(opts.body), params: {} }
      var res = {
        statusCode: 200, headers: {}, body: undefined, sent: false,
        status: function (c) { res.statusCode = c; return res },
        set: function (k, v) { res.headers[String(k).toLowerCase()] = String(v); return res },
        json: function (o) {
          if (res.sent) { log('warn', 'Response already sent for ' + method + ' ' + path + ' — res.json() called twice') ; return res }
          res.body = clone(o); res.headers['content-type'] = 'application/json'; res.sent = true; return res
        },
        send: function (x) {
          if (res.sent) { log('warn', 'Response already sent for ' + method + ' ' + path); return res }
          res.body = typeof x === 'object' && x !== null ? clone(x) : x; res.sent = true; return res
        },
        end: function () { res.sent = true; return res },
      }
      return app.__handle(req, res).then(
        function () {
          if (res.sent) return out()
          // Some handlers respond after a timer; give them a moment.
          return new Promise(function (resolve) {
            var waited = 0
            var t = setInterval(function () {
              waited += 20
              if (res.sent || waited >= 300) {
                clearInterval(t)
                if (!res.sent) {
                  log('warn', 'Handler for ' + method + ' ' + path + ' finished without sending a response (no res.json / res.send)')
                  res.statusCode = 500
                  res.body = { error: 'No response sent' }
                }
                resolve(out())
              }
            }, 20)
          })
        },
        function (err) {
          log('error', 'Unhandled error in ' + method + ' ' + path + ': ' + (err && err.name ? err.name + ': ' + err.message : String(err)), err && err.stack)
          return { status: 500, body: { error: 'Internal Server Error' }, headers: {} }
        },
      )
      function out() {
        return { status: res.statusCode, body: res.body, headers: res.headers }
      }
    }
    return { createServer: createServer, request: request }
  }

  function phantomDb(seed) {
    var tables = clone(seed || {}) || {}
    function table(name) {
      if (!tables[name]) tables[name] = []
      var rows = tables[name]
      var nextId = function () { return rows.reduce(function (m, r) { return Math.max(m, Number(r.id) || 0) }, 0) + 1 }
      return {
        all: function () { return clone(rows) },
        find: function (id) { var r = rows.find(function (x) { return String(x.id) === String(id) }); return r ? clone(r) : null },
        where: function (pred) { return clone(rows.filter(pred)) },
        insert: function (row) { var r = clone(row) || {}; if (r.id === undefined) r.id = nextId(); rows.push(r); return clone(r) },
        update: function (id, patch) {
          var r = rows.find(function (x) { return String(x.id) === String(id) })
          if (!r) return null
          Object.assign(r, clone(patch), { id: r.id })
          return clone(r)
        },
        remove: function (id) {
          var i = rows.findIndex(function (x) { return String(x.id) === String(id) })
          if (i === -1) return false
          rows.splice(i, 1)
          return true
        },
        count: function () { return rows.length },
      }
    }
    return { table: table, tables: function () { return Object.keys(tables) } }
  }

  /* SIMULATION ONLY: a deterministic string mixer standing in for a real password hash. */
  function phantomCrypto() {
    function mix(s) {
      var h1 = 0x811c9dc5, h2 = 0x01000193
      for (var r = 0; r < 64; r++) for (var i = 0; i < s.length; i++) {
        h1 = Math.imul(h1 ^ s.charCodeAt(i), 16777619) >>> 0
        h2 = Math.imul(h2 + s.charCodeAt(i) + r, 2246822519) >>> 0
      }
      return ('0000000' + h1.toString(16)).slice(-8) + ('0000000' + h2.toString(16)).slice(-8)
    }
    var counter = 0
    return {
      hash: function (text, salt) {
        if (typeof text !== 'string') throw new TypeError('hash(text, salt) needs a string')
        return 'sim$' + (salt || '') + '$' + mix(String(salt || '') + ':' + text)
      },
      randomSalt: function () { counter++; return mix('salt' + counter + ':' + Math.random()).slice(0, 12) },
      verify: function (text, stored) {
        var parts = String(stored).split('$')
        return parts.length === 3 && this.hash(String(text), parts[1]) === stored
      },
    }
  }

  /* ───────── module system ───────── */
  function normalize(parts) {
    var out = []
    parts.forEach(function (p) {
      if (!p || p === '.') return
      if (p === '..') out.pop()
      else out.push(p)
    })
    return out.join('/')
  }

  function makeRuntime(payload, log) {
    var files = payload.files
    var cache = {}
    var server = phantomServer(log)
    var builtins = {
      'phantom-server': function () { return { createServer: server.createServer } },
      'phantom-db': function () { return phantomDb(payload.dbSeed) },
      'phantom-crypto': phantomCrypto,
    }
    var builtinCache = {}

    function resolve(from, spec) {
      if (builtins[spec]) return spec
      if (spec.charAt(0) !== '.' && spec.charAt(0) !== '/') throw new Error("Cannot find module '" + spec + "' — only project files (./name) and phantom-server, phantom-db, phantom-crypto are available")
      var dir = from.indexOf('/') === -1 ? [] : from.split('/').slice(0, -1)
      var base = normalize(spec.charAt(0) === '/' ? spec.split('/') : dir.concat(spec.split('/')))
      var tries = [base, base + '.js', base + '.json', base + '/index.js']
      for (var i = 0; i < tries.length; i++) if (Object.prototype.hasOwnProperty.call(files, tries[i])) return tries[i]
      var e = new Error("Cannot find module '" + spec + "' (required from " + from + ')')
      e.code = 'MODULE_NOT_FOUND'
      throw e
    }

    function load(path) {
      if (builtins[path]) return builtinCache[path] || (builtinCache[path] = builtins[path]())
      if (cache[path]) return cache[path].exports
      var module = { exports: {} }
      cache[path] = module
      if (/\.json$/.test(path)) {
        module.exports = JSON.parse(files[path])
        return module.exports
      }
      // Header shares line 1 with the player's code, so reported line numbers match the editor.
      var fn = (0, eval)('(function (module, exports, require, __filename) {' + files[path] + '\n})\n//# sourceURL=hts:///' + path)
      fn(module, module.exports, function (spec) { return load(resolve(path, spec)) }, path)
      return module.exports
    }

    return {
      require: function (spec, from) { return load(resolve(from || 'index.js', spec)) },
      request: server.request,
    }
  }

  /* ───────── console capture ───────── */
  function makeConsole(post) {
    var count = 0
    function send(level, args) {
      count++
      if (count === 400) post({ type: 'console', entry: { level: 'warn', text: 'Console output limit reached — further logs hidden.' } })
      if (count >= 400) return
      var text = Array.prototype.map.call(args, function (a) { return typeof a === 'string' ? a : H.fmt(a) }).join(' ')
      var where = locObj(new Error().stack)
      post({ type: 'console', entry: { level: level, text: text, file: where.file, line: where.line } })
    }
    return {
      log: function () { send('log', arguments) },
      info: function () { send('info', arguments) },
      debug: function () { send('log', arguments) },
      warn: function () { send('warn', arguments) },
      error: function () { send('error', arguments) },
      table: function (t) { send('log', [t]) },
    }
  }

  function errorEntry(err) {
    var where = locObj(err && err.stack)
    return { level: 'error', text: err && err.name ? 'Uncaught ' + err.name + ': ' + err.message : 'Uncaught ' + H.fmt(err), file: where.file, line: where.line, stack: cleanStack(err && err.stack) }
  }

  /* ───────── entry point ───────── */
  function runJs(payload, post) {
    var con = makeConsole(post)
    var realConsole = G.console
    G.console = con
    function log(level, text, stack) {
      var where = locObj(stack)
      post({ type: 'console', entry: { level: level, text: text, file: where.file, line: where.line, stack: stack ? cleanStack(stack) : undefined } })
    }
    var done = function () { G.console = realConsole; post({ type: 'done' }) }

    if (payload.mode === 'run') {
      var rt = makeRuntime(payload, log)
      return Promise.resolve()
        .then(function () {
          var out = rt.require('./' + payload.entry, payload.entry)
          var app = out && out.__handle ? out : out && out.app && out.app.__handle ? out.app : null
          if (app) log('system', 'Simulated server ready — routes: ' + (app.routes.join(', ') || '(none)'))
          return new Promise(function (r) { setTimeout(r, 50) })
        })
        .catch(function (e) { post({ type: 'console', entry: errorEntry(e) }) })
        .then(done)
    }

    var tests = payload.tests || []
    var timeout = payload.testTimeoutMs || 2000
    var i = 0
    function nextTest() {
      if (i >= tests.length) return done()
      var t = tests[i]
      post({ type: 'test-start', index: i })
      var rt = makeRuntime(payload, log)
      var p
      try {
        var fn = (0, eval)('(async function (require, expect, request, console) {' + t.code + '\n})\n//# sourceURL=hts-test:///test' + (i + 1))
        p = fn(rt.require, H.expect, rt.request, con)
      } catch (e) {
        p = Promise.reject(e)
      }
      return H.withTimeout(p, timeout, 'a promise never settled')
        .then(
          function () { post({ type: 'test-result', index: i, result: { name: t.name, passed: true, hidden: !!t.hidden } }) },
          function (e) { post({ type: 'test-result', index: i, result: H.failure(t.name, t.hidden, e, locate) }) },
        )
        .then(function () { i++; return nextTest() })
    }
    return nextTest()
  }

  G.__htsRunJs = runJs

  /* ───────── Worker bootstrap ───────── */
  var isWorker = typeof WorkerGlobalScope !== 'undefined' && G instanceof WorkerGlobalScope
  if (isWorker) {
    // Lock down: challenge code gets no network, storage or nested workers.
    ;['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'importScripts', 'WebTransport', 'RTCPeerConnection', 'navigator'].forEach(function (k) {
      try { delete G[k] } catch (e) {}
      try { if (typeof WorkerGlobalScope !== 'undefined') delete WorkerGlobalScope.prototype[k] } catch (e) {}
      try { Object.defineProperty(G, k, { value: undefined, configurable: false, writable: false }) } catch (e) {}
    })
    var post = G.postMessage.bind(G)
    G.onmessage = function (ev) {
      runJs(ev.data, post)
    }
    G.onerror = function (msg, src, line) {
      post({ type: 'console', entry: { level: 'error', text: String(msg), line: line } })
      return true
    }
    G.onunhandledrejection = function (ev) {
      post({ type: 'console', entry: errorEntry(ev.reason) })
    }
  }
})()
