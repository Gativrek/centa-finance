// Sprouty / Brotinho (sprouty.js): which events fire, their limits and odds, the month
// overview, the recap, and that every line exists in every tone and language.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./helpers/load');

const NOW = new Date(2026, 10, 19, 15); // Thu 19 Nov 2026, 15:00
const at = (d, h = 15) => new Date(2026, 10, d, h);

// roll: what Math.random() returns (0 = every chance passes).
function app({ now = NOW, state = {}, prefs = {}, roll = 0, seen = true } = {}) {
  const a = loadApp({ now, storage: { ft_lang: 'pt', ft_sprouty: JSON.stringify({ intro: true, ...prefs }) } });
  a.set = s => a.run(`Object.assign(state, ${JSON.stringify(s)})`);
  a.roll = v => a.run(`Math.random = () => ${v}`);
  a.roll(roll);
  if (seen) a.sproutyOpened(); // first contact, with nothing in the profile yet
  a.set({ currentMonth: '2026-11', ...state });
  a.cur = () => plain(a.sproutyLog().p.default.cur);
  a.pops = [];
  a.showSproutyPop = r => a.pops.push(r.ev);
  return a;
}
const tx = (date, extra = {}) => ({ id: Math.random().toString(36), type: 'expense', amount: 10, category: 'food', date, notes: '', method: null, ...extra });
const bill = (id, day, extra = {}) => ({ id, name: 'Internet', amount: 120, category: 'utilities', frequency: 'monthly', dayOfMonth: day, active: true, ...extra });
const goal = { id: 'g1', name: 'Reserva', target: 100 };
const goalDone = { goals: [goal], transactions: [tx('2026-11-10', { type: 'savings', category: 'g1', amount: 100 })] };

test('bill due tomorrow: fires once per due date; two bills share one message', () => {
  const a = app({ state: { recurring: [bill('a', 20), bill('b', 20), bill('c', 21)] } });
  assert.equal(a.sproutyCheck(), true);
  assert.deepEqual([a.cur().ev, a.cur().v.n, a.cur().v.amt], ['bill', 2, 240]);
  a.sproutyDone('bill', false);
  assert.equal(a.sproutyCheck(), false); // same day, same bills
  a.setNow(at(20));
  assert.equal(a.sproutyCheck(), true);  // bill c, due the 21st
  assert.equal(a.cur().v.n, 1);
});

test('goal: once ever, and a goal already done before he arrived stays quiet', () => {
  const a = app({ state: goalDone });
  assert.equal(a.sproutyCheck(), true);
  assert.equal(a.cur().ev, 'goal');
  a.setNow(at(20));
  assert.equal(a.sproutyCheck(), false);

  const old = app({ seen: false, state: goalDone });
  assert.equal(old.sproutyOpened(), false);
  old.setNow(at(20));
  assert.equal(old.sproutyOpened(), false);
});

test('restored data counts as already seen', () => {
  const a = app();
  assert.equal(a.applyBackupObject({ version: 4, ...goalDone }), true);
  assert.equal(a.sproutyCheck(), false);
});

test('priority: the bill wins, the goal waits for the next open', () => {
  const a = app({ state: { ...goalDone, recurring: [bill('a', 20)] } });
  a.sproutyCheck();
  assert.equal(a.cur().ev, 'bill');
  assert.equal(a.sproutyCheck(), false); // a reaction is already up
  a.sproutyDone('bill', true);
  a.sproutyCheck();
  assert.equal(a.cur().ev, 'goal');
});

test('salary: once a month, only while it is recent', () => {
  const pay = d => ({ transactions: [tx(d, { type: 'income', category: 'salary', amount: 5000 })] });
  assert.equal(app({ state: pay('2026-11-18') }).sproutyCheck(), true);
  assert.equal(app({ state: pay('2026-11-05') }).sproutyCheck(), false);
});

test('last installment: on its own day, not when the purchase is logged', () => {
  const part = (n, date) => tx(date, { notes: 'Celular', amount: 210, installment: { group: 'g', n, of: 2 } });
  const a = app({ state: { transactions: [part(1, '2026-10-21'), part(2, '2026-11-21')] } });
  assert.equal(a.sproutyCheck(), false);
  a.setNow(at(21));
  assert.equal(a.sproutyCheck(), true);
  assert.deepEqual([a.cur().ev, a.cur().v.name], ['inst', 'Celular']);
});

