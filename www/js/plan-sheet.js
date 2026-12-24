// plan-sheet.js — Plan's add/edit sheet for budgets, goals and bills.
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// Same anatomy as the transaction sheet (entry.js), and built from the same CSS: big
// amount typed on the keypad (banking-style cents), a list card of detail rows that
// each open a small picker panel, and a save button that repeats the amount. One sheet
// (#plan-sheet) serves four kinds:
//   budget  — category (fixed when editing) · monthly limit
//   goal    — icon + name · target
//   bill    — icon + name · category · repeats · charge day · paid with; a Bill /
//             Income switch makes it recurring income instead (the paycheck)
//   opening — the profile's starting balance · as-of date (state.meta)

const ps = {
  kind: null, id: null, cents: 0, picker: null,
  cat: null, icon: '', name: '',
  freq: 'monthly', day: 1, weekday: 1, month: 1, method: null, date: '', type: 'expense',
};

function initPlanSheet() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'];
  document.getElementById('ps-keypad').innerHTML = keys.map(k => k === 'back'
    ? `<button type="button" class="key" onclick="psKey('back')" data-i18n-aria="del_digit" aria-label="Delete digit">${iconSvg('backspace', 24)}</button>`
    : `<button type="button" class="key" onclick="psKey('${k}')">${k}</button>`).join('');
}

// ── Open / close ─────────────────────────────────────────
// Public entry points keep their old names so every caller still works.
// openBudgetSheet() adds, openBudgetSheet(cat) edits; preset { cat, cents } starts an
// add pre-filled (Insights' suggested budgets).
function openBudgetSheet(cat, preset) {
  const free = budgetFreeCats();
  if (!cat && !free.length) { showToast(tr('all_budgeted'), null, 'happy'); return; }
  psReset('budget', cat || null);
  const pick = preset && free.some(c => c.id === preset.cat) ? preset.cat : null;
  ps.cat = cat || pick || free[0].id;
  ps.cents = cat ? Math.round((state.budgets[cat] || 0) * 100) : pick ? preset.cents : 0;
  openPlanSheet();
}

function openGoalSheet() {
  psReset('goal', null);
  ps.icon = GOAL_ICON_SET[0];
  openPlanSheet();
}

function openEditGoal(id) {
  const g = state.goals.find(x => x.id === id);
  if (!g) return;
  psReset('goal', id);
  ps.name = g.name;
  ps.icon = safeIcon(g.icon, ICON_DEFAULT.goal);
  ps.cents = Math.round((g.target || 0) * 100);
  openPlanSheet();
}

// preset (optional): { type, name, icon, cat, day } — onboarding's quick bills and paycheck.
function openRecSheet(preset = {}) {
  psReset('bill', null);
  const now = new Date();
  ps.type = preset.type === 'income' ? 'income' : 'expense';
  ps.icon = preset.icon || (ps.type === 'income' ? 'briefcase' : ICON_DEFAULT.recurring);
  ps.name = preset.name || '';
  ps.cat = preset.cat || psDefaultCat(ps.type);
  ps.day = preset.day || now.getDate();
  ps.weekday = now.getDay();
  ps.month = now.getMonth() + 1;
  openPlanSheet();
}

function openEditRecurring(id) {
  const r = state.recurring.find(x => x.id === id);
  if (!r) return;
  const now = new Date();
  psReset('bill', id);
  ps.type = recType(r);
  ps.cents = Math.round(r.amount * 100);
  ps.name = r.name;
  ps.icon = safeIcon(r.icon, ICON_DEFAULT.recurring);
  ps.cat = r.category;
  ps.freq = recFreq(r);
  ps.day = r.dayOfMonth || now.getDate();
  ps.weekday = r.dayOfWeek == null ? 1 : r.dayOfWeek;
  ps.month = r.billMonth || 1;
  ps.method = r.method || null;
  openPlanSheet();
}

