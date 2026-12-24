// dashboard.js — Dashboard page: balance, sparkline, budget summary, spending & goal donuts
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Free to spend ────────────────────────────────────────
// What's left of month ym's money after spending, saving and the bills still due, plus a
// per-day allowance across the days that remain (today included). Money = income
// received + recurring income still expected + (in the month the profile starts) the
// starting balance, which already holds any pay that came before the user started.
function safeToSpend(ym) {
  const txs = txForMonth(ym);
  const sum = type => txs.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  const income = sum('income'), spent = sum('expense'), saved = sum('savings');
  const bills = billsDue(ym).reduce((s, b) => s + b.amount, 0);
  const incomeDue = billsDue(ym, 'income').reduce((s, b) => s + b.amount, 0);
  const opening = startIso().startsWith(ym) ? openingBalance() : 0;
  const free = opening + income + incomeDue - spent - saved - bills;
  const pos = monthPosition(ym);
  const days = pos.state === 'current' ? pos.left + 1 : pos.days;
  return { opening, income, incomeDue, spent, saved, bills, free, perDay: free > 0 ? free / days : 0, pos };
}

// "19 dias restantes" / month closed / not started. Counts today, like the daily
// allowance and budget pace do, so the numbers on Home agree.
function monthSubLabel(pos) {
  if (pos.state === 'past')   return tr('month_closed');
  if (pos.state === 'future') return tr('month_future');
  if (!pos.left) return tr('day_last');
  return tr('days_left_n', { left: pos.left + 1 });
}

// "Livre para gastar" card: free amount, per-day allowance and where income went.
// A past month shows what was left over instead; a future month hides the card.
function renderFreeCard(s) {
  const el = document.getElementById('dash-free');
  if (!el) return;
  const past = s.pos.state === 'past';
  const hasData = s.opening || s.income || s.incomeDue || s.spent || s.saved || (!past && s.bills);
  const hide = s.pos.state === 'future' || !hasData;
  document.getElementById('home-band').classList.toggle('band-tight', hide); // nothing overlaps its edge
  if (hide) { el.style.display = 'none'; return; }
  el.style.display = '';
  const amount = past ? s.opening + s.income - s.spent - s.saved : s.free;
  // Nothing to spend from yet (no income, none expected, no starting balance): ask for
  // the income instead of showing a red number.
  const noMoney = !past && !(s.opening || s.income || s.incomeDue);
  const mask = v => balanceHidden ? '••••••' : v;
  const [y, m] = state.currentMonth.split('-').map(Number);
  const end = new Date(y, m - 1, s.pos.days).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
  let line = '';
  if (noMoney) line = tr('safe_need_income');
  else if (!past) {
    line = s.free > 0
      ? tr('safe_per_day', { amt: `<strong>${mask(fmtWhole(s.perDay))}</strong>`, date: end })
      : tr('safe_over');
  }

  // Bar: shares of income (or of everything committed, when income is smaller).
  const free = Math.max(past ? amount : s.free, 0);
  const parts = [
    { key: 'leg_spent', v: s.spent, color: 'var(--ink)' },
    { key: 'leg_saved', v: s.saved, color: 'var(--sav-bar)' },
    { key: 'leg_bills', v: past ? 0 : s.bills, color: 'var(--grey)' },
    { key: 'leg_free',  v: free, color: 'var(--free-bar)' },
  ].filter(p => p.v > 0);
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;

  el.innerHTML = `
    <div class="free-head">
      <span class="kicker">${tr(!past ? 'safe_title' : amount < 0 ? 'short_title' : 'left_over_title')}</span>
      ${past ? '' : `<button class="info-btn" onclick="toggleFreeInfo(event)" aria-expanded="false" aria-controls="free-info-pop" aria-label="${tr('safe_info_label')}">${iconSvg('info', 18)}</button>`}
    </div>
    <div class="free-main">
      ${noMoney ? '' : `<span class="free-amount${amount < 0 ? ' neg' : ''}">${mask(fmt(past ? Math.abs(amount) : amount))}</span>`}
      ${line ? `<span class="free-line">${line}</span>` : ''}
    </div>
    ${noMoney ? `<button class="free-cta" onclick="openEntry(null, { type: 'income' })">${iconSvg('plus', 16)}${tr('add_income_cta')}</button>` : ''}
    <div class="free-bar">${parts.map(p => `<div style="flex:${p.v / total};background:${p.color}"></div>`).join('')}</div>
    <div class="free-legend">${parts.map(p => `<span><i style="background:${p.color}"></i>${tr(p.key)}</span>`).join('')}</div>`;
}

