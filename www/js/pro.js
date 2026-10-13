// pro.js — Centa Pro entitlement (isPro/requirePro) + Play Billing purchase/restore
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Centa Pro ────────────────────────────────────────────
// Positioning: "donation with benefits" — no nag screens, no FOMO. The panel and
// the You-page support card are the only touchpoints (see docs/CENTA_PRO_SPEC.md).
// Entitlement source of truth will be Play Billing (M4); ft_pro is the offline cache.
const PRO_ACCENTS = ['ocean', 'sunset', 'grape', 'sky'];
// ⚠️ MUST be false for the Play Store build (Gabriel's decision) — the 7-tap
// About-version unlock is a free-Pro backdoor. Kept true only during dev, since
// real purchases can't be tested off Play. Gabriel gets Pro free via a Play
// Console license-tester account once the app is on the internal track.
const DEV_UNLOCK = true; // 7-tap toggle on the About version line

function isPro() { return localStorage.getItem(KEYS.pro) === '1'; }

function requirePro(featureKey) {
  if (isPro()) return true;
  openProPanel(featureKey);
  return false;
}

function openProPanel(highlightKey) {
  syncProUI();
  document.querySelectorAll('.pro-feature').forEach(r => r.classList.toggle('hl', r.dataset.pro === highlightKey));
  openSheet('sheet-pro');
}

function proThemesTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  showPage('you');
  document.getElementById('you-appearance').scrollIntoView({ block: 'center' });
}

function proPdfTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  exportPDF();
}

// ── Play Billing (direct, no third party) ────────────────
// isPro() still reads the ft_pro cache (offline-safe, never revoked offline).
// Billing.queryOwned() syncs the cache from Play; buy/restore go through it.
function billingPlugin() { return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Billing) || null; }
let _proPrice = '';

async function initBilling() {
  const B = billingPlugin();
  if (!B) return; // web / non-Play build: CTAs fall back to the "soon" message
  try {
    const info = await B.initialize();
    if (info && info.available && info.price) { _proPrice = info.price; updateProPrice(); }
  } catch (e) { console.error('billing init', e); }
  try {
    const owned = await B.queryOwned();
    if (owned && owned.owned && !isPro()) { localStorage.setItem(KEYS.pro, '1'); syncProUI(); }
  } catch (e) { console.error('billing queryOwned', e); }
}

function updateProPrice() {
  const btn = document.querySelector('#pro-cta-wrap .btn');
  if (btn && _proPrice) btn.textContent = tr('pro_cta') + ' · ' + _proPrice;
}

async function buyPro() {
  const B = billingPlugin();
  if (!B) { showToast(tr('pro_cta_soon')); return; } // not a Play build
  try {
    const r = await B.purchase();
    if (r && r.owned) {
      localStorage.setItem(KEYS.pro, '1');
      syncProUI();
      closeSheet('sheet-pro');
      showToast(tr('toast_pro_thanks'));
    }
  } catch (e) {
    const msg = (e && e.message ? e.message : '').toLowerCase();
    if (msg.includes('cancel')) return; // user backed out — no toast
    console.error('purchase failed', e);
    showToast(tr('toast_pro_fail'));
  }
}

async function restorePro() {
  const B = billingPlugin();
  if (!B) { showToast(tr('pro_cta_soon')); return; }
  try {
    const r = await B.queryOwned();
    if (r && r.owned) { localStorage.setItem(KEYS.pro, '1'); syncProUI(); showToast(tr('toast_pro_restored')); }
    else showToast(tr('toast_pro_none'));
  } catch (e) { console.error('restore failed', e); showToast(tr('toast_pro_fail')); }
}

function syncProUI() {
  const pro = isPro();
  const youBody = document.getElementById('you-pro-body');
  const youBtn  = document.getElementById('you-pro-btn');
  if (youBody) youBody.textContent = tr(pro ? 'you_pro_thanks' : 'you_support_body');
  if (youBtn)  youBtn.textContent  = tr(pro ? 'you_pro_see' : 'pro_cta');
  document.getElementById('pro-cta-wrap').style.display = pro ? 'none' : 'block';
  document.getElementById('pro-unlocked-badge').style.display = pro ? 'block' : 'none';
  document.querySelectorAll('.accent-dot').forEach(d => d.classList.toggle('locked', !pro && PRO_ACCENTS.includes(d.dataset.a)));
  // If entitlement goes away while a premium accent is active, fall back gracefully
  if (!pro && PRO_ACCENTS.includes(appAccent)) {
    appAccent = 'indigo';
    localStorage.setItem(KEYS.accent, 'indigo');
    applyTheme();
  }
  syncRolloverUI();
  renderPaymentMethods();
  rebuildMethodSelects();
  syncSecondaryCurrencyUI();
}

let _devTapCount = 0, _devTapAt = 0;
function devProTap() {
  if (!DEV_UNLOCK) return;
  const now = Date.now();
  if (now - _devTapAt > 1500) _devTapCount = 0;
  _devTapAt = now;
  if (++_devTapCount < 7) return;
  _devTapCount = 0;
  const on = !isPro();
  localStorage.setItem(KEYS.pro, on ? '1' : '0');
  syncProUI();
  renderBudgets();
  renderDashboard();
  showToast(tr(on ? 'toast_pro_dev_on' : 'toast_pro_dev_off'));
}