// Starting balance: what the user had on a date, before logging anything.
function openOpeningSheet() {
  psReset('opening', null);
  ps.cents = Math.round(openingBalance() * 100);
  ps.date = (state.meta && state.meta.startDate) || todayIso();
  openPlanSheet();
}

function psReset(kind, id) {
  Object.assign(ps, { kind, id, cents: 0, picker: null, cat: null, icon: '', name: '',
    freq: 'monthly', day: 1, weekday: 1, month: 1, method: null, date: '', type: 'expense' });
}

// Bills default to Utilities, recurring income to Salary (else the first category).
function psDefaultCat(type) {
  const cats = allCats(type);
  return (cats.find(c => c.id === (type === 'income' ? 'salary' : 'utilities')) || cats[0]).id;
}

// Bill / Income switch (bill kind only), styled like the add sheet's type tabs.
function renderPsTypes() {
  const el = document.getElementById('ps-types');
  el.style.display = ps.kind === 'bill' ? '' : 'none';
  if (ps.kind !== 'bill') return;
  el.innerHTML = ['expense', 'income'].map(t =>
    `<button type="button" class="${ps.type === t ? 'active' : ''}" aria-pressed="${ps.type === t}" onclick="setPsType('${t}')">${tr(t === 'income' ? 'ps_type_income' : 'ps_type_bill')}</button>`).join('');
}

function setPsType(type) {
  if (ps.type === type) return;
  ps.type = type;
  ps.cat = psDefaultCat(type);
  if (type === 'income') ps.method = null;
  const defaults = [ICON_DEFAULT.recurring, 'briefcase'];
  if (defaults.includes(ps.icon)) ps.icon = type === 'income' ? 'briefcase' : ICON_DEFAULT.recurring;
  renderPsHead();
  renderPsFields();
  renderPlanSheet();
}

function openPlanSheet() {
  closePsPicker();
  // Opened from onboarding: sit above its overlay.
  const onb = document.getElementById('onboarding-overlay');
  document.getElementById('plan-sheet').classList.toggle('over-onb', !!onb && onb.style.display === 'flex');
  renderPsHead();
  renderPsFields();
  renderPlanSheet();
  const sheet = document.getElementById('plan-sheet');
  sheet.classList.add('open');
  sheet.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', psKeydown);
}

function closePlanSheet() {
  closePsPicker();
  const sheet = document.getElementById('plan-sheet');
  sheet.classList.remove('open');
  sheet.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', psKeydown);
  ps.kind = null;
  ps.id = null;
}

function planSheetOpen() { return document.getElementById('plan-sheet').classList.contains('open'); }

// Expense categories without a budget yet (plus the one being edited).
function budgetFreeCats(keep) {
  return allCats('expense').filter(c => c.id === keep || !state.budgets[c.id]);
}

// ── Header (title + edit actions) ────────────────────────
function renderPsHead() {
  const editing = !!ps.id;
  const titles = {
    budget: editing ? 'edit_budget' : 'add_budget_title',
    goal:   editing ? 'edit_goal' : 'new_goal',
    bill:   ps.type === 'income' ? (editing ? 'ps_edit_income' : 'ps_new_income') : (editing ? 'ps_edit_bill' : 'ps_new_bill'),
    opening: 'ps_opening_title',
  };
  document.getElementById('ps-title').textContent = tr(titles[ps.kind]);
  let actions = '';
  if (editing && ps.kind === 'budget') {
    actions = `<button type="button" class="header-icon-btn entry-del" onclick="psRemoveBudget()" aria-label="${tr('remove_budget')}">${iconSvg('trash', 20)}</button>`;
  } else if (editing && ps.kind === 'goal') {
    actions = `<button type="button" class="header-icon-btn entry-del" onclick="psDeleteGoal()" aria-label="${tr('remove_goal')}">${iconSvg('trash', 20)}</button>`;
  } else if (editing && ps.kind === 'bill') {
    const r = state.recurring.find(x => x.id === ps.id);
    const paused = r && !r.active;
    actions = `<button type="button" class="header-icon-btn" onclick="psToggleBill()" aria-label="${tr(paused ? 'resume_sub' : 'pause_sub')}">${iconSvg(paused ? 'play' : 'pause', 20)}</button>
      <button type="button" class="header-icon-btn entry-del" onclick="psDeleteBill()" aria-label="${tr('delete')}">${iconSvg('trash', 20)}</button>`;
  }
  document.getElementById('ps-actions').innerHTML = actions;
  renderPsTypes();
}

