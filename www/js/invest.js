// invest.js — Investments: the Plan tab, its sheet and its settings page
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
// The model and the maths are in invest-math.js.

Object.assign(I18N.pt, {
  inv_tab: 'Investimentos', inv_you_sub: 'Acompanhe quanto eles valem',
  inv_total: 'Valor investido hoje', inv_includes: 'Inclui {amt} estimados pelo CDI', inv_applied: 'Você aplicou', inv_gain: 'Rendimento',
  inv_mine: 'Seus investimentos', inv_add: '+ Adicionar investimento', inv_new: 'Novo investimento', inv_add_btn: 'Adicionar', inv_edit: 'Editar investimento', inv_edit_named: 'Editar {name}',
  inv_empty: 'Adicione um investimento para ver quanto ele vale e quanto já rendeu.',
  inv_foot: 'Os valores são os que você informa. Só os que seguem o CDI são estimados entre uma conferência e outra, antes de impostos. O Centa não recomenda investimentos.',
  inv_t_fixed: 'Renda fixa', inv_t_stocks: 'Ações', inv_t_reit: 'Fundos imob.', inv_t_crypto: 'Cripto', inv_t_other: 'Outro',
  inv_est_today: 'Estimado, conferido hoje', inv_est_one: 'Estimado, conferido ontem', inv_est_days: 'Estimado, conferido há {n} dias',
  inv_upd_today: 'Atualizado hoje', inv_upd_one: 'Atualizado ontem', inv_upd_days: 'Atualizado há {n} dias',
  inv_pool: '{amt} ainda sem investimento', inv_pool_text: 'Você já anotou esse valor em Poupança, Investimentos. Diga onde ele está para entrar aqui.', inv_pool_go: 'Distribuir',
  inv_year: 'Aportes este ano', inv_year_top: '{month}: {amt}, o maior do ano',
  inv_m_value: 'Valor atual', inv_m_deposit: 'Aporte', inv_m_withdraw: 'Resgate',
  inv_ask_value: 'Quanto vale hoje', inv_ask_deposit: 'Quanto você aplicou', inv_ask_withdraw: 'Quanto você resgatou',
  inv_same: 'Igual à estimativa', inv_above: '{amt} acima da estimativa', inv_below: '{amt} abaixo da estimativa', inv_up: 'Rendeu {amt} desde {date}', inv_down: 'Caiu {amt} desde {date}', inv_no_change: 'Sem mudança desde {date}',
  inv_h_deposit: 'Sai do saldo como Poupança', inv_h_withdraw: 'Entra como receita, na categoria Resgate', inv_h_past: 'Já está no valor conferido em {date}. Só muda o quanto você aplicou', inv_h_more: 'É mais do que o valor atual, {amt}',
  inv_r_est: 'Estimativa', inv_r_before: 'Antes', inv_r_before_v: '{amt} em {date}', inv_r_gain_part: 'Parte que é rendimento',
  inv_save_value: 'Salvar valor', inv_save_deposit: 'Salvar aporte', inv_save_withdraw: 'Salvar resgate',
  inv_fixed: 'Valor corrigido', inv_typed: 'Valor informado', inv_r_diff: 'Diferença', inv_r_earned: 'Rendeu desde {date}',
  inv_real: 'Rendeu cerca de {pct}% do CDI', inv_real_text: 'Você tinha informado {pct}%. Impostos ou uma mudança na taxa podem explicar a diferença.',
  inv_keep: 'Continuar com {pct}%', inv_keep_sub: 'A estimativa recomeça de {amt}', inv_use: 'Usar {pct}% daqui para frente', inv_use_sub: 'Mais perto do que você recebeu até agora',
  inv_gap_up: 'Faltou anotar um aporte?', inv_gap_down: 'Faltou anotar um resgate?', inv_gap_text: 'A diferença é grande demais para ser só rendimento.',
  inv_g_deposit: 'Sim, fiz um aporte', inv_g_deposit_sub: 'Você confirma o valor e a data. Sai do saldo como Poupança', inv_g_withdraw: 'Sim, fiz um resgate', inv_g_withdraw_sub: 'Você confirma o valor e a data. Entra como receita, na categoria Resgate',
  inv_g_logged: 'Já anotei como Investimentos', inv_g_logged_sub: 'Escolha o lançamento, sem contar duas vezes', inv_g_yield: 'Não, foi rendimento', inv_g_loss: 'Não, o valor caiu mesmo', inv_g_yield_sub: 'Só corrige o valor. O saldo não muda',
  inv_go_deposit: 'Anotar aporte', inv_go_withdraw: 'Anotar resgate', inv_go_logged: 'Escolher lançamento',
  inv_f_type: 'Tipo', inv_f_value: 'Vale hoje', inv_f_pool: 'Usar o que já anotei', inv_f_pool_sub: '{amt} em Poupança, Investimentos',
  inv_track: 'Como acompanhar o valor', inv_track_cdi: 'Estimar pelo CDI', inv_track_cdi_sub: 'Cresce um pouco a cada dia útil. Você corrige quando quiser', inv_track_manual: 'Eu mesmo atualizo', inv_track_manual_sub: 'Para ações, fundos, cripto e o que não segue o CDI',
  inv_pct: 'Quanto rende', inv_pct_suffix: '% do CDI', inv_cdi_used: 'CDI usado', inv_cdi: 'CDI', inv_cdi_year: '{r}% ao ano', inv_cdi_none: 'Ainda não baixou',
  inv_note_cdi: 'A porcentagem aparece no app do seu banco. A estimativa é antes do imposto de renda.', inv_note_manual: 'O valor fica parado até você atualizar. Depois de 30 dias, a linha avisa que ele está antigo.',
  inv_added: 'Investimento adicionado', inv_saved: 'Investimento salvo', inv_value_saved: 'Valor atualizado', inv_dep_saved: 'Aporte adicionado', inv_wd_saved: 'Resgate adicionado', inv_removed: 'Investimento removido',
  inv_del: 'Remover investimento', inv_del_confirm: 'Remover "{name}"? Os aportes e resgates continuam na Atividade.',
  inv_assign: 'Distribuir', inv_assign_to: 'Onde está este dinheiro?', inv_assign_which: 'Quais lançamentos?', inv_assign_note: 'O que veio depois da última conferência aumenta o valor. O que veio antes já está nele e só entra no aplicado.', inv_assign_go: 'Adicionar a {name}', inv_assign_out: 'Deixar de fora', inv_assigned: 'Lançamentos distribuídos', inv_left_out: 'Fora dos investimentos',
  inv_entry: 'Investimento', inv_entry_none: 'Escolher depois',
  inv_show: 'Mostrar no Plano', inv_show_sub: 'Uma aba para acompanhar quanto seus investimentos valem', inv_rate: 'Taxa do CDI', inv_auto: 'Atualizar pelo Banco Central', inv_auto_sub: 'Baixa só a taxa. Nada sobre você é enviado',
  inv_auto_note: 'O CDI é a taxa de referência da renda fixa. Sem internet, o Centa usa a última que baixou.', inv_manual_note: 'O CDI é a taxa de referência da renda fixa. Digite a taxa ao ano e atualize quando ela mudar.',
  inv_redeem_note: 'Mais {amt} de resgates, que não contam como renda.',
});
Object.assign(I18N.en, {
  inv_tab: 'Investments', inv_you_sub: 'Follow what they’re worth',
  inv_total: 'Worth today', inv_includes: 'Includes {amt} estimated from the CDI', inv_applied: 'You put in', inv_gain: 'Earned',
  inv_mine: 'Your investments', inv_add: '+ Add investment', inv_new: 'New investment', inv_add_btn: 'Add', inv_edit: 'Edit investment', inv_edit_named: 'Edit {name}',
  inv_empty: 'Add an investment to see what it’s worth and what it has earned.',
  inv_foot: 'Values are the ones you enter. Only those that follow the CDI are estimated between checks, before tax. Centa doesn’t recommend investments.',
  inv_t_fixed: 'Fixed income', inv_t_stocks: 'Stocks', inv_t_reit: 'Real estate', inv_t_crypto: 'Crypto', inv_t_other: 'Other',
  inv_est_today: 'Estimated, checked today', inv_est_one: 'Estimated, checked yesterday', inv_est_days: 'Estimated, checked {n} days ago',
  inv_upd_today: 'Updated today', inv_upd_one: 'Updated yesterday', inv_upd_days: 'Updated {n} days ago',
  inv_pool: '{amt} not assigned yet', inv_pool_text: 'You already logged this under Savings, Investments. Say where it is to have it here.', inv_pool_go: 'Assign',
  inv_year: 'Put in this year', inv_year_top: '{month}: {amt}, the most this year',
  inv_m_value: 'Value now', inv_m_deposit: 'Deposit', inv_m_withdraw: 'Withdraw',
  inv_ask_value: 'What it’s worth today', inv_ask_deposit: 'How much you put in', inv_ask_withdraw: 'How much you took out',
  inv_same: 'Same as the estimate', inv_above: '{amt} above the estimate', inv_below: '{amt} below the estimate', inv_up: 'Earned {amt} since {date}', inv_down: 'Down {amt} since {date}', inv_no_change: 'No change since {date}',
  inv_h_deposit: 'Leaves your balance as Savings', inv_h_withdraw: 'Comes in as income, in the Withdrawal category', inv_h_past: 'Already in the value checked on {date}. Only changes what you put in', inv_h_more: 'That’s more than it’s worth now, {amt}',
  inv_r_est: 'Estimate', inv_r_before: 'Before', inv_r_before_v: '{amt} on {date}', inv_r_gain_part: 'Part that is earnings',
  inv_save_value: 'Save value', inv_save_deposit: 'Save deposit', inv_save_withdraw: 'Save withdrawal',
  inv_fixed: 'Corrected value', inv_typed: 'Value entered', inv_r_diff: 'Difference', inv_r_earned: 'Earned since {date}',
  inv_real: 'It earned about {pct}% of the CDI', inv_real_text: 'You had entered {pct}%. Taxes or a rate change can explain the difference.',
  inv_keep: 'Keep {pct}%', inv_keep_sub: 'The estimate restarts from {amt}', inv_use: 'Use {pct}% from now on', inv_use_sub: 'Closer to what you’ve received so far',
  inv_gap_up: 'Is a deposit missing?', inv_gap_down: 'Is a withdrawal missing?', inv_gap_text: 'The difference is too big to be just earnings.',
  inv_g_deposit: 'Yes, I made a deposit', inv_g_deposit_sub: 'You confirm the amount and date. Leaves your balance as Savings', inv_g_withdraw: 'Yes, I took money out', inv_g_withdraw_sub: 'You confirm the amount and date. Comes in as income, in the Withdrawal category',
  inv_g_logged: 'I already logged it as Investments', inv_g_logged_sub: 'Pick the entry, so it isn’t counted twice', inv_g_yield: 'No, it was earnings', inv_g_loss: 'No, it really went down', inv_g_yield_sub: 'Only corrects the value. Your balance doesn’t change',
  inv_go_deposit: 'Log deposit', inv_go_withdraw: 'Log withdrawal', inv_go_logged: 'Pick the entry',
  inv_f_type: 'Type', inv_f_value: 'Worth today', inv_f_pool: 'Use what I already logged', inv_f_pool_sub: '{amt} in Savings, Investments',
  inv_track: 'How to follow the value', inv_track_cdi: 'Estimate from the CDI', inv_track_cdi_sub: 'Grows a little every business day. Correct it whenever you like', inv_track_manual: 'I’ll update it myself', inv_track_manual_sub: 'For stocks, funds, crypto and anything that doesn’t follow the CDI',
  inv_pct: 'Pays', inv_pct_suffix: '% of the CDI', inv_cdi_used: 'CDI used', inv_cdi: 'CDI', inv_cdi_year: '{r}% a year', inv_cdi_none: 'Not downloaded yet',
  inv_note_cdi: 'Your bank’s app shows the percentage. The estimate is before income tax.', inv_note_manual: 'The value stays put until you update it. After 30 days, its row says it’s old.',
  inv_added: 'Investment added', inv_saved: 'Investment saved', inv_value_saved: 'Value updated', inv_dep_saved: 'Deposit added', inv_wd_saved: 'Withdrawal added', inv_removed: 'Investment removed',
  inv_del: 'Remove investment', inv_del_confirm: 'Remove "{name}"? Its deposits and withdrawals stay in Activity.',
  inv_assign: 'Assign', inv_assign_to: 'Where is this money?', inv_assign_which: 'Which entries?', inv_assign_note: 'Money from after the last check raises the value. Money from before is already in it and only counts as put in.', inv_assign_go: 'Add to {name}', inv_assign_out: 'Leave out', inv_assigned: 'Entries assigned', inv_left_out: 'Left out of investments',
  inv_entry: 'Investment', inv_entry_none: 'Choose later',
  inv_show: 'Show in Plan', inv_show_sub: 'A tab to follow what your investments are worth', inv_rate: 'CDI rate', inv_auto: 'Update from Banco Central', inv_auto_sub: 'Only downloads the rate. Nothing about you is sent',
  inv_auto_note: 'The CDI is Brazil’s reference rate for fixed income. Offline, Centa uses the last one it downloaded.', inv_manual_note: 'The CDI is Brazil’s reference rate for fixed income. Enter the yearly rate and update it when it changes.',
  inv_redeem_note: 'Plus {amt} in withdrawals, which don’t count as income.',
});

