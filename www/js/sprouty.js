// sprouty.js — Sprouty / Brotinho: when he shows up, and his card, pop-up, recap and settings
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// Rule-based and on-device. His drawing is in sprouty-art.js, his words in sprouty-lines.js.
//   Overview:  the Home card, always computed from the live numbers.
//   Reactions: one-off events (table below). On open → Home card for the rest of the day;
//              right after saving an expense → a pop-up for 6 seconds.
//   Recap:     a sheet on the first open of a new month.

// ── Settings and log (this phone only, never in backups) ─
function sproutyRead(key) { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } }
function sproutyPrefs() {
  const p = { home: true, react: true, recap: true, anim: true, tone: 'gentle', intro: false, ...sproutyRead(KEYS.sprouty) };
  if (!SPROUTY_TONES.includes(p.tone)) p.tone = 'gentle';
  return p;
}
function setSproutyPref(k, v) { localStorage.setItem(KEYS.sprouty, JSON.stringify({ ...sproutyPrefs(), [k]: v })); }
function sproutyAnimated() { return sproutyPrefs().anim; }
function sproutyReacts() { const p = sproutyPrefs(); return p.intro && p.react; }

// { last: last day opened, day + n: reactions shown that day, dis: { event: dismissals in a
//   row }, p: { profileId: { fired: { key: day }, cur: today's reaction, recap: 'YYYY-MM' } } }
function sproutyLog() { return { dis: {}, p: {}, n: 0, ...sproutyRead(KEYS.sproutyLog) }; }
function saveSproutyLog(log) { localStorage.setItem(KEYS.sproutyLog, JSON.stringify(log)); }

// Erased, deleted or restored data: start that profile's memory over (no id = every
// profile). The next check marks what is already there as seen.
function sproutyForget(id) {
  const log = sproutyLog();
  if (id) delete log.p[id]; else log.p = {};
  saveSproutyLog(log);
}

// ── Events ───────────────────────────────────────────────
// Listed by priority. chance: odds of showing when it happens. always: skips the daily
// limit. every: days before the same kind may show again (the others are limited by
// their key: once per bill date, goal, month, purchase, absence or streak).
const SPROUTY_DAILY_MAX = 3;
const SPROUTY_EVENTS = {
  bill:   { mood: 'pensive',   chance: 1, always: true, act: ['sp_a_bills', () => openPlanTab('subs')] },
  goal:   { mood: 'party',     chance: 1, act: ['sp_a_goals', () => openPlanTab('goals')] },
  salary: { mood: 'happy',     chance: 1, act: ['sp_a_goals', () => openPlanTab('goals')] },
  inst:   { mood: 'party',     chance: 1, act: ['sp_a_tx', () => showPage('transactions')] },
  away:   { mood: 'surprised', chance: 1, act: ['sp_a_tx', () => showPage('transactions')] },
  streak: { mood: 'happy',     chance: 1, act: ['sp_a_tx', () => showPage('transactions')] },
  big:    { mood: 'worried',   chance: .8,  every: 7, act: ['sp_a_insights', () => showPage('charts')] },
  invest: { mood: 'happy',     chance: .6,  every: 28, act: ['sp_a_inv', () => openPlanTab('invest')] },
  stale:  { mood: 'pensive',   chance: 1, act: ['sp_a_inv', () => openPlanTab('invest')] },
  late:   { mood: 'sleepy',    chance: .35, every: 7, act: ['sp_a_tx', () => showPage('transactions')] },
};
const SPROUTY_STREAKS = [100, 30, 7];

function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }

// Days in a row with something logged by hand, ending today (or yesterday).
function loggingStreak() {
  const today = todayIso();
  const days = new Set(state.transactions.filter(t => !t.recurringId && t.date <= today).map(t => t.date));
  let d = days.has(today) ? today : isoShift(today, -1), n = 0;
  while (days.has(d)) { n++; d = isoShift(d, -1); }
  return { n, start: isoShift(d, 1) };
}

