// backup.js — Toast helper, JSON backup/restore, Google Drive backup
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Toast ────────────────────────────────────────────────
// mood: Sprouty's face next to the message (calm, or surprised when there is an Undo).
function showToast(msg, undoFn, mood) {
  closeSproutyPop();
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText = 'position:fixed;bottom:88px;left:50%;transform:translateX(-50%);background:#1e293b;color:#f1f5f9;padding:10px 20px;border-radius:99px;font-size:14px;z-index:999;box-shadow:0 4px 20px rgba(0,0,0,.4);transition:opacity .3s;display:flex;align-items:center;gap:12px;width:max-content;max-width:90vw';
    document.body.appendChild(t);
  }
  clearTimeout(t._timer);
  t.innerHTML = '';
  const face = sproutyToastFace(mood || (undoFn ? 'surprised' : 'calm'));
  if (face) {
    const f = document.createElement('span');
    f.className = 'toast-face';
    f.innerHTML = face;
    t.appendChild(f);
  }
  const span = document.createElement('span');
  span.style.cssText = 'min-width:0;line-height:1.3';
  span.textContent = msg;
  t.appendChild(span);
  if (undoFn) {
    const btn = document.createElement('button');
    btn.textContent = tr('undo');
    btn.style.cssText = 'background:var(--accent);border:none;color:var(--on-accent);padding:4px 12px;border-radius:99px;font-size:13px;font-weight:700;cursor:pointer;flex-shrink:0';
    btn.onclick = () => { hideToast(); undoFn(); };
    t.appendChild(btn);
  }
  t.style.opacity = '1';
  t.style.pointerEvents = undoFn ? 'auto' : 'none'; // a plain message never needs taps
  t._timer = setTimeout(hideToast, undoFn ? 4000 : 2000);
}

// Hidden = no taps and no live Undo: a faded toast must never swallow taps meant for
// what's underneath (sheet buttons), nor fire a stale Undo long after it disappeared.
function hideToast() {
  const t = document.getElementById('toast');
  if (!t) return;
  clearTimeout(t._timer);
  t.style.opacity = '0';
  t.style.pointerEvents = 'none';
  const b = t.querySelector('button');
  if (b) b.remove();
}

// ── Backup & Restore ─────────────────────────────────────
// v5 backup object (file export and Drive): every profile with its own stores. Device-
// local prefs (theme, PIN, lock, backup password…) never go in.
const STORE_DEFAULTS = { transactions: [], budgets: {}, goals: [], recurring: [], recurringLog: {}, customCategories: { expense: [], income: [] }, paymentMethods: [], meta: {}, investments: [] };

function profileStores(id) {
  const active = id === activeProfileId(); // the open profile is read from memory
  return Object.fromEntries(PROFILE_STORES.map(s => {
    if (active) return [s, state[s]];
    try { return [s, JSON.parse(localStorage.getItem(storeKey(s, id))) ?? STORE_DEFAULTS[s]]; }
    catch (e) { return [s, STORE_DEFAULTS[s]]; }
  }));
}

function backupData() {
  return {
    version:       5,
    exportedAt:    new Date().toISOString(),
    activeProfile: activeProfileId(),
    profiles:      getProfiles().map(p => ({ ...p, data: profileStores(p.id) })),
  };
}

// Load a parsed backup object — shared by file import and Drive restore. A v5 backup
// restores its profiles by id: each replaces the profile of the same id on this phone
// (or is added); profiles that aren't in the backup are kept. v3/v4 backups hold one
// profile's data and restore into the open profile, as before.
function applyBackupObject(data) {
  if (data && data.version >= 5 && Array.isArray(data.profiles)) return applyProfilesBackup(data);
  if (!data || !Array.isArray(data.transactions)) return false;
  state.transactions     = data.transactions;
  state.budgets          = data.budgets          || {};
  state.goals            = data.goals            || [];
  state.recurring        = data.recurring        || [];
  state.recurringLog     = data.recurringLog     || {};
  state.customCategories = data.customCategories || { expense: [], income: [] };
  state.paymentMethods   = data.paymentMethods   || [];  // v4; absent in v3 backups
  state.meta             = data.meta             || {};
  state.investments      = data.investments      || [];
  migrateIcons();                                        // pre-v4.0 backups carry emoji only
  save();
  sproutyForget(activeProfileId());
  sproutyCheck();
  return true;
}