// The (i) on the card opens a speech bubble under it; any tap elsewhere (or Back) closes it.
function toggleFreeInfo(e) {
  e.stopPropagation();
  if (closeInfoPop()) return;
  const btn = e.currentTarget;
  const pop = document.createElement('div');
  pop.className = 'info-pop';
  pop.id = 'free-info-pop';
  pop.setAttribute('role', 'tooltip');
  pop.textContent = tr('safe_info');
  btn.parentElement.appendChild(pop);
  btn.setAttribute('aria-expanded', 'true');
  setTimeout(() => document.addEventListener('click', closeInfoPop, { once: true }));
}

// Closes an open info bubble; returns whether one was open.
function closeInfoPop() {
  const pop = document.querySelector('.info-pop');
  if (!pop) return false;
  const btn = pop.parentElement.querySelector('.info-btn');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  pop.remove();
  document.removeEventListener('click', closeInfoPop);
  return true;
}

// ── Dashboard ────────────────────────────────────────────
function renderDashboard() {
  const ym  = state.currentMonth;
  const txs = txForMonth(ym);
  const s   = safeToSpend(ym);
  const income = s.income, expense = s.spent, savings = s.saved;
  const balance = cumulativeBalance(ym); // running total up to end of this month

  const mask = v => balanceHidden ? '••••••' : v;
  const balEl = document.getElementById('dash-balance');
  if (balanceHidden) { balEl.textContent = '••••••'; balEl._val = balance; }
  else animateValue(balEl, balance, v => fmt(v));
  document.getElementById('dash-income').textContent   = mask('+' + fmt(income));
  document.getElementById('dash-expense').textContent  = mask('−' + fmt(expense));
  document.getElementById('dash-savings').textContent  = mask(fmt(savings));
  const net = income - expense - savings;
  const delta = document.getElementById('dash-delta');
  delta.textContent = balanceHidden || !txs.length ? '' : tr('net_this_month', { amt: fmtSigned(net) });
  delta.classList.toggle('neg', net < 0);
  document.getElementById('dash-month-label').textContent = capFirst(monthLabel(ym));
  document.getElementById('dash-month-sub').textContent = monthSubLabel(s.pos);
  const secEl = document.getElementById('dash-balance-secondary');
  if (secEl) secEl.textContent = balanceHidden ? '' : fmtSecondary(balance);
  renderBalanceSparkline();
  renderFreeCard(s);
  renderSproutyCard();
  renderReviewBanner();

  renderRecurringDashboard(); // upcoming bills strip
  renderBudgetSummary(txs);
  renderDashGoal();
  renderRecentList(txs);
  applyHomeFolds();
}

// ── Foldable sections ────────────────────────────────────
// Budgets and Upcoming bills can be folded down to their heading (to reach Recent
// faster); the choice is remembered across sessions.
const HOME_FOLDS = { budgets: 'sec-budgets', bills: 'dash-bills' };
let homeFolded = (() => { try { return JSON.parse(localStorage.getItem(KEYS.homeFolded)) || []; } catch (e) { return []; } })();

function applyHomeFolds() {
  Object.entries(HOME_FOLDS).forEach(([key, id]) => {
    const on = homeFolded.includes(key);
    const sec = document.getElementById(id);
    if (sec) sec.classList.toggle('folded', on);
    document.querySelectorAll(`[data-fold="${key}"]`).forEach(b => b.setAttribute('aria-expanded', on ? 'false' : 'true'));
  });
}

function toggleHomeFold(key) {
  homeFolded = homeFolded.includes(key) ? homeFolded.filter(k => k !== key) : [...homeFolded, key];
  localStorage.setItem(KEYS.homeFolded, JSON.stringify(homeFolded));
  applyHomeFolds();
}