// ── Detail rows ──────────────────────────────────────────
function psRow(picker, ico, label, value, opts = {}) {
  const fixed = !picker;
  return `<button type="button" class="entry-field${fixed ? ' fixed' : ''}"${fixed ? ' disabled' : ` onclick="openPsPicker('${picker}')"`}>
    <span class="entry-f-ico${opts.tint || ''}">${ico}</span>
    <span class="entry-f-text"><span class="entry-f-label">${label}</span><span class="entry-f-value">${value}</span></span>
    ${fixed ? '' : `<span class="entry-f-chev">${iconSvg('chev', 16)}</span>`}
  </button>`;
}

// Name typed in place; its leading tile is the icon and opens the icon picker.
function psNameRow(placeholderKey) {
  return `<div class="entry-field ps-name-row">
    <button type="button" class="entry-f-ico ps-ico-btn" onclick="openPsPicker('icon')" aria-label="${tr('icon')}">${iconSvg(ps.icon, 18)}</button>
    <span class="sr-only">${tr('name')}</span>
    <input type="text" id="ps-name" maxlength="40" autocomplete="off" placeholder="${escapeHtml(tr(placeholderKey))}"
      value="${escapeHtml(ps.name)}" oninput="ps.name=this.value;renderPlanSheet()" aria-label="${tr('name')}">
  </div>`;
}

function psWhenValue() {
  if (ps.freq === 'weekly') return weekdayName(ps.weekday);
  if (ps.freq === 'yearly') return new Date(2024, ps.month - 1, ps.day).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' });
  return tr('ps_day_each_month', { d: ps.day });
}

function renderPsFields() {
  const rows = [];
  if (ps.kind === 'budget') {
    const c = catInfo(ps.cat);
    rows.push(psRow(ps.id ? null : 'cat', iconSvg(c ? c.icon : ICON_DEFAULT.category, 18), tr('category'), escapeHtml(c ? c.label : ''), { tint: catTint(c) }));
  } else if (ps.kind === 'goal') {
    rows.push(psNameRow('ph_goal'));
  } else if (ps.kind === 'opening') {
    rows.push(psRow('date', iconSvg('calendar', 18), tr('ps_as_of'), escapeHtml(entryFieldDate(ps.date))));
  } else if (ps.kind === 'bill') {
    const c = catInfo(ps.cat);
    rows.push(psNameRow(ps.type === 'income' ? 'ph_income' : 'ph_bill'));
    rows.push(psRow('cat', iconSvg(c ? c.icon : ICON_DEFAULT.category, 18), tr('category'), escapeHtml(c ? c.label : ''), { tint: catTint(c) }));
    rows.push(psRow('freq', iconSvg('repeat', 18), tr('ps_repeats'), tr('freq_' + ps.freq)));
    rows.push(psRow('when', iconSvg('calendar', 18), tr(ps.type === 'income' ? 'ps_paid_on' : 'ps_charged_on'), escapeHtml(psWhenValue())));
    if (ps.type !== 'income' && entryShowsMethod()) {
      const mi = methodInfo(ps.method);
      rows.push(psRow('method', iconSvg('card', 18), tr('method_paid_with'),
        mi ? `<i class="entry-swatch" style="background:${mi.color}"></i>${escapeHtml(mi.name)}` : escapeHtml(tr('method_none'))));
    }
  }
  document.getElementById('ps-fields').innerHTML = rows.join('');
}

