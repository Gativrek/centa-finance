// methods-recurring.js — Payment-method management (Pro) + recurring subscriptions
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Payment methods: management + selectors (Centa Pro) ──
let editingMethodId = null;
let methodColor = METHOD_COLORS[0];

function proCardsTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  openManage('methods');
}

function proRolloverTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  showPage('budgets');
  setPlanTab('budgets');
}

function renderPaymentMethods() {
  const wrap = document.getElementById('method-list');
  const addBtn = document.getElementById('method-add-btn');
  if (!wrap) return;
  if (!isPro()) {
    if (addBtn) addBtn.style.display = 'none';
    wrap.innerHTML = `<div class="card card-sm" style="text-align:center;padding:20px">
      <div style="font-size:34px;margin-bottom:8px">💳</div>
      <div style="font-weight:700;margin-bottom:4px">${tr('pro_f_cards_t')}</div>
      <div style="font-size:13px;color:var(--muted);margin:0 auto 14px;line-height:1.5;max-width:260px">${tr('methods_pro_blurb')}</div>
      <button class="btn" onclick="openProPanel('cards')">${tr('pro_get')}</button>
    </div>`;
    return;
  }
  if (addBtn) addBtn.style.display = '';
  const list = state.paymentMethods || [];
  if (!list.length) {
    wrap.innerHTML = `<div class="card card-sm" style="color:var(--muted);font-size:13px;text-align:center;padding:16px">${tr('no_methods')}</div>`;
    return;
  }
  wrap.innerHTML = list.map(m => {
    const sub = [methodKindLabel(m.kind), m.brand].filter(Boolean).join(' · ');
    return `<div class="method-item">
      <div class="method-swatch" style="background:${m.color || '#64748b'}">${iconSvg(methodKindMeta(m.kind).icon, 18)}</div>
      <div class="method-main"><div class="method-name">${escapeHtml(methodDisplayName(m))}</div><div class="method-sub">${escapeHtml(sub)}</div></div>
      <button class="tx-edit" onclick="openMethodSheet('${m.id}')" aria-label="Edit">✏</button>
      <button class="cat-item-del" onclick="deleteMethod('${m.id}')" aria-label="Delete">×</button>
    </div>`;
  }).join('');
}

function openMethodSheet(id) {
  if (!requirePro('cards')) return;
  editingMethodId = id || null;
  document.getElementById('method-kind').innerHTML =
    METHOD_KINDS.map(k => `<option value="${k.id}">${appLang === 'pt' ? k.pt : k.en}</option>`).join('');
  document.getElementById('method-color-row').innerHTML =
    METHOD_COLORS.map(c => `<button type="button" class="accent-dot method-color-dot" data-c="${c}" style="background:${c};color:${c}" onclick="pickMethodColor('${c}')"></button>`).join('');
  const m = id ? (state.paymentMethods || []).find(x => x.id === id) : null;
  document.getElementById('method-name').value  = m ? (m.name || '') : '';
  document.getElementById('method-brand').value = m ? (m.brand || '') : '';
  const kindSel = document.getElementById('method-kind');
  kindSel.value  = m ? m.kind : 'card';
  kindSel.onchange = onMethodKindChange;
  onMethodKindChange();
  methodColor = m ? (m.color || METHOD_COLORS[0]) : METHOD_COLORS[0];
  syncMethodColorDots();
  document.getElementById('method-sheet-title').textContent = tr(id ? 'edit_method' : 'new_method');
  openSheet('sheet-method');
}

// PIX/Cash don't need a name; make it optional (and hint the fallback).
function onMethodKindChange() {
  const kind = document.getElementById('method-kind').value;
  const nameInput = document.getElementById('method-name');
  nameInput.required = methodNeedsName(kind);
  nameInput.placeholder = methodNeedsName(kind) ? tr('ph_method') : methodKindLabel(kind);
}
function pickMethodColor(c) { methodColor = c; syncMethodColorDots(); }
function syncMethodColorDots() {
  document.querySelectorAll('#method-color-row .method-color-dot').forEach(d => d.classList.toggle('active', d.dataset.c === methodColor));
}

