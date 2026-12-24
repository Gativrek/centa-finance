// transactions.js — Transactions page (list, calendar, search, delete) + file saving
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Transactions Page ────────────────────────────────────
let txFilter = 'all';
let calSelectedDay = null; // ISO date picked on the heat calendar (filters the list)
let txSearch = ''; // free-text search; when set, results span ALL months

function onTxSearch(q) {
  txSearch = q.trim();
  renderTransactions();
}

// True if a transaction matches the current search text (category, notes, method, amount).
function txMatchesSearch(t, needle) {
  const cat = catInfo(t.category);
  const mi  = methodInfo(t.method);
  const hay = [cat.label, t.notes || '', mi ? mi.name : '', String(t.amount)].join(' ').toLowerCase();
  return hay.includes(needle);
}

// Atividade: month header, spending heat calendar, then the (filtered) list by day.
function renderTransactions() {
  const ym = state.currentMonth;
  const monthTxs = txForMonth(ym);
  document.getElementById('tx-month-label').textContent =
    `${capFirst(monthLabel(ym))} · ${tr(monthTxs.length === 1 ? 'n_tx_one' : 'n_tx', { n: monthTxs.length })}`;
  if (calSelectedDay && !calSelectedDay.startsWith(ym)) calSelectedDay = null;

  // Search spans all months; without it we stay scoped to the current month.
  const searching = txSearch.length > 0;
  document.getElementById('tx-heat').style.display = searching ? 'none' : '';
  if (!searching) renderHeat(monthTxs);

  let list = searching ? [...state.transactions] : monthTxs;
  if (txFilter !== 'all') list = list.filter(t => t.type === txFilter);
  if (!searching && calSelectedDay) list = list.filter(t => t.date === calSelectedDay);
  if (searching) {
    const needle = txSearch.toLowerCase();
    list = list.filter(t => txMatchesSearch(t, needle));
  }
  list.sort((a, b) => b.date.localeCompare(a.date));

  const hint = document.getElementById('tx-search-hint');
  hint.style.display = searching ? '' : 'none';
  if (searching) hint.textContent = tr('search_results', { n: list.length });

  const emptyKey = searching ? 'no_tx_found' : calSelectedDay ? 'no_transactions' : 'no_tx_month';
  document.getElementById('tx-list').innerHTML = list.length ? groupedTxHtml(list, { swipe: true }) : `<div class="list-empty">${tr(emptyKey)}</div>`;

  document.querySelectorAll('.filter-chip').forEach(chip => {
    const on = chip.dataset.filter === txFilter;
    chip.classList.toggle('active', on);
    chip.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

// Heat calendar: each day shaded by how much was spent (quartiles of the month's
// spending days), today ringed, future days dimmed. Tapping a day filters the list.
function renderHeat(txs) {
  const ym = state.currentMonth;
  const [y, m] = ym.split('-').map(Number);
  const pos = monthPosition(ym);
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => { const d = +t.date.slice(8, 10); spent[d] = (spent[d] || 0) + t.amount; });
  const sorted = Object.values(spent).filter(v => v > 0).sort((a, b) => a - b);
  const level = v => {
    if (!v) return 0;
    const rank = sorted.indexOf(v) / Math.max(sorted.length - 1, 1);
    return rank < .25 ? 1 : rank < .5 ? 2 : rank < .75 ? 3 : 4;
  };
  const today = todayIso();
  const lead = new Date(y, m - 1, 1).getDay();
  const mask = v => balanceHidden ? '••••••' : v;
  let cells = '<span></span>'.repeat(lead);
  for (let d = 1; d <= pos.days; d++) {
    const iso = `${ym}-${String(d).padStart(2, '0')}`;
    const future = iso > today;
    const lv = future ? 0 : level(spent[d] || 0);
    const cls = ['heat-day', 'lv' + lv, future ? 'future' : '', iso === today ? 'today' : '', iso === calSelectedDay ? 'sel' : ''].filter(Boolean).join(' ');
    const label = new Date(y, m - 1, d).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' }) +
      (future ? '' : ' · ' + mask(fmt(spent[d] || 0)));
    cells += `<button type="button" class="${cls}" ${future ? 'disabled' : `onclick="selectCalDay('${iso}')"`} aria-label="${label}" aria-pressed="${iso === calSelectedDay}">${d}</button>`;
  }
  const weekdays = ['cal_sun', 'cal_mon', 'cal_tue', 'cal_wed', 'cal_thu', 'cal_fri', 'cal_sat'].map(k => `<span>${tr(k).charAt(0)}</span>`).join('');
  const sel = calSelectedDay
    ? `<span>${tr('showing_day', { day: entryDateLabel(calSelectedDay), amt: mask('−' + fmt(spent[+calSelectedDay.slice(8, 10)] || 0)) })}</span>
       <button type="button" class="chip heat-clear" onclick="selectCalDay(null)">${tr('clear')}</button>`
    : '';
  document.getElementById('tx-heat').innerHTML = `
    <div class="heat-top"><h2>${tr('daily_spending')}</h2>
      <span class="heat-legend" aria-hidden="true">${tr('heat_less')}<i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><i class="lv4"></i>${tr('heat_more')}</span></div>
    <div class="heat-week" aria-hidden="true">${weekdays}</div>
    <div class="heat-grid">${cells}</div>
    ${sel ? `<div class="heat-sel">${sel}</div>` : ''}`;
}

// ── Swipe-to-reveal row actions ──────────────────────────
// Pointer events cover touch and mouse; .swipe-front has touch-action: pan-y so vertical
// scrolling stays native and only horizontal drags reach us.
const SWIPE_W = 168; // 3 × 56px action buttons

function setSwipe(wrap, open) {
  const front = wrap.querySelector('.swipe-front');
  front.style.transition = '';
  front.style.transform = open ? `translateX(-${SWIPE_W}px)` : '';
  wrap.classList.toggle('open', open);
}

function closeOpenSwipes(except) {
  document.querySelectorAll('.swipe.open').forEach(w => { if (w !== except) setSwipe(w, false); });
}

function initSwipe(container) {
  let drag = null, suppressClick = false;
  container.addEventListener('pointerdown', e => {
    const front = e.target.closest('.swipe-front');
    if (!front) return;
    const wrap = front.parentElement;
    closeOpenSwipes(wrap);
    drag = { front, wrap, x: e.clientX, y: e.clientY, base: wrap.classList.contains('open') ? -SWIPE_W : 0, dx: 0, active: false, id: e.pointerId };
  });
  container.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const mx = e.clientX - drag.x, my = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { drag = null; return; }
      if (Math.abs(mx) < 10) return;
      drag.active = true;
      drag.front.style.transition = 'none';
      try { drag.front.setPointerCapture(e.pointerId); } catch (err) {}
    }
    drag.dx = Math.min(0, Math.max(-SWIPE_W, drag.base + mx));
    drag.front.style.transform = `translateX(${drag.dx}px)`;
  });
  const end = () => {
    if (!drag) return;
    if (drag.active) { setSwipe(drag.wrap, drag.dx < -SWIPE_W / 2); suppressClick = true; }
    drag = null;
  };
  container.addEventListener('pointerup', end);
  container.addEventListener('pointercancel', end);
  // A drag must not also "click" the row; tapping an open row just closes it.
  container.addEventListener('click', e => {
    const front = e.target.closest('.swipe-front');
    if (suppressClick || (front && front.parentElement.classList.contains('open'))) {
      if (front && !suppressClick) setSwipe(front.parentElement, false);
      suppressClick = false;
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
}

function swipeAction(kind, id) {
  if (kind === 'edit') { openEntry(id); return; }
  if (kind === 'del') { deleteTx(id); return; }
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  const copy = { ...tx, id: uid(), date: todayIso() };
  delete copy.recurringId;
  if (copy.invId) copy.invAt = Date.now();
  state.transactions.push(copy);
  save();
  renderPage(currentPage);
  showToast(tr('toast_tx_duplicated'), null, 'happy');
}

function selectCalDay(iso) {
  calSelectedDay = iso && calSelectedDay !== iso ? iso : null;
  renderTransactions();
}

let _deletedTx = null;

// Deleting one installment deletes the whole purchase (all its months); Undo restores all.
function deleteTx(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  const group = tx.installment && tx.installment.group;
  const gone = group ? state.transactions.filter(t => t.installment && t.installment.group === group) : [tx];
  _deletedTx = gone;
  state.transactions = state.transactions.filter(t => !gone.includes(t));
  save();
  renderTransactions();
  renderPage('dashboard');
  const c = catInfo(tx.category);
  showToast(gone.length > 1 ? tr('toast_inst_deleted', { n: gone.length }) : tr('toast_tx_deleted', { name: c.label }), () => {
    if (!_deletedTx) return;
    state.transactions.push(..._deletedTx);
    _deletedTx = null;
    save();
    renderPage(currentPage);
    showToast(tr('toast_restored'));
  });
}

// Save a file so it works both in the native app (Share sheet → Drive/Files/
// email) and in the browser (download). The old <a download> blob trick is a
// silent no-op inside the Android WebView.
// NOTE: no-bundler app — native plugins live on Capacitor.Plugins.<Name>;
// the injected bridge has no registerPlugin() (that's an @capacitor/core export).
function nativeFileApi() {
  const P = window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform() && Capacitor.Plugins;
  if (!(P && P.Share && P.Filesystem)) return null;
  return { Share: P.Share, Filesystem: P.Filesystem };
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

// Export destination: 'share' (Share sheet, default) or 'device' (SAF folder picker).
function exportMode() { return localStorage.getItem(KEYS.exportMode) || 'share'; }

async function saveFile(fileName, content, mime, isBase64) {
  holdLock(); // the picker / share sheet takes us to the background
  try { return await saveFileNow(fileName, content, mime, isBase64); } finally { releaseLock(); }
}

async function saveFileNow(fileName, content, mime, isBase64) {
  const isNative = window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform();
  const P = (window.Capacitor && Capacitor.Plugins) || {};

  // "Save to device": Android SAF picker — user chooses folder + name, file lands there.
  if (isNative && exportMode() === 'device' && P.FileSaver) {
    try {
      await P.FileSaver.saveFile({ fileName, mimeType: mime, data: isBase64 ? content : utf8ToBase64(content) });
      return true;
    } catch (e) {
      const msg = (e && e.message ? e.message : '').toLowerCase();
      if (msg.includes('cancel')) return false; // user backed out of the picker — no success toast
      console.error('save-to-device failed', e);
      // fall through to the Share sheet as a fallback
    }
  }

  const native = nativeFileApi();
  if (native) {
    try {
      // Filesystem treats data as base64 when no encoding is given (binary files, e.g. PDF)
      const opts = { path: fileName, data: content, directory: 'CACHE' };
      if (!isBase64) opts.encoding = 'utf8';
      await native.Filesystem.writeFile(opts);
      const { uri } = await native.Filesystem.getUri({ path: fileName, directory: 'CACHE' });
      await native.Share.share({ title: fileName, url: uri, dialogTitle: fileName });
      return true;
    } catch (e) {
      const msg = (e && e.message ? e.message : '').toLowerCase();
      if (msg.includes('cancel')) return true; // user dismissed the share sheet
      console.error('Share/export failed', e);
      return false;
    }
  }

  const data = isBase64 ? Uint8Array.from(atob(content), c => c.charCodeAt(0)) : content;
  const blob = new Blob([data], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = fileName; a.click();
  URL.revokeObjectURL(url);
  return true;
}

async function exportCSV() {
  const txs = txForMonth(state.currentMonth);
  if (!txs.length) { showToast(tr('toast_no_export'), null, 'pensive'); return; }
  const rows = [[tr('csv_date'), tr('csv_type'), tr('csv_category'), tr('csv_amount'), tr('csv_notes')]];
  txs.forEach(t => {
    const c = catInfo(t.category);
    rows.push([t.date, t.type, c.label, t.amount.toFixed(2), `"${(t.notes||'').replace(/"/g,'""')}"`]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  await saveFile(`finance-${state.currentMonth}.csv`, csv, 'text/csv');
}

