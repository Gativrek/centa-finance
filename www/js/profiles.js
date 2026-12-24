// profiles.js — Multi-profile support: profiles, localStorage persistence (save/load), CRUD
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Profiles ─────────────────────────────────────────────
// Each profile owns an isolated copy of the finance data (transactions, budgets,
// goals, subscriptions, categories, payment methods). Everything else — currency,
// language, theme, PIN — stays global across profiles.
//
// Zero-migration namespacing: the DEFAULT profile keeps the original unprefixed
// keys (`ft_transactions`, …), so an existing install's data simply becomes its
// "Personal" profile with nothing moved. Extra profiles suffix their keys with
// `__<profileId>` (e.g. `ft_transactions__prof_ab12`).
const PROFILE_STORES = ['transactions', 'budgets', 'goals', 'recurring', 'recurringLog', 'customCategories', 'paymentMethods', 'meta', 'investments'];

function getProfiles() { try { return JSON.parse(localStorage.getItem(KEYS.profiles) || '[]'); } catch { return []; } }
function activeProfileId() { return localStorage.getItem(KEYS.activeProfile) || 'default'; }
function activeProfile() { return getProfiles().find(p => p.id === activeProfileId()) || getProfiles()[0] || null; }
// Storage key for a per-profile store under a given profile id (default = legacy key).
function storeKey(store, id = activeProfileId()) { return id === 'default' ? `ft_${store}` : `ft_${store}__${id}`; }

// Seed the default profile on first run; self-heal a dangling active id. Idempotent.
function ensureProfiles() {
  if (!localStorage.getItem(KEYS.profiles)) {
    localStorage.setItem(KEYS.profiles, JSON.stringify([{ id: 'default', name: tr('personal_profile'), icon: 'user', color: '#6366f1' }]));
  }
  migrateProfileIcons();
  const profs = getProfiles();
  if (!profs.some(p => p.id === activeProfileId())) {
    localStorage.setItem(KEYS.activeProfile, profs[0] ? profs[0].id : 'default');
  }
}

// ── Persistence ──────────────────────────────────────────
function save() {
  localStorage.setItem(storeKey('transactions'),     JSON.stringify(state.transactions));
  localStorage.setItem(storeKey('budgets'),          JSON.stringify(state.budgets));
  localStorage.setItem(storeKey('goals'),            JSON.stringify(state.goals));
  localStorage.setItem(storeKey('recurring'),        JSON.stringify(state.recurring));
  localStorage.setItem(storeKey('recurringLog'),     JSON.stringify(state.recurringLog));
  localStorage.setItem(storeKey('customCategories'), JSON.stringify(state.customCategories));
  localStorage.setItem(storeKey('paymentMethods'),   JSON.stringify(state.paymentMethods));
  localStorage.setItem(storeKey('meta'),             JSON.stringify(state.meta));
  localStorage.setItem(storeKey('investments'),      JSON.stringify(state.investments));
  maybeScheduleDrive();
  scheduleFolderCopy();
}

function load() {
  state.transactions      = JSON.parse(localStorage.getItem(storeKey('transactions'))     || '[]');
  state.budgets           = JSON.parse(localStorage.getItem(storeKey('budgets'))          || '{}');
  state.goals             = JSON.parse(localStorage.getItem(storeKey('goals'))            || '[]');
  state.recurring         = JSON.parse(localStorage.getItem(storeKey('recurring'))        || '[]');
  state.recurringLog      = JSON.parse(localStorage.getItem(storeKey('recurringLog'))     || '{}');
  state.customCategories  = JSON.parse(localStorage.getItem(storeKey('customCategories')) || '{"expense":[],"income":[]}');
  state.paymentMethods    = JSON.parse(localStorage.getItem(storeKey('paymentMethods'))   || '[]');
  state.meta              = JSON.parse(localStorage.getItem(storeKey('meta'))             || '{}');
  state.investments       = JSON.parse(localStorage.getItem(storeKey('investments'))      || '[]');
  if (migrateIcons()) save(); // v4.0: pre-redesign data gets line icons derived from its emoji
}

// ── Profile CRUD + switching ─────────────────────────────
function createProfile(name, icon) {
  const profs = getProfiles();
  const id = 'prof_' + uid();
  profs.push({ id, name: (name || '').trim() || tr('new_profile'), icon: safeIcon(icon, 'chart'), color: '#6366f1' });
  localStorage.setItem(KEYS.profiles, JSON.stringify(profs));
  switchProfile(id); // new profile has no stored keys yet → load() yields empty state
}

function renameProfile(id, name, icon) {
  const profs = getProfiles();
  const p = profs.find(x => x.id === id);
  if (!p) return;
  if (name != null) p.name = name.trim() || p.name;
  if (icon != null) p.icon = safeIcon(icon, p.icon || ICON_DEFAULT.profile);
  localStorage.setItem(KEYS.profiles, JSON.stringify(profs));
  renderProfilesSheet();
  updateProfileUI();
}

function deleteProfile(id) {
  const profs = getProfiles();
  if (profs.length <= 1) return; // never orphan the user — keep at least one profile
  if (!confirm(tr('confirm_del_profile', { name: (profs.find(p => p.id === id) || {}).name || '' }))) return;
  removeProfile(id);
}

