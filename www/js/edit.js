// edit.js — Icon picker, edit helpers (duplicate / move to profile), onboarding
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Icon Picker ──────────────────────────────────────────
// Renders `set` (icon names from icons.js) as a grid of buttons into #pickerId and
// keeps the hidden input #hiddenInputId holding the chosen icon name.
const iconPickerHooks = {}; // pickerId → called with the chosen icon

function initIconPicker(pickerId, hiddenInputId, set, onChange) {
  const picker = document.getElementById(pickerId);
  if (onChange) iconPickerHooks[pickerId] = onChange;
  picker.innerHTML = set.map(name =>
    `<button type="button" class="icon-btn" data-icon="${name}" aria-label="${name}" aria-pressed="false">${iconSvg(name, 22)}</button>`).join('');
  picker.querySelectorAll('.icon-btn').forEach(btn =>
    btn.addEventListener('click', () => setIconPicker(pickerId, hiddenInputId, btn.dataset.icon)));
  resetIconPicker(pickerId, hiddenInputId);
}

function resetIconPicker(pickerId, hiddenInputId) {
  const first = document.querySelector(`#${pickerId} .icon-btn`);
  setIconPicker(pickerId, hiddenInputId, first ? first.dataset.icon : '');
}

// Select a specific icon (for edit flows); highlights it if present.
function setIconPicker(pickerId, hiddenInputId, icon) {
  document.querySelectorAll(`#${pickerId} .icon-btn`).forEach(b => {
    const on = b.dataset.icon === icon;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.getElementById(hiddenInputId).value = icon;
  if (iconPickerHooks[pickerId]) iconPickerHooks[pickerId](icon);
}

// ── Edit Transaction ─────────────────────────────────────
// Editing happens in the entry sheet (entry.js); this name is kept for existing callers.
function openEditModal(id) { openEntry(id); }

// Duplicate the transaction being edited: a fresh copy (new id, today's date) so
// repeat purchases are one tap. Opens the copy for immediate tweaking.
function duplicateTx() {
  const tx = state.transactions.find(t => t.id === entry.id);
  if (!tx) return;
  const copy = { ...tx, id: uid(), date: todayIso() };
  delete copy.recurringId; // a manual copy isn't an auto-billed subscription charge
  state.transactions.push(copy);
  save();
  closeEntry();
  renderPage(currentPage);
  showToast(tr('toast_tx_duplicated'));
  openEntry(copy.id);
}

// Move the edited transaction into another profile's data set. The other profile
// isn't loaded in memory, so we write straight to its namespaced store.
function moveTxToProfile(targetId) {
  if (!entry.id || targetId === activeProfileId()) return;
  const idx = state.transactions.findIndex(t => t.id === entry.id);
  if (idx < 0) return;
  const tx = state.transactions[idx];
  const key = storeKey('transactions', targetId);
  const targetTxs = JSON.parse(localStorage.getItem(key) || '[]');
  targetTxs.push(tx);
  localStorage.setItem(key, JSON.stringify(targetTxs));
  state.transactions.splice(idx, 1); // remove from the active profile
  save();
  closeEntry();
  renderPage(currentPage);
  renderDashboard();
  const p = getProfiles().find(x => x.id === targetId);
  showToast(tr('toast_tx_moved', { name: p ? p.name : '' }));
}


// ── Onboarding ───────────────────────────────────────────
function checkOnboarding() {
  if (localStorage.getItem(KEYS.onboarded)) return;
  document.getElementById('onboarding-overlay').style.display = 'flex';
}

function dismissOnboarding() {
  localStorage.setItem(KEYS.onboarded, '1');
  document.getElementById('onboarding-overlay').style.display = 'none';
}

