// entry.js — Transaction sheet: keypad-first add (and edit) of a transaction.
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// One full-screen sheet (#entry-sheet) holds the whole flow: type → amount (keypad,
// banking-style cents entry) → category chips (most used first) → date chips → card →
// note → save. `entry.id` is null when adding and the transaction's id when editing.

const entry = { id: null, type: 'expense', cents: 0, cat: null, date: '', allCats: false };
const ENTRY_MAX_CENTS = 999999999; // R$ 9.999.999,99
const ENTRY_CHIPS = 7;             // category chips shown before "More"

function isoDate(d) { return `${localYm(d)}-${String(d.getDate()).padStart(2, '0')}`; }
function todayIso() { return isoDate(new Date()); }
function isoShift(iso, days) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + days); return isoDate(d); }

// Categories for a type, most used in the last 90 days first; savings also offer goals.
function entryCats(type) {
  let cats = allCats(type);
  if (type === 'savings') {
    cats = [...cats, ...state.goals.filter(g => !g.archived)
      .map(g => ({ id: g.id, label: g.name, icon: safeIcon(g.icon, ICON_DEFAULT.goal) }))];
  }
  const since = isoShift(todayIso(), -90);
  const uses = {};
  state.transactions.forEach(t => { if (t.type === type && t.date >= since) uses[t.category] = (uses[t.category] || 0) + 1; });
  return cats.map((c, i) => ({ ...c, n: uses[c.id] || 0, i })).sort((a, b) => b.n - a.n || a.i - b.i);
}

function lastUsedCat(type) {
  let best = null;
  state.transactions.forEach(t => { if (t.type === type && (!best || t.date >= best.date)) best = t; });
  return best ? best.category : null;
}

function initEntrySheet() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'];
  document.getElementById('entry-keypad').innerHTML = keys.map(k => k === 'back'
    ? `<button type="button" class="key" onclick="entryKey('back')" data-i18n-aria="del_digit" aria-label="Delete digit">${iconSvg('backspace', 24)}</button>`
    : `<button type="button" class="key" onclick="entryKey('${k}')">${k}</button>`).join('');
  document.querySelectorAll('#entry-types button').forEach(b => b.addEventListener('click', () => setEntryType(b.dataset.type)));
  document.getElementById('entry-date').addEventListener('change', e => { if (e.target.value) { entry.date = e.target.value; renderEntry(); } });
}

// openEntry() adds, openEntry(id) edits; preset { type, cat } starts an add pre-filled.
function openEntry(id, preset) {
  const tx = id ? state.transactions.find(t => t.id === id) : null;
  entry.id      = tx ? tx.id : null;
  entry.type    = tx ? tx.type : (preset && preset.type) || 'expense';
  entry.cents   = tx ? Math.round(tx.amount * 100) : 0;
  entry.date    = tx ? tx.date : todayIso();
  entry.allCats = false;
  const last = lastUsedCat(entry.type);
  entry.cat = tx ? tx.category : (preset && preset.cat) || (entryCats(entry.type).some(c => c.id === last) ? last : null);
  document.getElementById('entry-notes').value = tx ? (tx.notes || '') : '';

  rebuildMethodSelects();
  document.getElementById('entry-method').value = (tx && tx.method) || '';
  document.getElementById('entry-title').textContent = tr(tx ? 'edit_transaction' : 'entry_new');
  syncEntryEditActions(tx);

  renderEntry();
  const sheet = document.getElementById('entry-sheet');
  sheet.classList.add('open');
  sheet.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', entryKeydown);
}

function closeEntry() {
  const sheet = document.getElementById('entry-sheet');
  sheet.classList.remove('open');
  sheet.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', entryKeydown);
  entry.id = null;
}

// Edit-only actions: duplicate, move to another profile (when there is one), delete.
function syncEntryEditActions(tx) {
  const row = document.getElementById('entry-edit-actions');
  if (!tx) { row.style.display = 'none'; row.innerHTML = ''; return; }
  const others = getProfiles().filter(p => p.id !== activeProfileId());
  const move = others.length ? `<label class="chip chip-select">${iconSvg('swap', 15)}
      <select onchange="if(this.value)moveTxToProfile(this.value)" aria-label="${tr('move_to_profile')}">
        <option value="">${tr('move_to_profile')}</option>${others.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')}
      </select></label>` : '';
  row.innerHTML = `<button type="button" class="chip" onclick="duplicateTx()">${iconSvg('copy', 15)}${tr('duplicate_short')}</button>${move}
    <button type="button" class="chip chip-danger" onclick="entryDelete()">${iconSvg('trash', 15)}${tr('delete')}</button>`;
  row.style.display = '';
}

function entryDelete() {
  const id = entry.id;
  closeEntry();
  deleteTx(id); // offers Undo in the toast
}

function setEntryType(type) {
  if (entry.type === type) return;
  entry.type = type;
  const last = lastUsedCat(type);
  entry.cat = entryCats(type).some(c => c.id === last) ? last : null;
  entry.allCats = false;
  renderEntry();
}