const INVEST_TYPES = { // icon + tint (CSS .tint-<color>)
  fixed: ['bank', 'indigo'], stocks: ['trend', 'sky'], reit: ['building', 'orange'], crypto: ['coins', 'violet'], other: ['box', 'slate'],
};
const invType = inv => INVEST_TYPES[inv.type] ? inv.type : 'other';
const invTile = inv => { const [ico, tint] = INVEST_TYPES[invType(inv)]; return `<span class="tx-tile tinted tint-${tint}">${iconSvg(ico, 20)}</span>`; };
const invMask = v => balanceHidden ? '••••••' : v;
const invDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' }).replace(/\.$/, '');
const invNum = n => n.toLocaleString(dateLocale(), { maximumFractionDigits: 2 });
const invSigned = v => (v < 0 ? '−' : '+') + fmtWhole(Math.abs(v));
const cdiText = () => { const r = cdiOn(todayIso()); return r == null ? tr('inv_cdi_none') : tr('inv_cdi_year', { r: invNum(r) }); };

// ── Plan › Investments ───────────────────────────────────
function syncInvestTab() {
  const on = investOn();
  document.getElementById('plan-tab-invest').style.display = on ? '' : 'none';
  document.getElementById('plan-tabs').classList.toggle('seg4', on);
  if (!on && planTab === 'invest') setPlanTab('budgets');
}

