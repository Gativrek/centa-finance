// Recurring bills and income (methods-recurring.js): when a charge is due, its period
// key in recurringLog, the next charge date, the monthly-equivalent cost and the
// charges still to come in a month.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./helpers/load');

const monthly = (dayOfMonth, extra = {}) => ({ id: 'm', name: 'Bill', amount: 100, category: 'bills', frequency: 'monthly', dayOfMonth, active: true, ...extra });
const due = (app, r, d) => ({ ...app.recurringDue(r, d) });

test('monthly: due on its day, not before', () => {
  const app = loadApp();
  assert.deepEqual(due(app, monthly(10), new Date(2026, 4, 9, 12)), { period: '2026-05', reached: false, date: '2026-05-10' });
  assert.deepEqual(due(app, monthly(10), new Date(2026, 4, 10, 0, 0)), { period: '2026-05', reached: true, date: '2026-05-10' });
});

test('monthly: day 31 falls on the last day of 30-day months and February', () => {
  const app = loadApp();
  assert.equal(due(app, monthly(31), new Date(2026, 3, 30, 12)).date, '2026-04-30'); // April
  assert.equal(due(app, monthly(31), new Date(2026, 3, 30, 12)).reached, true);
  assert.equal(due(app, monthly(31), new Date(2026, 3, 29, 12)).reached, false);
  assert.equal(due(app, monthly(31), new Date(2027, 1, 28, 12)).date, '2027-02-28'); // non-leap
  assert.equal(due(app, monthly(30), new Date(2028, 1, 29, 12)).date, '2028-02-29'); // leap
  assert.equal(due(app, monthly(29), new Date(2027, 1, 28, 12)).date, '2027-02-28');
});

test('monthly: legacy defs with no frequency are monthly; no day means the 1st', () => {
  const app = loadApp();
  const r = { id: 'old', amount: 20, active: true };
  assert.deepEqual(due(app, r, new Date(2026, 6, 1, 8)), { period: '2026-07', reached: true, date: '2026-07-01' });
});

test('yearly: due on its month and day, keyed by year', () => {
  const app = loadApp();
  const r = { id: 'y', amount: 120, frequency: 'yearly', billMonth: 3, dayOfMonth: 15, active: true };
  assert.deepEqual(due(app, r, new Date(2026, 2, 14, 12)), { period: 'Y2026', reached: false, date: '2026-03-15' });
  assert.deepEqual(due(app, r, new Date(2026, 2, 15, 12)), { period: 'Y2026', reached: true, date: '2026-03-15' });
  assert.equal(due(app, r, new Date(2026, 10, 1)).reached, true); // later in the year
  const feb29 = { ...r, billMonth: 2, dayOfMonth: 29 };
  assert.equal(due(app, feb29, new Date(2027, 5, 1)).date, '2027-02-28');
  assert.equal(due(app, feb29, new Date(2028, 5, 1)).date, '2028-02-29');
});

test('weekly: stamped with the most recent billing weekday, keyed W<date>', () => {
  const app = loadApp();
  const fri = { id: 'w', amount: 10, frequency: 'weekly', dayOfWeek: 5, active: true };
  assert.deepEqual(due(app, fri, new Date(2026, 11, 11, 9)), { period: 'W2026-12-11', reached: true, date: '2026-12-11' }); // a Friday
  assert.equal(due(app, fri, new Date(2026, 11, 14, 9)).date, '2026-12-11'); // following Monday
  assert.equal(due(app, fri, new Date(2027, 0, 2, 9)).date, '2027-01-01');   // across the year
  const sun = { ...fri, dayOfWeek: 0 };
  assert.equal(due(app, sun, new Date(2026, 11, 12, 9)).date, '2026-12-06'); // Saturday → last Sunday
  const legacy = { id: 'w2', amount: 10, frequency: 'weekly', active: true }; // no weekday = Monday
  assert.equal(due(app, legacy, new Date(2026, 11, 9, 9)).date, '2026-12-07');
});

test('monthlyEquiv: weekly ×52/12, yearly ÷12, monthly as is', () => {
  const app = loadApp();
  assert.equal(app.monthlyEquiv({ amount: 12, frequency: 'weekly' }), 52);
  assert.equal(app.monthlyEquiv({ amount: 1200, frequency: 'yearly' }), 100);
  assert.equal(app.monthlyEquiv({ amount: 75, frequency: 'monthly' }), 75);
  assert.equal(app.monthlyEquiv({ amount: 75 }), 75);
});

test('nextChargeDate: today if not billed yet, else the next period', () => {
  const app = loadApp({ now: new Date(2026, 4, 10, 15) });
  app.run('state.recurringLog = {}');
  assert.equal(app.nextChargeDate(monthly(10)), '2026-05-10');
  app.run(`state.recurringLog = { m: ['2026-05'] }`);
  assert.equal(app.nextChargeDate(monthly(10)), '2026-06-10');
  assert.equal(app.nextChargeDate(monthly(9)), '2026-06-09'); // already past this month
  app.setNow(new Date(2027, 0, 31, 15));
  app.run('state.recurringLog = {}');
  assert.equal(app.nextChargeDate(monthly(30)), '2027-02-28'); // past in Jan → clamped in Feb
});

