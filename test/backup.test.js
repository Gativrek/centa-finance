// Backups (backup.js): a v5 backup of every profile survives encryption and restores
// the same stores on another phone; a wrong password fails; plain and older backups
// still import.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp, plain } = require('./helpers/load');

const STORES = ['transactions', 'budgets', 'goals', 'recurring', 'recurringLog', 'customCategories', 'paymentMethods', 'meta'];

// A phone with two profiles: the open "Personal" one (in memory) and "Business"
// (only in storage), plus device-only settings that must never travel.
function phoneWithData() {
  const app = loadApp({ now: new Date(2026, 11, 18, 12) });
  app.ensureProfiles();
  app.load();
  app.run(`
    state.transactions = [
      { id: 't1', type: 'income', amount: 5000, category: 'salary', date: '2026-12-05', notes: 'Salário', icon: 'coins' },
      { id: 't2', type: 'expense', amount: 300, category: 'food', date: '2026-12-10', method: 'c1',
        installment: { group: 'inst_x', n: 1, of: 3 } },
    ];
    state.budgets = { food: 800 };
    state.goals = [{ id: 'g1', name: 'Trip', target: 4000, icon: 'plane', archived: false }];
    state.recurring = [{ id: 'r1', name: 'Rent', amount: 1500, category: 'housing', frequency: 'monthly', dayOfMonth: 5, active: true, icon: 'home' }];
    state.recurringLog = { r1: ['2026-12'] };
    state.customCategories = { expense: [{ id: 'pets', name: 'Pets', icon: 'paw', color: '#f59e0b' }], income: [] };
    state.paymentMethods = [{ id: 'c1', name: 'Nubank', kind: 'card', credit: true, color: '#8a05be' }];
    state.meta = { openingBalance: 1200, startDate: '2026-12-01' };
    save();
  `);
  const profiles = JSON.parse(app.localStorage.getItem('ft_profiles'));
  profiles.push({ id: 'prof_biz', name: 'Business', icon: 'briefcase', color: '#6366f1' });
  app.localStorage.setItem('ft_profiles', JSON.stringify(profiles));
  app.localStorage.setItem('ft_transactions__prof_biz', JSON.stringify([{ id: 'b1', type: 'income', amount: 900, category: 'other', date: '2026-12-01', icon: 'box' }]));
  app.localStorage.setItem('ft_budgets__prof_biz', JSON.stringify({ other: 100 }));
  app.localStorage.setItem('ft_pin', 'secret-hash');
  app.localStorage.setItem('ft_backupPw', 'device-only');
  return app;
}

// Every per-profile store as saved in storage, by profile id.
function storesOf(app) {
  const out = {};
  for (const p of JSON.parse(app.localStorage.getItem('ft_profiles'))) {
    out[p.id] = Object.fromEntries(STORES.map(s => [s, JSON.parse(app.localStorage.getItem(app.storeKey(s, p.id)) ?? 'null')]));
  }
  return out;
}

test('round trip: backupData → encrypt → decrypt → applyBackupObject restores identical stores', async () => {
  const src = phoneWithData();
  const backup = plain(src.backupData());
  assert.equal(backup.version, 5);
  assert.deepEqual(backup.profiles.map(p => p.id), ['default', 'prof_biz']);
  const json = JSON.stringify(backup);
  assert.ok(!json.includes('secret-hash') && !json.includes('device-only'), 'device settings stay on the phone');

  const enc = plain(await src.encryptBackup(json, 'correct horse'));
  assert.equal(enc.centa, 'encrypted-backup');
  assert.ok(!JSON.stringify(enc).includes('Salário'), 'nothing readable in the encrypted file');
  assert.ok(src.isEncryptedBackup(enc));

  const dst = loadApp({ now: new Date(2026, 11, 18, 12) }); // a fresh phone
  dst.ensureProfiles();
  dst.load();
  const restored = JSON.parse(await dst.decryptBackup(enc, 'correct horse'));
  assert.equal(dst.applyBackupObject(restored), true);

  const want = storesOf(src);
  const got = storesOf(dst);
  assert.deepEqual(Object.keys(got).sort(), ['default', 'prof_biz']);
  for (const id of Object.keys(want)) {
    for (const s of STORES) {
      const w = want[id][s] ?? null, g = got[id][s];
      if (w === null) continue; // never saved on the source: restored as the default
      assert.deepEqual(g, w, `${id}/${s}`);
    }
  }
  assert.equal(dst.activeProfileId(), 'default');
  assert.deepEqual(plain(dst.run('state.transactions')), want.default.transactions);
  assert.equal(dst.localStorage.getItem('ft_pin'), null);
});

test('a wrong password fails and changes nothing', async () => {
  const src = phoneWithData();
  const enc = plain(await src.encryptBackup(JSON.stringify(src.backupData()), 'right'));
  const dst = loadApp();
  dst.ensureProfiles();
  dst.load();
  const before = dst.localStorage.toObject();
  await assert.rejects(() => dst.decryptBackup(enc, 'wrong'));
  assert.deepEqual(dst.localStorage.toObject(), before);
});