function investAgeText(inv) {
  const n = investAge(inv), key = inv.track === 'cdi' && cdiSteps().length ? 'inv_est' : 'inv_upd';
  return n <= 0 ? tr(key + '_today') : n === 1 ? tr(key + '_one') : tr(key + '_days', { n });
}

function renderInvest() {
  syncInvestTab();
  const el = document.getElementById('invest-body');
  if (!investOn()) { el.innerHTML = ''; return; }
  const list = state.investments.map(inv => ({ inv, v: investValue(inv) })).sort((a, b) => b.v - a.v);
  const pool = sumAmounts(investPool());
  const poolCard = pool > 0 ? `<div class="card plan-card iv-pool"><strong>${invMask(tr('inv_pool', { amt: fmtWhole(pool) }))}</strong><p>${tr('inv_pool_text')}</p>
    <button class="sp-link" onclick="openInvestAssign()">${tr('inv_pool_go')}</button></div>` : '';
  const add = `<button class="dash-add" onclick="openInvestForm()">${tr('inv_add')}</button>`;
  if (!list.length) {
    el.innerHTML = `<div class="card plan-card"><div class="plan-empty">${iconSvg('trend', 28)}<p>${tr('inv_empty')}</p></div></div>${add}${poolCard}`;
    return;
  }

  const total = list.reduce((s, x) => s + x.v, 0);
  const applied = state.investments.reduce((s, i) => s + investApplied(i), 0);
  const gain = total - applied, pct = investGainPct(state.investments);
  const est = cdiSteps().length ? list.filter(x => x.inv.track === 'cdi' && investAge(x.inv) > 0).reduce((s, x) => s + x.v, 0) : 0;
  const byType = {};
  list.forEach(x => { byType[invType(x.inv)] = (byType[invType(x.inv)] || 0) + x.v; });
  const types = Object.entries(byType).filter(t => t[1] > 0).sort((a, b) => b[1] - a[1]);
  const color = t => `class="tint-${INVEST_TYPES[t][1]}" style="background:var(--tint)`;

  const months = investedByMonth(), top = Math.max(...months), topAt = months.lastIndexOf(top);
  const year = top > 0 ? `<div class="card plan-card">
      <div class="iv-year"><h2>${tr('inv_year')}</h2><strong>${invMask(fmtWhole(months.reduce((a, b) => a + b, 0)))}</strong></div>
      <div class="iv-bars" aria-hidden="true">${months.map((m, i) => `<i${i === topAt ? ' class="top"' : ''} style="height:${m > 0 ? Math.max(m / top * 100, 5).toFixed(1) : 0}%"></i>`).join('')}</div>
      <p>${invMask(tr('inv_year_top', { month: capFirst(ymName(`${new Date().getFullYear()}-${String(topAt + 1).padStart(2, '0')}`)), amt: fmtWhole(top) }))}</p>
    </div>` : '';

  el.innerHTML = `<div class="card plan-card">
      <span class="iv-label">${tr('inv_total')}</span>
      <div class="iv-total">${invMask(fmt(total))}</div>
      ${est > 0 ? `<p class="iv-sub">${invMask(tr('inv_includes', { amt: fmtWhole(est) }))}</p>` : ''}
      <div class="iv-two"><div><span>${tr('inv_applied')}</span><strong>${invMask(fmtWhole(applied))}</strong></div>
        <div><span>${tr('inv_gain')}</span><strong class="${gain < 0 ? 'neg' : 'pos'}">${invMask(invSigned(gain))}${pct == null || balanceHidden ? '' : ` (${invNum(Math.round(pct * 10) / 10)}%)`}</strong></div></div>
      ${types.length > 1 ? `<div class="free-bar">${types.map(([t, v]) => `<div ${color(t)};flex:${v / total}"></div>`).join('')}</div>
      <div class="card-legend">${types.map(([t, v]) => `<span><i ${color(t)}"></i>${tr('inv_t_' + t)}<strong>${Math.round(v / total * 100)}%</strong></span>`).join('')}</div>` : ''}
    </div>
    <div class="plan-head"><h2>${tr('inv_mine')}</h2></div>
    <div class="card list-card plan-list">${list.map(({ inv, v }) => {
      const g = v - investApplied(inv);
      return `<button class="tx-row iv-row" onclick="openInvestUpdate('${inv.id}')">${invTile(inv)}
        <span class="tx-main"><span class="tx-title">${escapeHtml(inv.name)}</span><span class="tx-sub${investStale(inv) ? ' iv-old' : ''}">${investAgeText(inv)}</span></span>
        <span class="iv-right"><span class="tx-amt">${invMask(fmtWhole(v))}</span><small class="${g < 0 ? 'neg' : 'pos'}">${invMask(invSigned(g))}</small></span></button>`;
    }).join('')}</div>
    ${add}${poolCard}${year}<p class="you-note iv-foot">${tr('inv_foot')}</p>`;
}