test('nextChargeDate: yearly and weekly', () => {
  const app = loadApp({ now: new Date(2026, 11, 9, 15) }); // Wednesday 9 Dec 2026
  app.run('state.recurringLog = {}');
  const yr = { id: 'y', amount: 1, frequency: 'yearly', billMonth: 3, dayOfMonth: 15, active: true };
  assert.equal(app.nextChargeDate(yr), '2027-03-15');
  assert.equal(app.nextChargeDate({ ...yr, billMonth: 12, dayOfMonth: 20 }), '2026-12-20');
  const wk = { id: 'w', amount: 1, frequency: 'weekly', dayOfWeek: 3, active: true }; // Wednesday
  assert.equal(app.nextChargeDate(wk), '2026-12-09');
  app.run(`state.recurringLog = { w: ['W2026-12-09'] }`);
  assert.equal(app.nextChargeDate(wk), '2026-12-16');
  assert.equal(app.nextChargeDate({ ...wk, id: 'w2', dayOfWeek: 1 }), '2026-12-14');
});

test('billsDue: charges after today this month, sorted, skipping logged ones', () => {
  const app = loadApp({ now: new Date(2026, 3, 15, 12) }); // 15 Apr 2026 (30 days)
  app.run(`state.recurring = [
    { id: 'a', name: 'A', amount: 10, frequency: 'monthly', dayOfMonth: 31, active: true },
    { id: 'b', name: 'B', amount: 20, frequency: 'monthly', dayOfMonth: 20, active: true },
    { id: 'c', name: 'C', amount: 30, frequency: 'monthly', dayOfMonth: 5,  active: true },
    { id: 'd', name: 'D', amount: 40, frequency: 'monthly', dayOfMonth: 25, active: false },
    { id: 'e', name: 'E', amount: 50, frequency: 'yearly', billMonth: 4, dayOfMonth: 18, active: true },
    { id: 'f', name: 'F', amount: 60, frequency: 'yearly', billMonth: 5, dayOfMonth: 18, active: true },
    { id: 'g', name: 'Pay', amount: 999, type: 'income', frequency: 'monthly', dayOfMonth: 28, active: true },
  ]; state.recurringLog = {};`);
  const list = plain(app.billsDue('2026-04').map(b => `${b.r.id} ${b.date}`));
  assert.deepEqual(list, ['e 2026-04-18', 'b 2026-04-20', 'a 2026-04-30']);
  app.run(`state.recurringLog = { b: ['2026-04'], e: ['Y2026'] }`);
  assert.deepEqual(plain(app.billsDue('2026-04').map(b => b.r.id)), ['a']);
  assert.deepEqual(plain(app.billsDue('2026-04', 'income').map(b => b.date)), ['2026-04-28']);
});

test('billsDue: weekly charges, future months in full, past months empty', () => {
  const app = loadApp({ now: new Date(2026, 11, 9, 12) }); // Wed 9 Dec 2026
  app.run(`state.recurring = [{ id: 'w', name: 'W', amount: 5, frequency: 'weekly', dayOfWeek: 1, active: true },
                              { id: 'm', name: 'M', amount: 7, frequency: 'monthly', dayOfMonth: 31, active: true }];
           state.recurringLog = {};`);
  assert.deepEqual(plain(app.billsDue('2026-12').map(b => b.date)), ['2026-12-14', '2026-12-21', '2026-12-28', '2026-12-31']);
  const feb = plain(app.billsDue('2027-02').map(b => b.date));
  assert.deepEqual(feb, ['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22', '2027-02-28']);
  assert.deepEqual(plain(app.billsDue('2026-11')), []);
});

test('autoAddRecurring: adds each period once and stamps the charge', () => {
  const app = loadApp({ now: new Date(2026, 4, 10, 9) });
  app.run(`state.recurring = [{ id: 'r', name: 'Gym', amount: 90, category: 'health', frequency: 'monthly', dayOfMonth: 10, method: 'card1', active: true }];
           state.recurringLog = {}; state.transactions = [];`);
  app.autoAddRecurring();
  app.autoAddRecurring();
  const tx = app.run('state.transactions');
  assert.equal(tx.length, 1);
  assert.equal(tx[0].date, '2026-05-10');
  assert.equal(tx[0].amount, 90);
  assert.equal(tx[0].type, 'expense');
  assert.equal(tx[0].recurringId, 'r');
  assert.equal(tx[0].method, 'card1');
  app.setNow(new Date(2026, 5, 9, 9)); // 9 June: not due yet
  app.autoAddRecurring();
  assert.equal(app.run('state.transactions.length'), 1);
  app.setNow(new Date(2026, 5, 10, 9));
  app.autoAddRecurring();
  assert.equal(app.run('state.transactions.length'), 2);
  assert.deepEqual(plain(app.run('state.recurringLog.r')), ['2026-05', '2026-06']);
});
