// boot.js — App bootstrap — the single DOMContentLoaded init. MUST load last.
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Boot ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  ensureProfiles();   // seed the default profile before first load
  load();
  autoAddRecurring(); // auto-insert this month's subscriptions
  initAddPage();

  // Profiles: switcher form + icon picker + header/You chips
  document.getElementById('profile-form').onsubmit = addProfileFromForm;
  initIconPicker('prof-icon-picker', 'prof-icon', PROFILE_ICON_SET);
  updateProfileUI();

  // Nav
  document.querySelectorAll('nav button[data-page]').forEach(btn => {
    btn.addEventListener('click', () => showPage(btn.dataset.page));
  });
  // Center nav slot: add a transaction
  document.getElementById('nav-add-btn').addEventListener('click', () => showPage('add'));

  // View tabs (List / Calendar)
  document.getElementById('view-list-btn').addEventListener('click', () => setTxView('list'));
  document.getElementById('view-cal-btn').addEventListener('click',  () => setTxView('calendar'));

  // Filter chips
  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => { txFilter = chip.dataset.filter; renderTransactions(); });
  });

  // Goal form
  document.getElementById('goal-form').onsubmit = addGoal;
  initGoalAmountInput();
  initIconPicker('goal-icon-picker', 'goal-icon', GOAL_ICON_SET);

  // Edit modal
  document.getElementById('edit-expense-btn').onclick = () => setEditType('expense');
  document.getElementById('edit-income-btn').onclick  = () => setEditType('income');
  document.getElementById('edit-savings-btn').onclick = () => setEditType('savings');
  initEditAmountInput();

  // Category form
  document.getElementById('cat-form').onsubmit = addCategory;
  initIconPicker('cat-icon-picker', 'cat-icon', CAT_ICON_SET);

  // Recurring / Subscriptions form
  document.getElementById('recurring-form').onsubmit = submitRecurring;
  initRecurringAmountInput();
  initIconPicker('rec-icon-picker', 'rec-icon', REC_ICON_SET);
  rebuildRecCategory();
  populateRecWhenSelects();
  syncRecFrequencyFields();

  // Budget form
  document.getElementById('budget-form').onsubmit = addBudget;

  // Month nav buttons
  document.querySelectorAll('[data-month-delta]').forEach(btn => {
    btn.addEventListener('click', () => changeMonth(+btn.dataset.monthDelta));
  });

  // Backup file input (export/backup/restore are triggered from the You page)
  document.getElementById('restore-file').addEventListener('change', importBackup);

  // CSV import (free): file input + live-preview on any mapping change
  document.getElementById('csv-file').addEventListener('change', handleCsvFile);
  ['csv-col-date', 'csv-col-amount', 'csv-col-desc', 'csv-date-fmt', 'csv-cat-expense', 'csv-cat-income']
    .forEach(id => document.getElementById(id).addEventListener('change', renderCsvPreview));

  // Currency selector (in Settings sheet)
  const curSel = document.getElementById('setting-currency');
  curSel.innerHTML = CURRENCIES.map(c => `<option value="${c.code}">${c.label}</option>`).join('');
  curSel.value = appCurrency;
  curSel.addEventListener('change', () => { setCurrency(curSel.value); syncSecondaryCurrencyUI(); });

  // Secondary currency selector (Pro — live-rate display)
  const secSel = document.getElementById('setting-second-currency');
  syncSecondaryCurrencyUI();
  secSel.addEventListener('change', () => {
    if (!isPro()) { secSel.value = ''; requirePro('currency'); return; }
    setSecondaryCurrency(secSel.value);
  });
  refreshRates(); // warm the cache on boot if enabled

  // Language selector (in Settings sheet)
  const langSel = document.getElementById('setting-language');
  langSel.value = appLang;
  langSel.addEventListener('change', () => setLang(langSel.value));

  // Export destination selector (in Settings sheet)
  const expSel = document.getElementById('setting-export');
  expSel.value = exportMode();
  expSel.addEventListener('change', () => localStorage.setItem(KEYS.exportMode, expSel.value));

  // Nuke any stale service workers AND their caches (not needed in native APK)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(regs => {
      regs.forEach(r => r.unregister());
    });
  }
  if ('caches' in window) {
    caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
  }

  applyTheme();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (appTheme === 'system') applyTheme(); });

  fillStaticIcons();
  applyStaticI18n();
  syncProUI();
  initLock();
  checkOnboarding();
  syncEyeIcon();
  showPage('dashboard');
  initBilling(); // sync entitlement from Play + fetch price (native builds only)
});