// ── Sheet ────────────────────────────────────────────────
// One full-screen sheet, several views:
//   update   keypad: value now / deposit / withdraw
//   correct  a typed value was a bit off the CDI estimate: keep or change the percentage
//   gap      it was far off: missing entry, already logged, or really earnings
//   form     add or edit an investment
//   assign   say which investment entries logged before belong to
// iv.pending: a value typed in `gap`, saved once the missing entry is sorted out.
const iv = { view: null, id: null, mode: 'value', cents: 0, date: '', pick: 0, pending: null, info: null, f: null, ids: null };

function investSheetOpen() { return document.getElementById('invest-sheet').classList.contains('open') === true; }

function openInvestSheet(view, x = {}) {
  Object.assign(iv, { view, id: null, mode: 'value', cents: 0, date: todayIso(), pick: 0, pending: null, info: null, f: null, ids: null }, x);
  renderInvestSheet();
  const el = document.getElementById('invest-sheet');
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', ivKeydown);
}
function closeInvestSheet() {
  const el = document.getElementById('invest-sheet');
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', ivKeydown);
  iv.view = null;
}
// Back / Escape / X: editing and the gap question go back to the keypad, the rest closes.
function investSheetBack() {
  if (iv.view === 'gap' || (iv.view === 'form' && iv.id)) openInvestUpdate(iv.id, iv.pending ? { cents: Math.round(iv.pending * 100) } : {});
  else closeInvestSheet();
}

function openInvestUpdate(id, x = {}) { if (investById(id)) openInvestSheet('update', { id, ...x }); }

