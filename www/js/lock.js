// lock.js — PIN app lock: hashing, PIN pad, lock/unlock flow
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── App lock (PIN) ───────────────────────────────────────
// PIN is stored as a salted SHA-256 hash (ft_pinHash + ft_pinSalt), never plaintext.
// Lock keys are device-local prefs — excluded from backup JSON like other ft_ prefs.
let lockOn = localStorage.getItem(KEYS.lockOn) === '1';
let pinFlow = null;   // { mode: 'set'|'change'|'disable', step: 'current'|'new'|'confirm', first }
let lockEntry = '';
let hiddenAt = 0;
// How long the app may sit in the background before it locks again (ft_lockDelay, ms).
const LOCK_DELAYS = [0, 60000, 300000, 900000];
let lockDelay = (v => LOCK_DELAYS.includes(v) ? v : 60000)(Number(localStorage.getItem(KEYS.lockDelay) ?? 60000));
// True while something Centa opened itself (share sheet, file picker, Google sign-in)
// is in front, so leaving for it doesn't lock the app.
let lockHold = false;
function holdLock() { lockHold = true; }
function releaseLock() { setTimeout(() => { lockHold = false; }, 1500); } // after the resume event

async function hashPin(pin, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function verifyPin(pin) {
  const salt = localStorage.getItem(KEYS.pinSalt) || '';
  return (await hashPin(pin, salt)) === localStorage.getItem(KEYS.pinHash);
}
async function storePin(pin) {
  const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(KEYS.pinSalt, salt);
  localStorage.setItem(KEYS.pinHash, await hashPin(pin, salt));
}

// ── Wrong-PIN pause (option, on by default) ──────────────
// After 5 wrong PINs in a row the pads pause: 30 s, doubling with every further 5
// (at most 15 min). Counts survive restarts, so killing the app doesn't reset them.
const PIN_FREE_TRIES = 5;
let pinWaitTimer = null;
function pinThrottleOn() { return localStorage.getItem(KEYS.pinThrottle) !== '0'; }
function pinWaitLeft() { return pinThrottleOn() ? Math.max(0, Number(localStorage.getItem(KEYS.pinWaitUntil) || 0) - Date.now()) : 0; }

// 'ok' | 'wrong' | 'wait' (paused, or this try started a pause)
async function checkPin(pin) {
  if (pinWaitLeft()) return 'wait';
  if (await verifyPin(pin)) {
    localStorage.removeItem(KEYS.pinFails);
    localStorage.removeItem(KEYS.pinWaitUntil);
    return 'ok';
  }
  const fails = Number(localStorage.getItem(KEYS.pinFails) || 0) + 1;
  localStorage.setItem(KEYS.pinFails, String(fails));
  if (pinThrottleOn() && fails % PIN_FREE_TRIES === 0) {
    const wait = Math.min(30000 * 2 ** (fails / PIN_FREE_TRIES - 1), 900000);
    localStorage.setItem(KEYS.pinWaitUntil, String(Date.now() + wait));
    return 'wait';
  }
  return 'wrong';
}

// Shows "try again in m:ss" under the dots and disables both pads until the pause ends.
function syncPinWait() {
  clearInterval(pinWaitTimer);
  const tick = () => {
    const left = pinWaitLeft();
    const sec = Math.ceil(left / 1000);
    const txt = left ? tr('pin_wait', { t: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` }) : '';
    ['lock-wait', 'pin-sheet-wait'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = txt; });
    ['lock-pad', 'pin-sheet-pad'].forEach(id => document.getElementById(id).classList.toggle('waiting', !!left));
    if (!left) clearInterval(pinWaitTimer);
  };
  tick();
  if (pinWaitLeft()) pinWaitTimer = setInterval(tick, 1000);
}

function setPinThrottle(on) {
  localStorage.setItem(KEYS.pinThrottle, on ? '1' : '0');
  syncLockUI();
  syncPinWait();
}

function buildPinPad(padEl, onKey, withBio) {
  padEl.innerHTML = ['1','2','3','4','5','6','7','8','9','','0','⌫']
    .map(k => k !== '' ? `<button type="button" data-k="${k}">${k}</button>`
      : withBio ? `<button type="button" class="pin-bio" data-k="bio" aria-label="${tr('bio_unlock')}" hidden>${iconSvg('fingerprint', 24)}</button>` : '<span></span>').join('');
  padEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => onKey(b.dataset.k)));
}
function renderPinDots(el, n) {
  el.innerHTML = [0, 1, 2, 3].map(i => `<span class="pin-dot${i < n ? ' filled' : ''}"></span>`).join('');
}
function pinShake(dotsEl) {
  renderPinDots(dotsEl, 0);
  dotsEl.classList.remove('shake');
  void dotsEl.offsetWidth; // restart animation
  dotsEl.classList.add('shake');
}

function syncLockUI() {
  const sw = document.getElementById('lock-switch');
  sw.setAttribute('aria-checked', lockOn ? 'true' : 'false');
  document.getElementById('change-pin-btn').style.display = lockOn ? 'block' : 'none';
  document.getElementById('pin-note').style.display = lockOn ? 'block' : 'none';
  document.getElementById('lock-opts').style.display = lockOn ? '' : 'none';
  document.getElementById('lock-delay').value = String(lockDelay);
  document.getElementById('pin-throttle-switch').setAttribute('aria-checked', pinThrottleOn() ? 'true' : 'false');
  document.getElementById('hide-open-switch').setAttribute('aria-checked', localStorage.getItem(KEYS.hideOnOpen) === '1' ? 'true' : 'false');
  document.getElementById('bio-row').style.display = bioAvailable ? '' : 'none';
  document.getElementById('bio-switch').setAttribute('aria-checked', bioOn() ? 'true' : 'false');
  const bioKey = document.querySelector('#lock-pad .pin-bio');
  if (bioKey) bioKey.hidden = !bioOn();
}

// ── Fingerprint / face unlock (option, on top of the PIN) ─
// The PIN stays the fallback: cancelling the system prompt leaves the PIN pad.
let bioAvailable = false;
let bioBusy = false;
function bioPlugin() { return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.NativeBiometric) || null; }
function bioOn() { return lockOn && bioAvailable && localStorage.getItem(KEYS.bioUnlock) === '1'; }

async function checkBio() {
  const P = bioPlugin();
  if (P) { try { bioAvailable = !!(await P.isAvailable({ useFallback: false })).isAvailable; } catch (e) { bioAvailable = false; } }
  syncLockUI();
}

// Shows the system prompt; true when the user was recognised.
async function bioVerify() {
  const P = bioPlugin();
  if (!P || bioBusy) return false;
  bioBusy = true;
  holdLock(); // the system prompt may take the app to the background
  try {
    await P.verifyIdentity({ title: tr('bio_title'), negativeButtonText: tr('bio_use_pin'), maxAttempts: 5 });
    return true;
  } catch (e) {
    return false;
  } finally {
    bioBusy = false;
    releaseLock();
  }
}

async function setBioUnlock(on) {
  if (on && !(await bioVerify())) return; // only turn on once a finger/face actually works
  localStorage.setItem(KEYS.bioUnlock, on ? '1' : '0');
  syncLockUI();
}

async function bioUnlock() {
  if (!bioOn() || !document.documentElement.classList.contains('locked')) return;
  if (await bioVerify()) unlockApp();
}

function setLockDelay(ms) {
  lockDelay = LOCK_DELAYS.includes(ms) ? ms : 60000;
  localStorage.setItem(KEYS.lockDelay, String(lockDelay));
}

function toggleLock() { openPinSheet(lockOn ? 'disable' : 'set'); }

function openPinSheet(mode) {
  pinFlow = { mode, step: mode === 'set' ? 'new' : 'current', first: '', entry: '' };
  updatePinSheet();
  syncPinWait();
  openSheet('sheet-pin');
}
function cancelPinFlow() { pinFlow = null; closeSheet('sheet-pin'); }

function updatePinSheet() {
  const titles = { current: pinFlow.mode === 'erase' ? 'pin_erase_title' : 'pin_current_title', new: 'pin_set_title', confirm: 'pin_confirm_title' };
  document.getElementById('pin-sheet-title').textContent = tr(titles[pinFlow.step]);
  renderPinDots(document.getElementById('pin-sheet-dots'), pinFlow.entry.length);
}

async function pinSheetKey(k) {
  if (!pinFlow) return;
  if (k === '⌫') pinFlow.entry = pinFlow.entry.slice(0, -1);
  else if (pinFlow.entry.length < 4) pinFlow.entry += k;
  updatePinSheet();
  if (pinFlow.entry.length < 4) return;

  const pin = pinFlow.entry;
  pinFlow.entry = '';
  const dots = document.getElementById('pin-sheet-dots');

  if (pinFlow.step === 'current') {
    const res = await checkPin(pin);
    if (res !== 'ok') { pinShake(dots); syncPinWait(); return; }
    if (pinFlow.mode === 'disable') {
      lockOn = false;
      localStorage.setItem(KEYS.lockOn, '0');
      localStorage.removeItem(KEYS.pinHash);
      localStorage.removeItem(KEYS.pinSalt);
      localStorage.removeItem(KEYS.bioUnlock);
      syncLockUI();
      cancelPinFlow();
      showToast(tr('toast_lock_off'));
    } else if (pinFlow.mode === 'erase') {
      cancelPinFlow();
      runErase();
    } else {
      pinFlow.step = 'new';
      updatePinSheet();
    }
  } else if (pinFlow.step === 'new') {
    pinFlow.first = pin;
    pinFlow.step = 'confirm';
    updatePinSheet();
  } else { // confirm
    if (pin !== pinFlow.first) {
      pinFlow.first = '';
      pinFlow.step = 'new';
      updatePinSheet();
      pinShake(dots);
      showToast(tr('pin_mismatch'), null, 'worried');
      return;
    }
    await storePin(pin);
    const wasChange = pinFlow.mode === 'change';
    lockOn = true;
    localStorage.setItem(KEYS.lockOn, '1');
    syncLockUI();
    cancelPinFlow();
    showToast(tr(wasChange ? 'toast_pin_changed' : 'toast_pin_set'));
  }
}

// Unlocking by PIN or fingerprint also clears the wrong-PIN count.
function unlockApp() {
  localStorage.removeItem(KEYS.pinFails);
  localStorage.removeItem(KEYS.pinWaitUntil);
  syncPinWait();
  document.documentElement.classList.remove('locked');
}

// prompt: also offer the fingerprint right away (cold start, coming back to the app).
function showLock(prompt) {
  if (!lockOn) return;
  lockEntry = '';
  renderPinDots(document.getElementById('lock-dots'), 0);
  document.documentElement.classList.add('locked');
  syncPinWait();
  if (prompt) setTimeout(bioUnlock, 250);
}

async function lockKey(k) {
  if (k === 'bio') { bioUnlock(); return; }
  if (k === '⌫') lockEntry = lockEntry.slice(0, -1);
  else if (lockEntry.length < 4 && !pinWaitLeft()) lockEntry += k;
  const dots = document.getElementById('lock-dots');
  renderPinDots(dots, lockEntry.length);
  if (lockEntry.length < 4) return;
  const pin = lockEntry;
  lockEntry = '';
  const res = await checkPin(pin);
  if (res === 'ok') unlockApp();
  else { pinShake(dots); syncPinWait(); }
}

// ── Erase data ───────────────────────────────────────────
// Scope 'profile' empties the active profile (it and all settings stay); 'delete' removes
// the active profile and its data (offered only with 2+ profiles); 'all' clears
// every profile and setting from this phone.
// Two warnings, then the PIN when the lock is on. Exported files and the Drive backup
// are untouched (the sheet says so).
let eraseScope = 'profile';

function openErase(step = 1) {
  if (step === 1) eraseScope = 'profile'; // the smaller choice is the default
  renderErase(step);
  openSheet('sheet-erase');
}

function setEraseScope(scope) { eraseScope = scope; renderErase(1); }

function renderErase(step) {
  const name = escapeHtml((activeProfile() || {}).name || '');
  const all = eraseScope === 'all';
  const del = eraseScope === 'delete';
  const canDelete = getProfiles().length > 1;
  const driveOn = localStorage.getItem(KEYS.driveBackupOn) === '1';
  document.getElementById('erase-step1').style.display = step === 1 ? '' : 'none';
  document.getElementById('erase-step2').style.display = step === 2 ? '' : 'none';
  document.getElementById('erase-scope-profile').innerHTML = tr('erase_scope_profile', { name });
  document.getElementById('erase-scope-delete').innerHTML = tr('erase_scope_delete', { name });
  document.getElementById('erase-scope-delete-row').style.display = canDelete ? '' : 'none';
  document.querySelectorAll('#erase-scope .pick-row').forEach(b => {
    const on = b.dataset.scope === eraseScope;
    b.classList.toggle('active', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.querySelector('.pick-check').style.visibility = on ? 'visible' : 'hidden';
  });
  document.getElementById('erase-keep').textContent = tr('erase_b1b') + (!all && driveOn ? ' ' + tr('erase_drive_pause') : '');
  document.getElementById('erase-b2').innerHTML = all ? tr('erase_b2') : del ? tr('erase_b2_delete', { name }) : tr('erase_b2_profile', { name });
  document.getElementById('erase-confirm').innerHTML = all ? tr('erase_confirm') : del ? tr('erase_confirm_delete', { name }) : tr('erase_confirm_profile', { name });
}

function confirmErase() {
  closeSheet('sheet-erase');
  if (lockOn) openPinSheet('erase'); // pinSheetKey calls runErase() on the right PIN
  else runErase();
}

function runErase() {
  if (eraseScope === 'all') eraseAllData();
  else if (eraseScope === 'delete') deleteActiveProfile();
  else eraseProfileData();
}

// Empties the active profile's stores; the profile entry and every setting stay.
function eraseProfileData() {
  const p = activeProfile();
  if (folderCopyOn()) pauseFolderCopy();
  if (localStorage.getItem(KEYS.driveBackupOn) === '1') { // keep the Drive copy as it was
    localStorage.setItem(KEYS.driveBackupOn, '0');
    syncDriveUI();
  }
  PROFILE_STORES.forEach(store => localStorage.removeItem(storeKey(store)));
  sproutyForget(activeProfileId());
  switchProfile(activeProfileId()); // reloads the (now empty) stores and re-renders
  showPage('dashboard');
  showToast(tr('toast_profile_erased', { name: p ? p.name : '' }), null, 'surprised');
}

// Deletes the active profile and its stores, then opens the first remaining profile.
function deleteActiveProfile() {
  const p = activeProfile();
  if (!p || getProfiles().length <= 1) return;
  if (folderCopyOn()) pauseFolderCopy();
  if (localStorage.getItem(KEYS.driveBackupOn) === '1') { // keep the Drive copy as it was
    localStorage.setItem(KEYS.driveBackupOn, '0');
    syncDriveUI();
  }
  if (!removeProfile(p.id)) return;
  showPage('dashboard');
  showToast(tr('toast_profile_deleted', { name: p.name }), null, 'surprised');
}

async function eraseAllData() {
  try { const SL = socialPlugin(); if (SL && localStorage.getItem(KEYS.driveBackupOn) === '1') await SL.logout({ provider: 'google' }); } catch (e) {}
  localStorage.clear();
  location.reload(); // starts over at onboarding
}

function initLock() {
  // Corrupt/inconsistent state guard: lock flag without a stored PIN would be unopenable
  if (lockOn && !localStorage.getItem(KEYS.pinHash)) {
    lockOn = false;
    localStorage.setItem(KEYS.lockOn, '0');
    document.documentElement.classList.remove('locked');
  }
  buildPinPad(document.getElementById('pin-sheet-pad'), pinSheetKey);
  buildPinPad(document.getElementById('lock-pad'), lockKey, true);
  syncLockUI();
  if (lockOn) showLock(); // head script already added .locked pre-paint; this resets the dots
  checkBio().then(() => { if (lockOn) bioUnlock(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      // "Immediately": lock on the way out, so the recent-apps preview shows the lock screen
      if (lockOn && lockDelay === 0 && !lockHold) showLock();
    } else if (lockHold) lockHold = false;
    else if (Date.now() - hiddenAt >= lockDelay) { showLock(true); rehideAmounts(); }
  });
}

