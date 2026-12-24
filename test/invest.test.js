// Investments (invest-math.js): CDI growth on business days, readings, linked money,
// corrections, entries logged before, and backups.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./helpers/load');

const cents = v => Math.round(v * 100) / 100;
const CDI12 = JSON.stringify({ auto: true, steps: [{ d: '2026-01-02', r: 12 }], at: 0 });
const inv = (x = {}) => ({ id: 'mp', name: 'Mercado Pago', type: 'fixed', track: 'cdi', pct: 100, opening: 5000,
  readings: [{ date: '2026-10-19', value: 5376.54, at: 1 }], ...x });
function app({ now = new Date(2026, 10, 19, 12), investments = [inv()], transactions = [], cdi = CDI12 } = {}) {
  const a = loadApp({ now, storage: { ft_lang: 'pt', ft_cdi: cdi } });
  a.run(`Object.assign(state, ${JSON.stringify({ investments, transactions, meta: { invest: true, startDate: '2026-01-01' } })})`);
  a.inv = () => a.run('state.investments[0]');
  return a;
}
const move = (type, amount, date, x = {}) => ({ id: type + amount + date, type, amount, category: type === 'income' ? 'redeem' : 'invest', date, invId: 'mp', ...x });

test('business days skip weekends and national bank holidays', () => {
  const a = app();
  assert.deepEqual(['2026-02-16', '2026-02-17', '2026-04-03', '2026-06-04', '2026-11-02', '2026-11-20', '2026-12-25', '2026-11-21'].map(a.isBusinessDay), Array(8).fill(false));
  assert.deepEqual(['2026-02-18', '2026-11-19', '2026-12-24'].map(a.isBusinessDay), [true, true, true]);
  // The market's day count: 2025 had 252 business days.
  let n = 0;
  for (let d = '2025-01-01'; d <= '2025-12-31'; d = a.isoShift(d, 1)) if (a.isBusinessDay(d)) n++;
  assert.equal(n, 252);
});

test('100% of a 12% CDI for 22 business days: 5376.54 → 5430.00', () => {
  const a = app();
  assert.equal(cents(a.investValue(a.inv())), 5430);
  assert.equal(cents(a.investGain(a.inv())), 430);
});

test('a year of business days pays the yearly rate', () => {
  const a = app({ now: new Date(2026, 0, 1, 12), cdi: JSON.stringify({ steps: [{ d: '2020-01-01', r: 12 }] }), investments: [inv({ readings: [{ date: '2025-01-01', value: 1000, at: 1 }] })] });
  assert.equal(cents(a.investValue(a.inv())), 1120);
});

test('a rate change counts from its own day', () => {
  const steps = r2 => JSON.stringify({ steps: [{ d: '2026-01-02', r: 12 }, { d: '2026-11-05', r: r2 }] });
  const v = r2 => { const a = app({ cdi: steps(r2) }); return a.investValue(a.inv()); };
  assert.equal(cents(v(12)), 5430);
  assert.ok(v(10) < 5430 && v(10) > 5376.54);
});

test('typed values stay put for manual ones and without a known rate', () => {
  assert.equal(app({ investments: [inv({ track: 'manual' })] }).run('investValue(state.investments[0])'), 5376.54);
  assert.equal(app({ cdi: '{}' }).run('investValue(state.investments[0])'), 5376.54);
});

test('money moved after the reading changes value and applied, never the earnings by itself', () => {
  const a = app({ investments: [inv({ track: 'manual', readings: [{ date: '2026-11-10', value: 5400, at: 100 }] })],
    transactions: [move('savings', 1000, '2026-11-12'), move('income', 300, '2026-11-15')] });
  assert.deepEqual([a.investValue(a.inv()), a.investApplied(a.inv()), a.investGain(a.inv())], [6100, 5700, 400]);
});

test('money dated before the reading is already in it: only what was put in grows', () => {
  const a = app({ investments: [inv({ track: 'manual', readings: [{ date: '2026-11-10', value: 5400, at: 100 }] })], transactions: [move('savings', 200, '2026-11-01')] });
  assert.deepEqual([a.investValue(a.inv()), a.investApplied(a.inv())], [5400, 5200]);
});

test('same day: logged after the reading is new money, before it is not', () => {
  const v = at => app({ investments: [inv({ track: 'manual', readings: [{ date: '2026-11-19', value: 5400, at: 100 }] })], transactions: [move('savings', 200, '2026-11-19', { invAt: at })] }).run('investValue(state.investments[0])');
  assert.equal(v(101), 5600);
  assert.equal(v(99), 5400);
  assert.equal(v(undefined), 5400);
});

test('taking everything out leaves what it earned', () => {
  const a = app({ investments: [inv({ track: 'manual', readings: [{ date: '2026-11-10', value: 5400, at: 1 }] })], transactions: [move('income', 5400, '2026-11-12')] });
  assert.deepEqual([a.investValue(a.inv()), a.investGain(a.inv())], [0, 400]);
  assert.equal(a.investGainPct([a.inv()]), 8);
});

