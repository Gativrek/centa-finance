// core.js — Generic helpers (fmt, uid, dates), balance visibility, page navigation
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Helpers ──────────────────────────────────────────────
function fmt(n) {
  const c = currencyConf();
  return new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.code }).format(n);
}

// Whole-unit currency (e.g. "R$ 71") for compact figures like per-day allowances.
function fmtWhole(n) {
  const c = currencyConf();
  return new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.code, maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(n);
}

// Signed amount with a real minus sign: "+R$ 10,00" / "−R$ 10,00".
function fmtSigned(n) { return (n < 0 ? '−' : '+') + fmt(Math.abs(n)); }

// ── Where the profile's story starts (v4.3) ──────────────
// The opening balance is what the user had on startDate, before anything was logged;
// it counts toward the running balance but is never income. The start date also tells
// Insights which days to count. Older profiles have no meta: their start is the first
// transaction's date.
function openingBalance() { return +(state.meta && state.meta.openingBalance) || 0; }
function startIso() {
  if (state.meta && state.meta.startDate) return state.meta.startDate;
  return state.transactions.reduce((min, t) => (!min || t.date < min ? t.date : min), '') || isoDate(new Date());
}

// Opening balance + every transaction up to the last day of `ym` (YYYY-MM)
function cumulativeBalance(ym) {
  const [y, m] = ym.split('-').map(Number);
  const cutoff = `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; // last day of month (local, not UTC)
  return (startIso() <= cutoff ? openingBalance() : 0) + state.transactions
    .filter(t => t.date <= cutoff)
    .reduce((sum, t) => {
      if (t.type === 'income')  return sum + t.amount;
      if (t.type === 'expense') return sum - t.amount;
      if (t.type === 'savings') return sum - t.amount;
      return sum;
    }, 0);
}

function txForMonth(ym) {
  return state.transactions.filter(t => t.date.startsWith(ym));
}

function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return new Date(+y, +m - 1, 1).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' });
}

// YYYY-MM of a Date in LOCAL time (toISOString() is UTC and can shift the month).
function localYm(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }

function prevMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return localYm(new Date(y, m - 2, 1));
}

// Where today sits inside month ym: days in the month, the day reached, whole days left
// after today, and the fraction elapsed (1 for a past month, 0 for a future one).
function monthPosition(ym) {
  const [y, m] = ym.split('-').map(Number);
  const days = new Date(y, m, 0).getDate();
  const now = new Date();
  const cur = localYm(now);
  if (ym < cur) return { days, day: days, left: 0, frac: 1, state: 'past' };
  if (ym > cur) return { days, day: 0, left: days, frac: 0, state: 'future' };
  const day = now.getDate();
  return { days, day, left: days - day, frac: day / days, state: 'current' };
}

// Running balance at the end of each elapsed day of month ym (index 0 = day 1).
function dailyBalanceSeries(ym) {
  const pos = monthPosition(ym);
  let bal = cumulativeBalance(prevMonth(ym));
  const byDay = {};
  state.transactions.forEach(t => {
    if (!t.date.startsWith(ym)) return;
    const d = +t.date.slice(8, 10);
    byDay[d] = (byDay[d] || 0) + (t.type === 'income' ? t.amount : -t.amount);
  });
  const start = startIso();
  if (start.startsWith(ym)) byDay[+start.slice(8, 10)] = (byDay[+start.slice(8, 10)] || 0) + openingBalance();
  const out = [];
  for (let d = 1; d <= pos.day; d++) { bal += byDay[d] || 0; out.push(bal); }
  return out;
}


function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ── Balance visibility ───────────────────────────────────
let balanceHidden = localStorage.getItem(KEYS.balanceHidden) === '1' || localStorage.getItem(KEYS.hideOnOpen) === '1';

function syncEyeIcon() {
  const icon = document.getElementById('eye-icon');
  if (icon) {
    icon.innerHTML = balanceHidden
      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

// "Always open with amounts hidden": hide again when the app comes back to the front
// after the lock delay (and on every cold start, above).
function rehideAmounts() {
  if (localStorage.getItem(KEYS.hideOnOpen) !== '1' || balanceHidden) return;
  balanceHidden = true;
  syncEyeIcon();
  renderPage(currentPage);
}

function setHideOnOpen(on) {
  localStorage.setItem(KEYS.hideOnOpen, on ? '1' : '0');
  document.getElementById('hide-open-switch').setAttribute('aria-checked', on ? 'true' : 'false');
}

function toggleBalance() {
  balanceHidden = !balanceHidden;
  localStorage.setItem(KEYS.balanceHidden, balanceHidden ? '1' : '0');
  syncEyeIcon();
  renderDashboard();
}

// ── Navigation ───────────────────────────────────────────
let currentPage = 'dashboard';
const pages = ['dashboard', 'transactions', 'budgets', 'charts', 'you', 'manage', 'sprouty', 'invest'];

// Pages visited before the current one (newest last), for the Android back button.
const pageHistory = [];

function showPage(id, opts = {}) {
  if (!opts.back && id !== currentPage) {
    pageHistory.push(currentPage);
    if (pageHistory.length > 30) pageHistory.shift();
  }
  currentPage = id;
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + id));
  const tab = (id === 'you' || id === 'manage' || id === 'sprouty' || id === 'invest') ? 'dashboard' : id; // reached from Home, so Home stays lit
  document.querySelectorAll('nav button[data-page]').forEach(b => {
    const on = b.dataset.page === tab;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  renderPage(id);
  syncSystemBars(false); // status bar follows the Home band
}

// Android back button (called by MainActivity). Closes the topmost overlay, else goes
// to the previous screen (Home when there is none). Returns false only on Home (and on
// the lock / onboarding screens), which lets Android leave the app.
function centaBack() {
  if (document.documentElement.classList.contains('locked')) return false;
  if (onboardingOpen()) return onbBack();
  if (document.getElementById('review-overlay').classList.contains('open')) { closeReview(); return true; }
  if (document.getElementById('entry-sheet').classList.contains('open')) {
    if (entryPickerOpen()) closeEntryPicker(); else closeEntry();
    return true;
  }
  if (planSheetOpen()) {
    if (ps.picker) closePsPicker(); else closePlanSheet();
    return true;
  }
  if (investSheetOpen()) { investSheetBack(); return true; }
  const sheets = [...document.querySelectorAll('.modal-overlay.open')];
  if (sheets.length) {
    const top = sheets[sheets.length - 1];
    if (top.id === 'sheet-pin') cancelPinFlow();
    else if (top.id === 'sheet-backup-pw') cancelBackupPw();
    else closeSheet(top.id);
    return true;
  }
  if (document.querySelector('.swipe.open')) { closeOpenSwipes(); return true; }
  if (closeInfoPop()) return true;
  if (currentPage === 'dashboard') return false;
  let prev = null;
  while (pageHistory.length && !prev) {
    const p = pageHistory.pop();
    if (p !== currentPage) prev = p;
  }
  showPage(prev || 'dashboard', { back: true });
  return true;
}

function renderPage(id) {
  switch (id) {
    case 'dashboard':    renderDashboard(); break;
    case 'transactions': renderTransactions(); break;
    case 'budgets':      renderBudgets(); break;
    case 'charts':       renderCharts(); break;
    case 'you':          renderYou(); break;
    case 'manage':       renderManage(); break;
    case 'sprouty':      renderSprouty(); break;
    case 'invest':       renderInvestSettings(); break;
  }
}

// Count-up animation for a number element; remembers its last value so it
// eases from the previous figure (e.g. on month change) rather than from 0.
function animateValue(el, to, fmtFn, dur = 420) {
  const from = el._val != null ? el._val : 0;
  el._val = to;
  if (from === to) { el.textContent = fmtFn(to); return; }
  const start = performance.now();
  function frame(now) {
    const p = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
    el.textContent = fmtFn(from + (to - from) * eased);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Running balance through the month: solid line up to today, dashed guide to month end.
// Hidden when balances are hidden or the month hasn't started.
function renderBalanceSparkline() {
  const wrap = document.getElementById('balance-spark');
  if (!wrap) return;
  const ym = state.currentMonth;
  const pos = monthPosition(ym);
  const vals = dailyBalanceSeries(ym);
  if (balanceHidden || !vals.length) { wrap.innerHTML = ''; return; }

  const min = Math.min(...vals), max = Math.max(...vals);
  const range = (max - min) || 1;
  const W = 300, H = 48, pad = 5;
  const x = i => (pos.days > 1 ? i / (pos.days - 1) : 0) * W;
  const y = v => pad + (1 - (v - min) / range) * (H - 2 * pad);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const lx = x(vals.length - 1), ly = y(vals[vals.length - 1]);
  const guide = pos.state === 'current' && lx < W
    ? `<line x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${W}" y2="${ly.toFixed(1)}" stroke="var(--dashed)" stroke-width="2" stroke-dasharray="3 5" vector-effect="non-scaling-stroke"/>` : '';
  wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}" aria-hidden="true">
    ${guide}<polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  </svg><span class="hero-spark-dot" style="left:${(lx / W * 100).toFixed(2)}%;top:${ly.toFixed(1)}px"></span>`;
}