function openInvestForm(id) {
  const inv = id && investById(id);
  refreshCdi(true);
  const pool = investPool().length > 0;
  openInvestSheet('form', { id: inv ? inv.id : null, f: inv
    ? { name: inv.name, type: invType(inv), applied: Math.round(investApplied(inv) * 100), value: null, track: inv.track, pct: inv.pct, pool: false }
    : { name: '', type: 'fixed', applied: pool ? Math.round(sumAmounts(investPool()) * 100) : 0, value: 0, track: appCurrency === 'BRL' ? 'cdi' : 'manual', pct: 100, pool } });
}

function openInvestAssign(x = {}) {
  if (!state.investments.length) { openInvestForm(); return; }
  openInvestSheet('assign', { id: state.investments[0].id, ids: x.pending ? [] : investPool().map(t => t.id), ...x });
}

const ivRow = (label, value) => `<div class="iv-kv"><span>${label}</span><strong>${value}</strong></div>`;
function ivOptions(opts, on, fn) {
  return `<div class="entry-fields" role="radiogroup">${opts.map(([k, name, sub]) => `<button type="button" class="iv-opt" role="radio" aria-checked="${k === on}" onclick="${fn}(${typeof k === 'number' ? k : `'${k}'`})">
    <span><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`).join('')}</div>`;
}
function ivBig(label, v) { return `<div><span class="iv-label">${label}</span><div class="iv-total">${fmt(v)}</div></div>`; }

function renderInvestSheet() {
  const inv = investById(iv.id);
  const title = { form: tr(iv.id ? 'inv_edit' : 'inv_new'), assign: tr('inv_assign') }[iv.view] || inv.name;
  document.getElementById('iv-title').textContent = title;
  document.getElementById('iv-actions').innerHTML = iv.view === 'update'
    ? `<button type="button" class="header-icon-btn" onclick="openInvestForm('${iv.id}')" aria-label="${escapeHtml(tr('inv_edit_named', { name: inv.name }))}">${iconSvg('pencil', 20)}</button>`
    : iv.view === 'form' && iv.id ? `<button type="button" class="header-icon-btn entry-del" onclick="ivDelete()" aria-label="${tr('inv_del')}">${iconSvg('trash', 20)}</button>` : '';
  document.getElementById('iv-body').innerHTML = { update: ivUpdateHtml, correct: ivCorrectHtml, gap: ivGapHtml, form: ivFormHtml, assign: ivAssignHtml }[iv.view](inv);
  if (iv.view === 'update') renderIvAmount();
  if (iv.view === 'form') syncIvForm();
}

// Update view
function ivUpdateHtml() {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back'];
  return `<div class="seg3" role="group">${['value', 'deposit', 'withdraw'].map(m => `<button type="button" class="${iv.mode === m ? 'active' : ''}" aria-pressed="${iv.mode === m}" onclick="setIvMode('${m}')">${tr('inv_m_' + m)}</button>`).join('')}</div>
    <div class="entry-amount-wrap"><span class="ps-amount-cap">${tr('inv_ask_' + iv.mode)}</span><div class="entry-amount" id="iv-amount" aria-live="polite"></div><div class="iv-hint" id="iv-hint"></div></div>
    <div class="entry-fields">
      ${iv.mode === 'value' ? '' : `<label class="iv-kv iv-date"><span>${tr('date')}</span><strong>${escapeHtml(entryFieldDate(iv.date))}</strong><input type="date" value="${iv.date}" max="${todayIso()}" aria-label="${tr('pick_date')}" onchange="if(this.value){iv.date=this.value>todayIso()?todayIso():this.value;renderInvestSheet()}"></label>`}
      <div id="iv-ref"></div>
    </div>
    <div class="entry-spacer"></div>
    <div class="keypad">${keys.map(k => `<button type="button" class="key" onclick="ivKey('${k}')"${k === 'back' ? ` aria-label="${tr('del_digit')}"` : ''}>${k === 'back' ? iconSvg('backspace', 24) : k}</button>`).join('')}</div>
    <button type="button" class="btn entry-save" id="iv-save" onclick="ivSave()"></button>`;
}

function renderIvAmount() {
  const inv = investById(iv.id), v = iv.cents / 100, r = lastReading(inv), now = investValue(inv);
  const est = inv.track === 'cdi' && cdiSteps().length > 0 && investAge(inv) > 0;
  const amt = document.getElementById('iv-amount');
  amt.textContent = fmt(v);
  amt.className = 'entry-amount' + (iv.cents ? { value: ' has-expense', deposit: ' has-savings', withdraw: ' has-income' }[iv.mode] : '');
  let hint = '', ref;
  if (iv.mode === 'value') {
    const diff = Math.round((v - now) * 100) / 100, abs = invMask(fmt(Math.abs(diff)));
    if (iv.cents) hint = !diff ? tr(est ? 'inv_same' : 'inv_no_change', { date: invDate(r.date) }) : tr(est ? (diff > 0 ? 'inv_above' : 'inv_below') : (diff > 0 ? 'inv_up' : 'inv_down'), { amt: abs, date: invDate(r.date) });
    ref = est ? ivRow(tr('inv_r_est'), invMask(fmt(now))) : ivRow(tr('inv_r_before'), invMask(tr('inv_r_before_v', { amt: fmt(r.value), date: invDate(r.date) })));
  } else {
    hint = iv.mode === 'withdraw' && v > now + .005 && !iv.pending ? tr('inv_h_more', { amt: invMask(fmt(now)) })
      : iv.date < r.date ? tr('inv_h_past', { date: invDate(r.date) }) : tr('inv_h_' + iv.mode);
    ref = iv.mode === 'deposit' ? ivRow(tr('inv_applied'), invMask(fmt(investApplied(inv))))
      : ivRow(tr('inv_r_gain_part'), invMask(fmt(now > 0 ? Math.min(v, now) * Math.min(Math.max(now - investApplied(inv), 0) / now, 1) : 0)));
  }
  document.getElementById('iv-hint').textContent = hint;
  document.getElementById('iv-ref').innerHTML = ref;
  const save = document.getElementById('iv-save');
  save.textContent = iv.cents ? `${tr('inv_save_' + iv.mode)} · ${fmt(v)}` : tr('enter_amount');
  save.disabled = !iv.cents;
}

