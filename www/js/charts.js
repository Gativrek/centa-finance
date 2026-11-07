// charts.js — Insights page (Análises) + month navigation
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// Everything here is plain HTML/CSS (no chart library), so it renders offline and
// follows the theme tokens. "This month so far" is always compared with the SAME
// point of the previous month (day ≤ today), so mid-month numbers are fair.

let insightsSel = 5; // selected column in the 6-month chart (5 = the viewed month)

// Expenses by category for month ym, optionally only up to day `upto`.
function spendByCat(ym, upto) {
  const out = {};
  txForMonth(ym).forEach(t => {
    if (t.type !== 'expense' || (upto && +t.date.slice(8, 10) > upto)) return;
    out[t.category] = (out[t.category] || 0) + t.amount;
  });
  return out;
}

// Days of month ym that count: from the profile's start (startIso) when it started this
// month, up to today (current month) or the month's end. Days before the user started
// aren't "no-spend days" and don't dilute the daily average.
function insightsWindow(ym, pos) {
  const last = pos.state === 'current' ? pos.day : pos.days;
  const start = startIso();
  const first = start.startsWith(ym) ? +start.slice(8, 10) : start > `${ym}-31` ? last + 1 : 1;
  return { first, last, days: Math.max(last - first + 1, 0), partial: first > 1 && first <= last };
}

// Comparing with the previous month is only fair when the profile had started by its
// 1st and something was logged in it — otherwise every category looks like "+R$ X".
function canCompare(ym) {
  const prev = prevMonth(ym);
  return startIso() <= `${prev}-01` && monthHasActivity(prev);
}

function ymName(ym, style = 'long') {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(dateLocale(), { month: style });
}

function renderCharts() {
  const ym = state.currentMonth;
  const pos = monthPosition(ym);
  document.getElementById('charts-month-label').textContent =
    capFirst(monthLabel(ym)) + ' · ' + (pos.state === 'current' ? tr('insights_through', { d: pos.day }) : tr('insights_full'));
  renderStory(ym, pos);
  renderWhereWent(ym, pos);
  renderSixMonths(ym);
  renderByCard(ym);
  renderSavingsWhere(ym);
  const rv = document.getElementById('insights-review-title');
  if (rv) rv.textContent = tr('review_teaser', { year: ym.slice(0, 4) });
}

// Sentence + three stats.
function renderStory(ym, pos) {
  const el = document.getElementById('insights-story');
  const mask = v => balanceHidden ? '••••••' : v;
  const upto = pos.state === 'current' ? pos.day : 0;
  const prev = prevMonth(ym);
  const now = spendByCat(ym, upto), before = spendByCat(prev, upto);
  const total = Object.values(now).reduce((a, b) => a + b, 0);
  const prevTotal = Object.values(before).reduce((a, b) => a + b, 0);
  const txs = txForMonth(ym);
  if (!txs.length) { el.innerHTML = `<p class="story-text">${tr('no_tx_month')}</p>`; return; }

  let sentence = tr(pos.state === 'current' ? 'story_now' : 'story_past', { amt: `<strong>${mask(fmt(total))}</strong>`, month: ymName(ym) });
  if (prevTotal > 0 && canCompare(ym)) {
    const diff = total - prevTotal;
    const sfx = pos.state === 'current' ? '_now' : '_past';
    if (Math.abs(diff) < Math.max(1, prevTotal * 0.02)) {
      sentence += ' — ' + tr('compare_same' + sfx, { prev: ymName(prev) });
    } else {
      sentence += ` — <strong class="${diff > 0 ? 'up' : 'down'}">${tr((diff > 0 ? 'compare_more' : 'compare_less') + sfx, { amt: mask(fmtWhole(Math.abs(diff))), prev: ymName(prev) })}</strong>`;
      // The category that moved the most in the same direction.
      let best = null, bestD = 0;
      new Set([...Object.keys(now), ...Object.keys(before)]).forEach(c => {
        const d = (now[c] || 0) - (before[c] || 0);
        if (Math.sign(d) === Math.sign(diff) && Math.abs(d) > Math.abs(bestD)) { best = c; bestD = d; }
      });
      if (best) sentence += tr('mainly_in', { cat: escapeHtml(catInfo(best).label) });
    }
  }
  sentence += '.';

  const sum = type => txs.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  const income = sum('income'), spentMonth = sum('expense');
  const w = insightsWindow(ym, pos);
  const inWindow = t => { const d = +t.date.slice(8, 10); return d >= w.first && d <= w.last; };
  const spentDays = new Set(txs.filter(t => t.type === 'expense' && inWindow(t)).map(t => t.date)).size;
  const windowSpent = txs.filter(t => t.type === 'expense' && inWindow(t)).reduce((s, t) => s + t.amount, 0);
  // "Kept" = income not spent (money moved to savings is still yours); the savings
  // themselves are listed under "Where savings went".
  const kept = income > 0 ? Math.round((income - spentMonth) / income * 100) : null;
  const stats = [
    ['stat_kept', kept == null ? '—' : (kept < 0 ? '−' + Math.abs(kept) : kept) + '%'],
    ['stat_avg_day', w.days ? mask(fmtWhole(windowSpent / w.days)) : '—'],
    ['stat_no_spend', tr('of_amt', { a: Math.max(w.days - spentDays, 0), b: w.days })],
  ];
  const since = w.partial
    ? `<p class="story-note">${tr('ins_since', { date: new Date(startIso() + 'T12:00:00').toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }) })}</p>` : '';
  el.innerHTML = `<p class="story-text">${sentence}</p>
    <div class="story-stats">${stats.map(([k, v]) => `<div><span>${tr(k)}</span><strong>${v}</strong></div>`).join('')}</div>${since}`;
}