// ── Recent transactions, grouped by day ──────────────────
// "Hoje" / "Ontem" / "dom, 11 out" for an ISO date.
function dayLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff === 0) return tr('today');
  if (diff === 1) return tr('yesterday');
  return capFirst(d.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' }));
}

// Signed effect of a transaction on the balance (savings leave the spendable balance).
function txSigned(t) { return t.type === 'income' ? t.amount : -t.amount; }

// One transaction row (tap → edit). Notes are the title when present.
// opts.swipe wraps it with Duplicate / Edit / Delete revealed by swiping left.
function txRowHtml(t, opts = {}) {
  const c = catInfo(t.category);
  const mi = methodInfo(t.method);
  const note = (t.notes || '').replace(/^🔄\s*/, '');
  const title = note || c.label;
  const inst = t.installment ? `${t.installment.n}/${t.installment.of}` : null;
  const sub = [note ? c.label : null, mi ? mi.name : null, inst].filter(Boolean).join(' · ');
  const amt = t.type === 'income' ? '+' + fmt(t.amount) : t.type === 'savings' ? '→ ' + fmt(t.amount) : '−' + fmt(t.amount);
  const row = `<button class="tx-row${opts.swipe ? ' swipe-front' : ''}" onclick="openEditModal('${t.id}')">
    <span class="tx-tile ${t.type}${catTint(c)}">${iconSvg(c.icon, 20)}</span>
    <span class="tx-main"><span class="tx-title">${escapeHtml(title)}</span>${sub ? `<span class="tx-sub">${escapeHtml(sub)}</span>` : ''}</span>
    <span class="tx-amt ${t.type}">${balanceHidden ? '••••••' : amt}</span>
  </button>`;
  if (!opts.swipe) return row;
  // The actions are a touch shortcut; the edit sheet offers the same ones accessibly.
  return `<div class="swipe">
    <div class="swipe-actions" aria-hidden="true">
      <button type="button" tabindex="-1" class="sw-dup" onclick="swipeAction('dup','${t.id}')">${iconSvg('copy', 18)}${tr('duplicate_short')}</button>
      <button type="button" tabindex="-1" class="sw-edit" onclick="swipeAction('edit','${t.id}')">${iconSvg('pencil', 18)}${tr('edit')}</button>
      <button type="button" tabindex="-1" class="sw-del" onclick="swipeAction('del','${t.id}')">${iconSvg('trash', 18)}${tr('delete')}</button>
    </div>${row}</div>`;
}

// Day header + rows for a list of transactions (already sorted newest first).
function groupedTxHtml(list, opts = {}) {
  const days = [];
  list.forEach(t => {
    const last = days[days.length - 1];
    if (last && last.date === t.date) last.items.push(t); else days.push({ date: t.date, items: [t] });
  });
  return days.map(d => {
    // A day total only adds something when the day has more than one row.
    const net = d.items.reduce((s, t) => s + txSigned(t), 0);
    const total = d.items.length > 1 && !balanceHidden ? fmtSigned(net) : '';
    return `<div class="day-head"><span>${dayLabel(d.date)}</span><span>${total}</span></div>${d.items.map(t => txRowHtml(t, opts)).join('')}`;
  }).join('');
}

function renderRecentList(txs) {
  const list = document.getElementById('dash-recent');
  const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  list.innerHTML = recent.length
    ? groupedTxHtml(recent)
    : `<div class="list-empty">${tr('no_tx_month')}</div>`;
}

