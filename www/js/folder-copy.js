// folder-copy.js — Keeps an up-to-date backup file in a folder the user picks (option)
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// One way, out of the phone: the file is the same backup Export makes (encrypted when a
// backup password is set), plus the currency, so a viewer on the computer can show it.
const FOLDER_COPY_FILE = 'centa-live.json';

function folderCopyPlugin() { return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.FolderCopy) || null; }
function folderCopyOn() { return localStorage.getItem(KEYS.folderCopyOn) === '1'; }

async function folderCopyText() {
  const data = { ...backupData(), currency: appCurrency };
  // What investments are worth depends on the CDI rate, which only the phone has.
  if (investOn()) data.investView = { profile: activeProfileId(), items: state.investments.map(i => ({ name: i.name, value: investValue(i), gain: investGain(i) })) };
  const json = JSON.stringify(data);
  const pw = backupPassword();
  return pw ? JSON.stringify(await encryptBackup(json, pw)) : json;
}

let _folderTimer = null;
async function writeFolderCopy() {
  clearTimeout(_folderTimer);
  _folderTimer = null;
  const P = folderCopyPlugin();
  if (!P || !folderCopyOn()) return false;
  try {
    await P.write({ name: FOLDER_COPY_FILE, text: await folderCopyText() });
    localStorage.setItem(KEYS.folderCopyLast, new Date().toISOString());
    localStorage.removeItem(KEYS.folderCopyFailed);
    syncFolderCopyUI();
    return true;
  } catch (e) {
    console.error('folder copy failed', e);
    localStorage.setItem(KEYS.folderCopyFailed, '1'); // shown on the You page
    syncFolderCopyUI();
    return false;
  }
}

// From save(): a few edits in a row make one copy. Leaving the app writes it at once.
function scheduleFolderCopy() {
  if (!folderCopyOn()) return;
  clearTimeout(_folderTimer);
  _folderTimer = setTimeout(writeFolderCopy, 3000);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && _folderTimer !== null) writeFolderCopy(); });

async function toggleFolderCopy() {
  const P = folderCopyPlugin();
  if (!P) return;
  if (folderCopyOn()) {
    pauseFolderCopy();
    P.forget().catch(() => {});
    return;
  }
  holdLock(); // the folder picker takes us to the background
  try {
    const { picked } = await P.pick();
    if (!picked) return;
    localStorage.setItem(KEYS.folderCopyOn, '1');
    showToast(tr(await writeFolderCopy() ? 'toast_folder_on' : 'folder_failed'));
  } catch (e) {
    console.error('folder pick failed', e);
    showToast(tr('folder_failed'));
  } finally { releaseLock(); syncFolderCopyUI(); }
}

// Also used when data is erased, so the copy keeps what it had (like Drive).
function pauseFolderCopy() {
  clearTimeout(_folderTimer);
  _folderTimer = null;
  localStorage.setItem(KEYS.folderCopyOn, '0');
  localStorage.removeItem(KEYS.folderCopyFailed);
  syncFolderCopyUI();
}

function syncFolderCopyUI() {
  const sw = document.getElementById('folder-switch');
  if (sw) sw.setAttribute('aria-checked', folderCopyOn() ? 'true' : 'false');
  const sub = document.getElementById('you-folder-sub');
  if (!sub) return;
  const last = localStorage.getItem(KEYS.folderCopyLast);
  sub.textContent = !folderCopyOn() ? tr('folder_desc')
    : localStorage.getItem(KEYS.folderCopyFailed) ? tr('folder_failed')
    : last ? tr('folder_last', { when: new Date(last).toLocaleString(dateLocale()) }) : '';
}
