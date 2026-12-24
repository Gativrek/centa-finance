// entry.js — Transaction sheet: keypad-first add (and edit) of a transaction.
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// One full-screen sheet (#entry-sheet) holds the whole flow: type → amount (keypad,
// banking-style cents entry) → a list of detail rows (category, date, card, profile
// when editing, note) → save. Each row opens a small picker panel (#entry-picker)
// inside the sheet. `entry.id` is null when adding and the transaction's id when editing.

// inst: number of monthly installments for a new credit-card purchase (1 = paid in full).
// inv: the investment a deposit or withdrawal belongs to (js/invest-math.js).
// instOf: the installment info of the transaction being edited ({ group, n, of }), if any.
const entry = { id: null, type: 'expense', cents: 0, cat: null, date: '', method: null, picker: null, inst: 1, instOf: null, inv: null };
const INST_MAX = 12;
const ENTRY_MAX_CENTS = 999999999; // R$ 9.999.999,99

function isoDate(d) { return `${localYm(d)}-${String(d.getDate()).padStart(2, '0')}`; }
function todayIso() { return isoDate(new Date()); }
function isoShift(iso, days) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + days); return isoDate(d); }

// Categories for a type in their fixed order (built-ins first, then custom); savings
// also offer goals. The first one is the default for a new transaction.
function entryCats(type) {
  const cats = allCats(type);
  if (type !== 'savings') return cats;
  return [...cats, ...state.goals.filter(g => !g.archived)
    .map(g => ({ id: g.id, label: g.name, icon: safeIcon(g.icon, ICON_DEFAULT.goal) }))];
}

function entryShowsMethod() { return (state.paymentMethods || []).length > 0; }

// Installments: offered for an expense paid with a credit card, new or already saved
// (an older one-off purchase can be split later). Not for an existing installment,
// which shows which one it is ("2 de 3") read-only, nor for an auto-billed bill charge.
function entryCanSplit() {
  const mi = methodInfo(entry.method);
  if (entry.instOf) return false;
  if (entry.id) {
    const tx = state.transactions.find(t => t.id === entry.id);
    if (!tx || tx.recurringId) return false;
  }
  return entry.type === 'expense' && entryShowsMethod() && !!(mi && mi.credit);
}

// Split a total in cents into n parts; the first carries the leftover cents.
function splitCents(cents, n) {
  const base = Math.floor(cents / n);
  return Array.from({ length: n }, (_, i) => base + (i === 0 ? cents - base * n : 0));
}

// The same day k months later, clamped to that month's last day (31 Jan → 28/29 Feb).
function isoAddMonths(iso, k) {
  const [y, m, d] = iso.split('-').map(Number);
  const first = new Date(y, m - 1 + k, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  first.setDate(Math.min(d, last));
  return isoDate(first);
}

// Investment row: for deposits and withdrawals, once there is an investment to pick.
function entryHasInv() {
  return (entry.type === 'savings' && entry.cat === 'invest') || (entry.type === 'income' && entry.cat === 'redeem');
}

function entryInstLabel(n) {
  return n <= 1 ? tr('inst_full') : tr('inst_value', { n, amt: fmt(splitCents(entry.cents, n)[n - 1] / 100) });
}
function entryOtherProfiles() { return entry.id ? getProfiles().filter(p => p.id !== activeProfileId()) : []; }

function initEntrySheet() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'];
  document.getElementById('entry-keypad').innerHTML = keys.map(k => k === 'back'
    ? `<button type="button" class="key" onclick="entryKey('back')" data-i18n-aria="del_digit" aria-label="Delete digit">${iconSvg('backspace', 24)}</button>`
    : `<button type="button" class="key" onclick="entryKey('${k}')">${k}</button>`).join('');
  document.querySelectorAll('#entry-types button').forEach(b => b.addEventListener('click', () => setEntryType(b.dataset.type)));
}