function submitMethod(e) {
  e.preventDefault();
  const name = document.getElementById('method-name').value.trim();
  const kind  = document.getElementById('method-kind').value;
  if (methodNeedsName(kind) && !name) { showToast(tr('toast_enter_name')); return false; }
  const brand = document.getElementById('method-brand').value.trim();
  if (editingMethodId) {
    const m = state.paymentMethods.find(x => x.id === editingMethodId);
    if (m) { m.name = name; m.kind = kind; m.brand = brand; m.color = methodColor; }
  } else {
    state.paymentMethods.push({ id: 'pm_' + uid(), name, kind, brand, color: methodColor });
  }
  save();
  closeSheet('sheet-method');
  renderPaymentMethods();
  rebuildMethodSelects();
  showToast(tr(editingMethodId ? 'toast_method_saved' : 'toast_method_added'));
  return false;
}

function deleteMethod(id) {
  if (!confirm(tr('confirm_del_method'))) return;
  state.paymentMethods = (state.paymentMethods || []).filter(m => m.id !== id);
  // Orphaned tx.method references are null-safe (methodInfo returns null → no chip).
  save();
  renderPaymentMethods();
  rebuildMethodSelects();
}

// Add/Edit "paid with" selectors — Pro only, and only when methods exist.
function rebuildMethodSelects() {
  const opts = `<option value="">${tr('method_none')}</option>` +
    (state.paymentMethods || []).map(m => `<option value="${m.id}">${escapeHtml(methodDisplayName(m))}</option>`).join('');
  ['entry-method', 'rec-method'].forEach(id => { const s = document.getElementById(id); if (s) s.innerHTML = opts; });
  const showAdd = isPro() && (state.paymentMethods || []).length > 0;
  ['rec-method-group'].forEach(id => { const g = document.getElementById(id); if (g) g.style.display = showAdd ? '' : 'none'; });
}

// ── Recurring Subscriptions ───────────────────────────────
let recurringRawCents = 0;
let editingRecId      = null; // null = add mode, else editing this recurring id

function recFreq(r) { return r.frequency || 'monthly'; } // back-compat: legacy subs are monthly