function setIvMode(m) { iv.mode = m; iv.pending = null; renderInvestSheet(); }
function ivKey(k) {
  if (k === 'back') iv.cents = Math.floor(iv.cents / 10);
  else if (k === '00') { if (iv.cents * 100 <= ENTRY_MAX_CENTS) iv.cents *= 100; }
  else if (iv.cents * 10 + Number(k) <= ENTRY_MAX_CENTS) iv.cents = iv.cents * 10 + Number(k);
  renderIvAmount();
}
function ivKeydown(e) {
  if (e.key === 'Escape') { investSheetBack(); e.preventDefault(); return; }
  if (iv.view !== 'update' || (e.target && e.target.tagName === 'INPUT')) return;
  if (/^[0-9]$/.test(e.key)) ivKey(e.key);
  else if (e.key === 'Backspace') ivKey('back');
  else if (e.key === 'Enter') { if (iv.cents) ivSave(); }
  else return;
  e.preventDefault();
}

function ivFinish(msg, mood) {
  save();
  closeInvestSheet();
  renderPage(currentPage);
  showToast(msg, null, mood);
}

function ivSave() {
  const inv = investById(iv.id), v = iv.cents / 100;
  if (!inv || !iv.cents) return;
  if (iv.mode === 'value') {
    const info = investCheck(inv, v);
    if (info.gap) { openInvestSheet('gap', { id: inv.id, pending: v, info }); return; }
    addReading(inv, v);
    if (info.pct) { save(); renderPage(currentPage); openInvestSheet('correct', { id: inv.id, info: { ...info, value: v } }); return; }
    ivFinish(tr('inv_value_saved'));
    return;
  }
  const out = iv.mode === 'withdraw';
  const tx = { id: uid(), type: out ? 'income' : 'savings', amount: v, category: out ? 'redeem' : 'invest', date: iv.date, notes: inv.name, method: null, invId: inv.id, invAt: Date.now() };
  state.transactions.push(tx);
  if (iv.pending) addReading(inv, iv.pending); // the typed value already includes it
  save();
  closeInvestSheet();
  renderPage(currentPage);
  sproutySaved(tx, tr(out ? 'inv_wd_saved' : 'inv_dep_saved'));
}

// Correction views
function ivCorrectHtml(inv) {
  const i = iv.info, pct = invNum(inv.pct);
  return `${ivBig(tr('inv_fixed'), i.value)}
    <div class="entry-fields">${ivRow(tr('inv_r_est'), invMask(fmt(i.est)))}${ivRow(tr('inv_r_diff'), invMask(fmtSigned(i.diff)))}${ivRow(tr('inv_r_earned', { date: invDate(i.since) }), invMask(fmt(i.earned)))}</div>
    <h3 class="iv-h">${tr('inv_real', { pct: i.pct })}</h3><p class="iv-p">${tr('inv_real_text', { pct })}</p>
    ${ivOptions([[0, tr('inv_keep', { pct }), tr('inv_keep_sub', { amt: fmt(i.value) })], [1, tr('inv_use', { pct: i.pct }), tr('inv_use_sub')]], iv.pick, 'pickIv')}
    <div class="entry-spacer"></div><button type="button" class="btn entry-save" onclick="ivCorrectDone()">${tr('done')}</button>`;
}
function pickIv(n) { iv.pick = n; renderInvestSheet(); }
function ivCorrectDone() {
  if (iv.pick === 1) investById(iv.id).pct = iv.info.pct;
  ivFinish(tr('inv_value_saved'));
}

function ivGapHtml() {
  const i = iv.info, up = i.diff > 0, kind = up ? 'deposit' : 'withdraw';
  const opts = [[0, tr('inv_g_' + kind), tr(`inv_g_${kind}_sub`)]];
  if (up && investPool().length) opts.push([1, tr('inv_g_logged'), tr('inv_g_logged_sub')]);
  opts.push([2, tr(up ? 'inv_g_yield' : 'inv_g_loss'), tr('inv_g_yield_sub')]);
  return `${ivBig(tr('inv_typed'), iv.pending)}
    <div class="entry-fields">${ivRow(tr('inv_r_est'), invMask(fmt(i.est)))}${ivRow(tr('inv_r_diff'), invMask(fmtSigned(i.diff)))}</div>
    <h3 class="iv-h">${tr(up ? 'inv_gap_up' : 'inv_gap_down')}</h3><p class="iv-p">${tr('inv_gap_text')}</p>
    ${ivOptions(opts, iv.pick, 'pickIv')}
    <div class="entry-spacer"></div><button type="button" class="btn entry-save" onclick="ivGapDone()">${tr([`inv_go_${kind}`, 'inv_go_logged', 'inv_save_value'][iv.pick])}</button>`;
}
function ivGapDone() {
  const { id, pending, info } = iv;
  if (iv.pick === 0) openInvestUpdate(id, { mode: info.diff > 0 ? 'deposit' : 'withdraw', cents: Math.round(Math.abs(info.diff) * 100), pending });
  else if (iv.pick === 1) openInvestAssign({ id, pending });
  else { addReading(investById(id), pending); ivFinish(tr('inv_value_saved')); }
}