test('a small correction: the typed value wins and shows the real percentage', () => {
  const a = app();
  const c = a.investCheck(a.inv(), 5427.40);
  assert.deepEqual([c.gap, c.pct, cents(c.diff), cents(c.earned)], [false, 95, -2.6, 50.86]);
  a.addReading(a.inv(), 5427.40);
  assert.equal(a.investValue(a.inv()), 5427.40);
  assert.equal(a.inv().pct, 100); // never changed by itself
  a.setNow(new Date(2026, 10, 23, 12)); // Thu 19 counts, Fri 20 is a holiday
  assert.equal(cents(a.investValue(a.inv())), cents(5427.40 * Math.pow(1.12, 1 / 252)));
});

test('a difference too big to be interest asks about a missing entry, both ways', () => {
  const a = app();
  assert.equal(a.investCheck(a.inv(), 5927.40).gap, true);
  assert.equal(a.investCheck(a.inv(), 4900).gap, true);
  assert.equal(a.investCheck(a.inv(), 5418).gap, false); // income tax on the earnings
  const m = app({ investments: [inv({ track: 'manual' })] });
  assert.equal(m.investCheck(m.inv(), 9000).gap, false); // markets do that
});

test('entries logged before: only whole ones that fit, and left-out ones are not offered again', () => {
  const pool = [1000, 3000, 2000].map((v, i) => move('savings', v, `2026-0${i + 1}-10`, { invId: undefined }));
  const a = app({ investments: [], transactions: [...pool, move('savings', 50, '2026-01-01', { invId: 'none' }), move('savings', 70, '2027-01-01', { invId: undefined })] });
  assert.equal(a.sumAmounts(a.investPool()), 6000);
  assert.deepEqual(plain(a.poolWithin(3500).map(t => t.amount)), [1000, 2000]);
  assert.equal(a.sumAmounts(a.poolWithin(6000)), 6000);
});

test('Banco Central rows become rate changes; junk is ignored', () => {
  const a = app();
  assert.deepEqual(plain(a.cdiParse([{ data: '02/01/2025', valor: '12.15' }, { data: '03/01/2025', valor: '12.15' }, { data: 'x', valor: '1' }, { data: '30/01/2025', valor: '13.15' }])),
    [{ d: '2025-01-02', r: 12.15 }, { d: '2025-01-30', r: 13.15 }]);
  assert.deepEqual(plain(a.cdiParse({ error: 1 })), []);
});

test('manual rate: the first one covers the past, a new one starts today', () => {
  const a = app({ cdi: JSON.stringify({ auto: false }) });
  a.setManualCdi(12);
  assert.equal(cents(a.investValue(a.inv())), 5430);
  a.setNow(new Date(2026, 10, 24, 12));
  const before = a.investValue(a.inv());
  a.setManualCdi(20);
  assert.equal(a.investValue(a.inv()), before);
  assert.equal(a.cdiOn('2026-11-24'), 20);
});

test('the withdrawal category shows only for people who use investments', () => {
  const has = a => a.allCats('income').some(c => c.id === 'redeem');
  assert.equal(has(app()), true);
  const off = app(); off.run('state.meta = {}');
  assert.equal(has(off), false);
});

test('backups carry investments and older ones restore without them', () => {
  const a = app();
  a.ensureProfiles();
  const data = plain(a.backupData());
  const b = app({ investments: [] });
  b.ensureProfiles();
  assert.equal(b.applyBackupObject(data), true);
  assert.deepEqual(plain(b.run('state.investments')), [inv()]);
  delete data.profiles[0].data.investments;
  assert.equal(b.applyBackupObject(data), true);
  assert.deepEqual(plain(b.run('state.investments')), []);
});

// ── The sheet's saves (invest.js) and the links made in the entry sheet ──
const saveValue = (a, v) => { a.openInvestUpdate('mp', { cents: Math.round(v * 100) }); a.ivSave(); };
const view = a => a.run('iv.view');
const last = a => plain(a.run('state.transactions.at(-1)'));

test('saving a value: changes no entry and no balance', () => {
  const a = app();
  const before = a.cumulativeBalance('2026-11');
  saveValue(a, 5427.40);
  assert.equal(view(a), 'correct');
  a.pickIv(1); a.ivCorrectDone();
  assert.deepEqual([a.inv().pct, a.investValue(a.inv()), a.run('state.transactions.length'), a.cumulativeBalance('2026-11')], [95, 5427.40, 0, before]);
});

test('gap: nothing is saved until answered; a missing deposit is logged once', () => {
  const a = app();
  saveValue(a, 5927.40);
  assert.equal(view(a), 'gap');
  assert.equal(a.inv().readings.length, 1);
  a.ivGapDone();
  assert.equal(a.run('iv.cents'), 49740);
  a.ivSave();
  assert.deepEqual([last(a).type, last(a).category, last(a).amount, last(a).invId], ['savings', 'invest', 497.4, 'mp']);
  assert.deepEqual([cents(a.investValue(a.inv())), cents(a.investApplied(a.inv()))], [5927.4, 5497.4]);
});

