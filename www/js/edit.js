// edit.js — Icon picker, edit helpers (duplicate / move to profile), onboarding
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Icon Picker ──────────────────────────────────────────
// Renders `set` (icon names from icons.js) as a grid of buttons into #pickerId and
// keeps the hidden input #hiddenInputId holding the chosen icon name.
const iconPickerHooks = {}; // pickerId → called with the chosen icon

function initIconPicker(pickerId, hiddenInputId, set, onChange) {
  const picker = document.getElementById(pickerId);
  if (onChange) iconPickerHooks[pickerId] = onChange;
  picker.innerHTML = set.map(name =>
    `<button type="button" class="icon-btn" data-icon="${name}" aria-label="${name}" aria-pressed="false">${iconSvg(name, 22)}</button>`).join('');
  picker.querySelectorAll('.icon-btn').forEach(btn =>
    btn.addEventListener('click', () => setIconPicker(pickerId, hiddenInputId, btn.dataset.icon)));
  resetIconPicker(pickerId, hiddenInputId);
}

function resetIconPicker(pickerId, hiddenInputId) {
  const first = document.querySelector(`#${pickerId} .icon-btn`);
  setIconPicker(pickerId, hiddenInputId, first ? first.dataset.icon : '');
}

// Select a specific icon (for edit flows); highlights it if present.
function setIconPicker(pickerId, hiddenInputId, icon) {
  document.querySelectorAll(`#${pickerId} .icon-btn`).forEach(b => {
    const on = b.dataset.icon === icon;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.getElementById(hiddenInputId).value = icon;
  if (iconPickerHooks[pickerId]) iconPickerHooks[pickerId](icon);
}

// ── Edit Transaction ─────────────────────────────────────
// Editing happens in the entry sheet (entry.js); this name is kept for existing callers.
function openEditModal(id) { openEntry(id); }

// Duplicate the transaction being edited: a fresh copy (new id, today's date) so
// repeat purchases are one tap. Opens the copy for immediate tweaking.
function duplicateTx() {
  const tx = state.transactions.find(t => t.id === entry.id);
  if (!tx) return;
  const copy = { ...tx, id: uid(), date: todayIso() };
  delete copy.recurringId; // a manual copy isn't an auto-billed subscription charge
  if (copy.invId) copy.invAt = Date.now(); // new money in the same investment
  delete copy.installment; // nor one month of an installment purchase
  state.transactions.push(copy);
  save();
  closeEntry();
  renderPage(currentPage);
  showToast(tr('toast_tx_duplicated'), null, 'happy');
  openEntry(copy.id);
}

// Move the edited transaction into another profile's data set. The other profile
// isn't loaded in memory, so we write straight to its namespaced store.
function moveTxToProfile(targetId) {
  if (!entry.id || targetId === activeProfileId()) return;
  const idx = state.transactions.findIndex(t => t.id === entry.id);
  if (idx < 0) return;
  const tx = state.transactions[idx];
  delete tx.invId; // investments belong to their profile
  delete tx.invAt;
  const key = storeKey('transactions', targetId);
  const targetTxs = JSON.parse(localStorage.getItem(key) || '[]');
  targetTxs.push(tx);
  localStorage.setItem(key, JSON.stringify(targetTxs));
  state.transactions.splice(idx, 1); // remove from the active profile
  save();
  closeEntry();
  renderPage(currentPage);
  renderDashboard();
  const p = getProfiles().find(x => x.id === targetId);
  showToast(tr('toast_tx_moved', { name: p ? p.name : '' }));
}


// ── Onboarding ───────────────────────────────────────────
// Three short steps, all skippable: 1 welcome · 2 language + currency · 3 set up the
// month (starting balance, paycheck, common bills — each opens the Plan sheet on top).
let onbStep = 1;

function onboardingOpen() { return document.getElementById('onboarding-overlay').style.display === 'flex'; }

function checkOnboarding() {
  if (localStorage.getItem(KEYS.onboarded)) return;
  document.getElementById('onboarding-overlay').style.display = 'flex';
  onbGo(1);
}

function onbGo(n) {
  onbStep = n;
  // Step 2 starts with the currency of the phone's region picked (and saved).
  if (n === 2 && !localStorage.getItem(KEYS.currency)) setCurrency(guessCurrency());
  document.querySelectorAll('.onb-step').forEach(el => el.classList.toggle('active', el.id === 'onb-' + n));
  document.querySelectorAll('#onb-dots i').forEach((d, i) => d.classList.toggle('on', i === n - 1));
  renderOnboarding();
  document.getElementById('onboarding-overlay').scrollTop = 0;
}

// Android back inside onboarding: close what's on top, else step back; false on step 1.
function onbBack() {
  if (planSheetOpen()) { if (ps.picker) closePsPicker(); else closePlanSheet(); return true; }
  if (onbStep > 1) { onbGo(onbStep - 1); return true; }
  return false;
}

const EUROZONE = ['AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK'];
function guessCurrency() {
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  const region = (nav.split('-')[1] || '').toUpperCase();
  const byRegion = { BR: 'BRL', US: 'USD', GB: 'GBP', CA: 'CAD', AU: 'AUD', JP: 'JPY' };
  if (byRegion[region]) return byRegion[region];
  if (EUROZONE.includes(region)) return 'EUR';
  if (/^ja/i.test(nav)) return 'JPY';
  return /^pt/i.test(nav) || appLang === 'pt' ? 'BRL' : 'USD';
}

// Quick bills offered on step 3: [en, pt, icon, category].
const ONB_BILLS = [
  ['Rent', 'Aluguel', 'home', 'housing'], ['Electricity', 'Luz', 'bolt', 'utilities'],
  ['Internet', 'Internet', 'wifi', 'utilities'], ['Phone', 'Celular', 'phone', 'utilities'],
  ['Streaming', 'Streaming', 'tv', 'entertainment'], ['Gym', 'Academia', 'dumbbell', 'healthcare'],
];
// A quick bill counts as added when a bill with either of its names exists.
function onbBillFor(b) {
  return state.recurring.find(r => recType(r) === 'expense' && [b[0], b[1]].some(n => n.toLowerCase() === (r.name || '').trim().toLowerCase()));
}

function renderOnboarding() {
  if (!onboardingOpen()) return;
  if (onbStep === 2) {
    document.getElementById('onb-langs').innerHTML = [['en', 'English'], ['pt', 'Português (BR)']].map(([code, label]) =>
      pickRow(appLang === code, `onbLang('${code}')`, '', label)).join('');
    document.getElementById('onb-currs').innerHTML = CURRENCIES.map(c =>
      pickRow(appCurrency === c.code, `onbCurrency('${c.code}')`, `<span class="pick-lead">${c.symbol}</span>`, escapeHtml(c.label.split(' — ')[0]))).join('');
  }
  if (onbStep === 3) {
    const pay = state.recurring.find(r => recType(r) === 'income');
    const hasOpening = !!state.meta && state.meta.openingBalance != null;
    const row = (onclick, ico, label, value, set) => `<button type="button" class="entry-field" onclick="${onclick}">
      <span class="entry-f-ico${set ? ' onb-set' : ''}">${iconSvg(set ? 'check' : ico, 18)}</span>
      <span class="entry-f-text"><span class="entry-f-label">${label}</span><span class="entry-f-value${set ? '' : ' onb-unset'}">${value}</span></span>
      <span class="entry-f-chev">${iconSvg('chev', 16)}</span></button>`;
    const payValue = pay ? `${fmt(pay.amount)} · ${recFreq(pay) === 'monthly' ? tr('ps_day_each_month', { d: pay.dayOfMonth }) : tr('freq_' + recFreq(pay))}` : tr('onb_not_set');
    document.getElementById('onb-money').innerHTML =
      row('openOpeningSheet()', 'coins', tr('onb_balance_q'), hasOpening ? fmt(openingBalance()) : tr('onb_not_set'), hasOpening) +
      row(pay ? `openEditRecurring('${pay.id}')` : `openRecSheet({ type: 'income', name: tr('ph_income') })`, 'briefcase', tr('onb_paycheck'), escapeHtml(payValue), !!pay);
    document.getElementById('onb-bills').innerHTML = ONB_BILLS.map(b => {
      const r = onbBillFor(b);
      const name = appLang === 'pt' ? b[1] : b[0];
      const open = r ? `openEditRecurring('${r.id}')` : `openRecSheet({ name: '${name}', icon: '${b[2]}', cat: '${b[3]}' })`;
      return `<button type="button" class="cat-chip${r ? ' active' : ''}" aria-pressed="${!!r}" onclick="${open}">
        <span class="cat-chip-ico">${iconSvg(r ? 'check' : b[2], 20)}</span>
        <span class="cat-chip-label">${escapeHtml(name)}</span>${r ? `<small class="onb-bill-amt">${fmtWhole(r.amount)}</small>` : ''}</button>`;
    }).join('');
    const any = hasOpening || !!pay || ONB_BILLS.some(onbBillFor);
    document.getElementById('onb-done').textContent = tr(any ? 'onb_done' : 'onb_skip');
  }
}

function onbLang(code) { setLang(code); renderOnboarding(); }
function onbCurrency(code) { setCurrency(code); renderOnboarding(); }

function dismissOnboarding() {
  localStorage.setItem(KEYS.onboarded, '1');
  if (!localStorage.getItem(KEYS.lang)) localStorage.setItem(KEYS.lang, appLang);
  // The story starts today (unless a starting balance already set its own date).
  if (!state.meta || !state.meta.startDate) { state.meta = { ...(state.meta || {}), startDate: isoDate(new Date()) }; save(); }
  document.getElementById('onboarding-overlay').style.display = 'none';
  renderPage(currentPage);
}

