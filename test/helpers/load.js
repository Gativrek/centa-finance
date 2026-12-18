// Loads Centa's browser scripts (www/js/*.js) into one node:vm context, the way
// index.html loads them: plain scripts sharing one global scope, in the same order.
// The app code is not changed to be testable; instead the browser APIs it touches are
// faked here:
//   - localStorage: a Map-backed Storage
//   - document / DOM: a "blackhole" object that accepts any read, write or call, so
//     render functions run without a page (tests only look at state and return values)
//   - Intl, crypto (WebCrypto), TextEncoder/Decoder, atob/btoa: Node's real ones
// boot.js is not loaded (it is the DOMContentLoaded init and wires up the page).
//
// Usage:
//   const app = loadApp();              // fresh context, empty storage
//   app.recurringDue(r, today)          // app functions are globals on the context
//   app.run('state')                    // read let/const globals (not context props)
//   app.localStorage                    // the fake storage
//   app.setNow(new Date(2026, 11, 31, 22)) // pin what new Date() returns
//   loadApp({ now: ... })               // or pin it before the scripts load
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const JS_DIR = path.join(__dirname, '..', '..', 'www', 'js');
const INDEX = path.join(__dirname, '..', '..', 'www', 'index.html');

// Script order straight from index.html, minus boot.js.
function scriptOrder() {
  const html = fs.readFileSync(INDEX, 'utf8');
  return [...html.matchAll(/<script src="js\/([a-z0-9-]+\.js)"><\/script>/g)]
    .map(m => m[1])
    .filter(f => f !== 'boot.js');
}

class MemoryStorage {
  constructor(seed = {}) { this._m = new Map(Object.entries(seed)); }
  get length() { return this._m.size; }
  key(i) { return [...this._m.keys()][i] ?? null; }
  getItem(k) { return this._m.has(String(k)) ? this._m.get(String(k)) : null; }
  setItem(k, v) { this._m.set(String(k), String(v)); }
  removeItem(k) { this._m.delete(String(k)); }
  clear() { this._m.clear(); }
  toObject() { return Object.fromEntries(this._m); }
}

// Anything read from it is another blackhole; calling it returns one; it is empty
// when iterated, '' as a string and 0 as a number. Writes are accepted and ignored.
function blackhole() {
  const fn = function () {};
  const handler = {
    get(_t, prop) {
      if (prop === Symbol.toPrimitive) return hint => (hint === 'number' ? 0 : '');
      if (prop === Symbol.iterator) return function* () {};
      if (prop === 'length') return 0;
      if (prop === 'then') return undefined; // not a thenable
      return hole;
    },
    set() { return true; },
    apply() { return hole; },
    construct() { return hole; },
    has() { return true; },
  };
  const hole = new Proxy(fn, handler);
  return hole;
}

// A Date whose "now" can be pinned, so code that calls new Date() / Date.now() sees a
// chosen moment. Everything else (local time zone from TZ, parsing, maths) is real.
function makeClock() {
  let pinned = null;
  class ClockDate extends Date {
    constructor(...args) { if (args.length === 0 && pinned !== null) super(pinned); else super(...args); }
    static now() { return pinned !== null ? pinned : Date.now(); }
  }
  return { ClockDate, set(ms) { pinned = ms == null ? null : +ms; } };
}

function loadApp({ storage = {}, quiet = true, now = null } = {}) {
  const clock = makeClock();
  clock.set(now);
  const localStorage = new MemoryStorage(storage);
  const hole = blackhole();
  const document = new Proxy({}, {
    get(_t, prop) {
      if (prop === 'querySelectorAll' || prop === 'getElementsByClassName') return () => [];
      if (prop === 'getElementById' || prop === 'querySelector') return () => hole;
      if (prop === 'documentElement' || prop === 'body') return hole;
      return hole;
    },
  });
  const sandbox = {
    localStorage,
    document,
    navigator: { language: 'pt-BR', languages: ['pt-BR'], userAgent: 'node' },
    location: { reload() {}, href: 'http://localhost/' },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    performance: globalThis.performance,
    alert() {}, confirm: () => true, prompt: () => null,
    fetch: async () => { throw new Error('no network in tests'); },
    console: quiet ? { ...console, error() {}, warn() {} } : console,
    Date: clock.ClockDate,
    Intl, crypto: globalThis.crypto, TextEncoder, TextDecoder, atob, btoa,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  const context = vm.createContext(sandbox);

  for (const file of scriptOrder()) {
    const code = fs.readFileSync(path.join(JS_DIR, file), 'utf8');
    vm.runInContext(code, context, { filename: `www/js/${file}` });
  }
  // let/const globals live in the context's script scope, not on the global object.
  context.run = code => vm.runInContext(code, context);
  // Pin "now" (a Date or ms; null = real time).
  context.setNow = d => clock.set(d);
  return context;
}

// Values from the app have the vm context's Array/Object prototypes, so deepStrictEqual
// against test literals fails; compare plain JSON copies instead.
const plain = v => JSON.parse(JSON.stringify(v));

module.exports = { loadApp, MemoryStorage, plain };