test('each encryption uses a fresh salt and IV', async () => {
  const src = phoneWithData();
  const a = plain(await src.encryptBackup('{"x":1}', 'pw'));
  const b = plain(await src.encryptBackup('{"x":1}', 'pw'));
  assert.notEqual(a.salt, b.salt);
  assert.notEqual(a.iv, b.iv);
  assert.notEqual(a.data, b.data);
});

test('an unencrypted v5 backup still imports, keeping local profiles not in it', () => {
  const src = phoneWithData();
  const backup = JSON.parse(JSON.stringify(src.backupData()));
  backup.profiles = backup.profiles.filter(p => p.id === 'prof_biz');
  backup.activeProfile = 'prof_biz';

  const dst = loadApp();
  dst.ensureProfiles();
  dst.load();
  dst.run(`state.transactions = [{ id: 'local', type: 'expense', amount: 1, category: 'food', date: '2026-12-01', icon: 'box' }]; save();`);
  assert.equal(dst.applyBackupObject(backup), true);
  const profiles = JSON.parse(dst.localStorage.getItem('ft_profiles')).map(p => p.id);
  assert.deepEqual(profiles, ['default', 'prof_biz']);
  assert.equal(dst.activeProfileId(), 'prof_biz');
  assert.deepEqual(plain(dst.run('state.transactions')).map(t => t.id), ['b1']);
  assert.deepEqual(JSON.parse(dst.localStorage.getItem('ft_transactions')).map(t => t.id), ['local']);
});

test('an old single-profile (v4) backup restores into the open profile', () => {
  const dst = loadApp();
  dst.ensureProfiles();
  dst.load();
  const v4 = {
    version: 4,
    transactions: [{ id: 'o1', type: 'expense', amount: 10, category: 'food', date: '2026-06-01', emoji: '🍔' }],
    budgets: { food: 500 },
    goals: [{ id: 'g', name: 'Car', target: 100, emoji: '🚗' }], recurring: [], recurringLog: {},
    customCategories: { expense: [], income: [] },
    paymentMethods: [{ id: 'pm', name: 'Cash', kind: 'cash' }],
  };
  assert.equal(dst.applyBackupObject(v4), true);
  const saved = JSON.parse(dst.localStorage.getItem('ft_transactions'));
  assert.deepEqual(saved.map(t => t.id), ['o1']);
  assert.equal(JSON.parse(dst.localStorage.getItem('ft_goals'))[0].icon, 'car', 'emoji-era goals get a line icon');
  assert.deepEqual(JSON.parse(dst.localStorage.getItem('ft_budgets')), { food: 500 });
  assert.deepEqual(JSON.parse(dst.localStorage.getItem('ft_meta')), {});
});

test('garbage is rejected', () => {
  const dst = loadApp();
  dst.ensureProfiles();
  dst.load();
  assert.equal(dst.applyBackupObject(null), false);
  assert.equal(dst.applyBackupObject({ hello: 'world' }), false);
  assert.equal(dst.applyBackupObject({ version: 5, profiles: [{ id: 'x' }] }), false);
});

// ── Folder copy (folder-copy.js) ─────────────────────────
test('folder copy: written after a save, encrypted with a backup password, off when paused', async () => {
  const app = loadApp();
  app.ensureProfiles();
  const writes = [];
  app.Capacitor = { Plugins: { FolderCopy: { pick: async () => ({ picked: true }), write: async w => { writes.push(w); }, forget: async () => {} } } };
  assert.equal(await app.writeFolderCopy(), false); // off by default
  await app.toggleFolderCopy();
  assert.equal(writes.length, 1);
  assert.equal(writes[0].name, 'centa-live.json');
  const copy = JSON.parse(writes[0].text);
  assert.equal(copy.version, 5);
  assert.equal(copy.currency, 'BRL');

  assert.equal(copy.investView, undefined); // Investments tab is off
  app.run(`state.meta = { invest: true }; state.investments = [{ id: 'i1', name: 'Fund', track: 'manual', opening: 100, readings: [{ date: '2026-01-02', value: 120, at: 1 }] }]`);
  assert.deepEqual(JSON.parse(await app.folderCopyText()).investView, { profile: 'default', items: [{ name: 'Fund', value: 120, gain: 20 }] });

  app.localStorage.setItem('ft_backupPw', 'secret1');
  await app.writeFolderCopy();
  assert.equal(JSON.parse(writes[1].text).centa, 'encrypted-backup');

  app.getComputedStyle = () => ({ getPropertyValue: () => '#000000' }); // not in the harness
  app.eraseProfileData();
  assert.equal(await app.writeFolderCopy(), false);
  assert.equal(writes.length, 2);
});