// What is true right now, by priority: [{ ev, keys, v }]. `gap` = days since last opened.
function sproutyOpenEvents(gap, fired) {
  const out = [];
  const today = todayIso(), tomorrow = isoShift(today, 1);
  const recent = iso => iso <= today && daysBetween(iso, today) <= 3; // old news isn't news

  const bills = state.recurring
    .filter(r => r.active && recType(r) === 'expense' && nextChargeDate(r) === tomorrow)
    .filter(r => !fired[`bill:${r.id}:${tomorrow}`]);
  if (bills.length) {
    out.push({ ev: 'bill', keys: bills.map(r => `bill:${r.id}:${tomorrow}`),
      v: { n: bills.length, name: bills[0].name, amt: bills.reduce((s, r) => s + r.amount, 0) } });
  }
  state.goals.filter(g => !g.archived && g.target > 0).forEach(g => {
    const amt = goalProgress(g.id);
    if (amt >= g.target) out.push({ ev: 'goal', keys: [`goal:${g.id}`], v: { name: g.name, amt } });
  });
  const pay = state.transactions.filter(t => t.type === 'income' && t.category === 'salary' && t.date.startsWith(localYm(new Date())) && recent(t.date));
  if (pay.length) out.push({ ev: 'salary', keys: [`salary:${localYm(new Date())}`], v: { amt: pay[0].amount } });
  // Installments are logged ahead with future dates: the last one is "paid" when its day comes.
  state.transactions.filter(t => t.installment && t.installment.of > 1 && t.installment.n === t.installment.of && recent(t.date)).forEach(t => {
    out.push({ ev: 'inst', keys: [`inst:${t.installment.group}`], v: { name: t.notes || catInfo(t.category).label, of: t.installment.of, amt: t.amount } });
  });
  if (gap >= 7 && state.transactions.length) out.push({ ev: 'away', keys: [`away:${today}`], v: { n: gap } });
  const s = loggingStreak();
  const mark = SPROUTY_STREAKS.find(m => s.n >= m);
  if (mark) out.push({ ev: 'streak', keys: SPROUTY_STREAKS.filter(m => m <= mark).map(m => `streak:${s.start}:${m}`), v: { n: mark } });
  if (investOn()) {
    state.investments.filter(investStale).forEach(inv => out.push({ ev: 'stale', keys: [`stale:${inv.id}:${lastReading(inv).date}`], v: { name: inv.name, n: investAge(inv) } }));
  }
  return out;
}