// openEntry() adds, openEntry(id) edits; preset { type, cat } starts an add pre-filled.
function openEntry(id, preset) {
  const tx = id ? state.transactions.find(t => t.id === id) : null;
  entry.id     = tx ? tx.id : null;
  entry.type   = tx ? tx.type : (preset && preset.type) || 'expense';
  entry.cents  = tx ? Math.round(tx.amount * 100) : 0;
  entry.date   = tx ? tx.date : todayIso();
  entry.method = tx ? tx.method || null : null;
  entry.cat    = tx ? tx.category : (preset && preset.cat) || null; // null → first category
  entry.inst   = 1;
  entry.inv    = tx ? tx.invId || null : state.investments.length === 1 ? state.investments[0].id : null;
  entry.instOf = tx && tx.installment ? tx.installment : null;
  document.getElementById('entry-notes').value = tx ? (tx.notes || '') : '';
  document.getElementById('entry-title').textContent = tr(tx ? 'edit_transaction' : 'entry_new');
  syncEntryEditActions(tx);
  closeEntryPicker();

  renderEntry();
  const sheet = document.getElementById('entry-sheet');
  sheet.classList.add('open');
  sheet.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', entryKeydown);
}

function closeEntry() {
  closeEntryPicker();
  const sheet = document.getElementById('entry-sheet');
  sheet.classList.remove('open');
  sheet.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', entryKeydown);
  entry.id = null;
}

// Edit-only header actions: duplicate and delete. (Moving to another profile is a row.)
function syncEntryEditActions(tx) {
  document.getElementById('entry-edit-actions').innerHTML = tx
    ? `<button type="button" class="header-icon-btn" onclick="duplicateTx()" aria-label="${tr('duplicate')}">${iconSvg('copy', 20)}</button>
       <button type="button" class="header-icon-btn entry-del" onclick="entryDelete()" aria-label="${tr('delete')}">${iconSvg('trash', 20)}</button>`
    : '';
}

function entryDelete() {
  const id = entry.id;
  closeEntry();
  deleteTx(id); // offers Undo in the toast
}

function setEntryType(type) {
  if (entry.type === type) return;
  entry.type = type;
  entry.cat = null;
  renderEntry();
}

// ── Detail pickers ───────────────────────────────────────
function openEntryPicker(kind) {
  entry.picker = kind;
  renderEntryPicker();
  const p = document.getElementById('entry-picker');
  p.classList.add('open');
  p.setAttribute('aria-hidden', 'false');
}

function closeEntryPicker() {
  entry.picker = null;
  const p = document.getElementById('entry-picker');
  p.classList.remove('open');
  p.setAttribute('aria-hidden', 'true');
}

function entryPickerOpen() { return !!entry.picker; }

// A tappable option row with a trailing check when selected.
function pickRow(on, onclick, lead, label, sub) {
  return `<button type="button" class="pick-row${on ? ' active' : ''}" aria-pressed="${on}" onclick="${onclick}">
    ${lead}<span class="pick-text"><span>${label}</span>${sub ? `<span class="pick-sub">${sub}</span>` : ''}</span>
    ${on ? `<span class="pick-check">${iconSvg('check', 18)}</span>` : ''}</button>`;
}

