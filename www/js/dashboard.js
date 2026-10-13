// dashboard.js — Dashboard page: balance, sparkline, budget summary, spending & goal donuts
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Free to spend ────────────────────────────────────────
// What's left of month ym's income after spending, saving and the bills still due, plus
// a per-day allowance across the days that remain (today included).
function safeToSpend(ym) {
  const txs = txForMonth(ym);
  const sum = type => txs.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  const income = sum('income'), spent = sum('expense'), saved = sum('savings');
  const bills = billsDue(ym).reduce((s, b) => s + b.amount, 0);
  const free = income - spent - saved - bills;
  const pos = monthPosition(ym);
  const days = pos.state === 'current' ? pos.left + 1 : pos.days;
  return { income, spent, saved, bills, free, perDay: free > 0 ? free / days : 0, pos };
}

// "Dia 13 de 31 · faltam 18 dias" / month closed / not started.
function monthSubLabel(pos) {
  if (pos.state === 'past')   return tr('month_closed');
  if (pos.state === 'future') return tr('month_future');
  if (!pos.left) return tr('day_last');
  return tr('day_of_month', { d: pos.day, n: pos.days, left: pos.left });
}

// "Livre para gastar" card: free amount, per-day allowance and where income went.
// A past month shows what was left over instead; a future month hides the card.
function renderFreeCard(s) {
  const el = document.getElementById('dash-free');
  if (!el) return;
  const hasData = s.income || s.spent || s.saved;
  if (s.pos.state === 'future' || !hasData) { el.style.display = 'none'; return; }
  el.style.display = '';
  const past = s.pos.state === 'past';
  const amount = past ? s.income - s.spent - s.saved : s.free;
  const mask = v => balanceHidden ? '••••••' : v;
  const [y, m] = state.currentMonth.split('-').map(Number);
  const end = new Date(y, m - 1, s.pos.days).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
  let line = '';
  if (!past) {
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
    { key: 'leg_free',  v: free, color: 'var(--accent)' },
  ].filter(p => p.v > 0);
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;

  el.innerHTML = `
    <div class="free-head">
      <span class="kicker">${tr(!past ? 'safe_title' : amount < 0 ? 'short_title' : 'left_over_title')}</span>
      ${past ? '' : `<button class="info-btn" onclick="showToast(tr('safe_info'))" aria-label="${tr('safe_info_label')}">${iconSvg('info', 18)}</button>`}
    </div>
    <div class="free-main">
      <span class="free-amount${amount < 0 ? ' neg' : ''}">${mask(fmt(past ? Math.abs(amount) : amount))}</span>
      ${line ? `<span class="free-line">${line}</span>` : ''}
    </div>
    <div class="free-bar">${parts.map(p => `<div style="flex:${p.v / total};background:${p.color}"></div>`).join('')}</div>
    <div class="free-legend">${parts.map(p => `<span><i style="background:${p.color}"></i>${tr(p.key)}</span>`).join('')}</div>`;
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

  renderRecurringDashboard(); // upcoming bills strip
  renderBudgetSummary(txs);
  renderDashGoal();
  renderRecentList(txs);
}

// ── Recent transactions, grouped by day ──────────────────
// "Hoje" / "Ontem" / "dom, 11 out" for an ISO date.
function dayLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff === 0) return tr('today');
  if (diff === 1) return tr('yesterday');
  return d.toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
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
  const sub = [note ? c.label : null, mi ? mi.name : null].filter(Boolean).join(' · ');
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
    const net = d.items.reduce((s, t) => s + txSigned(t), 0);
    return `<div class="day-head"><span>${dayLabel(d.date)}</span><span>${balanceHidden ? '' : fmtSigned(net)}</span></div>${d.items.map(t => txRowHtml(t, opts)).join('')}`;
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
      <span class="kicker">${tr('goal_label')}</span>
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

function renderBudgetSummary(txs) {
  const wrap = document.getElementById('dash-budgets');
  const legend = document.getElementById('dash-pace-legend');
  const pos = monthPosition(state.currentMonth);
  const cats = Object.keys(state.budgets);
  legend.style.display = cats.length && pos.state === 'current' ? '' : 'none';
  if (!cats.length) { wrap.innerHTML = `<div class="list-empty">${tr('no_budgets_home')}</div>`; return; }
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
    return `<div class="bud-row">
      <div class="bud-top">
        <span class="bud-name">${iconSvg(c.icon, 16)}${escapeHtml(c.label)}</span>
        <span class="bud-amts">${mask(tr('of_amt', { a: `<strong>${fmt(s)}</strong>`, b: fmtWhole(limit) }))}</span>
      </div>
      <div class="bud-track"><div class="bud-fill ${st.cls}" style="width:${Math.min(st.pct, 1) * 100}%"></div>${pos.state === 'current' ? `<i class="bud-tick" style="left:${(pos.frac * 100).toFixed(1)}%"></i>` : ''}</div>
      <div class="bud-status ${st.cls}">${balanceHidden ? '' : st.text}</div>
    </div>`;
  }).join('');
}

