// CSV import (csv.js): delimiter detection, parsing, amounts and dates in bank-statement
// formats, and the key that skips rows already imported.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./helpers/load');

const app = loadApp();

test('detectDelimiter: comma, semicolon, tab and pipe', () => {
  assert.equal(app.detectDelimiter('date,desc,amount\n2026-01-01,Coffee,5'), ',');
  assert.equal(app.detectDelimiter('data;descrição;valor\n01/01/2026;Café;5,50'), ';');
  assert.equal(app.detectDelimiter('date\tdesc\tamount\n2026-01-01\tCoffee\t5'), '\t');
  assert.equal(app.detectDelimiter('a|b|c\n1|2|3'), '|');
  // Decimal commas inside a ;-file must not win over the consistent ;
  assert.equal(app.detectDelimiter('data;valor\n01/01;1,50\n02/01;2,75,1'), ';');
});

test('parseCSV: quoted fields, escaped quotes, CRLF, BOM and blank rows', () => {
  const text = '\uFEFFdate,desc,amount\r\n2026-01-02,"Bread, milk",12.5\r\n\r\n2026-01-03,"He said ""hi""","1,234.00"\r\n';
  assert.deepEqual(plain(app.parseCSV(text)), [
    ['date', 'desc', 'amount'],
    ['2026-01-02', 'Bread, milk', '12.5'],
    ['2026-01-03', 'He said "hi"', '1,234.00'],
  ]);
});

test('parseCSV: semicolon and tab files, newline inside quotes, no final newline', () => {
  assert.deepEqual(plain(app.parseCSV('data;desc;valor\n01/02/2026;"Mercado;\nparcela";-1.234,56')), [
    ['data', 'desc', 'valor'],
    ['01/02/2026', 'Mercado;\nparcela', '-1.234,56'],
  ]);
  assert.deepEqual(plain(app.parseCSV('a\tb\n1\t2')), [['a', 'b'], ['1', '2']]);
});

test('parseCsvAmount: Brazilian and US formats', () => {
  assert.equal(app.parseCsvAmount('1.234,56'), 1234.56);
  assert.equal(app.parseCsvAmount('1,234.56'), 1234.56);
  assert.equal(app.parseCsvAmount('1.234.567,89'), 1234567.89);
  assert.equal(app.parseCsvAmount('12,5'), 12.5);
  assert.equal(app.parseCsvAmount('12.50'), 12.5);
  assert.equal(app.parseCsvAmount('1.234'), 1234);   // one separator + 3 digits = thousands
  assert.equal(app.parseCsvAmount('1,234'), 1234);
  assert.equal(app.parseCsvAmount('42'), 42);
});

test('parseCsvAmount: negatives and currency symbols', () => {
  assert.equal(app.parseCsvAmount('-1.234,56'), -1234.56);
  assert.equal(app.parseCsvAmount('R$ -45,90'), -45.9);
  assert.equal(app.parseCsvAmount('-R$ 45,90'), -45.9);
  assert.equal(app.parseCsvAmount('45,90-'), -45.9);
  assert.equal(app.parseCsvAmount('(1,234.56)'), -1234.56);
  assert.equal(app.parseCsvAmount('US$ 1,234.56'), 1234.56);
  assert.equal(app.parseCsvAmount('€12,00'), 12);
  assert.equal(app.parseCsvAmount('R$ 0,99'), 0.99);
});

test('parseCsvAmount: empty or text is NaN', () => {
  assert.ok(Number.isNaN(app.parseCsvAmount('')));
  assert.ok(Number.isNaN(app.parseCsvAmount(null)));
  assert.ok(Number.isNaN(app.parseCsvAmount('abc')));
});

test('parseCsvDate: ISO dates whatever the format setting', () => {
  for (const fmt of ['auto', 'dmy', 'mdy']) {
    assert.equal(app.parseCsvDate('2026-03-07', fmt), '2026-03-07');
    assert.equal(app.parseCsvDate('2026/3/7', fmt), '2026-03-07');
    assert.equal(app.parseCsvDate('2026-03-07T10:00:00', fmt), '2026-03-07');
  }
  assert.equal(app.parseCsvDate('2026-13-01', 'auto'), null);
});

test('parseCsvDate: day/month order per format', () => {
  assert.equal(app.parseCsvDate('03/07/2026', 'dmy'), '2026-07-03');
  assert.equal(app.parseCsvDate('03/07/2026', 'mdy'), '2026-03-07');
  assert.equal(app.parseCsvDate('31.12.26', 'dmy'), '2026-12-31');
  assert.equal(app.parseCsvDate('12-31-1999', 'mdy'), '1999-12-31');
  assert.equal(app.parseCsvDate('31/12/2026', 'mdy'), null); // month 31
});

test('parseCsvDate: auto picks the unambiguous order, else the app language', () => {
  assert.equal(app.parseCsvDate('25/12/2026', 'auto'), '2026-12-25');
  assert.equal(app.parseCsvDate('12/25/2026', 'auto'), '2026-12-25');
  app.run(`appLang = 'pt'`);
  assert.equal(app.parseCsvDate('03/07/2026', 'auto'), '2026-07-03');
  app.run(`appLang = 'en'`);
  assert.equal(app.parseCsvDate('03/07/2026', 'auto'), '2026-03-07');
  app.run(`appLang = 'pt'`);
  assert.equal(app.parseCsvDate('', 'auto'), null);
  assert.equal(app.parseCsvDate('not a date', 'auto'), null);
});

test('parseCsvDate: text dates use the local day', { todo: 'the fallback for text dates (e.g. "Dec 31, 2026") goes through toISOString(), so east of UTC it returns the day before' }, () => {
  const before = process.env.TZ;
  process.env.TZ = 'Asia/Tokyo';
  try { assert.equal(app.parseCsvDate('Dec 31, 2026', 'auto'), '2026-12-31'); }
  finally { if (before === undefined) delete process.env.TZ; else process.env.TZ = before; }
});

test('csvKey: same date, amount, type and note = duplicate of a saved transaction', () => {
  app.run(`state.transactions = [{ id: 't1', type: 'expense', amount: 12.5, date: '2026-01-02', notes: 'Bread' }]`);
  const keys = app.csvExistingKeys();
  assert.ok(keys.has(app.csvKey({ date: '2026-01-02', amount: 12.5, type: 'expense', notes: 'Bread' })));
  assert.ok(keys.has(app.csvKey({ date: '2026-01-02', amount: 12.500001, type: 'expense', notes: 'Bread' }))); // to the cent
  assert.ok(!keys.has(app.csvKey({ date: '2026-01-02', amount: 12.5, type: 'expense', notes: 'Milk' })));
  assert.ok(!keys.has(app.csvKey({ date: '2026-01-02', amount: 12.5, type: 'income', notes: 'Bread' })));
  assert.ok(!keys.has(app.csvKey({ date: '2026-01-03', amount: 12.5, type: 'expense', notes: 'Bread' })));
  assert.equal(app.csvKey({ date: '2026-01-02', amount: 3, type: 'expense' }), '2026-01-02|3.00|expense|');
});