function renderEntryPicker() {
  const title = document.getElementById('entry-picker-title');
  const body = document.getElementById('entry-picker-body');
  const kind = entry.picker;
  if (kind === 'cat') {
    title.textContent = tr('category');
    body.innerHTML = `<div class="cat-grid">${entryCats(entry.type).map(c => {
      const on = c.id === entry.cat;
      return `<button type="button" class="cat-chip${on ? ' active' : ''}" aria-pressed="${on}" onclick="pickEntryCat('${c.id}')">
        <span class="cat-chip-ico${catTint(c)}">${iconSvg(c.icon, 20)}</span><span class="cat-chip-label">${escapeHtml(c.label)}</span></button>`;
    }).join('')}</div>`;
  } else if (kind === 'date') {
    title.textContent = tr('date');
    const today = todayIso(), yest = isoShift(today, -1);
    const long = iso => new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
    const other = entry.date !== today && entry.date !== yest;
    body.innerHTML = `<div class="pick-list">
      ${pickRow(entry.date === today, "setEntryDate('today')", '', tr('today'), long(today))}
      ${pickRow(entry.date === yest, "setEntryDate('yesterday')", '', tr('yesterday'), long(yest))}
      <label class="pick-row pick-date${other ? ' active' : ''}">
        <span class="pick-text"><span>${tr('other_date')}</span>${other ? `<span class="pick-sub">${long(entry.date)}</span>` : ''}</span>
        ${other ? `<span class="pick-check">${iconSvg('check', 18)}</span>` : iconSvg('calendar', 18)}
        <input type="date" id="entry-date" value="${entry.date}" max="9999-12-31" aria-label="${tr('pick_date')}" onchange="if(this.value)setEntryDate(this.value)">
      </label></div>`;
  } else if (kind === 'inst') {
    title.textContent = tr('inst_label');
    const rows = [];
    for (let n = 1; n <= INST_MAX; n++) {
      rows.push(pickRow(entry.inst === n, `pickEntryInst(${n})`, `<span class="pick-lead inst-lead">${n}x</span>`,
        n === 1 ? tr('inst_full') : tr('inst_per_month', { amt: fmt(splitCents(entry.cents, n)[n - 1] / 100) }),
        n === 1 ? '' : tr('inst_until', { month: monthLabel(isoAddMonths(entry.date, n - 1).slice(0, 7)) })));
    }
    body.innerHTML = `<div class="pick-list">${rows.join('')}</div>`;
  } else if (kind === 'method') {
    title.textContent = tr('method_paid_with');
    const none = pickRow(!entry.method, "pickEntryMethod('')", `<span class="pick-lead">${iconSvg('x', 16)}</span>`, tr('method_none'));
    body.innerHTML = `<div class="pick-list">${(state.paymentMethods || []).map(m => {
      const mi = methodInfo(m.id);
      return pickRow(entry.method === m.id, `pickEntryMethod('${m.id}')`,
        `<span class="pick-lead method-swatch" style="background:${mi.color}">${iconSvg(mi.icon, 16)}</span>`,
        escapeHtml(mi.name), mi.brand ? escapeHtml(mi.brand) : '');
    }).join('')}${none}</div>`;
  } else if (kind === 'inv') {
    title.textContent = tr('inv_entry');
    body.innerHTML = `<div class="pick-list">${state.investments.map(i => pickRow(entry.inv === i.id, `pickEntryInv('${i.id}')`, invTile(i), escapeHtml(i.name))).join('')}
      ${pickRow(!investById(entry.inv), "pickEntryInv('')", `<span class="pick-lead">${iconSvg('x', 16)}</span>`, tr('inv_entry_none'))}</div>`;
  } else if (kind === 'profile') {
    title.textContent = tr('move_to_profile');
    body.innerHTML = `<div class="pick-list">${entryOtherProfiles().map(p =>
      pickRow(false, `closeEntryPicker();moveTxToProfile('${p.id}')`,
        `<span class="pick-lead">${iconSvg(safeIcon(p.icon, ICON_DEFAULT.profile), 16)}</span>`, escapeHtml(p.name))).join('')}</div>`;
  }
}

function pickEntryCat(id) { entry.cat = id; closeEntryPicker(); renderEntry(); }
function pickEntryMethod(id) { entry.method = id || null; closeEntryPicker(); renderEntry(); }
function pickEntryInv(id) { entry.inv = id || null; closeEntryPicker(); renderEntry(); }
function pickEntryInst(n) { entry.inst = n; closeEntryPicker(); renderEntry(); }
// 'today' | 'yesterday' | an ISO date from the native picker.
function setEntryDate(which) {
  entry.date = which === 'today' ? todayIso() : which === 'yesterday' ? isoShift(todayIso(), -1) : which;
  closeEntryPicker();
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
  if (e.key === 'Escape') { if (entryPickerOpen()) closeEntryPicker(); else closeEntry(); e.preventDefault(); return; }
  if (entryPickerOpen()) return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
  if (/^[0-9]$/.test(e.key)) entryKey(e.key);
  else if (e.key === 'Backspace') entryKey('back');
  else if (e.key === 'Enter') submitEntry();
  else return;
  e.preventDefault();
}

function entryDateLabel(iso) {
  if (iso === todayIso()) return tr('today');
  if (iso === isoShift(todayIso(), -1)) return tr('yesterday');
  return new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
}

