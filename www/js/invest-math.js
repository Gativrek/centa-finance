// invest-math.js — Investments: what each one is worth, what it earned, and the CDI
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// An investment (state.investments, per profile):
//   { id, name, type, track: 'cdi' | 'manual', pct, opening, readings: [{ date, value, at }] }
//   opening:  money put in that has no entry in Centa
//   readings: values the user typed (what the bank shows). The latest one always wins.
// Money moved later are ordinary transactions linked by `invId`: savings in 'invest' are
// deposits, income in 'redeem' are withdrawals. `invAt` is when a link was made, to order
// it against a reading typed on the same day. So editing or deleting an entry in Activity
// is reflected here, and the balance never depends on an investment's value.
//
//   earned = worth now − (put in − taken out)
//
// CDI ones grow between readings: each business day pays the day's CDI × the percentage,
// compounded. It is a known rule, not a forecast; a new reading just moves the start.

function investOn() { return !!(state.meta && state.meta.invest); }
function investById(id) { return state.investments.find(i => i.id === id); }

// ── Business days (national bank holidays) ───────────────
const bankHolidayCache = {};
function bankHolidays(year) {
  if (bankHolidayCache[year]) return bankHolidayCache[year];
  // Easter (anonymous Gregorian algorithm)
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  const easter = `${year}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String(n % 31 + 1).padStart(2, '0')}`;
  const fixed = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '12-25'];
  if (year >= 2024) fixed.push('11-20');
  // Carnival Monday and Tuesday, Good Friday, Corpus Christi
  return bankHolidayCache[year] = new Set([...fixed.map(d => `${year}-${d}`), ...[-48, -47, -2, 60].map(k => isoShift(easter, k))]);
}
function isBusinessDay(iso) {
  const wd = new Date(iso + 'T12:00:00').getDay();
  return wd !== 0 && wd !== 6 && !bankHolidays(+iso.slice(0, 4)).has(iso);
}

// ── CDI rate (this phone, not in backups) ────────────────
// { auto, steps, manual, at }: steps/manual = [{ d, r }], % a year in force from day d.
function cdiStore() {
  let c = {};
  try { c = JSON.parse(localStorage.getItem(KEYS.cdi)) || {}; } catch (e) { /* start over */ }
  return { auto: true, steps: [], manual: [], at: 0, ...c };
}
function saveCdi(c) { localStorage.setItem(KEYS.cdi, JSON.stringify(c)); }
function cdiSteps() { const c = cdiStore(); return c.auto ? c.steps : c.manual; }
function cdiOn(iso, steps = cdiSteps()) {
  let r = steps.length ? steps[0].r : null;
  for (const s of steps) { if (s.d > iso) break; r = s.r; }
  return r;
}

// Banco Central rows ([{ data: 'dd/mm/yyyy', valor: '13.65' }]) → rate changes only.
function cdiParse(rows) {
  const out = [];
  (Array.isArray(rows) ? rows : []).forEach(x => {
    const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(x && x.data), r = parseFloat(x && x.valor);
    if (!m || !(r >= 0 && r < 100)) return;
    if (!out.length || out[out.length - 1].r !== r) out.push({ d: `${m[3]}-${m[2]}-${m[1]}`, r });
  });
  return out;
}