// Amount, its caption and the save button — cheap, runs on every key.
function renderPlanSheet() {
  const amt = document.getElementById('ps-amount');
  amt.textContent = fmt(ps.cents / 100);
  amt.className = 'entry-amount' + (ps.cents ? (ps.kind === 'goal' ? ' has-savings' : ps.kind === 'bill' && ps.type === 'income' ? ' has-income' : ' has-expense') : '');
  const cap = ps.kind === 'goal' ? 'ps_cap_goal' : ps.kind === 'opening' ? 'ps_cap_opening'
    : ps.kind === 'bill' ? { weekly: 'ps_cap_week', yearly: 'ps_cap_year' }[ps.freq] || 'ps_cap_month'
    : 'ps_cap_month';
  document.getElementById('ps-amount-cap').textContent = tr(cap);

  const needsName = ps.kind !== 'budget';
  const save = document.getElementById('ps-save');
  const verb = ps.id ? tr('save_changes') : tr({ budget: 'ps_save_budget', goal: 'ps_save_goal', bill: ps.type === 'income' ? 'ps_save_income' : 'ps_save_bill', opening: 'ps_save_opening' }[ps.kind]);
  if (ps.kind === 'opening') { save.textContent = `${verb} · ${fmt(ps.cents / 100)}`; save.disabled = false; return; } // zero is a valid start
  if (!ps.cents) save.textContent = tr('enter_amount');
  else if (needsName && !ps.name.trim()) save.textContent = tr('ps_enter_name');
  else save.textContent = `${verb} · ${fmt(ps.cents / 100)}`;
  save.disabled = !ps.cents || (needsName && !ps.name.trim()) || (ps.kind !== 'goal' && !ps.cat);
}

// ── Pickers ──────────────────────────────────────────────
function openPsPicker(kind) {
  ps.picker = kind;
  renderPsPicker();
  const p = document.getElementById('ps-picker');
  p.classList.add('open');
  p.setAttribute('aria-hidden', 'false');
}

function closePsPicker() {
  ps.picker = null;
  const p = document.getElementById('ps-picker');
  p.classList.remove('open');
  p.setAttribute('aria-hidden', 'true');
}