function pickEntryCat(id) { entry.cat = id; renderEntry(); }
function toggleEntryCats() { entry.allCats = !entry.allCats; renderEntry(); }
function setEntryDate(which) {
  if (which === 'pick') {
    const input = document.getElementById('entry-date');
    input.value = entry.date;
    if (input.showPicker) { try { input.showPicker(); return; } catch (e) {} }
    input.focus(); input.click();
    return;
  }
  entry.date = which === 'yesterday' ? isoShift(todayIso(), -1) : todayIso();
  renderEntry();
}

function entryKey(k) {
  if (k === 'back') entry.cents = Math.floor(entry.cents / 10);
  else if (k === '00') { if (entry.cents * 100 <= ENTRY_MAX_CENTS) entry.cents *= 100; }
  else if (entry.cents * 10 + Number(k) <= ENTRY_MAX_CENTS) entry.cents = entry.cents * 10 + Number(k);
  renderEntry();
}

// Physical keyboard while the sheet is open (desktop / hardware keyboards).
function entryKeydown(e) {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
  if (/^[0-9]$/.test(e.key)) entryKey(e.key);
  else if (e.key === 'Backspace') entryKey('back');
  else if (e.key === 'Enter') submitEntry();
  else if (e.key === 'Escape') closeEntry();
  else return;
  e.preventDefault();
}

function entryDateLabel(iso) {
  if (iso === todayIso()) return tr('today');
  if (iso === isoShift(todayIso(), -1)) return tr('yesterday');
  return new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
}

function renderEntry() {
  document.querySelectorAll('#entry-types button').forEach(b => {
    const on = b.dataset.type === entry.type;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });

  const amt = document.getElementById('entry-amount');
  amt.textContent = fmt(entry.cents / 100);
  amt.className = 'entry-amount' + (entry.cents ? ' has-' + entry.type : '');

  const cats = entryCats(entry.type);
  if (!cats.some(c => c.id === entry.cat)) entry.cat = cats[0] ? cats[0].id : null;
  let shown = entry.allCats ? cats : cats.slice(0, ENTRY_CHIPS);
  if (!entry.allCats && !shown.some(c => c.id === entry.cat)) {
    shown = [...cats.slice(0, ENTRY_CHIPS - 1), cats.find(c => c.id === entry.cat)];
  }
  const more = cats.length > ENTRY_CHIPS
    ? `<button type="button" class="cat-chip cat-chip-more" onclick="toggleEntryCats()" aria-expanded="${entry.allCats}">
        <span class="cat-chip-ico">${iconSvg(entry.allCats ? 'chevUp' : 'more', 20)}</span><span class="cat-chip-label">${tr(entry.allCats ? 'fewer_cats' : 'more_cats')}</span></button>` : '';
  document.getElementById('entry-cats').innerHTML = shown.map(c => {
    const on = c.id === entry.cat;
    return `<button type="button" class="cat-chip${on ? ' active' : ''}${c.custom ? ' custom' : ''}" aria-pressed="${on}" onclick="pickEntryCat('${c.id}')">
      <span class="cat-chip-ico${catTint(c)}">${iconSvg(c.icon, 20)}</span><span class="cat-chip-label">${escapeHtml(c.label)}</span></button>`;
  }).join('') + more;

  const today = todayIso(), yest = isoShift(today, -1);
  const which = entry.date === today ? 'today' : entry.date === yest ? 'yesterday' : 'pick';
  document.querySelectorAll('#entry-dates [data-when]').forEach(b => {
    const on = b.dataset.when === which;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.getElementById('entry-date-label').textContent = which === 'pick' ? entryDateLabel(entry.date) : tr('pick_date');

  const c = entry.cat ? catInfo(entry.cat) : null;
  document.getElementById('entry-summary').textContent = [c && c.label, entryDateLabel(entry.date)].filter(Boolean).join(' · ');

  const showMethod = isPro() && (state.paymentMethods || []).length > 0;
  document.getElementById('entry-method-chip').style.display = showMethod ? '' : 'none';

  const save = document.getElementById('entry-save');
  const verb = entry.id ? tr('save_changes') : tr({ expense: 'save_expense', income: 'save_income', savings: 'save_savings' }[entry.type]);
  save.textContent = entry.cents ? `${verb} · ${fmt(entry.cents / 100)}` : tr('enter_amount');
  save.disabled = !entry.cents || !entry.cat;
}

function submitEntry() {
  if (entry.cents <= 0 || !entry.cat) { showToast(tr('toast_enter_valid')); return; }
  const data = {
    type:     entry.type,
    amount:   entry.cents / 100,
    category: entry.cat,
    date:     entry.date,
    notes:    document.getElementById('entry-notes').value.trim(),
  };
  if (isPro()) data.method = document.getElementById('entry-method').value || null;
  if (entry.id) {
    const tx = state.transactions.find(t => t.id === entry.id);
    if (!tx) return;
    Object.assign(tx, data);
    showToast(tr('toast_tx_updated'));
  } else {
    state.transactions.push({ id: uid(), method: null, ...data });
    showToast(tr('toast_tx_added'));
  }
  save();
  closeEntry();
  renderPage(currentPage);
}
