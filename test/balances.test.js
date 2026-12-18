// Running balance (core.js): the opening balance, the balance at the end of a month and
// the day-by-day series behind Home's balance line.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./helpers/load');

// Started 10 Oct 2026 with R$ 1000. Nothing at all in November (the gap month).
const FIXTURE = `
  state.meta = { openingBalance: 1000, startDate: '2026-10-10' };
  state.transactions = [
    { id: '1', type: 'income',  amount: 3000, date: '2026-10-10' },
    { id: '2', type: 'expense', amount: 200,  date: '2026-10-12' },
    { id: '3', type: 'savings', amount: 500,  date: '2026-10-31' },
    { id: '4', type: 'expense', amount: 50,   date: '2026-12-02' },
    { id: '5', type: 'income',  amount: 100,  date: '2026-12-02' },
    { id: '6', type: 'expense', amount: 25.5, date: '2026-12-05' },
  ];`;

function appWith(now) {
  const app = loadApp({ now });
  app.run(FIXTURE);
  return app;
}

test('openingBalance: from the profile meta, 0 when unset or junk', () => {
  const app = loadApp();
  app.run('state.meta = {}');
  assert.equal(app.openingBalance(), 0);
  app.run(`state.meta = { openingBalance: '250.5' }`);
  assert.equal(app.openingBalance(), 250.5);
  app.run(`state.meta = { openingBalance: 'abc' }`);
  assert.equal(app.openingBalance(), 0);
  app.run('state.meta = null');
  assert.equal(app.openingBalance(), 0);
});

test('cumulativeBalance: opening balance plus everything up to the month end', () => {
  const app = appWith(new Date(2026, 11, 5, 12));
  assert.equal(app.cumulativeBalance('2026-09'), 0);            // before the start: no opening balance
  assert.equal(app.cumulativeBalance('2026-10'), 1000 + 3000 - 200 - 500);
  assert.equal(app.cumulativeBalance('2026-11'), 3300);         // gap month carries the balance
  assert.equal(app.cumulativeBalance('2026-12'), 3300 - 50 + 100 - 25.5);
  assert.equal(app.cumulativeBalance('2027-03'), 3324.5);
});

test('cumulativeBalance: without meta, the start is the first transaction', () => {
  const app = appWith(new Date(2026, 11, 5, 12));
  app.run('state.meta = {}');
  assert.equal(app.cumulativeBalance('2026-10'), 2300);
});

test('dailyBalanceSeries: one value per elapsed day of the current month', () => {
  const app = appWith(new Date(2026, 11, 5, 18)); // 5 Dec
  assert.deepEqual(plain(app.dailyBalanceSeries('2026-12')), [3300, 3350, 3350, 3350, 3324.5]);
});

test('dailyBalanceSeries: a past month has every day; the gap month is flat', () => {
  const app = appWith(new Date(2026, 11, 5, 18));
  const nov = plain(app.dailyBalanceSeries('2026-11'));
  assert.equal(nov.length, 30);
  assert.ok(nov.every(v => v === 3300));
  const oct = plain(app.dailyBalanceSeries('2026-10'));
  assert.equal(oct.length, 31);
  assert.equal(oct[8], 0);          // 9 Oct: before the start
  assert.equal(oct[9], 4000);       // 10 Oct: opening balance + salary
  assert.equal(oct[11], 3800);      // 12 Oct
  assert.equal(oct[30], 3300);      // 31 Oct, after the savings
  assert.equal(oct[30], app.cumulativeBalance('2026-10'));
});

test('dailyBalanceSeries: a future month is empty', () => {
  const app = appWith(new Date(2026, 11, 5, 18));
  assert.deepEqual(plain(app.dailyBalanceSeries('2027-01')), []);
});