// Date row value: "Hoje, 21 de out." / "Ter., 13 de out. de 2026".
function entryFieldDate(iso) {
  const d = new Date(iso + 'T12:00:00');
  const short = d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
  if (iso === todayIso() || iso === isoShift(todayIso(), -1)) return `${entryDateLabel(iso)}, ${short}`;
  return capFirst(d.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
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
  const c = cats.find(x => x.id === entry.cat);
  const ico = document.getElementById('entry-cat-ico');
  ico.className = 'entry-f-ico' + catTint(c);
  ico.innerHTML = iconSvg(c ? c.icon : ICON_DEFAULT.category, 18);
  document.getElementById('entry-cat-label').textContent = c ? c.label : '';
  document.getElementById('entry-date-label').textContent = entryFieldDate(entry.date);

  const mi = methodInfo(entry.method);
  document.getElementById('entry-f-method').style.display = entryShowsMethod() ? '' : 'none';
  document.getElementById('entry-method-label').innerHTML = mi
    ? `<i class="entry-swatch" style="background:${mi.color}"></i>${escapeHtml(mi.name)}` : escapeHtml(tr('method_none'));

  // Installments row: pick 1x–12x for a new credit purchase; read-only when editing one.
  if (!entryCanSplit()) entry.inst = 1;
  const instRow = document.getElementById('entry-f-inst');
  const showInst = entryCanSplit() || !!entry.instOf;
  instRow.style.display = showInst ? '' : 'none';
  instRow.disabled = !!entry.instOf;
  instRow.querySelector('.entry-f-chev').style.visibility = entry.instOf ? 'hidden' : '';
  document.getElementById('entry-inst-label').textContent = entry.instOf
    ? tr('inst_of', { n: entry.instOf.n, of: entry.instOf.of })
    : entryInstLabel(entry.inst);

  const inv = investById(entry.inv);
  document.getElementById('entry-f-inv').style.display = investOn() && state.investments.length && entryHasInv() ? '' : 'none';
  document.getElementById('entry-inv-label').textContent = inv ? inv.name : tr('inv_entry_none');

  const prof = getProfiles().find(p => p.id === activeProfileId());
  document.getElementById('entry-f-profile').style.display = entryOtherProfiles().length ? '' : 'none';
  document.getElementById('entry-profile-label').textContent = prof ? prof.name : '';

  const save = document.getElementById('entry-save');
  const verb = entry.id ? tr('save_changes') : tr({ expense: 'save_expense', income: 'save_income', savings: 'save_savings' }[entry.type]);
  save.textContent = entry.cents ? `${verb} · ${fmt(entry.cents / 100)}` : tr('enter_amount');
  save.disabled = !entry.cents || !entry.cat;
}

function submitEntry() {
  if (entry.cents <= 0 || !entry.cat) { showToast(tr('toast_enter_valid'), null, 'pensive'); return; }
  const data = {
    type:     entry.type,
    amount:   entry.cents / 100,
    category: entry.cat,
    date:     entry.date,
    notes:    document.getElementById('entry-notes').value.trim(),
  };
  data.method = entry.method;
  const inv = entryHasInv() && (investOn() || entry.id) ? entry.inv : null;
  let msg, added = null; // added: the new entry, which Sprouty may react to
  if (entry.inst > 1 && entryCanSplit()) {
    // One transaction per month, each with its share; deleting one deletes them all.
    // Splitting a saved purchase keeps it as the first installment (same id) and adds the rest.
    const n = entry.inst;
    const group = 'inst_' + uid();
    const existing = entry.id ? state.transactions.find(t => t.id === entry.id) : null;
    splitCents(entry.cents, n).forEach((c, i) => {
      const part = { ...data, amount: c / 100, date: isoAddMonths(entry.date, i), installment: { group, n: i + 1, of: n } };
      if (i === 0 && existing) Object.assign(existing, part);
      else {
        const tx = { id: uid(), method: null, ...part };
        state.transactions.push(tx);
        if (i === 0) added = tx;
      }
    });
    msg = tr('toast_inst_added', { n });
  } else if (entry.id) {
    const tx = state.transactions.find(t => t.id === entry.id);
    if (!tx) return;
    Object.assign(tx, data);
    if (!inv) { delete tx.invId; delete tx.invAt; }
    else if (inv !== tx.invId) Object.assign(tx, { invId: inv, invAt: Date.now() });
    msg = tr('toast_tx_updated');
  } else {
    added = { id: uid(), method: null, ...data, ...(inv ? { invId: inv, invAt: Date.now() } : {}) };
    state.transactions.push(added);
    msg = tr('toast_tx_added');
  }
  save();
  closeEntry();
  renderPage(currentPage);
  if (added) sproutySaved(added, msg); else showToast(msg);
}