// Drops a profile and its stores, with no confirmation (callers confirm first).
// Also used by Erase data › Delete this profile (lock.js).
function removeProfile(id) {
  let profs = getProfiles();
  if (profs.length <= 1 || !profs.some(p => p.id === id)) return false;
  PROFILE_STORES.forEach(store => localStorage.removeItem(storeKey(store, id))); // drop its data
  sproutyForget(id);
  profs = profs.filter(p => p.id !== id);
  localStorage.setItem(KEYS.profiles, JSON.stringify(profs));
  if (activeProfileId() === id) switchProfile(profs[0].id);
  else { renderProfilesSheet(); updateProfileUI(); }
  return true;
}

function switchProfile(id) {
  if (!getProfiles().some(p => p.id === id)) return;
  localStorage.setItem(KEYS.activeProfile, id);
  load();
  autoAddRecurring();
  sproutyCheck();
  refreshCdi();
  renderRecurringList();
  renderRecurringDashboard();
  renderPage(currentPage);
  renderDashboard();
  renderProfilesSheet();
  updateProfileUI();
  closeSheet('sheet-profiles');
}

// Reflect the active profile on the Home header chip and the You page chips.
function updateProfileUI() {
  const p = activeProfile();
  const ico = document.getElementById('home-profile-icon');
  const nam = document.getElementById('home-profile-name');
  if (ico) ico.innerHTML = iconSvg(safeIcon(p && p.icon, ICON_DEFAULT.profile), 18);
  if (nam) nam.textContent = p ? p.name : tr('personal_profile');

  const wrap = document.getElementById('you-profiles');
  if (!wrap) return;
  const active = activeProfileId();
  wrap.innerHTML = getProfiles().map(x => {
    const on = x.id === active;
    return `<button class="prof-chip${on ? ' active' : ''}" aria-pressed="${on}" onclick="switchProfile('${x.id}')">
      <span class="prof-chip-ico">${iconSvg(safeIcon(x.icon, ICON_DEFAULT.profile), 18)}</span>${escapeHtml(x.name)}</button>`;
  }).join('') + `<button class="prof-chip prof-chip-manage" onclick="openProfilesSheet()" aria-label="${tr('manage_profiles')}">${iconSvg('pencil', 18)}</button>`;
}

// Render the profile picker list: tap a row to switch; rename / delete controls.
function renderProfilesSheet() {
  const wrap = document.getElementById('profiles-list');
  if (!wrap) return;
  const profs = getProfiles();
  const active = activeProfileId();
  const canDelete = profs.length > 1;
  wrap.innerHTML = `<div class="card list-card prof-list">${profs.map(p => {
    const on = p.id === active;
    const name = escapeHtml(p.name);
    return `<div class="prof-row">
      <button class="tx-row prof-row-main" onclick="switchProfile('${p.id}')" aria-pressed="${on}">
        <span class="tx-tile${on ? ' prof-on' : ''}">${iconSvg(safeIcon(p.icon, ICON_DEFAULT.profile), 20)}</span>
        <span class="tx-main"><span class="tx-title">${name}</span><span class="tx-sub">${tr(on ? 'profile_active' : 'switch_profile')}</span></span>
      </button>
      <button class="header-icon-btn" onclick="editProfile('${p.id}')" aria-label="${tr('rename')} ${name}">${iconSvg('pencil', 18)}</button>
      ${canDelete ? `<button class="header-icon-btn prof-del" onclick="deleteProfile('${p.id}')" aria-label="${tr('delete')} ${name}">${iconSvg('trash', 18)}</button>` : ''}
    </div>`;
  }).join('')}</div>`;
}

// The sheet's form adds a profile, or edits one (name + icon) after its pencil is tapped.
let editingProfileId = null;

function openProfilesSheet() {
  resetProfileForm();
  renderProfilesSheet();
  openSheet('sheet-profiles');
}

function editProfile(id) {
  const p = getProfiles().find(x => x.id === id);
  if (!p) return;
  editingProfileId = id;
  document.getElementById('prof-form-label').textContent = tr('edit_profile');
  document.getElementById('prof-submit').textContent = tr('save_changes');
  document.getElementById('prof-cancel-edit').style.display = '';
  setIconPicker('prof-icon-picker', 'prof-icon', safeIcon(p.icon, ICON_DEFAULT.profile));
  const input = document.getElementById('prof-name');
  input.value = p.name;
  input.focus();
  input.select();
}

function resetProfileForm() {
  editingProfileId = null;
  document.getElementById('prof-form-label').textContent = tr('new_profile');
  document.getElementById('prof-submit').textContent = tr('add_profile');
  document.getElementById('prof-cancel-edit').style.display = 'none';
  document.getElementById('prof-name').value = '';
  resetIconPicker('prof-icon-picker', 'prof-icon');
}

function addProfileFromForm(e) {
  e.preventDefault();
  const name = document.getElementById('prof-name').value.trim();
  const icon = document.getElementById('prof-icon').value || 'chart';
  if (!name) return;
  if (editingProfileId) {
    renameProfile(editingProfileId, name, icon);
    showToast(tr('toast_profile_saved'));
  } else {
    createProfile(name, icon);
    showToast(tr('toast_profile_added'), null, 'happy');
  }
  resetProfileForm();
}

