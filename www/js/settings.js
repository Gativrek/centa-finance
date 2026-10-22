// settings.js — Primary & secondary currency, live FX rates, theme & accent
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Currency ─────────────────────────────────────────────
const CURRENCIES = [
  { code: 'BRL', locale: 'pt-BR', symbol: 'R$', label: 'Brazilian Real — R$' },
  { code: 'USD', locale: 'en-US', symbol: '$',  label: 'US Dollar — $' },
  { code: 'EUR', locale: 'en-IE', symbol: '€',  label: 'Euro — €' },
  { code: 'GBP', locale: 'en-GB', symbol: '£',  label: 'British Pound — £' },
  { code: 'CAD', locale: 'en-CA', symbol: 'C$', label: 'Canadian Dollar — C$' },
  { code: 'AUD', locale: 'en-AU', symbol: 'A$', label: 'Australian Dollar — A$' },
  { code: 'JPY', locale: 'ja-JP', symbol: '¥',  label: 'Japanese Yen — ¥' },
];
let appCurrency = localStorage.getItem(KEYS.currency) || 'BRL';
function currencyConf() { return CURRENCIES.find(c => c.code === appCurrency) || CURRENCIES[0]; }

function setCurrency(code) {
  appCurrency = code;
  localStorage.setItem(KEYS.currency, code);
  refreshRates(); // base changed → refetch
  renderPage(currentPage);
  renderDashboard();
}

// ── Secondary currency at live rates (Centa Pro) ─────────
// Shows an "≈ $X" line on the balance card. The only network call: fetching a
// public rate for the currency pair — no financial data ever leaves the device.
// Cached daily; works offline on the last fetched rate.
function secondaryCurrency() { return isPro() ? (localStorage.getItem(KEYS.secondaryCurrency) || '') : ''; }
function cachedRates() { try { return JSON.parse(localStorage.getItem(KEYS.rateCache) || 'null'); } catch { return null; } }

async function refreshRates() {
  if (!secondaryCurrency()) return;
  const base = appCurrency;
  const c = cachedRates();
  if (c && c.base === base && Date.now() - c.fetchedAt < 24 * 3600 * 1000) return; // fresh
  try {
    const r = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    if (!r.ok) throw new Error('rate-' + r.status);
    const d = await r.json();
    if (d.result !== 'success' || !d.rates) throw new Error('rate-bad');
    localStorage.setItem(KEYS.rateCache, JSON.stringify({ base, rates: d.rates, fetchedAt: Date.now() }));
    renderDashboard();
  } catch (e) { console.error('rate fetch failed', e); } // silent: keep last cache / no secondary line
}

function fmtSecondary(amount) {
  const sec = secondaryCurrency();
  if (!sec) return '';
  const c = cachedRates();
  if (!c || c.base !== appCurrency || !c.rates[sec]) return '';
  const cc = CURRENCIES.find(x => x.code === sec) || { locale: 'en-US', code: sec };
  return '≈ ' + new Intl.NumberFormat(cc.locale, { style: 'currency', currency: cc.code }).format(amount * c.rates[sec]);
}

function setSecondaryCurrency(code) {
  localStorage.setItem(KEYS.secondaryCurrency, code);
  refreshRates();
  renderDashboard();
}

function syncSecondaryCurrencyUI() {
  const sel = document.getElementById('setting-second-currency');
  if (!sel) return;
  sel.innerHTML = `<option value="">${tr('second_off')}</option>` +
    CURRENCIES.filter(c => c.code !== appCurrency).map(c => `<option value="${c.code}">${c.label}</option>`).join('');
  sel.value = isPro() ? (localStorage.getItem(KEYS.secondaryCurrency) || '') : '';
  const tag = document.getElementById('second-currency-pro-tag');
  if (tag) tag.classList.toggle('hide', isPro());
}

// ── Theme & accent ───────────────────────────────────────
// v4.0: new installs default to light; existing installs keep following the system
// (mirrored by the inline theme script in index.html).
let appTheme  = localStorage.getItem(KEYS.theme)  || (localStorage.getItem(KEYS.onboarded) ? 'system' : 'light');
let appAccent = localStorage.getItem(KEYS.accent) || 'indigo';

