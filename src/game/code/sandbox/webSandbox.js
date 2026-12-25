/* HACK THE SYSTEM — web page sandbox harness.
 * Injected (after testkit.js) at the top of every player page rendered in the sandboxed
 * iframe (sandbox="allow-scripts allow-forms", no same-origin, CSP blocks all network).
 * Provides: console/error capture, an in-memory localStorage, the mock API behind fetch(),
 * alert() → console, and DOM test helpers. Reports to the game with postMessage.
 */
;(function () {
  'use strict'
  var W = window
  var H = W.__hts
  var C = W.__HTS_CONFIG || {}
  var post = W.__htsPost || function (m) { m.token = C.token; W.parent.postMessage(m, '*') }

  /* ───────── loop guard ───────── */
  var loops = {}
  W.__htsLoop = function (id, line) {
    var now = Date.now()
    var s = loops[id]
    if (!s || now - s.last > 100) loops[id] = s = { start: now, last: now }
    else s.last = now
    if (now - s.start > 2000) {
      loops[id] = null
      throw new RangeError('Possible infinite loop on line ' + line + ' — stopped after 2 seconds')
    }
  }

  /* ───────── console ───────── */
  var FRAME = /hts:\/\/\/([^:)\s]+):(\d+)/
  function where(stack) {
    var m = FRAME.exec(String(stack || ''))
    return m ? { file: m[1], line: Number(m[2]) } : {}
  }
  var count = 0
  function send(level, args) {
    count++
    if (count === 400) post({ type: 'console', entry: { level: 'warn', text: 'Console output limit reached — further logs hidden.' } })
    if (count >= 400) return
    var text = Array.prototype.map.call(args, function (a) { return typeof a === 'string' ? a : H.fmt(a) }).join(' ')
    var w = where(new Error().stack)
    post({ type: 'console', entry: { level: level, text: text, file: w.file, line: w.line } })
  }
  var logs = []
  W.console = {
    log: function () { logs.push(Array.prototype.join.call(arguments, ' ')); send('log', arguments) },
    info: function () { send('info', arguments) },
    debug: function () { send('log', arguments) },
    warn: function () { send('warn', arguments) },
    error: function () { send('error', arguments) },
    table: function (t) { send('log', [t]) },
  }
  W.alert = function (m) { send('info', ['[alert] ' + m]) }
  W.confirm = function (m) { send('info', ['[confirm] ' + m + ' → OK']); return true }
  W.prompt = function (m, d) { send('info', ['[prompt] ' + m]); return d === undefined ? '' : d }

  function errorEntry(msg, src, line, err) {
    var m = /hts:\/\/\/([^:)\s]+)/.exec(String(src || ''))
    var w = where(err && err.stack)
    var stack = err && err.stack ? String(err.stack).split('\n').filter(function (l, i) { return i === 0 || /hts:\/\//.test(l) }).join('\n').replace(/hts:\/\/\//g, '') : undefined
    return { level: 'error', text: String(msg).indexOf('Uncaught') === 0 ? String(msg) : 'Uncaught ' + msg, file: w.file || (m && m[1]), line: w.line || line, stack: stack }
  }
  W.addEventListener('error', function (ev) {
    if (ev.target && ev.target !== W && ev.target.tagName) {
      post({ type: 'console', entry: { level: 'error', text: 'Failed to load ' + (ev.target.src || ev.target.href || ev.target.tagName.toLowerCase()) } })
      return
    }
    post({ type: 'console', entry: errorEntry(ev.message, ev.filename, ev.lineno, ev.error) })
  }, true)
  W.addEventListener('unhandledrejection', function (ev) {
    var r = ev.reason
    post({ type: 'console', entry: errorEntry('(in promise) ' + (r && r.name ? r.name + ': ' + r.message : H.fmt(r)), '', 0, r) })
  })
  document.addEventListener('securitypolicyviolation', function (ev) {
    var d = ev.violatedDirective || ev.effectiveDirective || ''
    if (d.indexOf('form-action') === 0) post({ type: 'console', entry: { level: 'warn', text: 'A form tried to submit and reload the page. Call event.preventDefault() in your submit handler.' } })
    else if (d.indexOf('connect-src') === 0) post({ type: 'console', entry: { level: 'error', text: 'Blocked network request to ' + ev.blockedURI + ' — the sandbox has no internet. Use the mock API (paths starting /api/).' } })
    else post({ type: 'console', entry: { level: 'warn', text: 'Sandbox blocked: ' + d + ' ' + (ev.blockedURI || '') } })
  })
  ;(C.missing || []).forEach(function (p) {
    post({ type: 'console', entry: { level: 'error', text: 'GET ' + p + ' 404 (Not Found) — file referenced in your HTML does not exist' } })
  })

  /* ───────── storage (opaque-origin iframes have none, so emulate it) ───────── */
  function makeStorage(initial, persist) {
    var data = {}
    Object.keys(initial || {}).forEach(function (k) { data[k] = String(initial[k]) })
    var s = {
      getItem: function (k) { k = String(k); return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null },
      setItem: function (k, v) { data[String(k)] = String(v); persist && persist(data) },
      removeItem: function (k) { delete data[String(k)]; persist && persist(data) },
      clear: function () { data = {}; persist && persist(data) },
      key: function (i) { return Object.keys(data)[i] || null },
    }
    Object.defineProperty(s, 'length', { get: function () { return Object.keys(data).length } })
    return s
  }
  var local = makeStorage(C.storage, function (d) { post({ type: 'storage', data: d }) })
  try { Object.defineProperty(W, 'localStorage', { value: local, configurable: true }) } catch (e) {}
  try { Object.defineProperty(W, 'sessionStorage', { value: makeStorage({}), configurable: true }) } catch (e) {}

  /* ───────── mock API behind fetch() ───────── */
  var api = C.mockApi || { routes: {} }
  var calls = []
  function routeFor(method, path) {
    var sc = (C.scenario && api.scenarios && api.scenarios[C.scenario]) || {}
    var key = method + ' ' + path
    if (sc[key]) return sc[key]
    if (api.routes[key]) return api.routes[key]
    // Pattern keys like "GET /api/agents/:id".
    var all = Object.assign({}, api.routes, sc)
    var keys = Object.keys(all)
    for (var i = 0; i < keys.length; i++) {
      var parts = keys[i].split(' ')
      if (parts[0] !== method) continue
      var re = new RegExp('^' + parts[1].replace(/:[A-Za-z_]\w*/g, '[^/]+') + '$')
      if (re.test(path)) return all[keys[i]]
    }
    return null
  }
  function Response(status, body) {
    var text = typeof body === 'string' ? body : JSON.stringify(body)
    return {
      ok: status >= 200 && status < 300,
      status: status,
      statusText: status === 200 ? 'OK' : status === 404 ? 'Not Found' : status >= 500 ? 'Server Error' : '',
      headers: { get: function (k) { return /content-type/i.test(k) ? 'application/json' : null } },
      json: function () { return new Promise(function (res, rej) { try { res(JSON.parse(text)) } catch (e) { rej(new SyntaxError('Unexpected token in JSON')) } }) },
      text: function () { return Promise.resolve(text) },
    }
  }
  W.fetch = function (input, init) {
    init = init || {}
    var url = typeof input === 'string' ? input : input && input.url
    var method = String(init.method || 'GET').toUpperCase()
    var path = String(url).replace(/^https?:\/\/[^/]+/, '').split('?')[0]
    var body
    try { body = init.body ? JSON.parse(init.body) : undefined } catch (e) { body = init.body }
    calls.push({ method: method, url: String(url), path: path, body: body, headers: init.headers || {} })
    post({ type: 'console', entry: { level: 'system', text: '→ ' + method + ' ' + url } })
    if (/^https?:\/\//.test(String(url)) && !/^https?:\/\/(localhost|api\.phantom\.local)/.test(String(url))) {
      return Promise.reject(new TypeError('Failed to fetch — the sandbox has no internet. Use the mock API (paths starting /api/).'))
    }
    var r = routeFor(method, path)
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (r && r.status === 0) return reject(new TypeError('Failed to fetch (network error)'))
        var res = r ? Response(r.status, r.body) : Response(404, { error: 'No mock route for ' + method + ' ' + path })
        post({ type: 'console', entry: { level: 'system', text: '← ' + res.status + ' ' + method + ' ' + path } })
        resolve(res)
      }, r && r.delayMs !== undefined ? r.delayMs : 60)
    })
  }

  /* ───────── test helpers (available to test code as globals) ───────── */
  function el(x) {
    if (typeof x !== 'string') return x
    var e = document.querySelector(x)
    if (!e) throw H.Fail('an element matching "' + x + '"', x, 'nothing found')
    return e
  }
  var helpers = {
    expect: H.expect,
    $: function (s) { return document.querySelector(s) },
    $$: function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)) },
    text: function (x) { var e = typeof x === 'string' ? document.querySelector(x) : x; return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : '' },
    style: function (x, prop) { return getComputedStyle(el(x)).getPropertyValue(prop).trim() },
    type: function (x, value) {
      var e = el(x)
      e.focus && e.focus()
      var proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      var setter = Object.getOwnPropertyDescriptor(proto, 'value')
      if (setter && setter.set && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA')) setter.set.call(e, value)
      else e.value = value
      e.dispatchEvent(new Event('input', { bubbles: true }))
      e.dispatchEvent(new Event('change', { bubbles: true }))
    },
    click: function (x) { el(x).click() },
    submit: function (x) {
      var f = el(x)
      if (f.tagName !== 'FORM') f = f.closest('form') || f
      if (typeof f.requestSubmit === 'function') f.requestSubmit()
      else f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    },
    wait: function (ms) { return new Promise(function (r) { setTimeout(r, ms) }) },
    waitFor: function (fn, ms) {
      ms = ms || 1500
      var start = Date.now()
      return new Promise(function (resolve, reject) {
        ;(function poll() {
          var v, err
          try { v = fn() } catch (e) { err = e }
          if (v && !err) return resolve(v)
          if (Date.now() - start > ms) return err ? reject(err) : reject(H.Fail('condition to become true within ' + ms / 1000 + 's'))
          setTimeout(poll, 25)
        })()
      })
    },
    source: function (p) { return (C.files || {})[p] || '' },
    files: C.files || {},
    logs: logs,
    api: { calls: calls },
  }
  W.__htsHelpers = helpers

  /* ───────── run the test (if this page load is a test) ───────── */
  if (C.mode === 'test') {
    W.addEventListener('load', function () {
      setTimeout(function () {
        var fn = W.__HTS_TEST
        var p
        try {
          p = typeof fn === 'function' ? fn(helpers) : Promise.reject(new Error('test did not load — your page may have a fatal HTML error'))
        } catch (e) {
          p = Promise.reject(e)
        }
        H.withTimeout(p, 3000, 'the page never reached the expected state').then(
          function () { post({ type: 'test-result', result: { name: C.testName, passed: true, hidden: !!C.hidden } }) },
          function (e) {
            post({ type: 'test-result', result: H.failure(C.testName, C.hidden, e, function (s) { var w = where(s); return w.file ? w.file + ':' + w.line : '' }) })
          },
        )
      }, 40)
    })
  }
})()