// Ranked categories with share and change vs the previous month (same point).
function renderWhereWent(ym, pos) {
  const wrap = document.getElementById('insights-cats');
  const meta = document.getElementById('insights-cats-meta');
  const mask = v => balanceHidden ? '••••••' : v;
  const upto = pos.state === 'current' ? pos.day : 0;
  const prev = prevMonth(ym);
  const now = spendByCat(ym, 0), before = spendByCat(prev, upto);
  const nowUpto = upto ? spendByCat(ym, upto) : now;
  const rows = Object.entries(now).sort((a, b) => b[1] - a[1]);
  const cmp = canCompare(ym);
  meta.textContent = cmp ? tr(upto ? 'vs_prev_same_day' : 'vs_prev', { prev: ymName(prev, 'short') }) : tr('ins_first_month');
  if (!rows.length) { wrap.innerHTML = `<div class="list-empty">${tr('no_spend_month')}</div>`; return; }
  const total = rows.reduce((a, r) => a + r[1], 0), max = rows[0][1];
  wrap.innerHTML = rows.map(([cat, amt]) => {
    const c = catInfo(cat);
    const d = (nowUpto[cat] || 0) - (before[cat] || 0);
    const delta = Math.abs(d) < 1 ? tr('same') : (d > 0 ? '+' : '−') + fmtWhole(Math.abs(d));
    return `<div class="rank-row">
      <div class="rank-top">
        <span class="rank-name">${iconSvg(c.icon, 15)}${escapeHtml(c.label)} <small>${Math.max(1, Math.round(amt / total * 100))}%</small></span>
        <span class="rank-vals">${cmp ? `<small class="${d > 0 && Math.abs(d) >= 1 ? 'up' : ''}">${mask(delta)}</small>` : ''}<strong>${mask(fmt(amt))}</strong></span>
      </div>
      <div class="rank-track"><div class="rank-fill${catTint(c)}" style="width:${(amt / max * 100).toFixed(1)}%"></div></div>
    </div>`;
  }).join('');
}