// Entries logged before
function ivAssignHtml() {
  const pool = investPool();
  const on = pool.filter(t => iv.ids.includes(t.id));
  const long = iso => new Date(iso + 'T12:00:00').toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
  return `${iv.pending ? '' : `<h3 class="iv-h">${tr('inv_assign_to')}</h3>${ivOptions(state.investments.map(i => [i.id, escapeHtml(i.name), '']), iv.id, 'pickIvTarget')}`}
    <h3 class="iv-h">${tr('inv_assign_which')}</h3>
    <div class="entry-fields">${pool.map(t => `<button type="button" class="iv-opt check" role="checkbox" aria-checked="${iv.ids.includes(t.id)}" onclick="toggleIvEntry('${t.id}')">
      <span><strong>${invMask(fmt(t.amount))}</strong><small>${long(t.date)}${t.notes ? ' · ' + escapeHtml(t.notes) : ''}</small></span><i>${iconSvg('check', 14)}</i></button>`).join('')}</div>
    ${iv.pending ? '' : `<p class="iv-p">${tr('inv_assign_note')}</p>`}
    <div class="entry-spacer"></div>
    <button type="button" class="btn entry-save" onclick="ivAssign()"${on.length ? '' : ' disabled'}>${escapeHtml(tr('inv_assign_go', { name: investById(iv.id).name }))}</button>
    ${iv.pending ? '' : `<button type="button" class="btn btn-outline iv-second" onclick="ivAssign(true)"${on.length ? '' : ' disabled'}>${tr('inv_assign_out')}</button>`}`;
}
function pickIvTarget(id) { iv.id = id; renderInvestSheet(); }
function toggleIvEntry(id) { iv.ids = iv.ids.includes(id) ? iv.ids.filter(x => x !== id) : [...iv.ids, id]; renderInvestSheet(); }
function ivAssign(out) {
  investPool().filter(t => iv.ids.includes(t.id)).forEach(t => { t.invId = out ? 'none' : iv.id; });
  if (iv.pending) addReading(investById(iv.id), iv.pending);
  ivFinish(tr(iv.pending ? 'inv_value_saved' : out ? 'inv_left_out' : 'inv_assigned'));
}