function resolveTheme() {
  return appTheme === 'system'
    ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : appTheme;
}

function applyTheme() {
  if (document.getElementById('sheet-cat') && document.getElementById('sheet-cat').classList.contains('open')) setTimeout(renderCatColors);
  document.documentElement.dataset.theme  = resolveTheme();
  document.documentElement.dataset.accent = appAccent;
  document.querySelectorAll('#theme-seg button').forEach(b => b.classList.toggle('active', b.dataset.themeMode === appTheme));
  document.querySelectorAll('.accent-dot').forEach(d => d.classList.toggle('active', d.dataset.a === appAccent));
  paintHomeBand();
  syncSystemBars();
}

// The Home band is the accent's big surface: a very dark shade of it in light theme, a
// very pale tint in dark theme. Mixed here (not with CSS color-mix) so the status bar
// can be given the same plain hex.
function paintHomeBand() {
  const band = document.getElementById('home-band');
  if (!band) return;
  const hex = h => h.replace('#', '').match(/../g).map(x => parseInt(x, 16));
  const accent = hex(getComputedStyle(band).getPropertyValue('--accent').trim()); // band's (inverse) shade
  const [base, amt] = resolveTheme() === 'dark' ? [[246, 247, 249], .12] : [[11, 13, 18], .2];
  band.style.setProperty('--bg', '#' + base.map((b, i) => Math.round(b + (accent[i] - b) * amt).toString(16).padStart(2, '0')).join(''));
}

// Match the browser/OS chrome to the theme: <meta name="theme-color"> on the web, and
// the Android status + navigation bars via the native SystemBars plugin. On Home, while
// the band is on screen, the status bar takes the band's (opposite-theme) colour.
let barsKey = '';
function statusOverBand() {
  const band = document.getElementById('home-band');
  return currentPage === 'dashboard' && !!band &&
    document.getElementById('page-dashboard').scrollTop < band.offsetHeight - 40;
}

function syncSystemBars(force = true) {
  const onBand = statusOverBand();
  const dark = resolveTheme() === 'dark';
  const key = `${onBand}|${dark}|${appAccent}`;
  if (!force && key === barsKey) return; // scroll calls: only when crossing the band edge
  barsKey = key;
  const css = getComputedStyle(document.documentElement);
  const bg  = css.getPropertyValue('--bg').trim();
  const nav = css.getPropertyValue('--nav-bg').trim();
  const status = onBand ? getComputedStyle(document.getElementById('home-band')).getPropertyValue('--bg').trim() : bg;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = status;
  const P = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.SystemBars;
  if (P && P.setColors) P.setColors({ status, nav, dark, statusDark: onBand ? !dark : dark }).catch(() => {});
}

function setTheme(mode) { appTheme = mode;  localStorage.setItem(KEYS.theme, mode); applyTheme(); }
function setAccent(a) {
  if (PRO_ACCENTS.includes(a) && !requirePro('themes')) return;
  appAccent = a;
  localStorage.setItem(KEYS.accent, a);
  applyTheme();
}


// ── You page ─────────────────────────────────────────────
// Profiles, support card, data actions and preferences live here (v4.0 replaces the
// utility drawer + settings sheet). The preference controls keep their old ids, so the
// wiring in boot.js / lock.js / pro.js is unchanged.
function renderYou() {
  updateProfileUI();
  syncProUI();
  const sub = document.getElementById('you-drive-sub');
  if (sub) sub.textContent = localStorage.getItem(KEYS.driveBackupOn) === '1' ? driveLastLabel() : '';
}

// Manage page: custom categories or cards & payment methods (opened from You).
let manageKind = 'categories';
function openManage(kind) {
  manageKind = kind === 'methods' ? 'methods' : 'categories';
  showPage('manage');
}

function renderManage() {
  document.getElementById('manage-title').textContent = tr(manageKind === 'methods' ? 'you_cards' : 'pt_categories');
  document.querySelectorAll('.manage-panel').forEach(p => { p.style.display = p.id === 'manage-' + manageKind ? '' : 'none'; });
  if (manageKind === 'methods') renderPaymentMethods(); else renderCategoryList();
}
