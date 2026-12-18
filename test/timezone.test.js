// Month and day boundaries must follow the phone's LOCAL clock, whatever its time zone.
// Each case switches TZ inside this process (Node re-reads TZ when it changes), so these
// run the same under `npm test` and under any TZ=… set from outside.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

// São Paulo is behind UTC (UTC-3), Tokyo ahead of it (UTC+9); UTC itself as a control.
const ZONES = ['America/Sao_Paulo', 'UTC', 'Asia/Tokyo'];

function inZone(tz, fn) {
  const before = process.env.TZ;
  process.env.TZ = tz;
  try { return fn(); } finally { if (before === undefined) delete process.env.TZ; else process.env.TZ = before; }
}

for (const tz of ZONES) {
  test(`[${tz}] monthly bill late on the month's last day stays in that month`, () => inZone(tz, () => {
    const app = loadApp();
    const r = { id: 'r1', amount: 50, frequency: 'monthly', dayOfMonth: 31, active: true };
    // 31 Dec, 22:00 local: in São Paulo it is already 1 Jan in UTC.
    const due = app.recurringDue(r, new Date(2026, 11, 31, 22, 0));
    assert.deepEqual({ ...due }, { period: '2026-12', reached: true, date: '2026-12-31' });
    // 31 Jan, 23:30 local: the bill day (31) must not leak into February as "2027-02-31".
    const jan = app.recurringDue(r, new Date(2027, 0, 31, 23, 30));
    assert.deepEqual({ ...jan }, { period: '2027-01', reached: true, date: '2027-01-31' });
  }));

  test(`[${tz}] monthly bill just after midnight on the 1st belongs to the new month`, () => inZone(tz, () => {
    const app = loadApp();
    const r = { id: 'r1', amount: 50, frequency: 'monthly', dayOfMonth: 1, active: true };
    // 1 Jan, 00:30 local: in Tokyo it is still 31 Dec in UTC.
    const due = app.recurringDue(r, new Date(2027, 0, 1, 0, 30));
    assert.deepEqual({ ...due }, { period: '2027-01', reached: true, date: '2027-01-01' });
  }));

  test(`[${tz}] weekly bill is stamped with the local billing day`, () => inZone(tz, () => {
    const app = loadApp();
    const r = { id: 'w1', amount: 10, frequency: 'weekly', dayOfWeek: 1, active: true }; // Monday
    // Wednesday 9 Dec 2026, 10:00 → most recent Monday is 7 Dec.
    const due = app.recurringDue(r, new Date(2026, 11, 9, 10, 0));
    assert.deepEqual({ ...due }, { period: 'W2026-12-07', reached: true, date: '2026-12-07' });
  }));

  test(`[${tz}] a month's balance includes its last day`, () => inZone(tz, () => {
    const app = loadApp();
    app.run(`state.transactions = [
      { id: 'a', type: 'income',  amount: 100, date: '2026-12-01' },
      { id: 'b', type: 'expense', amount: 30,  date: '2026-12-31' },
      { id: 'c', type: 'expense', amount: 5,   date: '2027-01-01' },
    ]; state.meta = {};`);
    assert.equal(app.cumulativeBalance('2026-12'), 70);
  }));

  test(`[${tz}] a late-night charge is logged once, under the right month`, () => inZone(tz, () => {
    const app = loadApp({ now: new Date(2026, 11, 31, 22, 0) });
    app.run(`state.recurring = [{ id: 'r1', name: 'Rent', amount: 50, category: 'housing', frequency: 'monthly', dayOfMonth: 31, active: true }];
             state.recurringLog = {}; state.transactions = [];`);
    app.autoAddRecurring();
    app.autoAddRecurring(); // opening the app again the same night adds nothing
    const tx = app.run('state.transactions');
    assert.equal(tx.length, 1);
    assert.equal(tx[0].date, '2026-12-31');
    assert.deepEqual([...app.run('state.recurringLog.r1')], ['2026-12']);
  }));
}