// Add / edit form
const ivMoneyText = c => (c / 100).toLocaleString(currencyConf().locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function ivFormHtml() {
  const f = iv.f, pool = iv.id ? [] : investPool();
  const money = (k, label) => `<label class="iv-kv"><span>${label}</span><input type="text" inputmode="numeric" id="iv-${k}" value="${f[k] ? ivMoneyText(f[k]) : ''}" placeholder="${ivMoneyText(0)}" oninput="ivMoney(this,'${k}')"></label>`;
  return `<div class="entry-fields">
      <label class="iv-kv"><span>${tr('name')}</span><input type="text" id="iv-name" maxlength="40" autocomplete="off" placeholder="Mercado Pago" value="${escapeHtml(f.name)}" oninput="iv.f.name=this.value;syncIvForm()"></label>
      <label class="iv-kv"><span>${tr('inv_f_type')}</span><select onchange="iv.f.type=this.value">${Object.keys(INVEST_TYPES).map(t => `<option value="${t}"${t === f.type ? ' selected' : ''}>${tr('inv_t_' + t)}</option>`).join('')}</select></label>
      ${money('applied', tr('inv_applied'))}
      ${iv.id ? '' : money('value', tr('inv_f_value'))}
      ${pool.length ? `<div class="iv-kv"><span class="iv-pool-row">${tr('inv_f_pool')}<small id="iv-pool-sub"></small></span><button type="button" class="switch" role="switch" aria-checked="${f.pool}" aria-label="${tr('inv_f_pool')}" onclick="iv.f.pool=!iv.f.pool;this.setAttribute('aria-checked',iv.f.pool);syncIvForm()"><span class="knob"></span></button></div>` : ''}
    </div>
    <h3 class="iv-h">${tr('inv_track')}</h3>
    ${ivOptions([['cdi', tr('inv_track_cdi'), tr('inv_track_cdi_sub')], ['manual', tr('inv_track_manual'), tr('inv_track_manual_sub')]], f.track, 'pickIvTrack')}
    ${f.track === 'cdi' ? `<div class="entry-fields">
      <label class="iv-kv"><span>${tr('inv_pct')}</span><input type="text" inputmode="decimal" class="iv-pct" value="${invNum(f.pct)}" oninput="iv.f.pct=parseFloat(this.value.replace(',','.'));syncIvForm()"><b>${tr('inv_pct_suffix')}</b></label>
      ${ivRow(tr('inv_cdi_used'), `<span id="iv-rate">${cdiText()}</span>`)}</div>` : ''}
    <p class="iv-p">${tr(f.track === 'cdi' ? 'inv_note_cdi' : 'inv_note_manual')}</p>
    <div class="entry-spacer"></div><button type="button" class="btn entry-save" id="iv-form-save" onclick="ivSaveForm()">${tr(iv.id ? 'save_changes' : 'inv_add_btn')}</button>`;
}
function renderIvRate() { const el = document.getElementById('iv-rate'); if (el) el.textContent = cdiText(); }
function pickIvTrack(t) { iv.f.track = t; if (!iv.f.pct) iv.f.pct = 100; renderInvestSheet(); }
function ivMoney(input, k) {
  iv.f[k] = Math.min(+input.value.replace(/\D/g, '') || 0, ENTRY_MAX_CENTS);
  input.value = iv.f[k] ? ivMoneyText(iv.f[k]) : '';
  syncIvForm();
}
function ivFormOk() {
  const f = iv.f;
  return !!f.name.trim() && (f.track !== 'cdi' || (f.pct > 0 && f.pct <= 500)) && (!!iv.id || f.applied > 0 || f.value > 0);
}
function syncIvForm() {
  const sub = document.getElementById('iv-pool-sub');
  if (sub) sub.textContent = invMask(tr('inv_f_pool_sub', { amt: fmt(sumAmounts(poolWithin(iv.f.applied / 100))) }));
  document.getElementById('iv-form-save').disabled = !ivFormOk();
}

function ivSaveForm() {
  if (!ivFormOk()) return;
  const f = iv.f, def = { name: f.name.trim(), type: f.type, track: f.track, pct: f.track === 'cdi' ? f.pct : 100 };
  const old = investById(iv.id);
  if (old) {
    // Moving away from the CDI keeps what the estimate had reached.
    if (old.track === 'cdi' && (f.track !== 'cdi' || f.pct !== old.pct) && investAge(old) > 0) addReading(old, Math.round(investValue(old) * 100) / 100);
    if (f.applied !== Math.round(investApplied(old) * 100)) old.opening += f.applied / 100 - investApplied(old);
    Object.assign(old, def);
    ivFinish(tr('inv_saved'));
    return;
  }
  const inv = { id: 'inv_' + uid(), ...def, opening: 0, readings: [] };
  const applied = (f.applied || f.value) / 100; // only one typed: nothing earned yet
  const linked = f.pool ? poolWithin(applied) : [];
  linked.forEach(t => { t.invId = inv.id; });
  inv.opening = Math.round((applied - sumAmounts(linked)) * 100) / 100;
  addReading(inv, (f.value || f.applied) / 100);
  state.investments.push(inv);
  ivFinish(tr('inv_added'), 'happy');
  refreshCdi();
}

function ivDelete() {
  const inv = investById(iv.id);
  if (!confirm(tr('inv_del_confirm', { name: inv.name }))) return;
  const at = state.investments.indexOf(inv);
  state.investments.splice(at, 1);
  save();
  closeInvestSheet();
  renderPage(currentPage);
  showToast(tr('inv_removed'), () => {
    state.investments.splice(at, 0, inv);
    save();
    renderPage(currentPage);
  });
}

// ── Settings page (You › Investments) ────────────────────
function renderInvestSettings() {
  const c = cdiStore(), on = investOn(), rate = cdiOn(todayIso());
  const row = (name, sub, val, fn) => `<div class="lock-row"><span class="you-row-label"><span>${name}</span><span class="you-row-sub">${sub}</span></span>
    <button type="button" class="switch" role="switch" aria-checked="${val}" aria-label="${name}" onclick="${fn}"><span class="knob"></span></button></div>`;
  document.getElementById('invest-settings').innerHTML = `<div class="card you-card iv-set">${row(tr('inv_show'), tr('inv_show_sub'), on, 'toggleInvest()')}</div>
    ${on ? `<h2 class="you-section">${tr('inv_rate')}</h2><div class="card you-card iv-set">${row(tr('inv_auto'), tr('inv_auto_sub'), c.auto, 'toggleCdiAuto()')}
      <div class="lock-row"><span>${tr('inv_cdi')}</span>${c.auto ? `<strong>${cdiText()}</strong>`
        : `<label class="iv-rate-in"><input type="text" inputmode="decimal" aria-label="${tr('inv_rate')}" value="${rate == null ? '' : invNum(rate)}" onchange="editCdi(this)"><b>${tr('inv_cdi_year', { r: '' })}</b></label>`}</div></div>
      <p class="you-note">${tr(c.auto ? 'inv_auto_note' : 'inv_manual_note')}</p>` : ''}`;
}
function toggleInvest() {
  state.meta = { ...(state.meta || {}), invest: !investOn() };
  save();
  if (investOn()) refreshCdi(true);
  renderInvest();
  renderInvestSettings();
}
function toggleCdiAuto() {
  const c = cdiStore();
  // Typing it by hand starts from what was downloaded, so past growth doesn't change.
  saveCdi({ ...c, auto: !c.auto, manual: c.auto && c.steps.length ? c.steps : c.manual });
  if (!c.auto) refreshCdi(true);
  renderInvestSettings();
}
function editCdi(input) {
  const r = parseFloat(input.value.replace(',', '.'));
  if (r >= 0 && r < 100) setManualCdi(r);
  renderInvestSettings();
}