test('back after 7 days away, not after 6', () => {
  const a = app({ state: { transactions: [tx('2026-11-01')] } });
  a.setNow(at(25));
  assert.equal(a.sproutyOpened(), false);
  a.setNow(new Date(2026, 11, 2, 9));
  assert.equal(a.sproutyOpened(), true);
  assert.deepEqual([a.cur().ev, a.cur().v.n], ['away', 7]);
});

test('streak: 7 days by hand; auto-added bills do not count; once per streak', () => {
  const days = n => Array.from({ length: n }, (_, i) => tx(`2026-11-${String(19 - i).padStart(2, '0')}`));
  assert.equal(app({ state: { transactions: days(6) } }).sproutyCheck(), false);
  assert.equal(app({ state: { transactions: [...days(6), tx('2026-11-13', { recurringId: 'r' })] } }).sproutyCheck(), false);
  const a = app({ state: { transactions: days(7) } });
  assert.equal(a.sproutyCheck(), true);
  a.setNow(at(20));
  assert.equal(a.sproutyCheck(), false);
});

const history = ['2026-08-05', '2026-09-05', '2026-10-05'].map(d => tx(d, { amount: 100, category: 'shopping' }));
const big = tx('2026-11-19', { amount: 300, category: 'shopping' });

test('big purchase: 3x the usual, with three months of history, once a week', () => {
  const a = app({ state: { transactions: history } });
  a.sproutySaved({ ...big, amount: 299 }, '');
  assert.deepEqual(a.pops, []);
  a.sproutySaved(big, '');
  a.sproutySaved(big, '');
  assert.deepEqual(a.pops, ['big']);
  a.setNow(at(26));
  a.sproutySaved({ ...big, date: '2026-11-26' }, '');
  assert.deepEqual(a.pops, ['big', 'big']);
  const young = app({ state: { transactions: history.slice(1) } });
  young.sproutySaved(big, '');
  assert.deepEqual(young.pops, []);
});

test('late night: 23h to 5h, for an expense dated now', () => {
  const at = (h, date, extra) => { const a = app({ now: new Date(2026, 10, 19, h) }); a.sproutySaved(tx(date, extra), ''); return a.pops; };
  assert.deepEqual(at(23, '2026-11-19'), ['late']);
  assert.deepEqual(at(22, '2026-11-19'), []);
  assert.deepEqual(at(4, '2026-11-18'), ['late']);
  assert.deepEqual(at(5, '2026-11-19'), []);
  assert.deepEqual(at(23, '2026-11-02'), []); // catching up on old entries
  assert.deepEqual(at(23, '2026-11-19', { type: 'income' }), []);
});

test('odds: 80% and 35%; a failed roll leaves the next purchase free to roll', () => {
  const a = app({ state: { transactions: history }, roll: .81 });
  a.sproutySaved(big, '');
  assert.deepEqual(a.pops, []);
  a.roll(.79);
  a.sproutySaved(big, '');
  assert.deepEqual(a.pops, ['big']);
  const late = app({ now: new Date(2026, 10, 19, 23), roll: .36 });
  late.sproutySaved(tx('2026-11-19'), '');
  assert.deepEqual(late.pops, []);
});

test('three dismissals in a row halve the odds, following resets them, bills are exempt', () => {
  const a = app();
  const chance = ev => a.sproutyChance(ev, a.sproutyLog());
  for (let i = 0; i < 3; i++) { a.sproutyNoteDismiss('big', false); a.sproutyNoteDismiss('bill', false); }
  assert.equal(chance('big'), .4);
  assert.equal(chance('bill'), 1);
  a.sproutyNoteDismiss('big', true);
  assert.equal(chance('big'), .8);
});

test('daily limit: 3 reactions, bills are not held back and do not count', () => {
  const a = app();
  const log = { dis: {} }, fired = {};
  const g = i => ({ ev: 'goal', keys: ['goal:' + i], v: {} });
  assert.ok(a.sproutyPick([{ ev: 'bill', keys: ['bill:x'], v: {} }], log, fired));
  assert.equal(log.n, 0);
  for (let i = 0; i < 3; i++) assert.ok(a.sproutyPick([g(i)], log, fired));
  assert.equal(a.sproutyPick([g(4)], log, fired), null);
  assert.ok(a.sproutyPick([{ ev: 'bill', keys: ['bill:y'], v: {} }], log, fired));
  a.setNow(at(20));
  assert.ok(a.sproutyPick([g(4)], log, fired)); // held, not lost
});