// Spending breakdown for the Charts page (moved off the dashboard).
// With income, shows each expense category as a % of income with warn/over flags;
// with no income for the month, falls back to plain amounts.
function renderChartsInsights(txs) {
  const wrap = document.getElementById('charts-insights');
  if (!wrap) return;

  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    spent[t.category] = (spent[t.category] || 0) + t.amount;
  });

  const items = Object.entries(spent)
    .map(([cat, amt]) => ({ cat, amt, pct: income > 0 ? (amt / income) * 100 : 0 }))
    .sort((a, b) => b.amt - a.amt);

  if (!items.length) { wrap.innerHTML = ''; return; }

  const hasIncome = income > 0;
  wrap.innerHTML = `
    <div class="section-title">${hasIncome ? tr('spending_insights_pct') : tr('spending_insights')}</div>
    <div class="card card-sm">
      ${items.map(x => {
        const c = catInfo(x.cat);
        const warn = x.pct >= 50;
        const over = x.pct >= 100;
        const color = over ? 'var(--red)' : warn ? 'var(--yellow)' : 'var(--muted)';
        const flag  = over ? '🔴 ' : warn ? '⚠️ ' : '';
        const right = hasIncome ? `${flag}${Math.round(x.pct)}${tr('pct_of_income')}` : fmt(x.amt);
        return `<div class="insight-row">
          <span class="insight-cat">${iconSvg(c.icon, 16)}${c.label}</span>
          <span class="insight-pct" style="color:${color}">${right}</span>
        </div>`;
      }).join('')}
    </div>`;
}

// ── Dashboard donuts (spending + goal) ───────────────────
const DONUT_COLORS = ['#6366f1','#ef4444','#f59e0b','#06b6d4','#22c55e','#a855f7','#f97316','#ec4899','#14b8a6','#94a3b8'];
let dashGoalId = localStorage.getItem(KEYS.dashGoalId) || null;

// segments: [{ frac, color, emoji? }] — frac is 0..1; arcs drawn clockwise from 12 o'clock.
// opts.labels: place each segment's emoji on the ring band (skips slivers too small to fit).
function donutRing(segments, opts = {}) {
  const r = 42, C = 2 * Math.PI * r;
  const cap = opts.rounded ? ' stroke-linecap="round"' : '';
  let off = 0;
  const arcs = [], labels = [];
  segments.forEach(s => {
    const len = Math.max(s.frac, 0) * C;
    arcs.push(`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 50 50)"${cap}/>`);
    if (opts.labels && s.icon && s.frac >= 0.08) {
      const ang = (off + len / 2) / C * 2 * Math.PI - Math.PI / 2; // mid-angle, 0 = 12 o'clock
      const lx = 50 + r * Math.cos(ang);
      const ly = 50 + r * Math.sin(ang);
      labels.push(`<g transform="translate(${(lx - 5.5).toFixed(1)} ${(ly - 5.5).toFixed(1)}) scale(.458)" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[s.icon] || ICONS.box}</g>`);
    }
    off += len;
  });
  return `<svg viewBox="0 0 100 100" width="96" height="96"><circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(148,163,184,.18)" stroke-width="14"/>${arcs.join('')}${labels.join('')}</svg>`;
}