// Capitalize a locale name (pt-BR month/weekday names come back lowercase).
function capFirst(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function weekdayName(i, style = 'long') { return capFirst(new Intl.DateTimeFormat(dateLocale(), { weekday: style }).format(new Date(2024, 0, 7 + Number(i)))); } // 2024-01-07 = Sunday
function monthName(m, style = 'long')   { return capFirst(new Intl.DateTimeFormat(dateLocale(), { month: style }).format(new Date(2024, Number(m) - 1, 1))); }

// The current billing period for a recurring def: a period-key (already-billed
// marker stored in recurringLog), the ISO date to stamp the charge with, and
// whether that moment has been reached today. Monthly keeps the legacy 'YYYY-MM'
// key so existing logs stay valid.
function recurringDue(r, today) {
  const f = recFreq(r);
  const y = today.getFullYear();
  if (f === 'yearly') {
    const mo = r.billMonth || 1;
    const lastDay = new Date(y, mo, 0).getDate();
    const day = Math.min(r.dayOfMonth || 1, lastDay);
    const due = new Date(y, mo - 1, day);
    return { period: 'Y' + y, reached: today >= due, date: `${y}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
  }
  if (f === 'weekly') {
    const wd = r.dayOfWeek == null ? 1 : r.dayOfWeek;      // 0=Sun … 6=Sat
    const occ = new Date(today);
    occ.setHours(0, 0, 0, 0);
    occ.setDate(today.getDate() - ((today.getDay() - wd + 7) % 7)); // most recent billing weekday
    return { period: 'W' + occ.toISOString().slice(0, 10), reached: true, date: occ.toISOString().slice(0, 10) };
  }
  const mo = today.getMonth() + 1;
  const lastDay = new Date(y, mo, 0).getDate();
  const day = Math.min(r.dayOfMonth || 1, lastDay);
  const ym = today.toISOString().slice(0, 7);
  return { period: ym, reached: today.getDate() >= day, date: `${ym}-${String(day).padStart(2, '0')}` };
}

// Monthly-equivalent cost so the dashboard total stays comparable across cadences.
function monthlyEquiv(r) {
  const f = recFreq(r);
  return f === 'weekly' ? r.amount * 52 / 12 : f === 'yearly' ? r.amount / 12 : r.amount;
}

// Compact "when" for the dashboard row; full cadence label for the Plan list.
function recurringShortWhen(r) {
  const f = recFreq(r);
  if (f === 'weekly') return weekdayName(r.dayOfWeek || 0, 'short');
  if (f === 'yearly') return monthName(r.billMonth || 1, 'short') + ' ' + (r.dayOfMonth || 1);
  return tr('day') + ' ' + (r.dayOfMonth || 1);
}
function recurringWhenLabel(r) {
  const f = recFreq(r);
  if (f === 'weekly') return tr('freq_weekly') + ' · ' + weekdayName(r.dayOfWeek || 0);
  if (f === 'yearly') return tr('freq_yearly') + ' · ' + monthName(r.billMonth || 1) + ' ' + (r.dayOfMonth || 1);
  return tr('freq_monthly') + ' · ' + tr('day') + ' ' + (r.dayOfMonth || 1);
}

// Called at boot / on profile switch: inserts the current period's charge for any
// active subscription whose billing moment has passed and isn't logged yet.
// Charges still to come in month ym, as [{ r, date, amount }] sorted by date. Current
// month: every active subscription billing after today and not yet logged. A future
// month lists all of its charges; a past month has none.
function billsDue(ym) {
  const pos = monthPosition(ym);
  if (pos.state === 'past') return [];
  const [y, m] = ym.split('-').map(Number);
  const after = pos.state === 'current' ? pos.day : 0; // only days strictly after this one
  const iso = d => `${ym}-${String(d).padStart(2, '0')}`;
  const out = [];
  state.recurring.filter(r => r.active).forEach(r => {
    const f = recFreq(r);
    if (f === 'weekly') {
      const wd = r.dayOfWeek == null ? 1 : r.dayOfWeek;
      for (let d = after + 1; d <= pos.days; d++) {
        if (new Date(y, m - 1, d).getDay() === wd) out.push({ r, date: iso(d), amount: r.amount });
      }
      return;
    }
    if (f === 'yearly' && (r.billMonth || 1) !== m) return;
    const day = Math.min(r.dayOfMonth || 1, pos.days);
    const period = f === 'yearly' ? 'Y' + y : ym;
    if (day > after && !(state.recurringLog[r.id] || []).includes(period)) out.push({ r, date: iso(day), amount: r.amount });
  });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function autoAddRecurring() {
  const today = new Date();
  let changed = false;
  state.recurring.filter(r => r.active).forEach(r => {
    if (!state.recurringLog[r.id]) state.recurringLog[r.id] = [];
    const { period, reached, date } = recurringDue(r, today);
    if (!reached) return;
    if (state.recurringLog[r.id].includes(period)) return; // already billed this period
    state.transactions.push({
      id:          uid(),
      type:        'expense',
      amount:      r.amount,
      category:    r.category,
      date,
      notes:       `🔄 ${r.name}`,
      method:      r.method || null,
      recurringId: r.id,
    });
    state.recurringLog[r.id].push(period);
    changed = true;
  });
  if (changed) save();
}

// Home: "Próximas contas" strip — charges still due this month.
function billWhenLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return tr('bill_today');
  if (diff === 1) return tr('bill_tomorrow');
  if (diff <= 6) return tr('bill_in_days', { n: diff });
  return d.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
}

function renderRecurringDashboard() {
  const wrap = document.getElementById('dash-bills');
  if (!wrap) return;
  const pos = monthPosition(state.currentMonth);
  if (!state.recurring.some(r => r.active) || pos.state === 'past') { wrap.innerHTML = ''; return; }
  const due = billsDue(state.currentMonth);
  const total = due.reduce((s, b) => s + b.amount, 0);
  const mask = v => balanceHidden ? '••••••' : v;
  const head = `<div class="sec-head">
      <h2>${tr('upcoming_bills')}</h2>
      <button class="sec-link" onclick="openPlanTab('subs')">${due.length ? mask(tr(due.length === 1 ? 'bills_count_one' : 'bills_count', { n: due.length, amt: fmt(total) })) : tr('see_all')}</button>
    </div>`;
  if (!due.length) { wrap.innerHTML = head + `<div class="card list-card"><div class="list-empty">${tr('no_bills_left')}</div></div>`; return; }
  wrap.innerHTML = head + `<div class="bill-strip">${due.slice(0, 8).map((b, i) => `
    <div class="bill-card">
      <span class="bill-ico">${iconSvg(safeIcon(b.r.icon, ICON_DEFAULT.recurring), 18)}</span>
      <span class="bill-name">${escapeHtml(b.r.name)}</span>
      <span class="bill-when${i === 0 ? ' soon' : ''}">${billWhenLabel(b.date)}</span>
      <span class="bill-amt">${mask(fmt(b.amount))}</span>
    </div>`).join('')}</div>`;
}

// Next date a subscription will charge (today included if not billed yet).
function nextChargeDate(r) {
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const iso = d => isoDate(d);
  const f = recFreq(r);
  const log = state.recurringLog[r.id] || [];
  if (f === 'weekly') {
    const wd = r.dayOfWeek == null ? 1 : r.dayOfWeek;
    const d = new Date(today);
    const billedToday = log.includes('W' + iso(today));
    d.setDate(d.getDate() + (((wd - d.getDay() + 7) % 7) || (billedToday ? 7 : 0)));
    return iso(d);
  }
  const at = (y, m) => { const last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(r.dayOfMonth || 1, last), 12); };
  if (f === 'yearly') {
    const mo = (r.billMonth || 1) - 1;
    let d = at(today.getFullYear(), mo);
    if (d < today || log.includes('Y' + today.getFullYear())) d = at(today.getFullYear() + 1, mo);
    return iso(d);
  }
  let d = at(today.getFullYear(), today.getMonth());
  if (d < today || log.includes(localYm(today))) d = at(today.getFullYear(), today.getMonth() + 1);
  return iso(d);
}

// Plan › Contas: yearly cost, this month's remaining charges on a timeline, and every
// subscription ordered by its next charge (tap → edit, where pause/delete live).
function renderRecurringList() {
  const wrap = document.getElementById('recurring-list');
  const head = document.getElementById('bills-head');
  const month = document.getElementById('bills-month');
  if (!wrap) return;
  const mask = v => balanceHidden ? '••••••' : v;
  const active = state.recurring.filter(r => r.active);
  const yearly = active.reduce((s, r) => s + monthlyEquiv(r) * 12, 0);

  if (!state.recurring.length) {
    head.innerHTML = '';
    month.style.display = 'none';
    wrap.innerHTML = `<div class="plan-empty">${iconSvg('repeat', 28)}<p>${tr('no_subs_plan')}</p></div>`;
    return;
  }
  head.innerHTML = `<h2>${tr('bills_title')}</h2><span>${mask(tr('per_year', { amt: fmt(yearly) }))}</span>`;

  const ym = localYm(new Date());
  const pos = monthPosition(ym);
  const due = billsDue(ym);
  const dueTotal = due.reduce((s, b) => s + b.amount, 0);
  const x = iso => (pos.days > 1 ? (+iso.slice(8, 10) - 1) / (pos.days - 1) * 100 : 0).toFixed(1);
  const maxAmt = Math.max(...due.map(b => b.amount), 1);
  month.style.display = '';
  month.innerHTML = `
    <div class="plan-sum-top"><span class="bills-still">${tr('still_due', { month: new Date().toLocaleDateString(dateLocale(), { month: 'long' }) })}</span>
      <strong class="bills-total">${mask(fmt(dueTotal))}</strong></div>
    <div class="bill-line" role="img" aria-label="${due.map(b => b.r.name + ' ' + b.date.slice(8, 10)).join(', ') || tr('no_bills_left')}">
      <i class="bl-track"></i><i class="bl-past" style="width:${(pos.frac * 100).toFixed(1)}%"></i>
      <i class="bl-today" style="left:${(pos.frac * 100).toFixed(1)}%"></i>
      ${due.map(b => { const s = 10 + Math.round(6 * b.amount / maxAmt); return `<i class="bl-dot" style="left:${x(b.date)}%;width:${s}px;height:${s}px"></i>`; }).join('')}
      <span class="bl-label" style="left:${(pos.frac * 100).toFixed(1)}%">${tr('today')}</span>
      <span class="bl-edge">1</span><span class="bl-edge end">${pos.days}</span>
    </div>`;

  const rows = state.recurring.map(r => ({ r, next: r.active ? nextChargeDate(r) : '9999' }))
    .sort((a, b) => a.next.localeCompare(b.next));
  const soonest = rows.find(x => x.r.active);
  wrap.innerHTML = rows.map(({ r, next }) => {
    const mi = methodInfo(r.method);
    const sub = [tr('freq_' + recFreq(r)), mi ? mi.name : null].filter(Boolean).join(' · ');
    const when = r.active ? new Date(next + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }) : tr('paused');
    return `<button class="tx-row${r.active ? '' : ' paused'}" onclick="openEditRecurring('${r.id}')">
      <span class="tx-tile">${iconSvg(safeIcon(r.icon, ICON_DEFAULT.recurring), 20)}</span>
      <span class="tx-main"><span class="tx-title">${escapeHtml(r.name)}</span><span class="tx-sub">${escapeHtml(sub)}</span></span>
      <span class="bill-row-right"><span class="tx-amt">${mask(fmt(r.amount))}</span>
        <span class="bill-row-when${soonest && soonest.r === r ? ' soon' : ''}">${when}</span></span>
    </button>`;
  }).join('');
}

function toggleRecurringFromSheet() {
  if (!editingRecId) return;
  toggleRecurring(editingRecId);
  closeSheet('sheet-rec');
}

function deleteRecurringFromSheet() {
  if (!editingRecId) return;
  const id = editingRecId;
  closeSheet('sheet-rec');
  deleteRecurring(id);
}

function toggleRecurring(id) {
  const r = state.recurring.find(r => r.id === id);
  if (!r) return;
  r.active = !r.active;
  save();
  renderRecurringList();
  renderRecurringDashboard();
}

function deleteRecurring(id) {
  if (!confirm(tr('confirm_del_sub'))) return;
  state.recurring = state.recurring.filter(r => r.id !== id);
  save();
  renderRecurringList();
  renderRecurringDashboard();
}

// (Re)build the weekday + month dropdowns in the sub sheet, respecting language.
function populateRecWhenSelects() {
  const wd = document.getElementById('rec-weekday');
  if (wd) wd.innerHTML = [0,1,2,3,4,5,6].map(i => `<option value="${i}">${weekdayName(i)}</option>`).join('');
  const mo = document.getElementById('rec-month');
  if (mo) mo.innerHTML = [1,2,3,4,5,6,7,8,9,10,11,12].map(m => `<option value="${m}">${monthName(m)}</option>`).join('');
}

// Show/hide the day / weekday / month inputs based on the chosen frequency.
function syncRecFrequencyFields() {
  const f = document.getElementById('rec-frequency').value;
  document.getElementById('rec-weekday-group').style.display = f === 'weekly' ? '' : 'none';
  document.getElementById('rec-month-group').style.display   = f === 'yearly' ? '' : 'none';
  document.getElementById('rec-day-group').style.display     = f === 'weekly' ? 'none' : '';
  document.getElementById('rec-day-label').textContent   = tr(f === 'yearly' ? 'day_of_month' : 'billing_day');
  document.getElementById('rec-amount-label').textContent = tr(f === 'weekly' ? 'weekly_amount' : f === 'yearly' ? 'yearly_amount' : 'monthly_amount');
}

// Open the sub sheet in ADD mode (fresh form).
function openRecSheet() {
  editingRecId = null;
  rebuildMethodSelects();
  populateRecWhenSelects();
  document.getElementById('rec-sheet-title').textContent  = tr('add_subscription_title');
  document.getElementById('rec-submit-btn').textContent   = tr('add_subscription');
  document.getElementById('rec-name').value   = '';
  document.getElementById('rec-amount').value = '';
  recurringRawCents = 0;
  resetIconPicker('rec-icon-picker', 'rec-icon');
  document.getElementById('rec-frequency').value = 'monthly';
  document.getElementById('rec-day').value     = '';
  document.getElementById('rec-weekday').value = '1';
  document.getElementById('rec-month').value   = '1';
  document.getElementById('rec-method').value  = '';
  document.getElementById('rec-edit-actions').style.display = 'none';
  syncRecFrequencyFields();
  openSheet('sheet-rec');
}

// Open the sub sheet in EDIT mode, pre-filled from an existing subscription.
function openEditRecurring(id) {
  const r = state.recurring.find(x => x.id === id);
  if (!r) return;
  editingRecId = id;
  rebuildMethodSelects();
  populateRecWhenSelects();
  document.getElementById('rec-sheet-title').textContent = tr('edit_subscription_title');
  document.getElementById('rec-submit-btn').textContent  = tr('save_changes');
  document.getElementById('rec-name').value = r.name;
  setIconPicker('rec-icon-picker', 'rec-icon', safeIcon(r.icon, ICON_DEFAULT.recurring));
  recurringRawCents = Math.round(r.amount * 100);
  document.getElementById('rec-amount').value   = fmt(r.amount);
  document.getElementById('rec-category').value = r.category;
  document.getElementById('rec-frequency').value = recFreq(r);
  document.getElementById('rec-day').value     = r.dayOfMonth || '';
  document.getElementById('rec-weekday').value = r.dayOfWeek == null ? '1' : String(r.dayOfWeek);
  document.getElementById('rec-month').value   = String(r.billMonth || 1);
  syncRecFrequencyFields();
  document.getElementById('rec-method').value  = r.method || '';
  document.getElementById('rec-edit-actions').style.display = '';
  document.getElementById('rec-pause-btn').textContent = tr(r.active ? 'pause_sub' : 'resume_sub');
  openSheet('sheet-rec');
}

function submitRecurring(e) {
  e.preventDefault();
  if (recurringRawCents <= 0) { showToast(tr('toast_enter_amount')); return; }
  const name = document.getElementById('rec-name').value.trim();
  if (!name) return;
  const freq = document.getElementById('rec-frequency').value;
  const day  = parseInt(document.getElementById('rec-day').value, 10);
  if (freq !== 'weekly' && (!day || day < 1 || day > 31)) { showToast(tr('toast_enter_day')); return; }

  const def = {
    name,
    icon:       document.getElementById('rec-icon').value || ICON_DEFAULT.recurring,
    amount:     recurringRawCents / 100,
    category:   document.getElementById('rec-category').value,
    frequency:  freq,
    dayOfMonth: freq === 'weekly' ? null : day,
    dayOfWeek:  freq === 'weekly' ? parseInt(document.getElementById('rec-weekday').value, 10) : null,
    billMonth:  freq === 'yearly' ? parseInt(document.getElementById('rec-month').value, 10) : null,
    method:     isPro() ? (document.getElementById('rec-method').value || null) : null,
  };

  const isEdit = !!editingRecId;
  if (isEdit) {
    const r = state.recurring.find(x => x.id === editingRecId);
    if (r) Object.assign(r, def); // keep id, active, and existing log (past charges unchanged)
  } else {
    state.recurring.push({ id: 'rec_' + uid(), ...def, active: true });
  }
  editingRecId = null;
  recurringRawCents = 0;
  save();
  renderRecurringList();
  renderRecurringDashboard();
  renderPage(currentPage);
  closeSheet('sheet-rec');
  showToast(tr(isEdit ? 'toast_sub_saved' : 'toast_sub_added'));
}

function initRecurringAmountInput() {
  const input = document.getElementById('rec-amount');
  input.addEventListener('beforeinput', e => {
    e.preventDefault();
    switch (e.inputType) {
      case 'deleteContentBackward':
      case 'deleteContentForward':
        recurringRawCents = Math.floor(recurringRawCents / 10);
        break;
      case 'insertText':
      case 'insertFromPaste':
        for (const ch of (e.data || '')) {
          if (ch >= '0' && ch <= '9' && recurringRawCents < 9999999)
            recurringRawCents = recurringRawCents * 10 + parseInt(ch);
        }
    }
    input.value = recurringRawCents > 0 ? fmt(recurringRawCents / 100) : '';
  });
}