test('switched off or not introduced: silent, and nothing old pops up when turned on', () => {
  for (const prefs of [{ react: false }, { intro: false }]) {
    const a = app({ prefs, state: { ...goalDone } });
    assert.equal(a.sproutyCheck(), false);
    a.sproutySaved(big, '');
    assert.deepEqual(a.pops, []);
    a.setSproutyPref('react', true); a.setSproutyPref('intro', true);
    assert.equal(a.sproutyCheck(), false);
  }
});

test('erasing a profile forgets it', () => {
  const a = app({ state: goalDone });
  a.sproutyCheck();
  a.sproutyForget('default');
  assert.deepEqual(plain(a.sproutyLog().p), {});
});

test('overview: follows the month', () => {
  const income = tx('2026-11-01', { type: 'income', category: 'salary', amount: 1900 });
  const st = transactions => { const s = app({ state: { transactions, meta: { startDate: '2026-11-01' } } }).sproutyStatus(); return s && s.id; };
  assert.equal(st([]), null);
  assert.equal(st([tx('2026-11-02')]), 'nomoney');
  assert.equal(st([income, tx('2026-11-02', { amount: 190 })]), 'calm');
  assert.equal(st([income, tx('2026-11-02', { amount: 1520 })]), 'tight'); // 80 a day × 11 more days
  assert.equal(st([income, tx('2026-11-02', { amount: 2000 })]), 'over');
  // Money already moved to savings isn't promised as "left over".
  const a = app({ state: { transactions: [income, tx('2026-11-03', { type: 'savings', category: 'invest', amount: 400 })], meta: { startDate: '2026-11-01' } } });
  assert.equal(a.sproutyStatus().v.amt, 1500);
});

test('recap: once, on the first open of a month, only in its first week', () => {
  const run = day => {
    const a = app({ state: { transactions: [tx('2026-11-10', { amount: 50 })] } });
    const opened = [];
    a.openSproutyRecap = ym => opened.push(ym);
    a.setNow(new Date(2026, 11, day, 9));
    a.sproutyOpened(); a.sproutyOpened();
    return opened;
  };
  assert.deepEqual(run(1), ['2026-11']);
  assert.deepEqual(run(6), ['2026-11']);
  assert.deepEqual(run(8), []);
});

test('recap: result, comparison and savings', () => {
  const a = app({ now: new Date(2026, 11, 1, 9), state: { meta: { startDate: '2026-09-01' }, transactions: [
    tx('2026-10-05', { amount: 500 }), tx('2026-11-01', { type: 'income', category: 'salary', amount: 1000 }),
    tx('2026-11-05', { amount: 300 }), tx('2026-11-06', { type: 'savings', category: 'invest', amount: 200 })] } });
  const r = plain(a.sproutyRecap('2026-11'));
  assert.deepEqual([r.left, r.spent, r.saved, r.top], [500, 300, 200, 'food']);
  assert.deepEqual(r.lines.map(l => l.id), ['r_pos', 'r_less', 'r_saved']);
});

test('lines: every tone in both languages, same slots, house style', () => {
  const a = app();
  const L = plain(a.run('SPROUTY_LINES'));
  assert.deepEqual(Object.keys(L.pt).sort(), Object.keys(L.en).sort());
  for (const lang of ['pt', 'en']) for (const [id, tones] of Object.entries(L[lang])) {
    assert.equal(tones.length, 4, `${lang}.${id}`);
    for (const s of tones.flat()) {
      assert.doesNotMatch(s, /[!—–]/, `${lang}.${id}`);
      for (const [, k] of s.matchAll(/\{(\w+)\}/g)) assert.ok(['amt', 'avg', 'short', 'name', 'n', 'of', 'cat', 'time', 'prev', 'total'].includes(k), `${lang}.${id} {${k}}`);
    }
  }
  const pt = Object.keys(plain(a.run('I18N.pt'))), en = Object.keys(plain(a.run('I18N.en')));
  assert.deepEqual(pt.filter(k => /^sp_/.test(k)).sort(), en.filter(k => /^sp_/.test(k)).sort());
});

test('hidden amounts stay hidden in what he says', () => {
  const a = app();
  a.run('balanceHidden = true');
  assert.doesNotMatch(a.sproutyLine('calm', { amt: 1234 }, 'facts'), /1/);
  assert.match(a.sproutyLine('calm', { amt: 1234 }, 'facts'), /••/);
});