// Once a day, only while something uses it. The request is the same for everybody (the
// published rate since January of last year): nothing about the user goes in it.
async function refreshCdi(needed = investOn() && state.investments.some(i => i.track === 'cdi')) {
  const c = cdiStore();
  if (!needed || !c.auto || (c.steps.length && isoDate(new Date(c.at)) === todayIso())) return;
  try {
    const year = new Date().getFullYear();
    const res = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados?formato=json&dataInicial=01/01/${year - 1}&dataFinal=31/12/${year}`);
    if (!res.ok) throw new Error('cdi-' + res.status);
    const fresh = cdiParse(await res.json());
    if (!fresh.length) throw new Error('cdi-empty');
    const now = cdiStore(); // may have changed meanwhile
    saveCdi({ ...now, steps: [...now.steps.filter(s => s.d < fresh[0].d), ...fresh], at: Date.now() });
    if (['budgets', 'invest'].includes(currentPage)) renderPage(currentPage);
    if (investSheetOpen()) renderIvRate();
  } catch (e) { console.error('cdi fetch failed', e); } // keep the last rate
}

function setManualCdi(r) {
  const c = cdiStore(), today = todayIso();
  const past = c.manual.filter(s => s.d < today);
  saveCdi({ ...c, manual: [...past, { d: past.length ? today : '2000-01-01', r }] }); // the first one covers the past too
}

// ── Values ───────────────────────────────────────────────
function lastReading(inv) {
  return inv.readings.reduce((a, r) => (!a || r.date > a.date || (r.date === a.date && r.at >= a.at) ? r : a), null) || { date: todayIso(), value: 0, at: 0 };
}

// Linked money, + in and − out, up to today: [{ date, amt, at }].
function investFlows(inv) {
  const today = todayIso();
  return state.transactions
    .filter(t => t.invId === inv.id && t.date <= today && (t.type === 'savings' || t.type === 'income'))
    .map(t => ({ date: t.date, amt: t.type === 'income' ? -t.amount : t.amount, at: t.invAt || 0 }));
}
// Not part of the reading yet: dated after it, or logged after it on the same day.
function flowsAfter(inv, r) {
  return investFlows(inv).filter(f => f.date > r.date || (f.date === r.date && f.at > r.at));
}

// Worth today: last reading + money moved since + CDI growth (when it follows the CDI).
function investValue(inv) {
  const r = lastReading(inv), today = todayIso();
  const flows = flowsAfter(inv, r);
  const steps = inv.track === 'cdi' ? cdiSteps() : [];
  if (!steps.length) return Math.max(0, flows.reduce((v, f) => v + f.amt, r.value));
  const byDay = {};
  flows.forEach(f => { byDay[f.date] = (byDay[f.date] || 0) + f.amt; });
  let v = r.value;
  for (let d = r.date; d <= today; d = isoShift(d, 1)) {
    if (byDay[d]) v = Math.max(0, v + byDay[d]);
    if (d < today && isBusinessDay(d)) v *= 1 + (Math.pow(1 + cdiOn(d, steps) / 100, 1 / 252) - 1) * inv.pct / 100;
  }
  return v;
}

function investApplied(inv) { return inv.opening + investFlows(inv).reduce((s, f) => s + f.amt, 0); }
function investGain(inv) { return investValue(inv) - investApplied(inv); }
// Earnings as a share of everything ever put in; null when that isn't meaningful.
function investGainPct(list) {
  const put = list.reduce((s, inv) => s + Math.max(inv.opening, 0) + investFlows(inv).reduce((a, f) => a + Math.max(f.amt, 0), 0), 0);
  return put > 0 ? list.reduce((s, inv) => s + investGain(inv), 0) / put * 100 : null;
}
function investAge(inv) { return daysBetween(lastReading(inv).date, todayIso()); }
function investStale(inv) { return investAge(inv) > (inv.track === 'cdi' ? 60 : 30); }

function addReading(inv, value) {
  const today = todayIso();
  inv.readings = [...inv.readings.filter(r => r.date !== today), { date: today, value, at: Date.now() }];
}

// What a typed value says about the CDI estimate:
//   gap: too far off to be interest, so an entry is probably missing
//   pct: the percentage it really paid (null when there is too little to tell)
function investCheck(inv, value) {
  const r = lastReading(inv), est = investValue(inv);
  const base = Math.max(0, flowsAfter(inv, r).reduce((v, f) => v + f.amt, r.value));
  const out = { est, diff: value - est, since: r.date, earned: value - base, gap: false, pct: null };
  // Typed again on the same day: fixing a typo, nothing to ask.
  if (inv.track !== 'cdi' || !cdiSteps().length || r.date === todayIso()) return out;
  const expected = est - base;
  // Taxes can eat most of a short stay's interest, but nothing pays 1.5× its own rate.
  out.gap = out.diff > Math.max(expected * .5, est * .01, 1) || out.diff < -Math.max(expected * 1.01, est * .01, 1);
  if (!out.gap && expected >= 1 && out.earned > 0 && daysBetween(r.date, todayIso()) >= 7) {
    const pct = Math.round(inv.pct * out.earned / expected);
    if (pct >= 1 && pct !== Math.round(inv.pct)) out.pct = pct;
  }
  return out;
}

// ── Money already logged under Savings › Investments ─────
// Entries not tied to any investment (or to one since removed). 'none' = the user chose
// to leave it out.
function investPool() {
  const today = todayIso();
  return state.transactions.filter(t => t.type === 'savings' && t.category === 'invest' && t.invId !== 'none' && !investById(t.invId) && t.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}
function sumAmounts(txs) { return txs.reduce((s, t) => s + t.amount, 0); }

// For a new investment: the logged entries that fit inside what the user says was put in.
function poolWithin(amount) {
  let left = Math.round(amount * 100);
  return investPool().filter(t => { const c = Math.round(t.amount * 100); if (c > left) return false; left -= c; return true; });
}

// What the investments received per month of this year: 12 numbers.
function investedByMonth() {
  const y = String(new Date().getFullYear()), out = Array(12).fill(0), today = todayIso();
  state.transactions.forEach(t => {
    if (t.type === 'savings' && t.category === 'invest' && t.date.startsWith(y) && t.date <= today) out[+t.date.slice(5, 7) - 1] += t.amount;
  });
  return out;
}

// Income that is really money coming back from an investment, kept apart from earnings.
function redeemed(txs) { return sumAmounts(txs.filter(t => t.type === 'income' && t.category === 'redeem')); }