// What a just-added expense (or deposit into an investment) sets off, by priority.
function sproutySaveEvents(tx) {
  if (tx && investOn() && tx.type === 'savings' && tx.category === 'invest') {
    const months = investedByMonth(), now = months[new Date().getMonth()];
    const best = months.filter(m => m > 0).length > 1 && now === Math.max(...months);
    return [{ ev: 'invest', keys: ['invest'], v: { amt: tx.amount, total: months.reduce((a, b) => a + b, 0), best } }];
  }
  if (!tx || tx.type !== 'expense') return [];
  const out = [];
  // Three full months of history before "your usual" means anything.
  const months = [];
  for (let m = prevMonth(localYm(new Date())), i = 0; i < 3; i++, m = prevMonth(m)) months.push(m);
  if (months.every(monthHasActivity)) {
    const avg = months.reduce((s, m) => s + categorySpent(m, tx.category), 0) / 3;
    const total = months.reduce((s, m) => s + Object.values(spendByCat(m)).reduce((a, b) => a + b, 0), 0) / 3;
    // At least 5% of a normal month, so a R$ 15 snack in a R$ 5 category stays quiet.
    if (avg > 0 && tx.amount >= avg * 3 && tx.amount >= total * .05) out.push({ ev: 'big', keys: ['big'], v: { amt: tx.amount, avg, cat: tx.category } });
  }
  const now = new Date(), h = now.getHours();
  if ((h >= 23 || h < 5) && (tx.date === todayIso() || (h < 5 && tx.date === isoShift(todayIso(), -1)))) {
    out.push({ ev: 'late', keys: ['late'], v: { time: now.toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' }) } });
  }
  return out;
}

function sproutyChance(ev, log) {
  const e = SPROUTY_EVENTS[ev];
  return !e.always && (log.dis[ev] || 0) >= 3 ? e.chance / 2 : e.chance;
}

// The four checks (event → its own limit → daily limit → chance). Returns the event to
// show, already counted in `log`, or null. A failed roll uses up a one-off key, so it
// isn't rolled again on every open; `every` events simply wait for the next purchase.
function sproutyPick(events, log, fired) {
  const today = todayIso();
  if (log.day !== today) { log.day = today; log.n = 0; }
  for (const x of events) {
    const e = SPROUTY_EVENTS[x.ev];
    if (e.every ? fired[x.keys[0]] && daysBetween(fired[x.keys[0]], today) < e.every : x.keys.every(k => fired[k])) continue;
    if (!e.always && log.n >= SPROUTY_DAILY_MAX) continue;
    const pass = Math.random() < sproutyChance(x.ev, log);
    if (pass || !e.every) x.keys.forEach(k => { fired[k] = today; });
    if (!pass) continue;
    if (!e.always) log.n++;
    return { ev: x.ev, v: x.v, day: today };
  }
  return null;
}

// The active profile's memory. A profile seen for the first time (new install, update,
// restore) has its past marked as seen, so he doesn't cheer for a goal from last year.
function sproutyMemory(log) {
  const id = activeProfileId();
  if (!log.p[id]) log.p[id] = { fired: {}, cur: null, recap: localYm(new Date()), fresh: true };
  return log.p[id];
}

// Looks for on-open events. Returns true when a new reaction was put on the Home card.
function sproutyCheck(gap = 0) {
  const log = sproutyLog();
  const mem = sproutyMemory(log);
  const today = todayIso();
  Object.keys(mem.fired).forEach(k => { // short-lived keys don't pile up
    if (/^(bill|salary|away):/.test(k) && daysBetween(mem.fired[k], today) > 60) delete mem.fired[k];
  });
  if (mem.cur && mem.cur.day !== today) mem.cur = null;
  let shown = false;
  if (mem.fresh || !sproutyReacts()) {
    sproutyOpenEvents(0, mem.fired).filter(x => x.ev !== 'bill').forEach(x => x.keys.forEach(k => { mem.fired[k] = mem.fired[k] || today; }));
    delete mem.fresh;
    if (!sproutyReacts()) mem.cur = null;
  } else if (!mem.cur) {
    mem.cur = sproutyPick(sproutyOpenEvents(gap, mem.fired), log, mem.fired);
    shown = !!mem.cur;
  }
  saveSproutyLog(log);
  if (shown) sproutyFresh = true;
  return shown;
}

// App opened or brought back to the front.
function sproutyOpened() {
  const log = sproutyLog();
  const today = todayIso();
  const gap = log.last ? daysBetween(log.last, today) : 0;
  if (log.last !== today) { log.last = today; saveSproutyLog(log); }
  const shown = sproutyCheck(gap);
  sproutyMaybeRecap();
  return shown;
}

// A new entry was saved: his pop-up if it set something off, else the usual message.
function sproutySaved(tx, msg) {
  if (sproutyReacts()) {
    const log = sproutyLog();
    const mem = sproutyMemory(log);
    const r = sproutyPick(sproutySaveEvents(tx), log, mem.fired);
    saveSproutyLog(log);
    if (r) { showSproutyPop(r, msg); return; }
  }
  showToast(msg, null, 'happy');
  if (sproutyCheck()) renderSproutyCard(); // e.g. this entry completed a goal
}

// ── Words ────────────────────────────────────────────────
const SPROUTY_MONEY = ['amt', 'avg', 'short', 'total'];

// One line in the chosen tone (plain text; escape before putting it in HTML).
function sproutyLine(id, v = {}, tone = sproutyPrefs().tone) {
  const dict = SPROUTY_LINES[appLang] || SPROUTY_LINES.en;
  let s = dict[id][SPROUTY_TONES.indexOf(tone)];
  if (Array.isArray(s)) s = s[new Date().getDate() % s.length]; // same wording all day
  return s.replace(/\{(\w+)\}/g, (_, k) => {
    if (SPROUTY_MONEY.includes(k)) return balanceHidden ? '••••••' : fmtWhole(v[k]);
    return k === 'cat' ? catInfo(v.cat).label : v[k];
  });
}

function sproutyEventText(r) {
  const id = r.ev === 'bill' && r.v.n > 1 ? 'bills' : r.ev;
  return { title: tr('sp_' + id, r.v), line: sproutyLine(r.v.best ? 'investbest' : id, r.v) };
}

// ── Month overview ───────────────────────────────────────
// { id, v, mood } for the current month, or null when there is nothing to say yet.
function sproutyStatus() {
  const ym = localYm(new Date());
  const s = safeToSpend(ym);
  const money = s.opening + s.income + s.incomeDue;
  if (!money && !txForMonth(ym).length) return null;
  if (money <= 0) return { id: 'nomoney', v: {}, mood: 'pensive' };
  if (s.free < 0) return { id: 'over', v: { amt: -s.free }, mood: 'worried' };
  const p = monthProjection(ym);
  if (!p) return { id: 'early', v: {}, mood: 'calm' };
  const diff = p.money - p.projected - s.saved; // what he calls "left over" isn't already in savings
  return diff < 0
    ? { id: 'tight', v: { amt: s.perDay, short: -diff }, mood: 'tight' }
    : { id: 'calm', v: { amt: diff }, mood: 'calm' };
}

// Up to three facts under the line: [level, label, value].
function sproutyFacts(st) {
  const ym = localYm(new Date()), prev = prevMonth(ym), day = new Date().getDate();
  const mask = v => balanceHidden ? '••••••' : v;
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const out = [];
  const before = sum(spendByCat(prev, day));
  if (canCompare(ym) && before > 0) {
    const pct = Math.round((sum(spendByCat(ym, day)) / before - 1) * 100);
    const key = pct > 0 ? 'sp_pace_above' : pct < 0 ? 'sp_pace_below' : 'sp_pace_same';
    out.push([pct > 15 ? 'bad' : pct > 0 ? 'warn' : 'good', tr('sp_f_pace'), tr(key, { n: Math.abs(pct), prev: ymName(prev) })]);
  }
  const s = safeToSpend(ym);
  if (s.saved > 0) out.push(['good', tr('sp_f_saved'), mask(fmtWhole(s.saved))]);
  const due = billsDue(ym);
  if (due.length) {
    if (st.id === 'tight' || st.id === 'over') out.push(['warn', tr('sp_f_bills'), mask(fmtWhole(s.bills))]);
    else out.push(['plain', tr('sp_f_next'), `${due[0].r.name}, ${new Date(due[0].date + 'T12:00:00').toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })}`]);
  }
  return out;
}

function sproutyStatusAction(st) {
  if (st.id === 'nomoney') return [tr('sp_a_income'), () => openEntry(null, { type: 'income' })];
  if (st.id === 'tight' || st.id === 'over') return [tr('sp_a_where'), () => showPage('charts')];
  const goal = st.id === 'calm' && state.goals.find(g => !g.archived && goalProgress(g.id) < g.target);
  if (goal) return [tr('sp_a_save', { name: goal.name }), () => openEntry(null, { type: 'savings', cat: goal.id })];
  return [tr('sp_a_insights'), () => showPage('charts')];
}

// ── Home card: introduction, today's reaction, or the overview ──
let sproutyFresh = false;     // a reaction not drawn yet: play its animation once
let sproutyCardAction = null;

function renderSproutyCard() {
  const el = document.getElementById('dash-sprouty');
  if (!el) return;
  const p = sproutyPrefs();
  sproutyCardAction = null;
  if (state.currentMonth !== localYm(new Date())) { el.innerHTML = ''; return; } // he talks about now

  if (!p.intro) {
    el.innerHTML = `<div class="card sp-card">
      <div class="sp-top">${sproutySvg('happy', { size: 72, idle: true })}<div class="sp-text"><h2 class="sp-title">${tr('sp_intro_title')}</h2><p class="sp-line">${tr('sp_intro_text')}</p></div></div>
      ${sproutyTonesHtml(p.tone)}
      <div class="sp-intro-actions"><button class="btn" onclick="finishSproutyIntro(true)">${tr('sp_intro_ok')}</button><button class="btn btn-outline" onclick="finishSproutyIntro(false)">${tr('sp_intro_no')}</button></div>
    </div>`;
    return;
  }

  const cur = sproutyReacts() && (sproutyLog().p[activeProfileId()] || {}).cur;
  if (cur && cur.day === todayIso()) {
    const e = SPROUTY_EVENTS[cur.ev], text = sproutyEventText(cur);
    sproutyCardAction = () => { sproutyDone(cur.ev, true); e.act[1](); };
    el.innerHTML = `<div class="card sp-card">
      <div class="sp-top">${sproutySvg(e.mood, { size: 72, play: sproutyFresh, idle: true })}
        <div class="sp-text"><h2 class="sp-title">${escapeHtml(text.title)}</h2><p class="sp-line">${escapeHtml(text.line)}</p></div>
        <button class="sp-x" onclick="sproutyDone('${cur.ev}', false)" aria-label="${tr('sp_dismiss')}">${iconSvg('x', 18)}</button></div>
      <button class="sp-link" onclick="sproutyCardAction()">${tr(e.act[0])}</button>
    </div>`;
    sproutyFresh = false;
    return;
  }

  const st = p.home && sproutyStatus();
  if (!st) { el.innerHTML = ''; return; }
  const [label, act] = sproutyStatusAction(st);
  sproutyCardAction = act;
  const facts = st.id === 'nomoney' ? [] : sproutyFacts(st);
  el.innerHTML = `<div class="card sp-card${st.id === 'tight' || st.id === 'over' ? ' sp-warn' : ''}">
    <div class="sp-top">${sproutySvg(st.mood, { size: 60, idle: true })}<div class="sp-text"><h2 class="sp-title">${tr('sp_h_' + st.id)}</h2><p class="sp-line">${escapeHtml(sproutyLine(st.id, st.v))}</p></div></div>
    ${facts.length ? `<div class="sp-facts">${facts.map(([lvl, a, b]) => `<div><i class="sp-dot ${lvl}"></i><span>${a}</span><strong>${escapeHtml(b)}</strong></div>`).join('')}</div>` : ''}
    <button class="sp-link" onclick="sproutyCardAction()">${escapeHtml(label)}</button>
  </div>`;
}

// Today's reaction was followed (resets its dismissals) or dismissed (counts one).
function sproutyNoteDismiss(ev, followed) {
  const log = sproutyLog();
  log.dis[ev] = followed ? 0 : (log.dis[ev] || 0) + 1;
  saveSproutyLog(log);
}
function sproutyDone(ev, followed) {
  sproutyNoteDismiss(ev, followed);
  const log = sproutyLog();
  sproutyMemory(log).cur = null;
  saveSproutyLog(log);
  renderSproutyCard();
}

function finishSproutyIntro(yes) {
  setSproutyPref('intro', true);
  if (!yes) {
    ['home', 'react', 'recap'].forEach(k => setSproutyPref(k, false));
    showToast(tr('sp_off_toast'));
  } else sproutyCheck();
  renderSproutyCard();
}

// ── Pop-up after saving ──────────────────────────────────
let sproutyPopTimer = null, sproutyPopEv = null;

function closeSproutyPop() {
  clearTimeout(sproutyPopTimer);
  sproutyPopEv = null;
  const el = document.getElementById('sprouty-pop');
  el.classList.remove('open');
  el.innerHTML = '';
}

function showSproutyPop(r, saved) {
  const e = SPROUTY_EVENTS[r.ev];
  hideToast();
  clearTimeout(sproutyPopTimer);
  sproutyPopEv = r.ev;
  const el = document.getElementById('sprouty-pop');
  el.innerHTML = `${sproutySvg(e.mood, { size: 64, play: true, idle: true })}
    <div class="sp-pop-main"><span class="sp-pop-saved">${escapeHtml(saved)}</span><p>${escapeHtml(sproutyEventText(r).line)}</p>
      <button class="sp-link" onclick="followSproutyPop()">${tr(e.act[0])}</button></div>
    <button class="sp-x" onclick="dismissSproutyPop()" aria-label="${tr('sp_dismiss')}">${iconSvg('x', 18)}</button>
    <span class="sp-pop-timer"></span>`;
  el.classList.add('open');
  sproutyPopTimer = setTimeout(closeSproutyPop, 6000); // timing out isn't a dismissal
}
function dismissSproutyPop() { sproutyNoteDismiss(sproutyPopEv, false); closeSproutyPop(); }
function followSproutyPop() {
  const ev = sproutyPopEv;
  sproutyNoteDismiss(ev, true);
  closeSproutyPop();
  SPROUTY_EVENTS[ev].act[1]();
}

// His face for a short message, or '' when reactions are off.
function sproutyToastFace(mood) { return sproutyReacts() ? sproutySvg(mood, { size: 36, face: true, play: true }) : ''; }

// ── Monthly recap ────────────────────────────────────────
// What month ym closed with, and the lines that apply: [{ id, v }].
function sproutyRecap(ym) {
  const s = safeToSpend(ym);
  const left = s.opening + s.income - s.spent - s.saved;
  const prev = prevMonth(ym);
  const cats = Object.entries(spendByCat(ym)).sort((a, b) => b[1] - a[1]);
  const lines = [{ id: left >= 0 ? 'r_pos' : 'r_neg', v: { amt: Math.abs(left) } }];
  const before = Object.values(spendByCat(prev)).reduce((a, b) => a + b, 0);
  const diff = s.spent - before;
  if (canCompare(ym) && before > 0 && Math.abs(diff) >= before * .02) lines.push({ id: diff < 0 ? 'r_less' : 'r_more', v: { amt: Math.abs(diff), prev: ymName(prev) } });
  lines.push({ id: s.saved > 0 ? 'r_saved' : 'r_nosave', v: { amt: s.saved } });
  return { left, spent: s.spent, saved: s.saved, top: cats.length ? cats[0][0] : null, lines };
}

// Once per profile, on the first open of a month (within its first week).
function sproutyMaybeRecap() {
  const p = sproutyPrefs();
  const log = sproutyLog();
  const mem = sproutyMemory(log);
  const now = new Date(), ym = localYm(now), last = prevMonth(ym);
  if (mem.recap === ym) return false;
  mem.recap = ym;
  saveSproutyLog(log);
  if (!p.intro || !p.recap || now.getDate() > 7 || !monthHasActivity(last)) return false;
  openSproutyRecap(last);
  return true;
}

function openSproutyRecap(ym) {
  const r = sproutyRecap(ym);
  const mask = v => balanceHidden ? '••••••' : v;
  const stat = (k, v, cls = '') => `<div><span>${tr(k)}</span><strong class="${cls}">${escapeHtml(v)}</strong></div>`;
  document.getElementById('recap-body').innerHTML = `
    <div class="sp-top">${sproutySvg(r.left >= 0 ? 'happy' : 'tight', { size: 64, play: true, idle: true })}<div class="sp-text"><h2 id="recap-title" class="recap-title">${tr('sp_recap_title', { month: capFirst(ymName(ym)) })}</h2><p class="recap-by">${tr('sp_recap_by')}</p></div></div>
    <div class="recap-stats">${stat(r.left >= 0 ? 'sp_r_left' : 'sp_r_short', mask(fmtWhole(Math.abs(r.left))), r.left >= 0 ? 'inc' : 'neg')}${stat('sp_r_spent', mask(fmtWhole(r.spent)))}${stat('sp_r_saved', mask(fmtWhole(r.saved)), 'sav')}${r.top ? stat('sp_r_top', catInfo(r.top).label) : ''}</div>
    <ul class="recap-lines">${r.lines.map(l => `<li>${escapeHtml(sproutyLine(l.id, l.v))}</li>`).join('')}</ul>
    <button class="btn" onclick="sproutyRecapInsights('${ym}')">${tr('sp_a_insights')}</button>
    <button class="btn btn-outline" onclick="closeSheet('sheet-recap')">${tr('close')}</button>`;
  openSheet('sheet-recap');
}
function sproutyRecapInsights(ym) {
  closeSheet('sheet-recap');
  state.currentMonth = ym;
  showPage('charts');
}

// ── Settings page (You › Sprouty) ────────────────────────
function sproutyTonesHtml(tone, withSample) {
  return `<div class="sp-tones${withSample ? ' sp-tones-list' : ''}" role="radiogroup" aria-label="${tr('sp_tone')}">${SPROUTY_TONES.map(t => {
    const on = t === tone;
    return `<button type="button" role="radio" aria-checked="${on}" onclick="setSproutyTone('${t}')">
      <span class="sp-tone-name">${tr('sp_t_' + t)}</span>${withSample ? `<span class="sp-tone-sub">${tr(`sp_t_${t}_sub`)}</span>${on ? `<span class="sp-tone-sample">${escapeHtml(sproutyLine('salary', { amt: 3000 }, t))}</span>` : ''}` : ''}
    </button>`;
  }).join('')}</div>`;
}

function setSproutyTone(t) {
  setSproutyPref('tone', t);
  renderSproutyCard();
  if (currentPage === 'sprouty') renderSprouty();
}

function toggleSprouty(k) {
  // Turning him on from here counts as meeting him.
  if (!sproutyPrefs().intro) setSproutyPref('intro', true);
  const on = !sproutyPrefs()[k];
  if (k === 'react' && on) sproutyCheck(); // while still off: marks what happened meanwhile as seen
  setSproutyPref(k, on);
  if (k === 'react') sproutyCheck();
  renderSprouty();
}

function renderSprouty() {
  const p = sproutyPrefs();
  const row = k => `<div class="lock-row"><span class="you-row-label"><span>${tr('sp_' + k)}</span><span class="you-row-sub">${tr(`sp_${k}_sub`)}</span></span>
    <button type="button" class="switch" role="switch" aria-checked="${p[k]}" aria-label="${tr('sp_' + k)}" onclick="toggleSprouty('${k}')"><span class="knob"></span></button></div>`;
  document.getElementById('sprouty-body').innerHTML = `
    <div class="sp-hero">${sproutySvg('happy', { size: 96, idle: true })}</div>
    <div class="card you-card">${['home', 'react', 'recap', 'anim'].map(row).join('')}</div>
    <h2 class="you-section">${tr('sp_tone')}</h2>
    <div class="card you-group">${sproutyTonesHtml(p.tone, true)}</div>
    <p class="you-note">${tr('sp_note')}</p>`;
}
