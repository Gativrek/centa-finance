// plan.js — Plan tab: savings goals, budgets, budget rollover, custom categories
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Savings Goals ─────────────────────────────────────────
let goalRawCents    = 0;

function goalProgress(goalId) {
  return state.transactions.filter(t => t.category === goalId).reduce((s, t) => s + t.amount, 0);
}

// When a goal will be reached at the recent saving pace (average of the last 3 months,
// current one included). { done } when reached; date null when nothing was saved lately.
function goalEta(goal) {
  const remaining = goal.target - goalProgress(goal.id);
  if (remaining <= 0) return { done: true, perMonth: 0, date: null };
  let ym = localYm(new Date()), total = 0;
  for (let i = 0; i < 3; i++) {
    total += state.transactions.filter(t => t.category === goal.id && t.date.startsWith(ym)).reduce((s, t) => s + t.amount, 0);
    ym = prevMonth(ym);
  }
  const perMonth = total / 3;
  if (perMonth <= 0) return { done: false, perMonth: 0, date: null };
  const now = new Date();
  return { done: false, perMonth, date: new Date(now.getFullYear(), now.getMonth() + Math.ceil(remaining / perMonth), 1) };
}

// Plan › Metas: grid of goal cards (ring, amounts, estimated finish) + "New goal".
// Tapping an active goal starts a savings entry toward it.
function renderGoalList() {
  const wrap   = document.getElementById('goal-list-wrap');
  const head   = document.getElementById('goal-head');
  const active = state.goals.filter(g => !g.archived);
  const mask = v => balanceHidden ? '••••••' : v;
  const saved = active.reduce((s, g) => s + goalProgress(g.id), 0);
  const open = active.filter(g => goalProgress(g.id) < g.target).length;
  head.innerHTML = active.length
    ? `<h2>${tr('pt_goals')}</h2><span>${mask(tr(open === 1 ? 'goals_saved_one' : 'goals_saved', { amt: fmtWhole(saved), n: open }))}</span>`
    : '';
  const C = 2 * Math.PI * 26;
  const cards = active.map(g => {
    const prog = goalProgress(g.id);
    const pct  = g.target > 0 ? Math.min(prog / g.target, 1) : 0;
    const eta  = goalEta(g);
    if (eta.done) {
      return `<div class="goal-tile">
        <span class="goal-done-ico">${iconSvg('check', 26)}</span>
        <span class="goal-tile-name">${escapeHtml(g.name)}</span>
        <span class="goal-tile-amt">${mask(tr('goal_reached_amt', { amt: fmtWhole(g.target) }))}</span>
        <button class="chip goal-archive" onclick="archiveGoal('${g.id}')">${tr('archive_short')}</button>
      </div>`;
    }
    const when = eta.date
      ? tr('goal_eta_long', { when: eta.date.toLocaleDateString(dateLocale(), { month: 'short', year: 'numeric' }), amt: fmtWhole(eta.perMonth) })
      : tr('goal_no_eta');
    return `<button class="goal-tile" onclick="openEntry(null, { type: 'savings', cat: '${g.id}' })" aria-label="${escapeHtml(tr('goal_add_money', { name: g.name }))}">
      <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--surface2)" stroke-width="8"/>
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--sav-bar)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>
        <text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text)" font-family="Barlow, sans-serif">${Math.round(pct * 100)}%</text>
      </svg>
      <span class="goal-tile-name">${iconSvg(safeIcon(g.icon, ICON_DEFAULT.goal), 15)}${escapeHtml(g.name)}</span>
      <span class="goal-tile-amt">${mask(tr('of_amt', { a: fmtWhole(prog), b: fmtWhole(g.target) }))}</span>
      <span class="goal-tile-eta">${when}</span>
    </button>`;
  });
  wrap.innerHTML = cards.join('') + `<button class="goal-tile goal-new" onclick="openSheet('sheet-goal')">${iconSvg('plus', 24)}<span>${tr('new_goal')}</span></button>`;
}

function archiveGoal(id) {
  const goal = state.goals.find(g => g.id === id);
  if (!goal || !confirm(tr('confirm_archive', { name: goal.name }))) return;
  goal.archived = true;
  save();
  renderBudgets();
  renderDashboard();
}