test('gap: it was earnings, a withdrawal, or something already logged', () => {
  const y = app(); saveValue(y, 5927.40); y.pickIv(2); y.ivGapDone();
  assert.deepEqual([y.investValue(y.inv()), y.run('state.transactions.length')], [5927.4, 0]);
  const w = app(); saveValue(w, 4930); w.ivGapDone(); w.ivSave();
  assert.deepEqual([last(w).type, last(w).category, w.investValue(w.inv()), cents(w.investApplied(w.inv()))], ['income', 'redeem', 4930, 4500]);
  const l = app({ transactions: [move('savings', 500, '2026-11-10', { invId: undefined })] });
  saveValue(l, 5930); l.pickIv(1); l.ivGapDone();
  l.toggleIvEntry(last(l).id); l.ivAssign();
  assert.deepEqual([l.run('state.transactions.length'), l.investValue(l.inv()), cents(l.investApplied(l.inv()))], [1, 5930, 5500]);
});

test('new investment: money already logged is linked, not added on top', () => {
  const a = app({ investments: [], transactions: [move('savings', 3000, '2026-05-10', { invId: undefined }), move('savings', 1000, '2026-06-10', { invId: undefined })] });
  a.openInvestForm();
  a.run(`Object.assign(iv.f, { name: 'Mercado Pago', applied: 500000, value: 543000 })`);
  a.ivSaveForm();
  assert.deepEqual([a.inv().opening, a.investApplied(a.inv()), a.investValue(a.inv()), a.investPool().length], [1000, 5000, 5430, 0]);
});

test('editing: what was put in can be corrected; leaving the CDI keeps the estimate', () => {
  const a = app();
  a.openInvestForm('mp');
  a.run(`Object.assign(iv.f, { applied: 510000, track: 'manual' })`);
  a.ivSaveForm();
  assert.deepEqual([a.investApplied(a.inv()), a.investValue(a.inv()), a.inv().track], [5100, 5430, 'manual']);
});

test('entry sheet: a deposit goes to the only investment; changing its category unlinks it', () => {
  const a = app();
  a.setNow(new Date(2026, 10, 19, 13));
  a.openEntry(null, { type: 'savings', cat: 'invest' });
  a.run('entry.cents = 20000');
  a.submitEntry();
  assert.equal(last(a).invId, 'mp');
  assert.equal(cents(a.investValue(a.inv())), 5630);
  a.openEntry(last(a).id);
  a.run(`entry.cat = 'emergency'`);
  a.submitEntry();
  assert.equal('invId' in last(a), false);
  assert.equal(cents(a.investValue(a.inv())), 5430);
});

test('withdrawals stay income for the balance but not for earnings', () => {
  const a = app({ transactions: [move('income', 1000, '2026-11-10'), { id: 's', type: 'income', category: 'salary', amount: 3000, date: '2026-11-05' }] });
  assert.equal(a.cumulativeBalance('2026-11'), 4000);
  assert.equal(a.redeemed(a.txForMonth('2026-11')), 1000);
});

test('Sprouty: a deposit once a month, an old value once per reading, nothing when the tab is off', () => {
  const a = app({ investments: [inv({ track: 'manual', readings: [{ date: '2026-10-01', value: 5400, at: 1 }] })], transactions: [move('savings', 100, '2026-03-10'), move('savings', 500, '2026-11-19')] });
  const e = a.sproutySaveEvents(last(a))[0];
  assert.deepEqual([e.ev, e.v.best, e.v.total], ['invest', true, 600]);
  assert.deepEqual(plain(a.sproutyOpenEvents(0, {}).map(x => x.keys[0]).filter(k => /^stale/.test(k))), ['stale:mp:2026-10-01']);
  a.run('state.meta = {}');
  assert.equal(a.sproutySaveEvents(last(a)).length, 0);
  assert.equal(a.sproutyOpenEvents(0, {}).filter(x => x.ev === 'stale').length, 0);
});

test('strings: both languages have the same investment keys', () => {
  const a = app();
  const keys = l => Object.keys(plain(a.run(`I18N.${l}`))).filter(k => /^inv_/.test(k)).sort();
  assert.deepEqual(keys('pt'), keys('en'));
});

test('a typo fixed on the same day asks nothing; a removed investment frees its entries', () => {
  const a = app({ transactions: [move('savings', 500, '2026-10-10')] });
  a.addReading(a.inv(), 543);
  assert.equal(a.investCheck(a.inv(), 5430).gap, false);
  assert.equal(a.investPool().length, 0);
  a.openInvestForm('mp'); a.ivDelete();
  assert.equal(a.investPool().length, 1);
});