// ── Goal card ────────────────────────────────────────────
function renderDashGoal() {
  const wrap = document.getElementById('dash-goal');
  const active = state.goals.filter(g => !g.archived);
  if (!active.length) { wrap.innerHTML = ''; return; }
  const goal = active.find(g => g.id === dashGoalId) || active[0];
  const prog = goalProgress(goal.id);
  const pct = goal.target > 0 ? Math.min(prog / goal.target, 1) : 0;
  const eta = goalEta(goal);
  const C = 2 * Math.PI * 26;
  const when = eta.done ? tr('goal_reached')
    : eta.date ? tr('goal_eta', { when: eta.date.toLocaleDateString(dateLocale(), { month: 'short', year: 'numeric' }) })
    : tr('goal_no_eta');
  const mask = v => balanceHidden ? '••••••' : v;
  wrap.innerHTML = `<button class="card goal-card" onclick="openPlanTab('goals')">
    <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="${Math.round(pct * 100)}%">
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--surface2)" stroke-width="8"/>
      <circle cx="32" cy="32" r="26" fill="none" stroke="${eta.done ? 'var(--green)' : 'var(--sav-bar)'}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>
      <text x="32" y="36.5" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text)" font-family="Barlow, sans-serif">${Math.round(pct * 100)}%</text>
    </svg>
    <span class="goal-card-main">
      <span class="goal-card-name">${escapeHtml(goal.name)}</span>
      <span class="goal-card-sub">${mask(tr('of_amt', { a: fmtWhole(prog), b: fmtWhole(goal.target) }))} · ${when}</span>
    </span>
    <span class="goal-card-chev">${iconSvg('chev', 18)}</span>
  </button>`;
}

function openPlanTab(tab) {
  showPage('budgets');
  setPlanTab(tab);
}

// Top budgets (most at risk first) with a "today" pace marker on each bar.
function budgetStatus(spent, limit, pos) {
  const pct = limit > 0 ? spent / limit : 1;
  const daysLeft = pos.state === 'current' ? pos.left + 1 : 0;
  if (pct >= 1 && spent > limit) return { pct, cls: 'over', text: tr('over_by', { amt: fmt(spent - limit) }) };
  if (pos.state === 'past') return { pct, cls: 'ok', text: tr('pace_within') };
  const perDay = daysLeft ? (limit - spent) / daysLeft : 0;
  const ahead = pos.state === 'current' && pct > pos.frac + 0.1;
  return { pct, cls: ahead ? 'warn' : 'ok', text: `${tr(ahead ? 'pace_ahead' : 'pace_ok')} · ${tr('per_day_left', { amt: fmtWhole(perDay) })}` };
}

// Home shows the three most at-risk budgets as tiles: percent used, name, and how much
// is left (or over). Tile colour carries the status: red over, amber ahead of pace.
function renderBudgetSummary(txs) {
  const wrap = document.getElementById('dash-budgets');
  const pos = monthPosition(state.currentMonth);
  const cats = Object.keys(state.budgets);
  if (!cats.length) { wrap.innerHTML = `<div class="card list-card"><div class="list-empty">${tr('no_budgets_home')}</div></div>`; return; }
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => { spent[t.category] = (spent[t.category] || 0) + t.amount; });
  const mask = v => balanceHidden ? '••••••' : v;
  const rank = { over: 0, warn: 1, ok: 2 };
  const rows = cats.map(cat => {
    const { limit } = effectiveBudget(cat);
    const s = spent[cat] || 0;
    return { cat, limit, s, st: budgetStatus(s, limit, pos) };
  }).sort((a, b) => rank[a.st.cls] - rank[b.st.cls] || b.st.pct - a.st.pct).slice(0, 3);
  wrap.innerHTML = rows.map(({ cat, limit, s, st }) => {
    const c = catInfo(cat);
    const sub = s > limit ? tr('bud_over_amt', { amt: fmtWhole(s - limit) }) : tr('bud_left_amt', { amt: fmtWhole(limit - s) });
    return `<button class="bud-tile ${st.cls}" onclick="openPlanTab('budgets')" title="${balanceHidden ? '' : escapeHtml(st.text)}">
      <span class="bud-tile-ico${catTint(c)}">${iconSvg(c.icon, 18)}</span>
      <span class="bud-tile-pct">${Math.round(st.pct * 100)}%</span>
      <span class="bud-tile-name">${escapeHtml(c.label)}</span>
      <span class="bud-tile-sub">${mask(sub)}</span>
    </button>`;
  }).join('');
}

// ── Shared ───────────────────────────────────────────────
// Category palette — used by the PDF report's category chart.
const DONUT_COLORS = ['#6366f1','#ef4444','#f59e0b','#06b6d4','#22c55e','#a855f7','#f97316','#ec4899','#14b8a6','#94a3b8'];
let dashGoalId = localStorage.getItem(KEYS.dashGoalId) || null; // goal shown on Home