function addGoal(e) {
  e.preventDefault();
  if (goalRawCents <= 0) { showToast(tr('toast_enter_target')); return; }
  const name = document.getElementById('goal-name').value.trim();
  if (!name) return;
  state.goals.push({
    id:        'goal_' + uid(),
    name,
    icon:      document.getElementById('goal-icon').value || ICON_DEFAULT.goal,
    target:    goalRawCents / 100,
    archived:  false,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  goalRawCents = 0;
  resetIconPicker('goal-icon-picker', 'goal-icon');
  document.getElementById('goal-name').value   = '';
  document.getElementById('goal-amount').value = '';
  save();
  renderBudgets();
  closeSheet('sheet-goal');
  showToast(tr('toast_goal_created'));
}

function initGoalAmountInput() {
  const input = document.getElementById('goal-amount');
  input.addEventListener('beforeinput', e => {
    e.preventDefault();
    switch (e.inputType) {
      case 'deleteContentBackward':
      case 'deleteContentForward':
        goalRawCents = Math.floor(goalRawCents / 10);
        break;
      case 'insertText':
      case 'insertFromPaste':
        for (const ch of (e.data || '')) {
          if (ch >= '0' && ch <= '9' && goalRawCents < 9999999) goalRawCents = goalRawCents * 10 + parseInt(ch);
        }
        break;
    }
    input.value = goalRawCents > 0 ? fmt(goalRawCents / 100) : '';
  });
}

// ── Plan sub-tabs + add sheets ───────────────────────────
const PLAN_TABS = ['budgets', 'goals', 'subs'];
let planTab = PLAN_TABS.includes(localStorage.getItem(KEYS.planTab)) ? localStorage.getItem(KEYS.planTab) : 'budgets';

// Switch Plan's tab and remember it. Categories / cards live on the Manage page now.
function setPlanTab(tab) {
  if (tab === 'categories' || tab === 'methods') { openManage(tab); return; }
  if (!PLAN_TABS.includes(tab)) tab = 'budgets';
  planTab = tab;
  localStorage.setItem(KEYS.planTab, tab);
  document.querySelectorAll('#plan-tabs [data-plan]').forEach(b => {
    const on = b.dataset.plan === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.plan-panel').forEach(p => p.classList.toggle('active', p.id === 'plan-' + tab));
}

function openSheet(id)  { document.getElementById(id).classList.add('open'); }
function closeSheet(id) { document.getElementById(id).classList.remove('open'); }


// ── Budget rollover (Centa Pro) ──────────────────────────
// Effective budget = base limit + last month's leftover (or minus overspend).
// Computed on the fly — no stored state, so backups stay v3 and toggling is instant.
// Single-month carry only: budgets have no start date, so cumulative rollover is
// undefined without stored history. Carry is skipped if the previous month had no
// activity at all (avoids a phantom double budget for a month you didn't use Centa).
function rolloverOn() { return isPro() && localStorage.getItem(KEYS.rollover) === '1'; }

function monthHasActivity(ym) { return state.transactions.some(t => t.date.startsWith(ym)); }

function categorySpent(ym, cat) {
  return state.transactions
    .filter(t => t.type === 'expense' && t.category === cat && t.date.startsWith(ym))
    .reduce((s, t) => s + t.amount, 0);
}

function budgetCarry(cat) {
  if (!rolloverOn()) return 0;
  const pm = prevMonth(state.currentMonth);
  if (!monthHasActivity(pm)) return 0;
  return (state.budgets[cat] || 0) - categorySpent(pm, cat);
}

// { base, carry, limit } — limit is what spending is measured against this month
function effectiveBudget(cat) {
  const base = state.budgets[cat] || 0;
  const carry = budgetCarry(cat);
  return { base, carry, limit: Math.max(base + carry, 0) };
}

function carryLabel(carry) {
  if (!carry) return '';
  const sign = carry > 0 ? '+' : '−';
  return `<div class="b-carry">${sign} ${fmt(Math.abs(carry))} ${tr('carried')}</div>`;
}

function syncRolloverUI() {
  const sw = document.getElementById('rollover-switch');
  if (!sw) return;
  sw.setAttribute('aria-checked', rolloverOn() ? 'true' : 'false');
  document.getElementById('rollover-pro-tag').classList.toggle('hide', isPro());
}

function toggleRollover() {
  if (!requirePro('rollover')) return;
  const on = localStorage.getItem(KEYS.rollover) !== '1';
  localStorage.setItem(KEYS.rollover, on ? '1' : '0');
  syncRolloverUI();
  renderBudgets();
  renderDashboard();
  showToast(tr(on ? 'toast_rollover_on' : 'toast_rollover_off'));
}

// ── Budgets Page ─────────────────────────────────────────
function renderBudgets() {
  renderCategoryList();
  renderGoalList();
  renderRecurringList();
  renderBudgetPlan();

  // Keep subscription category dropdown in sync
  rebuildRecCategory();
}

// Plan › Orçamentos: month summary + every budget with pace marker and status.
function renderBudgetPlan() {
  const list = document.getElementById('budget-list');
  const sum  = document.getElementById('budget-summary');
  const ym   = state.currentMonth;
  const pos  = monthPosition(ym);
  const spent = {};
  txForMonth(ym).filter(t => t.type === 'expense').forEach(t => { spent[t.category] = (spent[t.category] || 0) + t.amount; });
  const mask = v => balanceHidden ? '••••••' : v;
  const cats = Object.keys(state.budgets);

  const rows = cats.map(cat => {
    const { carry, limit } = effectiveBudget(cat);
    const s = spent[cat] || 0;
    return { cat, carry, limit, s, st: budgetStatus(s, limit, pos) };
  });
  const totalLimit = rows.reduce((a, r) => a + r.limit, 0);
  const totalSpent = rows.reduce((a, r) => a + Math.min(r.s, r.limit) + Math.max(r.s - r.limit, 0), 0);
  const usedPct = totalLimit ? totalSpent / totalLimit : 0;
  const tick = pos.state === 'current' ? `<i class="bud-tick accent" style="left:${(pos.frac * 100).toFixed(1)}%"></i>` : '';

  sum.innerHTML = cats.length ? `
    <div class="plan-sum-top"><span class="kicker">${tr('pt_budgets')}</span>
      <span class="plan-sum-meta">${tr('budgets_used', { pct: Math.round(usedPct * 100), month: Math.round(pos.frac * 100) })}</span></div>
    <div class="plan-sum-main"><span class="plan-sum-amt${totalLimit - totalSpent < 0 ? ' neg' : ''}">${mask(fmt(totalLimit - totalSpent))}</span>
      <span class="plan-sum-sub">${mask(tr('budgets_left', { amt: fmtWhole(totalLimit) }))}</span></div>
    <div class="bud-track big"><div class="bud-fill ink" style="width:${Math.min(usedPct, 1) * 100}%"></div>${tick}</div>`
    : `<div class="plan-empty">${iconSvg('target', 28)}<p>${tr('no_budgets_plan')}</p></div>`;

  const rank = { over: 0, warn: 1, ok: 2 };
  rows.sort((a, b) => rank[a.st.cls] - rank[b.st.cls] || b.st.pct - a.st.pct);
  list.style.display = rows.length ? '' : 'none';
  list.innerHTML = rows.map(({ cat, carry, limit, s, st }) => {
    const c = catInfo(cat);
    const left = limit - s;
    const daysLeft = pos.state === 'current' ? pos.left + 1 : 0;
    const right = st.cls === 'over'
      ? tr('of_amt', { a: fmtWhole(s), b: fmtWhole(limit) })
      : (daysLeft ? tr('per_day_of', { day: fmtWhole(left / daysLeft), limit: fmtWhole(limit) }) : tr('of_amt', { a: fmtWhole(s), b: fmtWhole(limit) }));
    const label = st.cls === 'over' ? tr('over_title') : pos.state === 'past' ? tr('pace_within') : tr(st.cls === 'warn' ? 'pace_ahead' : 'pace_ok');
    return `<button class="bud-row bud-row-btn" onclick="openBudgetSheet('${cat}')">
      <span class="tx-tile">${iconSvg(c.icon, 20)}</span>
      <span class="bud-body">
        <span class="bud-top"><span class="bud-name">${escapeHtml(c.label)}</span>
          <span class="bud-left${left < 0 ? ' over' : ''}">${mask(left < 0 ? '−' + fmt(-left) : fmt(left))} ${left < 0 ? '' : `<small>${tr('left_suffix')}</small>`}</span></span>
        <span class="bud-track"><span class="bud-fill ${st.cls}" style="width:${Math.min(st.pct, 1) * 100}%"></span>${pos.state === 'current' ? `<i class="bud-tick" style="left:${(pos.frac * 100).toFixed(1)}%"></i>` : ''}</span>
        <span class="bud-foot"><span class="bud-status ${st.cls}">${label}</span><span>${mask(right)}</span></span>
        ${carryLabel(carry)}
      </span>
    </button>`;
  }).join('');
}

// Add (no cat) or edit (cat) a budget in the same sheet.
let editingBudgetCat = null;
function openBudgetSheet(cat) {
  editingBudgetCat = cat || null;
  const sel = document.getElementById('budget-category');
  const available = cat ? [catInfo(cat) && { id: cat, label: catInfo(cat).label }] : allCats('expense').filter(c => !state.budgets[c.id]);
  sel.innerHTML = available.length
    ? available.map(c => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join('')
    : `<option value="">${tr('all_budgeted')}</option>`;
  sel.disabled = !!cat;
  document.getElementById('budget-amount').value = cat ? state.budgets[cat] : '';
  document.getElementById('budget-submit').disabled = available.length === 0;
  document.getElementById('budget-sheet-title').textContent = tr(cat ? 'edit_budget' : 'add_budget_title');
  document.getElementById('budget-remove').style.display = cat ? '' : 'none';
  openSheet('sheet-budget');
}

function removeBudgetFromSheet() {
  if (!editingBudgetCat) return;
  closeSheet('sheet-budget');
  removeBudget(editingBudgetCat);
  editingBudgetCat = null;
}

function addBudget(e) {
  e.preventDefault();
  const cat    = document.getElementById('budget-category').value;
  const amount = parseFloat(document.getElementById('budget-amount').value);
  if (!cat || !amount || amount <= 0) return;
  state.budgets[cat] = amount;
  save();
  document.getElementById('budget-amount').value = '';
  renderBudgets();
  renderPage('dashboard');
  closeSheet('sheet-budget');
}

function removeBudget(cat) {
  delete state.budgets[cat];
  save();
  renderBudgets();
  renderPage('dashboard');
}

// ── Custom Categories ─────────────────────────────────────
let catTab = 'expense';

function setCatTab(type) {
  catTab = type;
  document.getElementById('cat-tab-expense').classList.toggle('active', type === 'expense');
  document.getElementById('cat-tab-income').classList.toggle('active', type === 'income');
  renderCategoryList();
}

function renderCategoryList() {
  const wrap = document.getElementById('cat-list-wrap');
  if (!wrap) return;
  const customs = state.customCategories[catTab] || [];
  if (!customs.length) {
    wrap.innerHTML = `<div class="card card-sm" style="color:var(--muted);font-size:13px;text-align:center;padding:14px">${catTab === 'income' ? tr('no_custom_inc') : tr('no_custom_exp')}</div>`;
    return;
  }
  wrap.innerHTML = `<div class="card card-sm">${customs.map(c => `
    <div class="cat-item">
      <span class="cat-item-label">${iconSvg(safeIcon(c.icon, ICON_DEFAULT.category), 18)}${c.label}</span>
      <button class="cat-item-del" onclick="deleteCategory('${c.id}','${catTab}')">×</button>
    </div>`).join('')}</div>`;
}

function addCategory(e) {
  e.preventDefault();
  const name = document.getElementById('cat-name').value.trim();
  if (!name) return;
  const icon = document.getElementById('cat-icon').value || ICON_DEFAULT.category;
  const id = 'cat_' + uid();
  state.customCategories[catTab].push({ id, label: name, icon });
  save();
  document.getElementById('cat-name').value = '';
  resetIconPicker('cat-icon-picker', 'cat-icon');
  renderCategoryList();
  rebuildRecCategory();
  renderBudgets();
  closeSheet('sheet-cat');
  showToast(tr('toast_cat_added'));
}

function deleteCategory(id, type) {
  const cat = (state.customCategories[type] || []).find(c => c.id === id);
  if (!cat || !confirm(tr('confirm_del_cat', { name: cat.label }))) return;
  const fallback = type === 'expense' ? 'other' : 'other_inc';
  state.transactions.forEach(t => { if (t.category === id) t.category = fallback; });
  delete state.budgets[id];
  state.customCategories[type] = state.customCategories[type].filter(c => c.id !== id);
  save();
  renderCategoryList();
  rebuildRecCategory();
  renderPage(currentPage);
  showToast(`"${cat.label}" deleted`);
}

function rebuildRecCategory() {
  const sel = document.getElementById('rec-category');
  if (!sel) return;
  sel.innerHTML = allCats('expense').map(c => `<option value="${c.id}">${c.label}</option>`).join('');
}