function renderDashDonuts(txs) {
  const wrap = document.getElementById('dash-donuts');
  if (!wrap) return;
  const mask = v => balanceHidden ? '••••••' : v;

  // ── Spending tile: expenses by category → tap into Charts ──
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => { spent[t.category] = (spent[t.category] || 0) + t.amount; });
  const total = Object.values(spent).reduce((a, b) => a + b, 0);
  const segs = Object.entries(spent).sort((a, b) => b[1] - a[1])
    .map(([cat, amt], i) => ({ frac: total ? amt / total : 0, color: DONUT_COLORS[i % DONUT_COLORS.length], icon: catInfo(cat).icon }));
  const spendCenter = total > 0
    ? ''
    : `<div class="donut-center"><div class="dc-sub" style="font-size:11px">${tr('no_expenses')}</div></div>`;
  const spendTile = `<div class="donut-tile" onclick="showPage('charts')">
    <div class="dt-label">${tr('spending')}</div>
    <div class="donut-svg-wrap">${donutRing(segs, { labels: true })}${spendCenter}</div>
    <div class="dt-cap">${tr('tap_breakdown')}</div>
  </div>`;

  // ── Goal tile: selected goal, cycles on tap, selection persisted ──
  const active = state.goals.filter(g => !g.archived);
  let goalTile;
  if (!active.length) {
    goalTile = `<div class="donut-tile" onclick="showPage('budgets')">
      <div class="dt-label">${tr('goals_label')}</div>
      <div class="donut-svg-wrap">${donutRing([])}<div class="donut-center"><div class="dc-sub" style="font-size:11px">${tr('no_goal_yet')}</div></div></div>
      <div class="dt-cap">${tr('tap_to_add')}</div>
    </div>`;
  } else {
    const goal = active.find(g => g.id === dashGoalId) || active[0];
    dashGoalId = goal.id;
    localStorage.setItem(KEYS.dashGoalId, dashGoalId);
    const prog = goalProgress(goal.id);
    const pct  = goal.target > 0 ? Math.min(prog / goal.target * 100, 100) : 0;
    const rem  = Math.max(goal.target - prog, 0);
    const done = prog >= goal.target;
    const color = done ? 'var(--green)' : 'var(--savings)';
    const center = `<div class="dc-main">${Math.round(pct)}%</div><div class="dc-sub">${done ? tr('done_emoji') : mask(fmt(rem))}</div>`;
    const footer = active.length > 1
      ? `<div class="donut-dots">${active.map(g => `<span class="dd${g.id === goal.id ? ' on' : ''}"></span>`).join('')}</div>`
      : `<div class="dt-cap">${tr('goal_progress')}</div>`;
    goalTile = `<div class="donut-tile" onclick="cycleDashGoal()">
      <div class="dt-label">${iconSvg(safeIcon(goal.icon, ICON_DEFAULT.goal), 14)}<span>${goal.name}</span></div>
      <div class="donut-svg-wrap">${donutRing([{ frac: pct / 100, color }], { rounded: true })}<div class="donut-center">${center}</div></div>
      ${footer}
    </div>`;
  }
  wrap.innerHTML = spendTile + goalTile;
}

function cycleDashGoal() {
  const active = state.goals.filter(g => !g.archived);
  if (active.length <= 1) return; // single goal: nothing to cycle
  const idx = Math.max(0, active.findIndex(g => g.id === dashGoalId));
  dashGoalId = active[(idx + 1) % active.length].id;
  localStorage.setItem(KEYS.dashGoalId, dashGoalId);
  renderDashDonuts(txForMonth(state.currentMonth));
}

function txHtml(t, allowDelete = false) {
  const c = catInfo(t.category);
  const mi = methodInfo(t.method);
  const bg   = t.type === 'income'  ? 'rgba(34,197,94,.15)'
             : t.type === 'savings' ? 'rgba(6,182,212,.15)'
             :                        'rgba(239,68,68,.15)';
  const fg   = t.type === 'income'  ? 'var(--green)'
             : t.type === 'savings' ? 'var(--savings)'
             :                        'var(--text2)';
  const sign = t.type === 'income'  ? '+' : t.type === 'savings' ? '→' : '-';
  const actions = allowDelete ? `<div class="tx-actions">
      <button class="tx-edit" onclick="openEditModal('${t.id}')" aria-label="Edit">✏</button>
      <button class="tx-delete" onclick="deleteTx('${t.id}')" aria-label="Delete">🗑</button>
    </div>` : '';
  return `<div class="tx-item">
    <div class="tx-icon" style="background:${bg};color:${fg}">${iconSvg(c.icon, 20)}</div>
    <div class="tx-info">
      <div class="tx-cat">${c.label}</div>
      <div class="tx-date">${new Date(t.date + 'T12:00:00').toLocaleDateString(dateLocale(), { month: 'short', day: 'numeric' })}</div>
      ${t.notes ? `<div class="tx-note">${t.notes}</div>` : ''}
      ${mi ? `<div class="tx-method"><span class="dot" style="background:${mi.color}"></span>${escapeHtml(mi.name)}</div>` : ''}
    </div>
    <div class="tx-right">
      <span class="tx-amount ${t.type}">${sign}${fmt(t.amount)}</span>
      ${actions}
    </div>
  </div>`;
}