function renderPsPicker() {
  const title = document.getElementById('ps-picker-title');
  const body = document.getElementById('ps-picker-body');
  const kind = ps.picker;
  if (kind === 'cat') {
    title.textContent = tr('category');
    const cats = ps.kind === 'budget' ? budgetFreeCats(ps.cat) : allCats(ps.kind === 'bill' ? ps.type : 'expense');
    body.innerHTML = `<div class="cat-grid">${cats.map(c => {
      const on = c.id === ps.cat;
      return `<button type="button" class="cat-chip${on ? ' active' : ''}" aria-pressed="${on}" onclick="psPick('cat','${c.id}')">
        <span class="cat-chip-ico${catTint(c)}">${iconSvg(c.icon, 20)}</span><span class="cat-chip-label">${escapeHtml(c.label)}</span></button>`;
    }).join('')}</div>`;
  } else if (kind === 'icon') {
    title.textContent = tr('icon');
    const set = ps.kind === 'goal' ? GOAL_ICON_SET : REC_ICON_SET;
    body.innerHTML = `<div class="icon-picker">${set.map(n => {
      const on = n === ps.icon;
      return `<button type="button" class="icon-btn${on ? ' active' : ''}" aria-pressed="${on}" aria-label="${n}" onclick="psPick('icon','${n}')">${iconSvg(n, 22)}</button>`;
    }).join('')}</div>`;
  } else if (kind === 'freq') {
    title.textContent = tr('ps_repeats');
    body.innerHTML = `<div class="pick-list">${['monthly', 'weekly', 'yearly'].map(f =>
      pickRow(ps.freq === f, `psPick('freq','${f}')`, '', tr('freq_' + f))).join('')}</div>`;
  } else if (kind === 'when') {
    title.textContent = tr(ps.type === 'income' ? 'ps_paid_on' : 'ps_charged_on');
    if (ps.freq === 'weekly') {
      body.innerHTML = `<div class="pick-list">${[1, 2, 3, 4, 5, 6, 0].map(d =>
        pickRow(ps.weekday === d, `psPick('weekday',${d})`, '', weekdayName(d))).join('')}</div>`;
    } else {
      const months = ps.freq === 'yearly'
        ? `<div class="ps-grid-label">${tr('month_label')}</div><div class="cat-grid">${[1,2,3,4,5,6,7,8,9,10,11,12].map(m =>
            `<button type="button" class="day-chip${m === ps.month ? ' active' : ''}" aria-pressed="${m === ps.month}" onclick="psPick('month',${m})">${monthName(m, 'short').replace('.', '')}</button>`).join('')}</div>
           <div class="ps-grid-label">${tr('ps_day')}</div>`
        : '';
      const last = ps.freq === 'yearly' ? new Date(2024, ps.month, 0).getDate() : 31;
      const days = Array.from({ length: last }, (_, i) => i + 1).map(d =>
        `<button type="button" class="day-chip${d === ps.day ? ' active' : ''}" aria-pressed="${d === ps.day}" onclick="psPick('day',${d})">${d}</button>`).join('');
      body.innerHTML = `${months}<div class="day-grid">${days}</div>
        ${ps.freq === 'monthly' ? `<p class="ps-hint">${tr('ps_short_month_hint')}</p>` : ''}`;
    }
  } else if (kind === 'date') {
    title.textContent = tr('ps_as_of');
    const today = todayIso();
    const long = iso => new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
    const other = ps.date !== today;
    body.innerHTML = `<div class="pick-list">
      ${pickRow(!other, "psPick('date','" + today + "')", '', tr('today'), long(today))}
      <label class="pick-row pick-date${other ? ' active' : ''}">
        <span class="pick-text"><span>${tr('other_date')}</span>${other ? `<span class="pick-sub">${long(ps.date)}</span>` : ''}</span>
        ${other ? `<span class="pick-check">${iconSvg('check', 18)}</span>` : iconSvg('calendar', 18)}
        <input type="date" value="${ps.date}" max="${today}" aria-label="${tr('pick_date')}" onchange="if(this.value)psPick('date',this.value)">
      </label></div>
      <p class="ps-hint">${tr('ps_as_of_hint')}</p>`;
  } else if (kind === 'method') {
    title.textContent = tr('method_paid_with');
    const none = pickRow(!ps.method, "psPick('method','')", `<span class="pick-lead">${iconSvg('x', 16)}</span>`, tr('method_none'));
    body.innerHTML = `<div class="pick-list">${(state.paymentMethods || []).map(m => {
      const mi = methodInfo(m.id);
      return pickRow(ps.method === m.id, `psPick('method','${m.id}')`,
        `<span class="pick-lead method-swatch" style="background:${mi.color}">${iconSvg(mi.icon, 16)}</span>`,
        escapeHtml(mi.name), mi.brand ? escapeHtml(mi.brand) : '');
    }).join('')}${none}</div>`;
  }
}

function psPick(what, val) {
  if (what === 'month') {
    // Yearly: choosing the month keeps the panel open for the day (clamped to it).
    ps.month = val;
    ps.day = Math.min(ps.day, new Date(2024, val, 0).getDate());
    renderPsPicker();
    renderPsFields();
    return;
  }
  if (what === 'method') ps.method = val || null;
  else ps[what] = val;
  closePsPicker();
  renderPsFields();
  renderPlanSheet();
}

// ── Keypad / keyboard ────────────────────────────────────
function psKey(k) {
  if (k === 'back') ps.cents = Math.floor(ps.cents / 10);
  else if (k === '00') { if (ps.cents * 100 <= ENTRY_MAX_CENTS) ps.cents *= 100; }
  else if (ps.cents * 10 + Number(k) <= ENTRY_MAX_CENTS) ps.cents = ps.cents * 10 + Number(k);
  renderPlanSheet();
}