function applyProfilesBackup(data) {
  const incoming = data.profiles.filter(p => p && typeof p.id === 'string' && p.data && Array.isArray(p.data.transactions));
  if (!incoming.length) return false;
  const meta = ({ data: _d, ...p }) => p;
  const local = getProfiles();
  const merged = local.map(p => { const q = incoming.find(x => x.id === p.id); return q ? meta(q) : p; })
    .concat(incoming.filter(q => !local.some(p => p.id === q.id)).map(meta));
  incoming.forEach(p => PROFILE_STORES.forEach(s =>
    localStorage.setItem(storeKey(s, p.id), JSON.stringify(p.data[s] ?? STORE_DEFAULTS[s]))));
  localStorage.setItem(KEYS.profiles, JSON.stringify(merged));
  const want = incoming.some(p => p.id === data.activeProfile) ? data.activeProfile : activeProfileId();
  incoming.forEach(p => sproutyForget(p.id)); // restored history isn't news to him
  switchProfile(merged.some(p => p.id === want) ? want : merged[0].id); // reloads + re-renders (icons migrate on load)
  return true;
}

// ── Password-protected backups (option) ──────────────────
// With a backup password set, exported files and Drive backups are AES-GCM encrypted
// with a key derived from it (PBKDF2-SHA256, fresh salt + IV each time). The password
// itself stays on this phone (ft_backupPw, never in a backup) so Drive auto-backup can
// run silently; it protects the copies that LEAVE the phone, which hold no password.
const BACKUP_KDF_ITER = 310000;

function bytesToB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function b64ToBytes(b64) { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }

async function backupKey(password, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function encryptBackup(json, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await backupKey(password, salt, BACKUP_KDF_ITER);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(json)));
  return { centa: 'encrypted-backup', v: 1, kdf: 'PBKDF2-SHA256', iter: BACKUP_KDF_ITER, salt: bytesToB64(salt), iv: bytesToB64(iv), data: bytesToB64(data) };
}

// Throws on a wrong password (AES-GCM authentication fails).
async function decryptBackup(obj, password) {
  const key = await backupKey(password, b64ToBytes(obj.salt), obj.iter || BACKUP_KDF_ITER);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(obj.iv) }, key, b64ToBytes(obj.data));
  return new TextDecoder().decode(plain);
}

function isEncryptedBackup(obj) { return !!obj && obj.centa === 'encrypted-backup'; }
function backupPassword() { return localStorage.getItem(KEYS.backupPw) || ''; }

// The backup as text: encrypted when a backup password is set.
async function backupText(pretty) {
  const json = JSON.stringify(backupData(), null, pretty ? 2 : 0);
  const pw = backupPassword();
  return pw ? JSON.stringify(await encryptBackup(json, pw)) : json;
}

// A backup file's text → backup object. An encrypted one opens with the saved password
// or asks for it (null when the user cancels).
async function readBackupText(text) {
  const obj = JSON.parse(text);
  if (!isEncryptedBackup(obj)) return obj;
  const saved = backupPassword();
  if (saved) { try { return JSON.parse(await decryptBackup(obj, saved)); } catch (e) {} }
  return askBackupPassword('open', async pw => JSON.parse(await decryptBackup(obj, pw)));
}