// Six columns ending at the viewed month: income frame, spent + saved stacked inside.
function renderSixMonths(ym) {
  const wrap = document.getElementById('insights-six');
  const months = [];
  let m = ym;
  for (let i = 0; i < 6; i++) { months.unshift(m); m = prevMonth(m); }
  const data = months.map(mm => {
    const txs = txForMonth(mm);
    const s = type => txs.filter(t => t.type === type).reduce((a, t) => a + t.amount, 0);
    return { ym: mm, inc: s('income'), out: s('expense'), sav: s('savings') };
  });
  const top = Math.max(...data.map(d => Math.max(d.inc, d.out + d.sav)), 1);
  const H = 150;
  const mask = v => balanceHidden ? '••••••' : v;
  const sel = data[insightsSel] || data[5];
  wrap.innerHTML = `
    <div class="six-vals">
      <div><span><i class="frame"></i>${tr('lbl_income')}</span><strong>${mask(fmtWhole(sel.inc))}</strong></div>
      <div><span><i class="ink"></i>${tr('leg_spent')}</span><strong>${mask(fmtWhole(sel.out))}</strong></div>
      <div><span><i class="sav"></i>${tr('leg_saved')}</span><strong>${mask(fmtWhole(sel.sav))}</strong></div>
    </div>
    <div class="six-cols">${data.map((d, i) => {
      const frameH = Math.max(d.inc, d.out + d.sav) / top * H;
      const on = i === insightsSel;
      return `<button type="button" class="six-col${on ? ' on' : ''}" onclick="pickInsightsMonth(${i})" aria-pressed="${on}"
          aria-label="${capFirst(ymName(d.ym))}: ${tr('lbl_income')} ${mask(fmtWhole(d.inc))}, ${tr('leg_spent')} ${mask(fmtWhole(d.out))}, ${tr('leg_saved')} ${mask(fmtWhole(d.sav))}">
        <span class="six-frame" style="height:${Math.max(frameH, 6).toFixed(1)}px">
          <span class="six-sav" style="height:${(d.sav / top * H).toFixed(1)}px"></span>
          <span class="six-out" style="height:${(d.out / top * H).toFixed(1)}px"></span>
        </span>
        <span class="six-label">${ymName(d.ym, 'short').replace('.', '')}</span>
      </button>`;
    }).join('')}</div>
    <p class="six-note">${tr('gap_note')}</p>`;
}

function pickInsightsMonth(i) { insightsSel = i; renderSixMonths(state.currentMonth); }

// Spending per card / payment method (Pro), in each method's own color.
function renderByCard(ym) {
  const sec = document.getElementById('insights-cards');
  const by = {};
  txForMonth(ym).filter(t => t.type === 'expense' && methodInfo(t.method)).forEach(t => { by[t.method] = (by[t.method] || 0) + t.amount; });
  const ids = Object.keys(by).sort((a, b) => by[b] - by[a]);
  if (!isPro() || !ids.length) { sec.style.display = 'none'; return; }
  sec.style.display = '';
  const total = ids.reduce((a, id) => a + by[id], 0);
  const mask = v => balanceHidden ? '••••••' : v;
  document.getElementById('insights-cards-body').innerHTML = `
    <div class="free-bar">${ids.map(id => `<div style="flex:${by[id] / total};background:${methodInfo(id).color}"></div>`).join('')}</div>
    <div class="card-legend">${ids.map(id => { const mi = methodInfo(id); return `<span><i style="background:${mi.color}"></i>${escapeHtml(mi.name)}<strong>${mask(fmtWhole(by[id]))}</strong></span>`; }).join('')}</div>`;
}

// Where the month's savings went (savings categories and goals).
function renderSavingsWhere(ym) {
  const sec = document.getElementById('insights-savings');
  const by = {};
  txForMonth(ym).filter(t => t.type === 'savings').forEach(t => { by[t.category] = (by[t.category] || 0) + t.amount; });
  const ids = Object.keys(by).sort((a, b) => by[b] - by[a]);
  if (!ids.length) { sec.style.display = 'none'; return; }
  sec.style.display = '';
  const mask = v => balanceHidden ? '••••••' : v;
  document.getElementById('insights-savings-body').innerHTML = ids.map(id => {
    const c = catInfo(id);
    return `<div class="tx-row static"><span class="tx-tile savings">${iconSvg(c.icon, 20)}</span>
      <span class="tx-main"><span class="tx-title">${escapeHtml(c.label)}</span></span>
      <span class="tx-amt savings">${mask(fmt(by[id]))}</span></div>`;
  }).join('');
}

// ── Month Navigation ─────────────────────────────────────
function changeMonth(delta) {
  const [y, m] = state.currentMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  state.currentMonth = localYm(d);
  insightsSel = 5;
  renderPage(currentPage);
}