function psKeydown(e) {
  if (e.key === 'Escape') { if (ps.picker) closePsPicker(); else closePlanSheet(); e.preventDefault(); return; }
  if (ps.picker) return;
  const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  if (e.key === 'Enter') { if (!document.getElementById('ps-save').disabled) submitPlanSheet(); e.preventDefault(); return; }
  if (typing) return;
  if (/^[0-9]$/.test(e.key)) psKey(e.key);
  else if (e.key === 'Backspace') psKey('back');
  else return;
  e.preventDefault();
}

// ── Save / actions ───────────────────────────────────────
function submitPlanSheet() {
  const name = ps.name.trim();
  if (ps.kind === 'opening') {
    state.meta = { ...(state.meta || {}), openingBalance: ps.cents / 100, startDate: ps.date || todayIso() };
    save();
    closePlanSheet();
    renderPage(currentPage);
    if (typeof renderOnboarding === 'function') renderOnboarding();
    showToast(tr('toast_opening_saved'));
    return;
  }
  if (ps.cents <= 0) { showToast(tr('toast_enter_amount'), null, 'pensive'); return; }
  if (ps.kind !== 'budget' && !name) { showToast(tr('ps_enter_name'), null, 'pensive'); return; }
  const amount = ps.cents / 100;
  let toast = '';

  if (ps.kind === 'budget') {
    if (!ps.cat) return;
    state.budgets[ps.cat] = amount;
    toast = tr(ps.id ? 'toast_budget_saved' : 'toast_budget_set');
  } else if (ps.kind === 'goal' && ps.id) {
    const g = state.goals.find(x => x.id === ps.id);
    if (g) Object.assign(g, { name, icon: safeIcon(ps.icon, ICON_DEFAULT.goal), target: amount });
    toast = tr('toast_goal_saved');
  } else if (ps.kind === 'goal') {
    state.goals.push({
      id: 'goal_' + uid(), name, icon: safeIcon(ps.icon, ICON_DEFAULT.goal), target: amount,
      archived: false, createdAt: new Date().toISOString().slice(0, 10),
    });
    toast = tr('toast_goal_created');
  } else if (ps.kind === 'bill') {
    const def = {
      name,
      icon:       safeIcon(ps.icon, ICON_DEFAULT.recurring),
      amount,
      category:   ps.cat,
      frequency:  ps.freq,
      dayOfMonth: ps.freq === 'weekly' ? null : ps.day,
      dayOfWeek:  ps.freq === 'weekly' ? ps.weekday : null,
      billMonth:  ps.freq === 'yearly' ? ps.month : null,
      method:     ps.type !== 'income' ? ps.method : null,
      type:       ps.type === 'income' ? 'income' : 'expense',
    };
    const r = ps.id && state.recurring.find(x => x.id === ps.id);
    if (r) Object.assign(r, def); // keeps id, active and the billing log
    else {
      const rec = { id: 'rec_' + uid(), ...def, active: true };
      state.recurring.push(rec);
      // Set up during onboarding: the starting balance already reflects anything that fell
      // due earlier this period, so it starts at its next date instead of being backdated.
      if (onboardingOpen()) {
        const { period, reached } = recurringDue(rec, new Date());
        if (reached) state.recurringLog[rec.id] = [period];
      }
    }
    toast = tr(ps.type === 'income' ? (r ? 'toast_income_saved' : 'toast_income_added') : (r ? 'toast_sub_saved' : 'toast_sub_added'));
  }

  save();
  closePlanSheet();
  renderBudgets();
  renderRecurringDashboard();
  renderPage(currentPage);
  if (typeof renderOnboarding === 'function') renderOnboarding();
  showToast(toast);
}

function psRemoveBudget() {
  const cat = ps.id;
  closePlanSheet();
  removeBudget(cat);
}

function psDeleteGoal() {
  if (removeGoal(ps.id)) closePlanSheet();
}

function psToggleBill() {
  const id = ps.id;
  closePlanSheet();
  toggleRecurring(id);
}

function psDeleteBill() {
  if (!confirm(tr(ps.type === 'income' ? 'confirm_del_income' : 'confirm_del_sub'))) return;
  const id = ps.id;
  closePlanSheet();
  deleteRecurring(id);
}