// Password sheet. 'set' asks twice and resolves the new password; 'open' resolves
// check(password), staying open on a wrong one. Both resolve null on cancel.
let bpwSheet = null;
function askBackupPassword(mode, check) {
  return new Promise(resolve => {
    bpwSheet = { mode, check, resolve };
    document.getElementById('bpw-title').textContent = tr(mode === 'set' ? 'bpw_set_title' : 'bpw_open_title');
    document.getElementById('bpw-warn').textContent = mode === 'set' ? tr('bpw_set_warn') : '';
    document.getElementById('bpw-2-wrap').style.display = mode === 'set' ? '' : 'none';
    document.getElementById('bpw-submit').textContent = tr(mode === 'set' ? 'bpw_save' : 'bpw_open');
    ['bpw-1', 'bpw-2'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('bpw-err').textContent = '';
    openSheet('sheet-backup-pw');
    setTimeout(() => document.getElementById('bpw-1').focus(), 300);
  });
}

function finishBackupPw(value) {
  const s = bpwSheet;
  bpwSheet = null;
  closeSheet('sheet-backup-pw');
  ['bpw-1', 'bpw-2'].forEach(id => { document.getElementById(id).value = ''; });
  if (s) s.resolve(value);
}
function cancelBackupPw() { finishBackupPw(null); }

async function submitBackupPw() {
  if (!bpwSheet) return;
  const p1 = document.getElementById('bpw-1').value;
  const err = document.getElementById('bpw-err');
  if (bpwSheet.mode === 'set') {
    if (p1.length < 6) { err.textContent = tr('bpw_short'); return; }
    if (p1 !== document.getElementById('bpw-2').value) { err.textContent = tr('bpw_mismatch'); return; }
    finishBackupPw(p1);
    return;
  }
  try { finishBackupPw(await bpwSheet.check(p1)); }
  catch (e) { err.textContent = tr('bpw_wrong'); }
}

async function toggleBackupPw() {
  if (backupPassword()) {
    localStorage.removeItem(KEYS.backupPw);
    showToast(tr('toast_bpw_off'));
  } else {
    const pw = await askBackupPassword('set');
    if (!pw) return;
    localStorage.setItem(KEYS.backupPw, pw);
    showToast(tr('toast_bpw_on'));
  }
  syncBackupPwUI();
  // Replace the Drive copy right away, so it matches the new setting.
  if (localStorage.getItem(KEYS.driveBackupOn) === '1') backupToDrive(true);
}

function syncBackupPwUI() {
  const sw = document.getElementById('backup-pw-switch');
  if (sw) sw.setAttribute('aria-checked', backupPassword() ? 'true' : 'false');
}

async function exportBackup() {
  const ok = await saveFile(`finance-backup-${new Date().toISOString().slice(0, 10)}.json`, await backupText(true), 'application/json');
  if (ok) showToast(tr('toast_backup_exported'));
}

function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async evt => {
    try {
      const data = await readBackupText(evt.target.result);
      if (data === null) return; // password prompt cancelled
      if (!applyBackupObject(data)) throw new Error('bad format');
      showPage('dashboard');
      showToast(tr('toast_backup_restored'));
    } catch {
      showToast(tr('toast_invalid_backup'), null, 'worried');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

// ── Google Drive backup ───────────────────────────────────
// Backups live in the private appDataFolder of the USER's own Drive — Centa has no
// server and can't read the rest of their Drive. Only sign-in is native (yields an
// access token); upload/list/download are plain fetch to the Drive REST API.
const DRIVE_FILE = 'centa-backup.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
// From your Google Cloud project — the WEB OAuth client ID (see docs/DRIVE_SETUP.md).
const DRIVE_WEB_CLIENT_ID = '530933807470-7i38bsddqip6iteo0gfnqev94r0u8g6t.apps.googleusercontent.com';

// Auth seam: @capgo/capacitor-social-login (Capacitor 8). Only sign-in is native;
// it returns an access token that the REST calls below use as a Bearer.
// NOTE: in a no-bundler app, window.Capacitor is the injected native bridge which
// has NO registerPlugin() — native plugins are exposed on Capacitor.Plugins.<Name>.
let _socialInit;
function socialPlugin() {
  return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.SocialLogin) || null;
}
async function ensureSocialInit(SL) {
  if (_socialInit) return;
  await SL.initialize({ google: { webClientId: DRIVE_WEB_CLIENT_ID, mode: 'online' } });
  _socialInit = true;
}

// interactive=false → silent: only if already signed in; never pops the account chooser.
async function driveGetAccessToken(interactive) {
  const SL = socialPlugin();
  if (!SL) throw new Error('drive-no-native');
  await ensureSocialInit(SL);
  if (interactive) holdLock(); // the account chooser takes us to the background
  if (!interactive) {
    let state;
    try { state = await SL.isLoggedIn({ provider: 'google' }); } catch { throw new Error('drive-need-interactive'); }
    if (!state || !state.isLoggedIn) throw new Error('drive-need-interactive');
  }
  let res;
  try { res = await SL.login({ provider: 'google', options: { scopes: [DRIVE_SCOPE] } }); }
  finally { if (interactive) releaseLock(); }
  const token = res && res.result && res.result.accessToken && res.result.accessToken.token;
  if (!token) throw new Error('drive-no-token');
  return token;
}

async function driveFindFile(token) {
  const q = encodeURIComponent(`name='${DRIVE_FILE}'`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&pageSize=1`;
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('drive-list-' + r.status);
  const d = await r.json();
  return (d.files && d.files[0]) || null;
}

async function driveUpload(token, jsonStr) {
  const existing = await driveFindFile(token);
  if (existing) {
    const r = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existing.id}?uploadType=media&fields=id,modifiedTime`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: jsonStr,
    });
    if (!r.ok) throw new Error('drive-update-' + r.status);
    return r.json();
  }
  const boundary = 'centa' + Date.now();
  const metadata = { name: DRIVE_FILE, parents: ['appDataFolder'] };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${jsonStr}\r\n--${boundary}--`;
  const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!r.ok) throw new Error('drive-create-' + r.status);
  return r.json();
}

async function driveDownload(token) {
  const f = await driveFindFile(token);
  if (!f) return null;
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('drive-download-' + r.status);
  return { json: await r.text(), modifiedTime: f.modifiedTime };
}

async function backupToDrive(silent) {
  try {
    const token = await driveGetAccessToken(!silent);
    if (!token) throw new Error('drive-no-token');
    await driveUpload(token, await backupText(false));
    localStorage.setItem(KEYS.driveLastBackup, new Date().toISOString());
    syncDriveUI();
    if (!silent) showToast(tr('toast_drive_done'));
    return true;
  } catch (e) {
    console.error('drive backup failed', e);
    if (!silent) showToast(tr('toast_drive_fail'), null, 'worried');
    return false;
  }
}

async function restoreFromDrive() {
  if (!confirm(tr('drive_confirm_restore'))) return;
  try {
    const token = await driveGetAccessToken(true);
    if (!token) throw new Error('drive-no-token');
    const res = await driveDownload(token);
    if (!res) { showToast(tr('toast_drive_none'), null, 'pensive'); return; }
    const data = await readBackupText(res.json);
    if (data === null) return; // password prompt cancelled
    if (!applyBackupObject(data)) throw new Error('bad backup');
    closeSheet('sheet-drive');
    showPage('dashboard');
    showToast(tr('toast_backup_restored'));
  } catch (e) {
    console.error('drive restore failed', e);
    showToast(tr('toast_drive_fail'), null, 'worried');
  }
}

async function toggleDrive() {
  const turningOn = localStorage.getItem(KEYS.driveBackupOn) !== '1';
  if (turningOn) {
    const ok = await backupToDrive(false); // interactive sign-in + first backup
    if (!ok) return;                        // don't flip on if sign-in/backup failed
    localStorage.setItem(KEYS.driveBackupOn, '1');
  } else {
    localStorage.setItem(KEYS.driveBackupOn, '0');
    try { const SL = socialPlugin(); if (SL) await SL.logout({ provider: 'google' }); } catch {}
  }
  syncDriveUI();
}

// Debounced auto-backup: fired from save() when enabled; silent (never pops sign-in).
let _driveTimer;
function maybeScheduleDrive() {
  if (localStorage.getItem(KEYS.driveBackupOn) !== '1') return;
  clearTimeout(_driveTimer);
  _driveTimer = setTimeout(() => backupToDrive(true), 30000);
}

function driveLastLabel() {
  const iso = localStorage.getItem(KEYS.driveLastBackup);
  if (!iso) return tr('drive_never');
  return tr('drive_last', { when: new Date(iso).toLocaleString(dateLocale()) });
}

function syncDriveUI() {
  const sw = document.getElementById('drive-switch');
  if (sw) sw.setAttribute('aria-checked', localStorage.getItem(KEYS.driveBackupOn) === '1' ? 'true' : 'false');
  const last = document.getElementById('drive-last');
  if (last) last.textContent = driveLastLabel();
}

function openDriveSheet() {
  syncDriveUI();
  openSheet('sheet-drive');
}

