// ── State ────────────────────────────────────────────────
let state = {
  transactions: [],
  budgets: {},
  goals: [],
  recurring:        [],   // subscription definitions
  recurringLog:     {},   // { 'rec_id': ['2026-05', ...] } — months already auto-added
  customCategories: { expense: [], income: [] },
  paymentMethods:   [],   // Pro: { id, name, kind:'card'|'pix'|'cash'|'other', brand?, color? }
  currentMonth: new Date().toISOString().slice(0, 7), // YYYY-MM
};

const CATEGORIES = {
  expense: [
    { id: 'food',          label: 'Food & Dining',    emoji: '🍔' },
    { id: 'housing',       label: 'Housing & Rent',   emoji: '🏠' },
    { id: 'transport',     label: 'Transport',         emoji: '🚗' },
    { id: 'entertainment', label: 'Entertainment',     emoji: '🎮' },
    { id: 'healthcare',    label: 'Healthcare',        emoji: '💊' },
    { id: 'shopping',      label: 'Shopping',          emoji: '🛍️' },
    { id: 'utilities',     label: 'Utilities',         emoji: '⚡' },
    { id: 'education',     label: 'Education',         emoji: '📚' },
    { id: 'other',         label: 'Other',             emoji: '📦' },
  ],
  income: [
    { id: 'salary',     label: 'Salary',       emoji: '💼' },
    { id: 'freelance',  label: 'Freelance',    emoji: '💻' },
    { id: 'gift',       label: 'Gift',         emoji: '🎁' },
    { id: 'other_inc',  label: 'Other',        emoji: '💰' },
  ],
  savings: [
    { id: 'invest',    label: 'Investments',    emoji: '📈' },
    { id: 'emergency', label: 'Emergency Fund', emoji: '🛡️' },
    { id: 'retire',    label: 'Retirement',     emoji: '🏖️' },
    { id: 'gen_save',  label: 'General Savings',emoji: '🏦' },
  ],
};

// ── i18n ─────────────────────────────────────────────────
// On first launch, default to the device language (Portuguese phones → 'pt',
// everything else → 'en'). Once the user picks a language it's saved in ft_lang.
function detectLang() {
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  return /^pt/i.test(nav) ? 'pt' : 'en';
}
let appLang = localStorage.getItem('ft_lang') || detectLang();
const LANG_LOCALE = { en: 'en-US', pt: 'pt-BR' };
function dateLocale() { return LANG_LOCALE[appLang] || 'en-US'; }

const I18N = {
  en: {
    app_name: 'Centa',
    running_balance: 'Running Balance', s_income: '↑ Income', s_expenses: '↓ Expenses', s_savings: '🏦 Savings',
    budget_overview: 'Budget Overview', recent_tx: 'Recent Transactions',
    add_transaction: 'Add Transaction', history: 'Transactions', plan: 'Plan', charts: 'Charts',
    type: 'Type', amount: 'Amount', category: 'Category', date: 'Date', notes_optional: 'Notes (optional)',
    t_expense: 'Expense', t_income: 'Income', t_savings: 'Savings', ph_note: 'Add a note…',
    view_calendar: '📅 Calendar', view_list: '≡ List',
    f_all: 'All', f_expenses: 'Expenses', f_income: 'Income', f_savings: 'Savings',
    cal_sun: 'Sun', cal_mon: 'Mon', cal_tue: 'Tue', cal_wed: 'Wed', cal_thu: 'Thu', cal_fri: 'Fri', cal_sat: 'Sat',
    pt_categories: 'Categories', pt_goals: 'Goals', pt_subs: 'Subs', pt_budgets: 'Budgets',
    cat_tab_expense: '💸 Expense', cat_tab_income: '💰 Income',
    add_category_btn: '+ Add category', new_goal_btn: '+ New goal', add_sub_btn: '+ Add subscription', add_budget_btn: '+ Add budget',
    chart_expenses: 'Expenses by Category', chart_savings: 'Savings Breakdown', chart_bar: 'Income vs Expenses vs Savings — Last 6 Months',
    chart_methods: 'Spending by Payment Method',
    edit_transaction: 'Edit Transaction', save_changes: 'Save Changes', cancel: 'Cancel',
    new_category: 'New category', new_goal: 'New goal', add_subscription_title: 'Add subscription', add_budget_title: 'Add budget',
    emoji: 'Emoji', name: 'Name', target_amount: 'Target Amount', monthly_amount: 'Monthly Amount', billing_day: 'Billing Day (1–31)', monthly_limit: 'Monthly Limit',
    edit: 'Edit', frequency: 'Frequency', freq_monthly: 'Monthly', freq_weekly: 'Weekly', freq_yearly: 'Yearly',
    day_of_week: 'Day of week', month_label: 'Month', day_of_month: 'Day of month (1–31)',
    weekly_amount: 'Weekly Amount', yearly_amount: 'Yearly Amount', edit_subscription_title: 'Edit subscription',
    ph_cat: 'Pet Care', ph_goal: 'Trip to Europe', ph_sub: 'Netflix',
    add_category: 'Add Category', create_goal: 'Create Goal', add_subscription: 'Add Subscription', set_budget: 'Set Budget',
    settings: 'Settings', about: 'About', currency: 'Currency', language: 'Language', done: 'Done', close: 'Close',
    export_dest: 'Export files', export_share: 'Share sheet', export_device: 'Save to device (choose folder)',
    export_note: 'Applies to CSV, backup and PDF exports.',
    second_currency: 'Also show in', second_off: 'Off',
    second_currency_note: "Shows your balance converted at today's rate. Needs internet to update.",
    theme: 'Theme', theme_light: 'Light', theme_dark: 'Dark', theme_system: 'System', accent: 'Accent',
    currency_note: "Changes how amounts are displayed. Your existing amounts aren't converted.",
    security: 'Security', app_lock: 'App lock (PIN)', change_pin: 'Change PIN',
    pin_note: "Don't forget your PIN — it can't be recovered.",
    pin_set_title: 'Set a 4-digit PIN', pin_confirm_title: 'Confirm your PIN', pin_current_title: 'Enter your current PIN', pin_enter_title: 'Enter your PIN',
    pin_mismatch: "PINs didn't match — try again",
    toast_pin_set: 'App lock enabled 🔒', toast_pin_changed: 'PIN changed ✓', toast_lock_off: 'App lock disabled',
    pro_title: 'Centa Pro', pro_get: 'Get Centa Pro', pro_manage: 'Centa Pro',
    pro_pitch: 'Centa is free, with no ads or tracking. Pro is a way to support development — with a few extras as a thank-you.',
    pro_unlocked: 'Pro unlocked — thank you! 💚', pro_cta: 'Support & unlock', pro_restore: 'Restore purchase',
    pro_cta_soon: 'Purchases arrive with the Play Store release 🙂', pro_soon_chip: 'Soon',
    toast_pro_thanks: 'Thank you for supporting Centa! 💚', toast_pro_fail: "Purchase didn't go through",
    toast_pro_restored: 'Purchase restored ✓', toast_pro_none: 'No purchase found on this account',
    pro_free_note: 'Everything you already use stays free, forever.',
    pro_f_themes_t: 'Premium accent colors', pro_f_themes_s: 'Ocean, Sunset, Grape & Sky',
    pro_f_drive_t: 'Auto-backup to Google Drive', pro_f_drive_s: 'Your own Drive — Centa still has no servers',
    pro_f_pdf_t: 'PDF monthly report', pro_f_pdf_s: 'A polished statement you can share',
    pro_f_csv_t: 'CSV import', pro_f_csv_s: 'Bring history from your bank or spreadsheet',
    pro_f_roll_t: 'Budget rollover', pro_f_roll_s: 'Unspent budget carries into next month',
    pro_f_review_t: 'Year in review', pro_f_review_s: 'Your money story, wrapped up yearly',
    pro_f_cards_t: 'Cards & payment methods', pro_f_cards_s: 'Tag each spend: card, PIX, cash',
    pt_methods: 'Cards', add_method_btn: '+ Add card / method', new_method: 'New card / method', edit_method: 'Edit card / method',
    method_kind: 'Type', method_brand: 'Brand (optional)', method_color: 'Color', save_method: 'Save',
    ph_method: 'Nubank', ph_brand: 'Visa', method_paid_with: 'Paid with', method_none: 'None',
    no_methods: 'No cards or methods yet — add one below.',
    methods_pro_blurb: 'Organize spending by card, PIX or cash. Metadata only — never card numbers.',
    confirm_del_method: 'Delete this card/method? Your transactions stay, just untagged.',
    profiles: 'Profiles', personal_profile: 'Personal', new_profile: 'New profile', profile_name: 'Profile name',
    add_profile: '+ Add profile', switch_profile: 'Switch', move_to_profile: 'Move to profile', duplicate: '⧉ Duplicate',
    confirm_del_profile: 'Delete profile "{name}" and all its data? This cannot be undone.',
    toast_profile_added: 'Profile added!',
    toast_method_added: 'Method added!', toast_method_saved: 'Method updated ✓', toast_enter_name: 'Enter a name',
    toast_pro_dev_on: 'Pro unlocked (dev) 🔓', toast_pro_dev_off: 'Pro locked (dev)',
    rollover_label: 'Roll over unused budget', carried: 'carried',
    toast_rollover_on: 'Budget rollover on 🔁', toast_rollover_off: 'Budget rollover off',
    about_text: 'Your money, your data — everything stays on your device. No accounts, no tracking.',
    drawer_data: 'Data', drawer_prefs: 'Preferences', export_csv: 'Export to CSV', export_backup: 'Export backup', import_backup: 'Import backup',
    nav_home: 'Home', nav_history: 'History', nav_plan: 'Plan', nav_charts: 'Charts',
    onb_sub: 'Your money, your data.<br>Everything stays on your device.',
    onb_f1_t: 'Add transactions instantly', onb_f1_s: 'Income, expenses & savings in one tap',
    onb_f2_t: 'Plan with goals & budgets', onb_f2_s: 'Set targets and track subscriptions',
    onb_f3_t: 'Visualize your money', onb_f3_s: 'Charts & spending insights every month',
    get_started: 'Get Started →',
    // dynamic
    toast_goal_created: 'Goal created!', toast_enter_target: 'Enter a target amount',
    toast_cat_added: 'Category added!', toast_tx_added: 'Transaction added!', toast_enter_valid: 'Enter a valid amount',
    toast_tx_updated: 'Transaction updated ✓', toast_sub_added: 'Subscription added! 💳', toast_sub_saved: 'Subscription updated ✓', toast_enter_amount: 'Enter an amount', toast_enter_day: 'Enter a valid day',
    toast_tx_duplicated: 'Transaction duplicated ✓', toast_tx_moved: 'Moved to {name} ✓',
    toast_no_export: 'No transactions to export', toast_backup_exported: 'Backup exported!',
    toast_backup_restored: 'Backup restored ✓', toast_invalid_backup: 'Invalid backup file', toast_restored: 'Restored ✓',
    confirm_archive: 'Archive "{name}"?', confirm_del_cat: 'Delete "{name}"? Transactions will be moved to "Other".', confirm_del_sub: 'Delete this subscription?',
    spending: 'Spending', tap_breakdown: 'Tap for breakdown ›', no_expenses: 'No expenses',
    no_expense_data: 'No expense data', no_savings_month: 'No savings this month',
    goals_label: 'Goals', no_goal_yet: 'No goal yet', tap_to_add: 'Tap to add ›', goal_progress: 'Goal progress', done_emoji: '🎉 done',
    total: 'Total', spending_insights: 'Spending Insights', spending_insights_pct: 'Spending Insights (% of income)', pct_of_income: '% of income',
    remaining: 'remaining', to_go: 'to go', goal_complete: '🎉 Congratulations! Goal complete!', archive_goal: 'Archive this goal ✓', archive: 'Archive ✓',
    carried_over: 'Carried Over', balance_from: 'Balance from {month}',
    subs_count: '{n} subscription{s}', per_mo: '/mo', day: 'Day', pause: '⏸ Pause', resume: '▶ Resume', delete: 'Delete',
    over_budget: 'Over budget!', pct_used: '{pct}% used', no_budgets: 'No budgets set yet.<br>Add one below.',
    no_custom_exp: 'No custom expense categories yet — add one below.', no_custom_inc: 'No custom income categories yet — add one below.',
    no_goals_yet: 'No goals yet — add one below.', no_subs: 'No subscriptions added yet', no_tx_month: 'No transactions this month', no_tx_found: 'No transactions found',
    search_tx: 'Search transactions…', search_results: '{n} result(s) across all months',
    no_budgets_set: 'No budgets set', no_transactions: 'No transactions', monthly_subscriptions: 'Monthly Subscriptions', all_budgeted: 'All categories have budgets',
    csv_date: 'Date', csv_type: 'Type', csv_category: 'Category', csv_amount: 'Amount', csv_notes: 'Notes',
    pdf_report: 'Export PDF report', pdf_title: 'Monthly report', pdf_generated: 'Generated on {date}',
    pdf_income: 'Income', pdf_expenses: 'Expenses', pdf_savings: 'Savings', pdf_net: 'Net balance',
    pdf_by_category: 'Expenses by category', pdf_budgets: 'Budgets', pdf_goals: 'Goals', pdf_methods: 'Spending by payment method', pdf_transactions: 'Transactions',
    pdf_date: 'Date', pdf_category: 'Category', pdf_note: 'Note', pdf_amount: 'Amount',
    pdf_footer: 'Generated by Centa — your data stays on your device',
    toast_pdf_done: 'PDF report exported!',
    import_csv: 'Import from CSV',
    csv_import_title: 'Import from CSV', csv_import_sub: "Match your file's columns, then review the preview below.",
    csv_has_header: 'First row is a header', csv_col_date: 'Date column', csv_col_amount: 'Amount column', csv_col_desc: 'Description column',
    csv_date_format: 'Date format', csv_fmt_auto: 'Auto-detect',
    csv_neg_expense: 'Negative amounts are expenses', csv_cat_expense: 'Category for expenses', csv_cat_income: 'Category for income',
    csv_preview: 'Preview', csv_do_import: 'Import', csv_column: 'Column {n}',
    csv_summary: '{ok} to import · {skip} skipped', csv_summary_dupes: '{ok} to import · {dup} duplicates · {skip} unreadable',
    csv_none_readable: 'No readable rows — check your column choices',
    csv_all_dupes: 'All these rows are already in Centa',
    toast_csv_empty: 'That file looks empty', toast_csv_none: 'Nothing to import',
    toast_csv_done_one: '1 transaction imported ✓', toast_csv_done: '{n} transactions imported ✓',
    toast_csv_done_dupes: '{n} imported · {d} duplicates skipped ✓',
    review_title: 'Year in Review', review_share: 'Share', review_wrapped: 'YEAR IN REVIEW',
    review_earned: 'Earned', review_spent: 'Spent', review_saved: 'Saved', review_net: 'Net',
    review_rate: 'You set aside {pct}% of what you earned',
    review_top_cats: 'TOP CATEGORIES', review_monthly: 'MONTHLY SPENDING',
    review_biggest: 'Biggest month: {month}', review_txcount: '{n} transactions logged',
    review_footer: 'Made with Centa', review_empty: 'Nothing logged in {year} yet',
    toast_review_shared: 'Summary image ready to share!', toast_review_fail: "Couldn't create the image",
    drive_title: 'Google Drive backup',
    drive_desc: "Backups go to a private app folder in your own Google Drive. Centa has no servers and can't see your data.",
    drive_auto: 'Auto-backup after changes', drive_backup_now: 'Back up now', drive_restore: 'Restore from Drive',
    drive_last: 'Last backup: {when}', drive_never: 'No backup yet',
    drive_confirm_restore: 'Replace all current data with the backup from Google Drive?',
    toast_drive_done: 'Backed up to Drive ✓', toast_drive_fail: "Couldn't reach Google Drive", toast_drive_none: 'No backup found on Drive',
  },
  pt: {
    app_name: 'Centa',
    running_balance: 'Saldo Total', s_income: '↑ Receita', s_expenses: '↓ Despesas', s_savings: '🏦 Poupança',
    budget_overview: 'Visão Geral do Orçamento', recent_tx: 'Transações Recentes',
    add_transaction: 'Adicionar Transação', history: 'Histórico', plan: 'Plano', charts: 'Gráficos',
    type: 'Tipo', amount: 'Valor', category: 'Categoria', date: 'Data', notes_optional: 'Observações (opcional)',
    t_expense: 'Despesa', t_income: 'Receita', t_savings: 'Poupança', ph_note: 'Adicionar uma observação…',
    view_calendar: '📅 Calendário', view_list: '≡ Lista',
    f_all: 'Todos', f_expenses: 'Despesas', f_income: 'Receitas', f_savings: 'Poupança',
    cal_sun: 'Dom', cal_mon: 'Seg', cal_tue: 'Ter', cal_wed: 'Qua', cal_thu: 'Qui', cal_fri: 'Sex', cal_sat: 'Sáb',
    pt_categories: 'Categorias', pt_goals: 'Metas', pt_subs: 'Assinaturas', pt_budgets: 'Orçamentos',
    cat_tab_expense: '💸 Despesa', cat_tab_income: '💰 Receita',
    add_category_btn: '+ Adicionar categoria', new_goal_btn: '+ Nova meta', add_sub_btn: '+ Adicionar assinatura', add_budget_btn: '+ Adicionar orçamento',
    chart_expenses: 'Despesas por Categoria', chart_savings: 'Distribuição da Poupança', chart_bar: 'Receita vs Despesas vs Poupança — Últimos 6 Meses',
    chart_methods: 'Gastos por Forma de Pagamento',
    edit_transaction: 'Editar Transação', save_changes: 'Salvar Alterações', cancel: 'Cancelar',
    new_category: 'Nova categoria', new_goal: 'Nova meta', add_subscription_title: 'Adicionar assinatura', add_budget_title: 'Adicionar orçamento',
    emoji: 'Emoji', name: 'Nome', target_amount: 'Valor Alvo', monthly_amount: 'Valor Mensal', billing_day: 'Dia de Cobrança (1–31)', monthly_limit: 'Limite Mensal',
    edit: 'Editar', frequency: 'Frequência', freq_monthly: 'Mensal', freq_weekly: 'Semanal', freq_yearly: 'Anual',
    day_of_week: 'Dia da semana', month_label: 'Mês', day_of_month: 'Dia do mês (1–31)',
    weekly_amount: 'Valor Semanal', yearly_amount: 'Valor Anual', edit_subscription_title: 'Editar assinatura',
    ph_cat: 'Cuidados com Pet', ph_goal: 'Viagem à Europa', ph_sub: 'Netflix',
    add_category: 'Adicionar Categoria', create_goal: 'Criar Meta', add_subscription: 'Adicionar Assinatura', set_budget: 'Definir Orçamento',
    settings: 'Configurações', about: 'Sobre', currency: 'Moeda', language: 'Idioma', done: 'Concluído', close: 'Fechar',
    export_dest: 'Exportar arquivos', export_share: 'Menu de compartilhamento', export_device: 'Salvar no dispositivo (escolher pasta)',
    export_note: 'Vale para exportações de CSV, backup e PDF.',
    second_currency: 'Mostrar também em', second_off: 'Desativado',
    second_currency_note: 'Mostra seu saldo convertido pela cotação de hoje. Precisa de internet para atualizar.',
    theme: 'Tema', theme_light: 'Claro', theme_dark: 'Escuro', theme_system: 'Sistema', accent: 'Cor de destaque',
    currency_note: 'Altera como os valores são exibidos. Seus valores não são convertidos.',
    security: 'Segurança', app_lock: 'Bloqueio do app (PIN)', change_pin: 'Alterar PIN',
    pin_note: 'Não esqueça seu PIN — ele não pode ser recuperado.',
    pin_set_title: 'Defina um PIN de 4 dígitos', pin_confirm_title: 'Confirme seu PIN', pin_current_title: 'Digite seu PIN atual', pin_enter_title: 'Digite seu PIN',
    pin_mismatch: 'Os PINs não coincidem — tente novamente',
    toast_pin_set: 'Bloqueio ativado 🔒', toast_pin_changed: 'PIN alterado ✓', toast_lock_off: 'Bloqueio desativado',
    pro_title: 'Centa Pro', pro_get: 'Conheça o Centa Pro', pro_manage: 'Centa Pro',
    pro_pitch: 'O Centa é gratuito, sem anúncios e sem rastreamento. O Pro é uma forma de apoiar o desenvolvimento — com alguns extras de agradecimento.',
    pro_unlocked: 'Pro desbloqueado — obrigado! 💚', pro_cta: 'Apoiar e desbloquear', pro_restore: 'Restaurar compra',
    pro_cta_soon: 'As compras chegam com o lançamento na Play Store 🙂', pro_soon_chip: 'Em breve',
    toast_pro_thanks: 'Obrigado por apoiar o Centa! 💚', toast_pro_fail: 'A compra não foi concluída',
    toast_pro_restored: 'Compra restaurada ✓', toast_pro_none: 'Nenhuma compra encontrada nesta conta',
    pro_free_note: 'Tudo o que você já usa continua gratuito, para sempre.',
    pro_f_themes_t: 'Cores premium', pro_f_themes_s: 'Oceano, Pôr do sol, Uva e Céu',
    pro_f_drive_t: 'Backup automático no Google Drive', pro_f_drive_s: 'No seu próprio Drive — o Centa continua sem servidores',
    pro_f_pdf_t: 'Relatório mensal em PDF', pro_f_pdf_s: 'Um extrato caprichado para compartilhar',
    pro_f_csv_t: 'Importar CSV', pro_f_csv_s: 'Traga o histórico do seu banco ou planilha',
    pro_f_roll_t: 'Orçamento acumulativo', pro_f_roll_s: 'O que sobrar do orçamento passa para o próximo mês',
    pro_f_review_t: 'Retrospectiva do ano', pro_f_review_s: 'A história do seu dinheiro, todo ano',
    pro_f_cards_t: 'Cartões e formas de pagamento', pro_f_cards_s: 'Marque cada gasto: cartão, PIX, dinheiro',
    pt_methods: 'Cartões', add_method_btn: '+ Adicionar cartão / método', new_method: 'Novo cartão / método', edit_method: 'Editar cartão / método',
    method_kind: 'Tipo', method_brand: 'Bandeira (opcional)', method_color: 'Cor', save_method: 'Salvar',
    ph_method: 'Nubank', ph_brand: 'Visa', method_paid_with: 'Pago com', method_none: 'Nenhum',
    no_methods: 'Nenhum cartão ou método ainda — adicione um abaixo.',
    methods_pro_blurb: 'Organize os gastos por cartão, PIX ou dinheiro. Só metadados — nunca números de cartão.',
    confirm_del_method: 'Excluir este cartão/método? Suas transações permanecem, apenas sem marcação.',
    profiles: 'Perfis', personal_profile: 'Pessoal', new_profile: 'Novo perfil', profile_name: 'Nome do perfil',
    add_profile: '+ Adicionar perfil', switch_profile: 'Trocar', move_to_profile: 'Mover para perfil', duplicate: '⧉ Duplicar',
    confirm_del_profile: 'Excluir o perfil "{name}" e todos os seus dados? Isso não pode ser desfeito.',
    toast_profile_added: 'Perfil adicionado!',
    toast_method_added: 'Método adicionado!', toast_method_saved: 'Método atualizado ✓', toast_enter_name: 'Digite um nome',
    toast_pro_dev_on: 'Pro desbloqueado (dev) 🔓', toast_pro_dev_off: 'Pro bloqueado (dev)',
    rollover_label: 'Acumular orçamento não usado', carried: 'acumulado',
    toast_rollover_on: 'Acúmulo de orçamento ativado 🔁', toast_rollover_off: 'Acúmulo de orçamento desativado',
    about_text: 'Seu dinheiro, seus dados — tudo fica no seu dispositivo. Sem contas, sem rastreamento.',
    drawer_data: 'Dados', drawer_prefs: 'Preferências', export_csv: 'Exportar CSV', export_backup: 'Exportar backup', import_backup: 'Importar backup',
    nav_home: 'Início', nav_history: 'Histórico', nav_plan: 'Plano', nav_charts: 'Gráficos',
    onb_sub: 'Seu dinheiro, seus dados.<br>Tudo fica no seu dispositivo.',
    onb_f1_t: 'Adicione transações na hora', onb_f1_s: 'Receitas, despesas e poupança num toque',
    onb_f2_t: 'Planeje com metas e orçamentos', onb_f2_s: 'Defina objetivos e controle assinaturas',
    onb_f3_t: 'Visualize seu dinheiro', onb_f3_s: 'Gráficos e análises todo mês',
    get_started: 'Começar →',
    // dynamic
    toast_goal_created: 'Meta criada!', toast_enter_target: 'Insira um valor alvo',
    toast_cat_added: 'Categoria adicionada!', toast_tx_added: 'Transação adicionada!', toast_enter_valid: 'Insira um valor válido',
    toast_tx_updated: 'Transação atualizada ✓', toast_sub_added: 'Assinatura adicionada! 💳', toast_sub_saved: 'Assinatura atualizada ✓', toast_enter_amount: 'Informe o valor', toast_enter_day: 'Informe um dia válido',
    toast_tx_duplicated: 'Transação duplicada ✓', toast_tx_moved: 'Movida para {name} ✓',
    toast_no_export: 'Nenhuma transação para exportar', toast_backup_exported: 'Backup exportado!',
    toast_backup_restored: 'Backup restaurado ✓', toast_invalid_backup: 'Arquivo de backup inválido', toast_restored: 'Restaurado ✓',
    confirm_archive: 'Arquivar "{name}"?', confirm_del_cat: 'Excluir "{name}"? As transações serão movidas para "Outros".', confirm_del_sub: 'Excluir esta assinatura?',
    spending: 'Gastos', tap_breakdown: 'Toque para detalhes ›', no_expenses: 'Sem despesas',
    no_expense_data: 'Sem dados de despesas', no_savings_month: 'Sem poupança neste mês',
    goals_label: 'Metas', no_goal_yet: 'Nenhuma meta ainda', tap_to_add: 'Toque para adicionar ›', goal_progress: 'Progresso da meta', done_emoji: '🎉 concluída',
    total: 'Total', spending_insights: 'Análise de Gastos', spending_insights_pct: 'Análise de Gastos (% da renda)', pct_of_income: '% da renda',
    remaining: 'restante', to_go: 'faltam', goal_complete: '🎉 Parabéns! Meta concluída!', archive_goal: 'Arquivar esta meta ✓', archive: 'Arquivar ✓',
    carried_over: 'Saldo Anterior', balance_from: 'Saldo de {month}',
    subs_count: '{n} assinatura{s}', per_mo: '/mês', day: 'Dia', pause: '⏸ Pausar', resume: '▶ Retomar', delete: 'Excluir',
    over_budget: 'Orçamento estourado!', pct_used: '{pct}% utilizado', no_budgets: 'Nenhum orçamento definido.<br>Adicione um abaixo.',
    no_custom_exp: 'Nenhuma categoria de despesa personalizada — adicione uma abaixo.', no_custom_inc: 'Nenhuma categoria de receita personalizada — adicione uma abaixo.',
    no_goals_yet: 'Nenhuma meta ainda — adicione uma abaixo.', no_subs: 'Nenhuma assinatura adicionada', no_tx_month: 'Nenhuma transação neste mês', no_tx_found: 'Nenhuma transação encontrada',
    search_tx: 'Buscar transações…', search_results: '{n} resultado(s) em todos os meses',
    no_budgets_set: 'Nenhum orçamento definido', no_transactions: 'Nenhuma transação', monthly_subscriptions: 'Assinaturas Mensais', all_budgeted: 'Todas as categorias têm orçamento',
    csv_date: 'Data', csv_type: 'Tipo', csv_category: 'Categoria', csv_amount: 'Valor', csv_notes: 'Observações',
    pdf_report: 'Exportar relatório PDF', pdf_title: 'Relatório mensal', pdf_generated: 'Gerado em {date}',
    pdf_income: 'Receitas', pdf_expenses: 'Despesas', pdf_savings: 'Poupança', pdf_net: 'Saldo do mês',
    pdf_by_category: 'Despesas por categoria', pdf_budgets: 'Orçamentos', pdf_goals: 'Metas', pdf_methods: 'Gastos por forma de pagamento', pdf_transactions: 'Transações',
    pdf_date: 'Data', pdf_category: 'Categoria', pdf_note: 'Observação', pdf_amount: 'Valor',
    pdf_footer: 'Gerado pelo Centa — seus dados ficam no seu dispositivo',
    toast_pdf_done: 'Relatório PDF exportado!',
    import_csv: 'Importar de CSV',
    csv_import_title: 'Importar de CSV', csv_import_sub: 'Escolha as colunas do seu arquivo e confira a prévia abaixo.',
    csv_has_header: 'A primeira linha é um cabeçalho', csv_col_date: 'Coluna da data', csv_col_amount: 'Coluna do valor', csv_col_desc: 'Coluna da descrição',
    csv_date_format: 'Formato da data', csv_fmt_auto: 'Detectar automaticamente',
    csv_neg_expense: 'Valores negativos são despesas', csv_cat_expense: 'Categoria para despesas', csv_cat_income: 'Categoria para receitas',
    csv_preview: 'Prévia', csv_do_import: 'Importar', csv_column: 'Coluna {n}',
    csv_summary: '{ok} para importar · {skip} ignoradas', csv_summary_dupes: '{ok} para importar · {dup} duplicadas · {skip} ilegíveis',
    csv_none_readable: 'Nenhuma linha legível — confira as colunas escolhidas',
    csv_all_dupes: 'Todas essas linhas já estão no Centa',
    toast_csv_empty: 'Esse arquivo parece vazio', toast_csv_none: 'Nada para importar',
    toast_csv_done_one: '1 transação importada ✓', toast_csv_done: '{n} transações importadas ✓',
    toast_csv_done_dupes: '{n} importadas · {d} duplicadas ignoradas ✓',
    review_title: 'Retrospectiva do Ano', review_share: 'Compartilhar', review_wrapped: 'RETROSPECTIVA DO ANO',
    review_earned: 'Recebido', review_spent: 'Gasto', review_saved: 'Poupado', review_net: 'Saldo',
    review_rate: 'Você guardou {pct}% do que recebeu',
    review_top_cats: 'PRINCIPAIS CATEGORIAS', review_monthly: 'GASTOS POR MÊS',
    review_biggest: 'Maior mês: {month}', review_txcount: '{n} transações registradas',
    review_footer: 'Feito com o Centa', review_empty: 'Nada registrado em {year} ainda',
    toast_review_shared: 'Imagem pronta para compartilhar!', toast_review_fail: 'Não foi possível criar a imagem',
    drive_title: 'Backup no Google Drive',
    drive_desc: 'Os backups vão para uma pasta privada do app no seu próprio Google Drive. O Centa não tem servidores e não vê seus dados.',
    drive_auto: 'Backup automático após alterações', drive_backup_now: 'Fazer backup agora', drive_restore: 'Restaurar do Drive',
    drive_last: 'Último backup: {when}', drive_never: 'Nenhum backup ainda',
    drive_confirm_restore: 'Substituir todos os dados atuais pelo backup do Google Drive?',
    toast_drive_done: 'Backup salvo no Drive ✓', toast_drive_fail: 'Não foi possível acessar o Google Drive', toast_drive_none: 'Nenhum backup encontrado no Drive',
  },
};

// Built-in category labels per language (custom categories keep the user's text).
const CAT_LABELS = {
  en: { food:'Food & Dining', housing:'Housing & Rent', transport:'Transport', entertainment:'Entertainment', healthcare:'Healthcare', shopping:'Shopping', utilities:'Utilities', education:'Education', other:'Other', salary:'Salary', freelance:'Freelance', gift:'Gift', other_inc:'Other', invest:'Investments', emergency:'Emergency Fund', retire:'Retirement', gen_save:'General Savings' },
  pt: { food:'Alimentação', housing:'Moradia e Aluguel', transport:'Transporte', entertainment:'Entretenimento', healthcare:'Saúde', shopping:'Compras', utilities:'Contas e Serviços', education:'Educação', other:'Outros', salary:'Salário', freelance:'Freelance', gift:'Presente', other_inc:'Outros', invest:'Investimentos', emergency:'Reserva de Emergência', retire:'Aposentadoria', gen_save:'Poupança Geral' },
};

function tr(key, vars) {
  const dict = I18N[appLang] || I18N.en;
  let s = (key in dict) ? dict[key] : (I18N.en[key] != null ? I18N.en[key] : key);
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}

function applyStaticI18n() {
  document.documentElement.lang = appLang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = tr(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = tr(el.dataset.i18nPh); });
}

function setLang(code) {
  appLang = code;
  localStorage.setItem('ft_lang', code);
  const ls = document.getElementById('setting-language');
  if (ls) ls.value = code;
  applyStaticI18n();
  syncProUI(); // drawer Pro label is set dynamically, not via data-i18n
  buildCategorySelect(addType);  // Add-page category dropdown
  rebuildRecCategory();          // Subscription category dropdown
  renderBudgets();               // Plan lists + budget-category dropdown
  renderPaymentMethods();        // Cards list + kind labels
  rebuildMethodSelects();
  renderDashboard();
  renderPage(currentPage);
}

function allCats(type) {
  // Built-in labels are translated per language; custom categories keep the user's text.
  const base   = (CATEGORIES[type] || []).map(c => ({ id: c.id, emoji: c.emoji, label: (CAT_LABELS[appLang] && CAT_LABELS[appLang][c.id]) || c.label }));
  const custom = (state.customCategories && state.customCategories[type]) || [];
  return [...base, ...custom];
}

function catInfo(id) {
  const found = [...CATEGORIES.expense, ...CATEGORIES.income, ...CATEGORIES.savings].find(c => c.id === id);
  if (found) return { emoji: found.emoji, label: (CAT_LABELS[appLang] && CAT_LABELS[appLang][id]) || found.label };
  for (const type of ['expense', 'income']) {
    const c = (state.customCategories[type] || []).find(c => c.id === id);
    if (c) return c;
  }
  const goal = state.goals.find(g => g.id === id);
  if (goal) return { label: goal.name, emoji: goal.emoji || '🎯' };
  return { label: id, emoji: '💸' };
}

// ── Payment methods (Centa Pro) ──────────────────────────
// Non-sensitive metadata only (name, brand, colour, kind) — no card numbers,
// no balances. A transaction's optional `method` field references one by id.
const METHOD_KINDS = [
  { id: 'card',  emoji: '💳', en: 'Card',  pt: 'Cartão' },
  { id: 'pix',   emoji: '⚡', en: 'PIX',   pt: 'PIX' },
  { id: 'cash',  emoji: '💵', en: 'Cash',  pt: 'Dinheiro' },
  { id: 'other', emoji: '🏷️', en: 'Other', pt: 'Outro' },
];
const METHOD_COLORS = ['#6366f1', '#ef4444', '#f59e0b', '#10b981', '#a855f7', '#06b6d4', '#ec4899', '#64748b'];
function methodKindMeta(kind) { return METHOD_KINDS.find(k => k.id === kind) || METHOD_KINDS[3]; }
function methodKindLabel(kind) { const k = methodKindMeta(kind); return appLang === 'pt' ? k.pt : k.en; }

// Name is optional for PIX/Cash — fall back to the kind label there.
function methodDisplayName(m) { return (m.name && m.name.trim()) ? m.name : methodKindLabel(m.kind); }
function methodNeedsName(kind) { return kind === 'card' || kind === 'other'; }

function methodInfo(id) {
  if (!id) return null;
  const m = (state.paymentMethods || []).find(x => x.id === id);
  if (!m) return null; // deleted method → treated as "none"
  return { name: methodDisplayName(m), kind: m.kind, brand: m.brand || '', color: m.color || '#64748b', emoji: methodKindMeta(m.kind).emoji };
}

// ── Profiles ─────────────────────────────────────────────
// Each profile owns an isolated copy of the finance data (transactions, budgets,
// goals, subscriptions, categories, payment methods). Everything else — currency,
// language, theme, PIN, Pro entitlement — stays global across profiles.
//
// Zero-migration namespacing: the DEFAULT profile keeps the original unprefixed
// keys (`ft_transactions`, …), so an existing install's data simply becomes its
// "Personal" profile with nothing moved. Extra profiles suffix their keys with
// `__<profileId>` (e.g. `ft_transactions__prof_ab12`).
const PROFILE_STORES = ['transactions', 'budgets', 'goals', 'recurring', 'recurringLog', 'customCategories', 'paymentMethods'];

function getProfiles() { try { return JSON.parse(localStorage.getItem('ft_profiles') || '[]'); } catch { return []; } }
function activeProfileId() { return localStorage.getItem('ft_activeProfile') || 'default'; }
function activeProfile() { return getProfiles().find(p => p.id === activeProfileId()) || getProfiles()[0] || null; }
// Storage key for a per-profile store under a given profile id (default = legacy key).
function storeKey(store, id = activeProfileId()) { return id === 'default' ? `ft_${store}` : `ft_${store}__${id}`; }

// Seed the default profile on first run; self-heal a dangling active id. Idempotent.
function ensureProfiles() {
  if (!localStorage.getItem('ft_profiles')) {
    localStorage.setItem('ft_profiles', JSON.stringify([{ id: 'default', name: tr('personal_profile'), emoji: '👤', color: '#6366f1' }]));
  }
  const profs = getProfiles();
  if (!profs.some(p => p.id === activeProfileId())) {
    localStorage.setItem('ft_activeProfile', profs[0] ? profs[0].id : 'default');
  }
}

// ── Persistence ──────────────────────────────────────────
function save() {
  localStorage.setItem(storeKey('transactions'),     JSON.stringify(state.transactions));
  localStorage.setItem(storeKey('budgets'),          JSON.stringify(state.budgets));
  localStorage.setItem(storeKey('goals'),            JSON.stringify(state.goals));
  localStorage.setItem(storeKey('recurring'),        JSON.stringify(state.recurring));
  localStorage.setItem(storeKey('recurringLog'),     JSON.stringify(state.recurringLog));
  localStorage.setItem(storeKey('customCategories'), JSON.stringify(state.customCategories));
  localStorage.setItem(storeKey('paymentMethods'),   JSON.stringify(state.paymentMethods));
  maybeScheduleDrive();
}

function load() {
  state.transactions      = JSON.parse(localStorage.getItem(storeKey('transactions'))     || '[]');
  state.budgets           = JSON.parse(localStorage.getItem(storeKey('budgets'))          || '{}');
  state.goals             = JSON.parse(localStorage.getItem(storeKey('goals'))            || '[]');
  state.recurring         = JSON.parse(localStorage.getItem(storeKey('recurring'))        || '[]');
  state.recurringLog      = JSON.parse(localStorage.getItem(storeKey('recurringLog'))     || '{}');
  state.customCategories  = JSON.parse(localStorage.getItem(storeKey('customCategories')) || '{"expense":[],"income":[]}');
  state.paymentMethods    = JSON.parse(localStorage.getItem(storeKey('paymentMethods'))   || '[]');
}

// ── Profile CRUD + switching ─────────────────────────────
function createProfile(name, emoji) {
  const profs = getProfiles();
  const id = 'prof_' + uid();
  profs.push({ id, name: (name || '').trim() || tr('new_profile'), emoji: emoji || '📊', color: '#6366f1' });
  localStorage.setItem('ft_profiles', JSON.stringify(profs));
  switchProfile(id); // new profile has no stored keys yet → load() yields empty state
}

function renameProfile(id, name, emoji) {
  const profs = getProfiles();
  const p = profs.find(x => x.id === id);
  if (!p) return;
  if (name != null) p.name = name.trim() || p.name;
  if (emoji != null) p.emoji = emoji || p.emoji;
  localStorage.setItem('ft_profiles', JSON.stringify(profs));
  renderProfilesSheet();
  updateDrawerProfile();
}

function deleteProfile(id) {
  let profs = getProfiles();
  if (profs.length <= 1) return; // never orphan the user — keep at least one profile
  if (!confirm(tr('confirm_del_profile', { name: (profs.find(p => p.id === id) || {}).name || '' }))) return;
  PROFILE_STORES.forEach(store => localStorage.removeItem(storeKey(store, id))); // drop its data
  profs = profs.filter(p => p.id !== id);
  localStorage.setItem('ft_profiles', JSON.stringify(profs));
  if (activeProfileId() === id) switchProfile(profs[0].id);
  else { renderProfilesSheet(); updateDrawerProfile(); }
}

function switchProfile(id) {
  if (!getProfiles().some(p => p.id === id)) return;
  localStorage.setItem('ft_activeProfile', id);
  load();
  autoAddRecurring();
  rebuildRecCategory();
  rebuildMethodSelects();
  renderRecurringList();
  renderRecurringDashboard();
  renderPage(currentPage);
  renderDashboard();
  renderProfilesSheet();
  updateDrawerProfile();
  closeSheet('sheet-profiles');
  closeDrawer();
}

// Reflect the active profile on the drawer chip.
function updateDrawerProfile() {
  const p = activeProfile();
  const emo = document.getElementById('drawer-profile-emoji');
  const nam = document.getElementById('drawer-profile-name');
  if (emo) emo.textContent = p ? p.emoji : '👤';
  if (nam) nam.textContent = p ? p.name : tr('personal_profile');
}

// Render the profile picker list: tap a row to switch; rename / delete controls.
function renderProfilesSheet() {
  const wrap = document.getElementById('profiles-list');
  if (!wrap) return;
  const profs = getProfiles();
  const active = activeProfileId();
  const canDelete = profs.length > 1;
  wrap.innerHTML = profs.map(p => {
    const isActive = p.id === active;
    return `<div class="goal-list-item" style="${isActive ? 'border-color:var(--accent)' : ''}">
      <div style="display:flex;align-items:center;gap:10px">
        <button class="btn btn-outline" style="flex:1;justify-content:flex-start;text-align:left;font-size:15px;padding:10px 12px;${isActive ? 'font-weight:700' : ''}"
          onclick="switchProfile('${p.id}')">
          ${p.emoji} ${escapeHtml(p.name)} ${isActive ? '✓' : ''}
        </button>
        <button class="btn btn-outline" style="font-size:13px;padding:10px 12px" onclick="promptRenameProfile('${p.id}')" aria-label="Rename">✏</button>
        ${canDelete ? `<button class="btn btn-outline" style="font-size:13px;padding:10px 12px;color:var(--red);border-color:var(--red)" onclick="deleteProfile('${p.id}')" aria-label="Delete">🗑</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

function promptRenameProfile(id) {
  const p = getProfiles().find(x => x.id === id);
  if (!p) return;
  const name = prompt(tr('profile_name'), p.name);
  if (name == null) return; // cancelled
  renameProfile(id, name, null);
}

function addProfileFromForm(e) {
  e.preventDefault();
  const name  = document.getElementById('prof-name').value.trim();
  const emoji = document.getElementById('prof-emoji').value || '📊';
  if (!name) return;
  createProfile(name, emoji);
  document.getElementById('prof-name').value = '';
  resetEmojiPicker('prof-emoji-picker', 'prof-emoji');
  showToast(tr('toast_profile_added'));
}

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
let appCurrency = localStorage.getItem('ft_currency') || 'BRL';
function currencyConf() { return CURRENCIES.find(c => c.code === appCurrency) || CURRENCIES[0]; }

function setCurrency(code) {
  appCurrency = code;
  localStorage.setItem('ft_currency', code);
  refreshRates(); // base changed → refetch
  renderPage(currentPage);
  renderDashboard();
}

// ── Secondary currency at live rates (Centa Pro) ─────────
// Shows an "≈ $X" line on the balance card. The only network call: fetching a
// public rate for the currency pair — no financial data ever leaves the device.
// Cached daily; works offline on the last fetched rate.
function secondaryCurrency() { return isPro() ? (localStorage.getItem('ft_secondaryCurrency') || '') : ''; }
function cachedRates() { try { return JSON.parse(localStorage.getItem('ft_rateCache') || 'null'); } catch { return null; } }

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
    localStorage.setItem('ft_rateCache', JSON.stringify({ base, rates: d.rates, fetchedAt: Date.now() }));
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
  localStorage.setItem('ft_secondaryCurrency', code);
  refreshRates();
  renderDashboard();
}

function syncSecondaryCurrencyUI() {
  const sel = document.getElementById('setting-second-currency');
  if (!sel) return;
  sel.innerHTML = `<option value="">${tr('second_off')}</option>` +
    CURRENCIES.filter(c => c.code !== appCurrency).map(c => `<option value="${c.code}">${c.label}</option>`).join('');
  sel.value = isPro() ? (localStorage.getItem('ft_secondaryCurrency') || '') : '';
  const tag = document.getElementById('second-currency-pro-tag');
  if (tag) tag.classList.toggle('hide', isPro());
}

// ── Theme & accent ───────────────────────────────────────
let appTheme  = localStorage.getItem('ft_theme')  || 'system';
let appAccent = localStorage.getItem('ft_accent') || 'indigo';

function resolveTheme() {
  return appTheme === 'system'
    ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : appTheme;
}

function applyTheme() {
  document.documentElement.dataset.theme  = resolveTheme();
  document.documentElement.dataset.accent = appAccent;
  document.querySelectorAll('#theme-seg button').forEach(b => b.classList.toggle('active', b.dataset.themeMode === appTheme));
  document.querySelectorAll('.accent-dot').forEach(d => d.classList.toggle('active', d.dataset.a === appAccent));
}

function setTheme(mode) { appTheme = mode;  localStorage.setItem('ft_theme', mode); applyTheme(); }
function setAccent(a) {
  if (PRO_ACCENTS.includes(a) && !requirePro('themes')) return;
  appAccent = a;
  localStorage.setItem('ft_accent', a);
  applyTheme();
}

// ── Centa Pro ────────────────────────────────────────────
// Positioning: "donation with benefits" — no nag screens, no FOMO. The panel and
// the single drawer entry are the only touchpoints (see docs/CENTA_PRO_SPEC.md).
// Entitlement source of truth will be Play Billing (M4); ft_pro is the offline cache.
const PRO_ACCENTS = ['ocean', 'sunset', 'grape', 'sky'];
// ⚠️ MUST be false for the Play Store build (Gabriel's decision) — the 7-tap
// About-version unlock is a free-Pro backdoor. Kept true only during dev, since
// real purchases can't be tested off Play. Gabriel gets Pro free via a Play
// Console license-tester account once the app is on the internal track.
const DEV_UNLOCK = true; // 7-tap toggle on the About version line

function isPro() { return localStorage.getItem('ft_pro') === '1'; }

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
  openSheet('sheet-settings');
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
    if (owned && owned.owned && !isPro()) { localStorage.setItem('ft_pro', '1'); syncProUI(); }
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
      localStorage.setItem('ft_pro', '1');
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
    if (r && r.owned) { localStorage.setItem('ft_pro', '1'); syncProUI(); showToast(tr('toast_pro_restored')); }
    else showToast(tr('toast_pro_none'));
  } catch (e) { console.error('restore failed', e); showToast(tr('toast_pro_fail')); }
}

function syncProUI() {
  const pro = isPro();
  document.getElementById('drawer-pro-label').textContent = tr(pro ? 'pro_manage' : 'pro_get');
  document.getElementById('pro-cta-wrap').style.display = pro ? 'none' : 'block';
  document.getElementById('pro-unlocked-badge').style.display = pro ? 'block' : 'none';
  document.querySelectorAll('.accent-dot').forEach(d => d.classList.toggle('locked', !pro && PRO_ACCENTS.includes(d.dataset.a)));
  // If entitlement goes away while a premium accent is active, fall back gracefully
  if (!pro && PRO_ACCENTS.includes(appAccent)) {
    appAccent = 'indigo';
    localStorage.setItem('ft_accent', 'indigo');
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
  localStorage.setItem('ft_pro', on ? '1' : '0');
  syncProUI();
  renderBudgets();
  renderDashboard();
  showToast(tr(on ? 'toast_pro_dev_on' : 'toast_pro_dev_off'));
}

// ── App lock (PIN) ───────────────────────────────────────
// PIN is stored as a salted SHA-256 hash (ft_pinHash + ft_pinSalt), never plaintext.
// Lock keys are device-local prefs — excluded from backup JSON like other ft_ prefs.
let lockOn = localStorage.getItem('ft_lockOn') === '1';
let pinFlow = null;   // { mode: 'set'|'change'|'disable', step: 'current'|'new'|'confirm', first }
let lockEntry = '';
let hiddenAt = 0;
const LOCK_GRACE_MS = 60000; // don't re-lock for quick app switches under 60s

async function hashPin(pin, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function verifyPin(pin) {
  const salt = localStorage.getItem('ft_pinSalt') || '';
  return (await hashPin(pin, salt)) === localStorage.getItem('ft_pinHash');
}
async function storePin(pin) {
  const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem('ft_pinSalt', salt);
  localStorage.setItem('ft_pinHash', await hashPin(pin, salt));
}

function buildPinPad(padEl, onKey) {
  padEl.innerHTML = ['1','2','3','4','5','6','7','8','9','','0','⌫']
    .map(k => k === '' ? '<span></span>' : `<button type="button" data-k="${k}">${k}</button>`).join('');
  padEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => onKey(b.dataset.k)));
}
function renderPinDots(el, n) {
  el.innerHTML = [0, 1, 2, 3].map(i => `<span class="pin-dot${i < n ? ' filled' : ''}"></span>`).join('');
}
function pinShake(dotsEl) {
  renderPinDots(dotsEl, 0);
  dotsEl.classList.remove('shake');
  void dotsEl.offsetWidth; // restart animation
  dotsEl.classList.add('shake');
}

function syncLockUI() {
  const sw = document.getElementById('lock-switch');
  sw.setAttribute('aria-checked', lockOn ? 'true' : 'false');
  document.getElementById('change-pin-btn').style.display = lockOn ? 'block' : 'none';
  document.getElementById('pin-note').style.display = lockOn ? 'block' : 'none';
}

function toggleLock() { openPinSheet(lockOn ? 'disable' : 'set'); }

function openPinSheet(mode) {
  pinFlow = { mode, step: mode === 'set' ? 'new' : 'current', first: '', entry: '' };
  updatePinSheet();
  openSheet('sheet-pin');
}
function cancelPinFlow() { pinFlow = null; closeSheet('sheet-pin'); }

function updatePinSheet() {
  const titles = { current: 'pin_current_title', new: 'pin_set_title', confirm: 'pin_confirm_title' };
  document.getElementById('pin-sheet-title').textContent = tr(titles[pinFlow.step]);
  renderPinDots(document.getElementById('pin-sheet-dots'), pinFlow.entry.length);
}

async function pinSheetKey(k) {
  if (!pinFlow) return;
  if (k === '⌫') pinFlow.entry = pinFlow.entry.slice(0, -1);
  else if (pinFlow.entry.length < 4) pinFlow.entry += k;
  updatePinSheet();
  if (pinFlow.entry.length < 4) return;

  const pin = pinFlow.entry;
  pinFlow.entry = '';
  const dots = document.getElementById('pin-sheet-dots');

  if (pinFlow.step === 'current') {
    if (!(await verifyPin(pin))) { pinShake(dots); return; }
    if (pinFlow.mode === 'disable') {
      lockOn = false;
      localStorage.setItem('ft_lockOn', '0');
      localStorage.removeItem('ft_pinHash');
      localStorage.removeItem('ft_pinSalt');
      syncLockUI();
      cancelPinFlow();
      showToast(tr('toast_lock_off'));
    } else {
      pinFlow.step = 'new';
      updatePinSheet();
    }
  } else if (pinFlow.step === 'new') {
    pinFlow.first = pin;
    pinFlow.step = 'confirm';
    updatePinSheet();
  } else { // confirm
    if (pin !== pinFlow.first) {
      pinFlow.first = '';
      pinFlow.step = 'new';
      updatePinSheet();
      pinShake(dots);
      showToast(tr('pin_mismatch'));
      return;
    }
    await storePin(pin);
    const wasChange = pinFlow.mode === 'change';
    lockOn = true;
    localStorage.setItem('ft_lockOn', '1');
    syncLockUI();
    cancelPinFlow();
    showToast(tr(wasChange ? 'toast_pin_changed' : 'toast_pin_set'));
  }
}

function showLock() {
  if (!lockOn) return;
  lockEntry = '';
  renderPinDots(document.getElementById('lock-dots'), 0);
  document.documentElement.classList.add('locked');
}

async function lockKey(k) {
  if (k === '⌫') lockEntry = lockEntry.slice(0, -1);
  else if (lockEntry.length < 4) lockEntry += k;
  const dots = document.getElementById('lock-dots');
  renderPinDots(dots, lockEntry.length);
  if (lockEntry.length < 4) return;
  const pin = lockEntry;
  lockEntry = '';
  if (await verifyPin(pin)) document.documentElement.classList.remove('locked');
  else pinShake(dots);
}

function initLock() {
  // Corrupt/inconsistent state guard: lock flag without a stored PIN would be unopenable
  if (lockOn && !localStorage.getItem('ft_pinHash')) {
    lockOn = false;
    localStorage.setItem('ft_lockOn', '0');
    document.documentElement.classList.remove('locked');
  }
  buildPinPad(document.getElementById('pin-sheet-pad'), pinSheetKey);
  buildPinPad(document.getElementById('lock-pad'), lockKey);
  syncLockUI();
  if (lockOn) showLock(); // head script already added .locked pre-paint; this resets the dots
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (lockOn && Date.now() - hiddenAt > LOCK_GRACE_MS) showLock();
  });
}

// ── Helpers ──────────────────────────────────────────────
function fmt(n) {
  const c = currencyConf();
  return new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.code }).format(n);
}

// Sum of all transactions up to the last day of `ym` (YYYY-MM)
function cumulativeBalance(ym) {
  const [y, m] = ym.split('-').map(Number);
  const cutoff = new Date(y, m, 0).toISOString().slice(0, 10); // last day of month
  return state.transactions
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

function prevMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 2, 1).toISOString().slice(0, 7);
}

function buildCarryHtml(amount, fromYm) {
  const sign = amount >= 0 ? '+' : '';
  return `<div class="tx-item">
    <div class="tx-icon" style="background:rgba(168,85,247,.15)">↩</div>
    <div class="tx-info">
      <div class="tx-cat" style="color:var(--carry)">${tr('carried_over')}</div>
      <div class="tx-note">${tr('balance_from', { month: monthLabel(fromYm) })}</div>
    </div>
    <span class="tx-amount carry">${sign}${fmt(amount)}</span>
  </div>`;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ── Balance visibility ───────────────────────────────────
let balanceHidden = localStorage.getItem('ft_balanceHidden') === '1';

function syncEyeIcon() {
  const icon = document.getElementById('eye-icon');
  if (icon) {
    icon.innerHTML = balanceHidden
      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  }
}

function toggleBalance() {
  balanceHidden = !balanceHidden;
  localStorage.setItem('ft_balanceHidden', balanceHidden ? '1' : '0');
  syncEyeIcon();
  renderDashboard();
}

// ── Navigation ───────────────────────────────────────────
let currentPage = 'dashboard';
const pages = ['dashboard', 'add', 'transactions', 'budgets', 'charts'];

function showPage(id) {
  currentPage = id;
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + id));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.page === id));
  const fab = document.querySelector('.fab-wrap');
  if (fab) fab.style.display = id === 'add' ? 'none' : 'block';
  renderPage(id);
}

function renderPage(id) {
  switch (id) {
    case 'dashboard':    renderDashboard(); break;
    case 'transactions': renderTransactions(); break;
    case 'budgets':      renderBudgets(); break;
    case 'charts':       renderCharts(); break;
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

// Faint trend line of the running balance over the last 6 months, drawn on the
// hero card. Hidden when balances are hidden.
function renderBalanceSparkline() {
  const wrap = document.getElementById('balance-spark');
  if (!wrap) return;
  if (balanceHidden) { wrap.innerHTML = ''; return; }

  const months = [];
  let ym = state.currentMonth;
  for (let i = 0; i < 6; i++) { months.unshift(ym); ym = prevMonth(ym); }
  const vals = months.map(m => cumulativeBalance(m));

  const min = Math.min(...vals), max = Math.max(...vals);
  const range = (max - min) || 1;
  const W = 100, H = 30, pad = 3;
  const pts = vals.map((v, i) => [
    pad + (i / (vals.length - 1)) * (W - 2 * pad),
    pad + (1 - (v - min) / range) * (H - 2 * pad),
  ]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = `M${pts[0][0].toFixed(1)} ${H} ` + pts.map(p => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ` L${pts[pts.length - 1][0].toFixed(1)} ${H} Z`;

  wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}">
    <path d="${area}" fill="rgba(255,255,255,.13)"/>
    <path d="${line}" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`;
}

// ── Dashboard ────────────────────────────────────────────
function renderDashboard() {
  const txs = txForMonth(state.currentMonth);
  const income  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const savings = txs.filter(t => t.type === 'savings').reduce((s, t) => s + t.amount, 0);
  const balance = cumulativeBalance(state.currentMonth); // running total up to end of this month

  const mask = v => balanceHidden ? '••••••' : v;
  const balEl = document.getElementById('dash-balance');
  if (balanceHidden) { balEl.textContent = '••••••'; balEl._val = balance; }
  else animateValue(balEl, balance, v => fmt(v));
  document.getElementById('dash-income').textContent   = mask(fmt(income));
  document.getElementById('dash-expense').textContent  = mask(fmt(expense));
  document.getElementById('dash-savings').textContent  = mask(fmt(savings));
  document.getElementById('dash-month-label').textContent = monthLabel(state.currentMonth);
  const secEl = document.getElementById('dash-balance-secondary');
  if (secEl) secEl.textContent = balanceHidden ? '' : fmtSecondary(balance);
  renderBalanceSparkline();

  // Spending + goal donuts (replaces goal carousel + insights list)
  renderDashDonuts(txs);

  // Subscriptions widget
  renderRecurringDashboard();

  // Carry-over row (balance from previous month)
  const prev = prevMonth(state.currentMonth);
  const carryAmt = cumulativeBalance(prev);
  const carryHtml = carryAmt !== 0 ? buildCarryHtml(carryAmt, prev) : '';

  // Recent transactions (last 8)
  const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const list = document.getElementById('dash-recent');
  if (recent.length === 0 && !carryHtml) {
    list.innerHTML = `<div class="empty"><div class="icon">💸</div><p>${tr('no_tx_month')}</p></div>`;
  } else {
    list.innerHTML = carryHtml + recent.map(txHtml).join('');
  }

  // Budget mini-summary
  renderBudgetSummary(txs);
}

function renderBudgetSummary(txs) {
  const wrap = document.getElementById('dash-budgets');
  const entries = Object.entries(state.budgets);
  if (entries.length === 0) { wrap.innerHTML = `<div style="color:var(--muted);font-size:13px;text-align:center;padding:8px">${tr('no_budgets_set')}</div>`; return; }
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => { spent[t.category] = (spent[t.category] || 0) + t.amount; });
  wrap.innerHTML = entries.map(([cat]) => {
    const { limit } = effectiveBudget(cat);
    const s = spent[cat] || 0;
    const pct = limit > 0 ? Math.min((s / limit) * 100, 100) : 100;
    const cls = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
    const c = catInfo(cat);
    return `<div class="budget-item">
      <div class="budget-row">
        <div class="b-name">${c.emoji} ${c.label}</div>
        <div class="b-amounts">${fmt(s)} / ${fmt(limit)}</div>
      </div>
      <div class="budget-bar"><div class="budget-fill ${cls}" style="width:${pct}%"></div></div>
    </div>`;
  }).join('');
}

// Spending breakdown for the Charts page (moved off the dashboard).
// With income, shows each expense category as a % of income with warn/over flags;
// with no income for the month, falls back to plain amounts.
function renderChartsInsights(txs) {
  const wrap = document.getElementById('charts-insights');
  if (!wrap) return;

  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    spent[t.category] = (spent[t.category] || 0) + t.amount;
  });

  const items = Object.entries(spent)
    .map(([cat, amt]) => ({ cat, amt, pct: income > 0 ? (amt / income) * 100 : 0 }))
    .sort((a, b) => b.amt - a.amt);

  if (!items.length) { wrap.innerHTML = ''; return; }

  const hasIncome = income > 0;
  wrap.innerHTML = `
    <div class="section-title">${hasIncome ? tr('spending_insights_pct') : tr('spending_insights')}</div>
    <div class="card card-sm">
      ${items.map(x => {
        const c = catInfo(x.cat);
        const warn = x.pct >= 50;
        const over = x.pct >= 100;
        const color = over ? 'var(--red)' : warn ? 'var(--yellow)' : 'var(--muted)';
        const flag  = over ? '🔴 ' : warn ? '⚠️ ' : '';
        const right = hasIncome ? `${flag}${Math.round(x.pct)}${tr('pct_of_income')}` : fmt(x.amt);
        return `<div class="insight-row">
          <span class="insight-cat">${c.emoji} ${c.label}</span>
          <span class="insight-pct" style="color:${color}">${right}</span>
        </div>`;
      }).join('')}
    </div>`;
}

// ── Dashboard donuts (spending + goal) ───────────────────
const DONUT_COLORS = ['#6366f1','#ef4444','#f59e0b','#06b6d4','#22c55e','#a855f7','#f97316','#ec4899','#14b8a6','#94a3b8'];
let dashGoalId = localStorage.getItem('ft_dashGoalId') || null;

// segments: [{ frac, color, emoji? }] — frac is 0..1; arcs drawn clockwise from 12 o'clock.
// opts.labels: place each segment's emoji on the ring band (skips slivers too small to fit).
function donutRing(segments, opts = {}) {
  const r = 42, C = 2 * Math.PI * r;
  const cap = opts.rounded ? ' stroke-linecap="round"' : '';
  let off = 0;
  const arcs = [], labels = [];
  segments.forEach(s => {
    const len = Math.max(s.frac, 0) * C;
    arcs.push(`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 50 50)"${cap}/>`);
    if (opts.labels && s.emoji && s.frac >= 0.08) {
      const ang = (off + len / 2) / C * 2 * Math.PI - Math.PI / 2; // mid-angle, 0 = 12 o'clock
      const lx = 50 + r * Math.cos(ang);
      const ly = 50 + r * Math.sin(ang);
      labels.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-size="11" text-anchor="middle" dominant-baseline="central">${s.emoji}</text>`);
    }
    off += len;
  });
  return `<svg viewBox="0 0 100 100" width="96" height="96"><circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(148,163,184,.18)" stroke-width="14"/>${arcs.join('')}${labels.join('')}</svg>`;
}

function renderDashDonuts(txs) {
  const wrap = document.getElementById('dash-donuts');
  if (!wrap) return;
  const mask = v => balanceHidden ? '••••••' : v;

  // ── Spending tile: expenses by category → tap into Charts ──
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => { spent[t.category] = (spent[t.category] || 0) + t.amount; });
  const total = Object.values(spent).reduce((a, b) => a + b, 0);
  const segs = Object.entries(spent).sort((a, b) => b[1] - a[1])
    .map(([cat, amt], i) => ({ frac: total ? amt / total : 0, color: DONUT_COLORS[i % DONUT_COLORS.length], emoji: catInfo(cat).emoji }));
  const spendCenter = total > 0
    ? ''
    : `<div class="donut-center"><div class="dc-sub" style="font-size:11px">${tr('no_expenses')}</div></div>`;
  const spendTile = `<div class="donut-tile" onclick="showPage('charts')">
    <div class="dt-label">${tr('spending')}</div>
    <div class="donut-svg-wrap">${donutRing(segs, { labels: true })}${spendCenter}</div>
    <div class="dt-cap">${tr('tap_breakdown')}</div>
  </div>`;

  // ── Goal tile: selected goal, cycles on tap, selection persisted ──
  const active = state.goals.filter(g => !g.archived);
  let goalTile;
  if (!active.length) {
    goalTile = `<div class="donut-tile" onclick="showPage('budgets')">
      <div class="dt-label">${tr('goals_label')}</div>
      <div class="donut-svg-wrap">${donutRing([])}<div class="donut-center"><div class="dc-sub" style="font-size:11px">${tr('no_goal_yet')}</div></div></div>
      <div class="dt-cap">${tr('tap_to_add')}</div>
    </div>`;
  } else {
    const goal = active.find(g => g.id === dashGoalId) || active[0];
    dashGoalId = goal.id;
    localStorage.setItem('ft_dashGoalId', dashGoalId);
    const prog = goalProgress(goal.id);
    const pct  = goal.target > 0 ? Math.min(prog / goal.target * 100, 100) : 0;
    const rem  = Math.max(goal.target - prog, 0);
    const done = prog >= goal.target;
    const color = done ? 'var(--green)' : 'var(--savings)';
    const center = `<div class="dc-main">${Math.round(pct)}%</div><div class="dc-sub">${done ? tr('done_emoji') : mask(fmt(rem))}</div>`;
    const footer = active.length > 1
      ? `<div class="donut-dots">${active.map(g => `<span class="dd${g.id === goal.id ? ' on' : ''}"></span>`).join('')}</div>`
      : `<div class="dt-cap">${tr('goal_progress')}</div>`;
    goalTile = `<div class="donut-tile" onclick="cycleDashGoal()">
      <div class="dt-label">${goal.emoji || '🎯'} ${goal.name}</div>
      <div class="donut-svg-wrap">${donutRing([{ frac: pct / 100, color }], { rounded: true })}<div class="donut-center">${center}</div></div>
      ${footer}
    </div>`;
  }
  wrap.innerHTML = spendTile + goalTile;
}

function cycleDashGoal() {
  const active = state.goals.filter(g => !g.archived);
  if (active.length <= 1) return; // single goal: nothing to cycle
  const idx = Math.max(0, active.findIndex(g => g.id === dashGoalId));
  dashGoalId = active[(idx + 1) % active.length].id;
  localStorage.setItem('ft_dashGoalId', dashGoalId);
  renderDashDonuts(txForMonth(state.currentMonth));
}

function txHtml(t, allowDelete = false) {
  const c = catInfo(t.category);
  const mi = methodInfo(t.method);
  const bg   = t.type === 'income'  ? 'rgba(34,197,94,.15)'
             : t.type === 'savings' ? 'rgba(6,182,212,.15)'
             :                        'rgba(239,68,68,.15)';
  const sign = t.type === 'income'  ? '+' : t.type === 'savings' ? '→' : '-';
  const actions = allowDelete ? `<div class="tx-actions">
      <button class="tx-edit" onclick="openEditModal('${t.id}')" aria-label="Edit">✏</button>
      <button class="tx-delete" onclick="deleteTx('${t.id}')" aria-label="Delete">🗑</button>
    </div>` : '';
  return `<div class="tx-item">
    <div class="tx-icon" style="background:${bg}">${c.emoji}</div>
    <div class="tx-info">
      <div class="tx-cat">${c.label}</div>
      <div class="tx-date">${new Date(t.date + 'T12:00:00').toLocaleDateString(dateLocale(), { month: 'short', day: 'numeric' })}</div>
      ${t.notes ? `<div class="tx-note">${t.notes}</div>` : ''}
      ${mi ? `<div class="tx-method"><span class="dot" style="background:${mi.color}"></span>${mi.emoji} ${escapeHtml(mi.name)}</div>` : ''}
    </div>
    <div class="tx-right">
      <span class="tx-amount ${t.type}">${sign}${fmt(t.amount)}</span>
      ${actions}
    </div>
  </div>`;
}

// ── Add Transaction ──────────────────────────────────────
let addType = 'expense';
let rawCents = 0; // banking-style input state

function initAddPage() {
  document.getElementById('add-expense-btn').onclick = () => setAddType('expense');
  document.getElementById('add-income-btn').onclick  = () => setAddType('income');
  document.getElementById('add-savings-btn').onclick = () => setAddType('savings');
  document.getElementById('add-date').value = new Date().toISOString().slice(0, 10);
  setAddType('expense');
  document.getElementById('add-form').onsubmit = submitAdd;
  initAmountInput();
}

function initAmountInput() {
  const input = document.getElementById('add-amount');
  input.addEventListener('beforeinput', e => {
    e.preventDefault();
    switch (e.inputType) {
      case 'deleteContentBackward':
      case 'deleteContentForward':
        rawCents = Math.floor(rawCents / 10);
        break;
      case 'insertText':
      case 'insertFromPaste':
        for (const ch of (e.data || '')) {
          if (ch >= '0' && ch <= '9' && rawCents < 9999999) {
            rawCents = rawCents * 10 + parseInt(ch);
          }
        }
        break;
    }
    input.value = rawCents > 0 ? fmt(rawCents / 100) : '';
  });
}

function setAddType(type) {
  addType = type;
  document.getElementById('add-expense-btn').className = 'type-btn' + (type === 'expense' ? ' active-expense' : '');
  document.getElementById('add-income-btn').className  = 'type-btn' + (type === 'income'  ? ' active-income'  : '');
  document.getElementById('add-savings-btn').className = 'type-btn' + (type === 'savings' ? ' active-savings' : '');
  buildCategorySelect(type);
}

function buildCategorySelect(type) {
  const sel  = document.getElementById('add-category');
  let   cats = allCats(type);
  if (type === 'savings') {
    const goalCats = state.goals.filter(g => !g.archived).map(g => ({ id: g.id, label: g.name, emoji: g.emoji || '🎯' }));
    cats = [...cats, ...goalCats];
  }
  sel.innerHTML = cats.map(c => `<option value="${c.id}">${c.emoji} ${c.label}</option>`).join('');
}

function submitAdd(e) {
  e.preventDefault();
  if (rawCents <= 0) { showToast(tr('toast_enter_valid')); return; }
  const amount = rawCents / 100;
  const tx = {
    id:       uid(),
    type:     addType,
    amount,
    category: document.getElementById('add-category').value,
    date:     document.getElementById('add-date').value,
    notes:    document.getElementById('add-notes').value.trim(),
    method:   isPro() ? (document.getElementById('add-method').value || null) : null,
  };
  state.transactions.push(tx);
  save();
  // Reset form
  rawCents = 0;
  document.getElementById('add-amount').value = '';
  document.getElementById('add-notes').value  = '';
  document.getElementById('add-date').value = new Date().toISOString().slice(0, 10);
  showToast(tr('toast_tx_added'));
  showPage('dashboard');
}

// ── Transactions Page ────────────────────────────────────
let txFilter = 'all';
let txView = 'calendar';
let calSelectedDay = null;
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

function setTxView(v) {
  txView = v;
  document.getElementById('view-list-btn').classList.toggle('active', v === 'list');
  document.getElementById('view-cal-btn').classList.toggle('active', v === 'calendar');
  document.getElementById('tx-list-view').style.display = v === 'list' ? '' : 'none';
  document.getElementById('tx-cal-view').style.display  = v === 'calendar' ? '' : 'none';
  renderTransactions();
}

function renderTransactions() {
  document.getElementById('tx-month-label').textContent = monthLabel(state.currentMonth);

  if (txView === 'calendar') {
    renderCalendar();
    return;
  }

  // Search spans all months; without it we stay scoped to the current month.
  const searching = txSearch.length > 0;
  let filtered = searching ? [...state.transactions] : txForMonth(state.currentMonth);
  if (txFilter === 'income')  filtered = filtered.filter(t => t.type === 'income');
  if (txFilter === 'expense') filtered = filtered.filter(t => t.type === 'expense');
  if (txFilter === 'savings') filtered = filtered.filter(t => t.type === 'savings');
  if (searching) {
    const needle = txSearch.toLowerCase();
    filtered = filtered.filter(t => txMatchesSearch(t, needle));
  }
  filtered.sort((a, b) => b.date.localeCompare(a.date));

  const hint = document.getElementById('tx-search-hint');
  if (hint) {
    hint.style.display = searching ? '' : 'none';
    if (searching) hint.textContent = tr('search_results', { n: filtered.length });
  }

  const list = document.getElementById('tx-list');
  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty"><div class="icon">🔍</div><p>${tr('no_tx_found')}</p></div>`;
  } else {
    list.innerHTML = filtered.map(t => txHtml(t, true)).join('');
  }

  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.filter === txFilter);
  });
}

function renderCalendar() {
  // Clear selection if it belongs to a different month
  if (calSelectedDay && !calSelectedDay.startsWith(state.currentMonth)) calSelectedDay = null;

  const [y, m] = state.currentMonth.split('-').map(Number);
  const txs = txForMonth(state.currentMonth);

  // Group by day string "01"…"31"
  const byDay = {};
  txs.forEach(t => {
    const d = t.date.slice(8, 10);
    (byDay[d] = byDay[d] || []).push(t);
  });

  const firstWeekday = new Date(y, m - 1, 1).getDay(); // 0=Sun
  const daysInMonth  = new Date(y, m, 0).getDate();
  const todayStr     = new Date().toISOString().slice(0, 10);

  let html = '<div class="cal-day empty"></div>'.repeat(firstWeekday);

  for (let d = 1; d <= daysInMonth; d++) {
    const pad     = String(d).padStart(2, '0');
    const dateStr = `${state.currentMonth}-${pad}`;
    const dayTxs  = byDay[pad] || [];
    const isToday = dateStr === todayStr;
    const isSel   = dateStr === calSelectedDay;
    const cls     = ['cal-day', isToday ? 'today' : '', isSel ? 'selected' : ''].filter(Boolean).join(' ');

    html += `<div class="${cls}" onclick="selectCalDay('${dateStr}')">
      <span class="cal-day-num">${d}</span>
      <div class="cal-dots">
        ${dayTxs.some(t => t.type === 'income')  ? '<span class="cal-dot income"></span>'  : ''}
        ${dayTxs.some(t => t.type === 'expense') ? '<span class="cal-dot expense"></span>' : ''}
        ${dayTxs.some(t => t.type === 'savings') ? '<span class="cal-dot savings"></span>' : ''}
      </div>
    </div>`;
  }

  document.getElementById('cal-grid').innerHTML = html;

  if (calSelectedDay) renderCalDetail(calSelectedDay, txs);
  else document.getElementById('cal-detail').innerHTML = '';
}

function selectCalDay(dateStr) {
  calSelectedDay = calSelectedDay === dateStr ? null : dateStr;
  renderCalendar();
}

function renderCalDetail(dateStr, txs) {
  const dayTxs = txs.filter(t => t.date === dateStr).sort((a, b) => a.id.localeCompare(b.id));
  const label  = new Date(dateStr + 'T12:00:00').toLocaleDateString(dateLocale(), { weekday: 'long', month: 'long', day: 'numeric' });
  const detail = document.getElementById('cal-detail');
  if (!dayTxs.length) {
    detail.innerHTML = `<div class="section-title">${label}</div><div class="card"><div class="empty" style="padding:8px"><p>${tr('no_transactions')}</p></div></div>`;
    return;
  }
  detail.innerHTML = `
    <div class="section-title">${label}</div>
    <div class="card" style="padding:0;overflow:hidden">${dayTxs.map(t => txHtml(t, true)).join('')}</div>`;
}

let _deletedTx = null;

function deleteTx(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  _deletedTx = tx;
  state.transactions = state.transactions.filter(t => t.id !== id);
  save();
  renderTransactions();
  renderPage('dashboard');
  const c = catInfo(tx.category);
  showToast(`Deleted: ${c.emoji} ${c.label}`, () => {
    if (!_deletedTx) return;
    state.transactions.push(_deletedTx);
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
function exportMode() { return localStorage.getItem('ft_exportMode') || 'share'; }

async function saveFile(fileName, content, mime, isBase64) {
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
  if (!txs.length) { showToast(tr('toast_no_export')); return; }
  const rows = [[tr('csv_date'), tr('csv_type'), tr('csv_category'), tr('csv_amount'), tr('csv_notes')]];
  txs.forEach(t => {
    const c = catInfo(t.category);
    rows.push([t.date, t.type, c.label, t.amount.toFixed(2), `"${(t.notes||'').replace(/"/g,'""')}"`]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  await saveFile(`finance-${state.currentMonth}.csv`, csv, 'text/csv');
}

// ── PDF monthly report (Centa Pro) ───────────────────────
// Drawn with jsPDF vector primitives (vendored, offline). Helvetica is latin-1,
// so emoji are stripped; colored markers stand in for category emoji.
const PDF_INK = {
  text: [15, 23, 42], muted: [100, 116, 139], border: [226, 232, 240], fill: [248, 250, 252],
  green: [22, 163, 74], red: [220, 38, 38], cyan: [8, 145, 178],
};
function pdfHex(h) { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function pdfStr(s) { return String(s == null ? '' : s).replace(/[\u202F\u00A0]/g, ' ').replace(/[^\x20-\xFF]/g, '').replace(/\s+/g, ' ').trim(); }
function pdfMoney(n) { return pdfStr(fmt(n)); }

// Filled ring segment approximated with short line segments (jsPDF has no arc fill)
function pdfWedge(doc, cx, cy, r0, r1, a0, a1, color) {
  const steps = Math.max(2, Math.ceil((a1 - a0) / 0.06));
  const pts = [];
  for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; pts.push([cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)]); }
  for (let i = steps; i >= 0; i--) { const a = a0 + (a1 - a0) * i / steps; pts.push([cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)]); }
  const segs = [];
  for (let i = 1; i < pts.length; i++) segs.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
  doc.setFillColor(...color);
  doc.lines(segs, pts[0][0], pts[0][1], [1, 1], 'F', true);
}

async function exportPDF() {
  if (!requirePro('pdf')) return;
  const ym  = state.currentMonth;
  const txs = txForMonth(ym).slice().sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  if (!txs.length) { showToast(tr('toast_no_export')); return; }
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) { showToast('PDF library failed to load'); return; }

  const accent = pdfHex(getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#6366f1');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const M = 14, W = 210, CW = W - 2 * M; // margin, page width, content width
  let y = 0;

  const sum = t => txs.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0);
  const income = sum('income'), expense = sum('expense'), savings = sum('savings');
  const net = income - expense - savings;

  const byCat = {};
  txs.filter(t => t.type === 'expense').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  let cats = Object.entries(byCat).sort((a, b) => b[1] - a[1])
    .map(([id, amt], i) => ({ label: pdfStr(catInfo(id).label), amt, color: pdfHex(DONUT_COLORS[i % DONUT_COLORS.length]) }));
  if (cats.length > 9) {
    const rest = cats.slice(9).reduce((s, c) => s + c.amt, 0);
    cats = cats.slice(0, 9);
    cats.push({ label: pdfStr(CAT_LABELS[appLang].other), amt: rest, color: pdfHex('#94a3b8') });
  }

  function ensureSpace(h) { if (y + h > 272) { doc.addPage(); y = 20; } }
  function sectionTitle(key) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...PDF_INK.text);
    doc.text(tr(key), M, y);
    doc.setDrawColor(...PDF_INK.border).setLineWidth(0.3).line(M, y + 2, W - M, y + 2);
    y += 9;
  }

  // Header band
  doc.setFillColor(...accent).rect(0, 0, W, 32, 'F');
  doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(255, 255, 255).text('Centa', M, 14);
  doc.setFont('helvetica', 'normal').setFontSize(10).text(tr('pdf_title'), M, 21);
  doc.setFont('helvetica', 'bold').setFontSize(14);
  doc.text(pdfStr(monthLabel(ym)), W - M, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal').setFontSize(8);
  doc.text(pdfStr(tr('pdf_generated', { date: new Date().toLocaleDateString(dateLocale()) })), W - M, 21, { align: 'right' });
  y = 42;

  // Summary boxes
  const boxes = [
    [tr('pdf_income'),   income,  PDF_INK.green],
    [tr('pdf_expenses'), expense, PDF_INK.red],
    [tr('pdf_savings'),  savings, PDF_INK.cyan],
    [tr('pdf_net'),      net,     net >= 0 ? accent : PDF_INK.red],
  ];
  const bw = (CW - 9) / 4;
  boxes.forEach(([label, val, color], i) => {
    const x = M + i * (bw + 3);
    doc.setFillColor(...PDF_INK.fill).setDrawColor(...PDF_INK.border).setLineWidth(0.3).roundedRect(x, y, bw, 20, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(...PDF_INK.muted).text(pdfStr(label).toUpperCase(), x + 4, y + 7);
    doc.setFont('helvetica', 'bold').setFontSize(10.5).setTextColor(...color).text(pdfMoney(val), x + 4, y + 15);
  });
  y += 30;

  // Expenses by category: donut + legend
  if (cats.length) {
    sectionTitle('pdf_by_category');
    const rows = cats.length, blockH = Math.max(48, rows * 6.4 + 4);
    ensureSpace(blockH);
    const cx = M + 24, cy = y + 24, r1 = 21, r0 = 12.5;
    let a = -Math.PI / 2;
    cats.forEach(c => {
      const sweep = (c.amt / expense) * Math.PI * 2;
      pdfWedge(doc, cx, cy, r0, r1, a, a + Math.max(sweep - 0.015, 0.002), c.color);
      a += sweep;
    });
    doc.setFont('helvetica', 'normal').setFontSize(6.5).setTextColor(...PDF_INK.muted).text(tr('total').toUpperCase(), cx, cy - 1.5, { align: 'center' });
    doc.setFont('helvetica', 'bold').setFontSize(8).setTextColor(...PDF_INK.text).text(pdfMoney(expense), cx, cy + 2.5, { align: 'center' });
    let ly = y + 4;
    cats.forEach(c => {
      doc.setFillColor(...c.color).roundedRect(M + 54, ly - 3, 3.5, 3.5, 0.8, 0.8, 'F');
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...PDF_INK.text).text(c.label.slice(0, 34), M + 60, ly);
      doc.setFont('helvetica', 'bold').text(pdfMoney(c.amt), W - M - 16, ly, { align: 'right' });
      doc.setFont('helvetica', 'normal').setTextColor(...PDF_INK.muted).text(((c.amt / expense) * 100).toFixed(1) + '%', W - M, ly, { align: 'right' });
      ly += 6.4;
    });
    y += blockH + 6;
  }

  // Budgets: spent vs limit bars (effective limit includes rollover when on)
  const budgetRows = Object.entries(state.budgets)
    .map(([id]) => ({ label: pdfStr(catInfo(id).label), limit: effectiveBudget(id).limit, spent: byCat[id] || 0 }))
    .sort((a, b) => b.spent - a.spent);
  if (budgetRows.length) {
    sectionTitle('pdf_budgets');
    budgetRows.forEach(b => {
      ensureSpace(9);
      const over = b.spent > b.limit, frac = b.limit ? Math.min(b.spent / b.limit, 1) : 1;
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...PDF_INK.text).text(b.label.slice(0, 26), M, y);
      doc.setFillColor(...PDF_INK.fill).setDrawColor(...PDF_INK.border).setLineWidth(0.3).roundedRect(M + 52, y - 3.2, 72, 4.2, 1.4, 1.4, 'FD');
      if (frac > 0.02) doc.setFillColor(...(over ? PDF_INK.red : accent)).roundedRect(M + 52, y - 3.2, 72 * frac, 4.2, 1.4, 1.4, 'F');
      doc.setFontSize(8).setTextColor(...(over ? PDF_INK.red : PDF_INK.muted));
      doc.text(pdfMoney(b.spent) + ' / ' + pdfMoney(b.limit), W - M, y, { align: 'right' });
      y += 8;
    });
    y += 6;
  }

  // Goals (all-time progress)
  const goals = state.goals.filter(g => !g.archived);
  if (goals.length) {
    sectionTitle('pdf_goals');
    goals.forEach(g => {
      ensureSpace(9);
      const prog = goalProgress(g.id), frac = g.target ? Math.min(prog / g.target, 1) : 0;
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...PDF_INK.text).text(pdfStr(g.name).slice(0, 26), M, y);
      doc.setFillColor(...PDF_INK.fill).setDrawColor(...PDF_INK.border).setLineWidth(0.3).roundedRect(M + 52, y - 3.2, 72, 4.2, 1.4, 1.4, 'FD');
      if (frac > 0.02) doc.setFillColor(...PDF_INK.green).roundedRect(M + 52, y - 3.2, 72 * frac, 4.2, 1.4, 1.4, 'F');
      doc.setFontSize(8).setTextColor(...PDF_INK.muted);
      doc.text(pdfMoney(prog) + ' / ' + pdfMoney(g.target), W - M, y, { align: 'right' });
      y += 8;
    });
    y += 6;
  }

  // Spending by payment method (only if any expense is tagged)
  const byMethodPdf = {};
  txs.filter(t => t.type === 'expense' && methodInfo(t.method)).forEach(t => { byMethodPdf[t.method] = (byMethodPdf[t.method] || 0) + t.amount; });
  const methodRows = Object.entries(byMethodPdf).map(([id, amt]) => ({ mi: methodInfo(id), amt })).sort((a, b) => b.amt - a.amt);
  if (methodRows.length) {
    const mtotal = methodRows.reduce((s, r) => s + r.amt, 0);
    sectionTitle('pdf_methods');
    methodRows.forEach(r => {
      ensureSpace(7);
      doc.setFillColor(...pdfHex(r.mi.color)).roundedRect(M, y - 3, 3.5, 3.5, 0.8, 0.8, 'F');
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...PDF_INK.text).text(pdfStr(r.mi.name).slice(0, 28), M + 6, y);
      doc.setFont('helvetica', 'bold').text(pdfMoney(r.amt), W - M - 16, y, { align: 'right' });
      doc.setFont('helvetica', 'normal').setTextColor(...PDF_INK.muted).text(((r.amt / mtotal) * 100).toFixed(1) + '%', W - M, y, { align: 'right' });
      y += 6.4;
    });
    y += 6;
  }

  // Transactions table
  sectionTitle('pdf_transactions');
  const txHeader = () => {
    doc.setFillColor(...PDF_INK.fill).rect(M, y - 4.5, CW, 7, 'F');
    doc.setFont('helvetica', 'bold').setFontSize(8.5).setTextColor(...PDF_INK.muted);
    doc.text(tr('pdf_date'), M + 2, y);
    doc.text(tr('pdf_category'), M + 26, y);
    doc.text(tr('pdf_note'), M + 76, y);
    doc.text(tr('pdf_amount'), W - M - 2, y, { align: 'right' });
    y += 7;
  };
  txHeader();
  txs.forEach(t => {
    if (y > 272) { doc.addPage(); y = 20; txHeader(); }
    const c = catInfo(t.category);
    const sign  = t.type === 'income' ? '+' : '-';
    const color = t.type === 'income' ? PDF_INK.green : t.type === 'savings' ? PDF_INK.cyan : PDF_INK.red;
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...PDF_INK.muted);
    doc.text(new Date(t.date + 'T12:00:00').toLocaleDateString(dateLocale(), { day: '2-digit', month: '2-digit' }), M + 2, y);
    doc.setTextColor(...PDF_INK.text).text(pdfStr(c.label).slice(0, 28), M + 26, y);
    doc.setTextColor(...PDF_INK.muted).text(pdfStr(t.notes || '').slice(0, 42), M + 76, y);
    doc.setFont('helvetica', 'bold').setTextColor(...color).text(sign + ' ' + pdfMoney(t.amount), W - M - 2, y, { align: 'right' });
    doc.setDrawColor(...PDF_INK.border).setLineWidth(0.15).line(M, y + 1.8, W - M, y + 1.8);
    y += 6;
  });

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(...PDF_INK.muted);
    doc.text(tr('pdf_footer'), M, 290);
    doc.text(`${p} / ${pages}`, W - M, 290, { align: 'right' });
  }

  const b64 = doc.output('datauristring').split(',')[1];
  if (await saveFile(`centa-${ym}.pdf`, b64, 'application/pdf', true)) showToast(tr('toast_pdf_done'));
}

// ── Savings Goals ─────────────────────────────────────────
let goalCarouselIdx = 0;
let goalRawCents    = 0;

function goalProgress(goalId) {
  return state.transactions.filter(t => t.category === goalId).reduce((s, t) => s + t.amount, 0);
}

function renderGoalCarousel() {
  const wrap   = document.getElementById('dash-goals');
  const active = state.goals.filter(g => !g.archived);
  if (!active.length) { wrap.innerHTML = ''; return; }
  if (goalCarouselIdx >= active.length) goalCarouselIdx = 0;

  const goal    = active[goalCarouselIdx];
  const prog    = goalProgress(goal.id);
  const pct     = Math.min((prog / goal.target) * 100, 100);
  const rem     = Math.max(goal.target - prog, 0);
  const complete = prog >= goal.target;
  const showNav  = active.length > 1;

  const navPrev = showNav ? `<button class="goal-nav-btn" onclick="prevGoal()">‹</button>` : '';
  const navNext = showNav ? `<button class="goal-nav-btn" onclick="nextGoal()">›</button>` : '';
  const dots    = active.length > 1 ? `<div class="goal-dots-wrap">${
    active.map((_, i) => `<span class="goal-dot${i === goalCarouselIdx ? ' active' : ''}"></span>`).join('')
  }</div>` : '';

  const inner = complete ? `
    <div class="goal-header"><span class="goal-emoji">${goal.emoji||'🎯'}</span><span class="goal-name">${goal.name}</span></div>
    <div class="goal-complete-msg">🎉 Congratulations! Goal complete!</div>
    <div class="goal-bar-wrap"><div class="goal-bar-fill" style="width:100%"></div></div>
    <div class="goal-remaining" style="margin-top:4px">${fmt(prog)} / ${fmt(goal.target)}</div>
    <button onclick="archiveGoal('${goal.id}')" style="margin-top:10px;width:100%;padding:7px;background:var(--green);border:none;color:#fff;border-radius:99px;font-size:13px;font-weight:600;cursor:pointer">Archive this goal ✓</button>
  ` : `
    <div class="goal-header"><span class="goal-emoji">${goal.emoji||'🎯'}</span><span class="goal-name">${goal.name}</span></div>
    <div class="goal-pct">${Math.round(pct)}%</div>
    <div class="goal-bar-wrap"><div class="goal-bar-fill" style="width:${pct}%"></div></div>
    <div class="goal-remaining">${fmt(rem)} remaining · ${fmt(prog)} / ${fmt(goal.target)}</div>
  `;

  wrap.innerHTML = `
    <div class="goal-carousel-outer">
      <div class="goal-carousel">
        ${navPrev}
        <div class="goals-card${complete ? ' complete' : ''}" id="goal-card-inner">${inner}</div>
        ${navNext}
      </div>
      ${dots}
    </div>`;

  // Swipe support
  const card = document.getElementById('goal-card-inner');
  let sx = 0;
  card.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  card.addEventListener('touchend',   e => {
    const dx = sx - e.changedTouches[0].clientX;
    if (dx >  40) nextGoal();
    if (dx < -40) prevGoal();
  });
}

function prevGoal() {
  const n = state.goals.filter(g => !g.archived).length;
  goalCarouselIdx = (goalCarouselIdx - 1 + n) % n;
  renderGoalCarousel();
}
function nextGoal() {
  const n = state.goals.filter(g => !g.archived).length;
  goalCarouselIdx = (goalCarouselIdx + 1) % n;
  renderGoalCarousel();
}

function renderGoalList() {
  const wrap   = document.getElementById('goal-list-wrap');
  const active = state.goals.filter(g => !g.archived);
  if (!active.length) {
    wrap.innerHTML = `<div class="card card-sm" style="color:var(--muted);font-size:13px;text-align:center;padding:14px">${tr('no_goals_yet')}</div>`;
    return;
  }
  wrap.innerHTML = `<div class="card card-sm">${active.map(g => {
    const prog = goalProgress(g.id);
    const pct  = Math.min((prog / g.target) * 100, 100);
    const rem  = Math.max(g.target - prog, 0);
    const comp = prog >= g.target;
    const fill = comp ? 'var(--green)' : 'var(--accent)';
    return `<div class="goal-list-item">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <div style="display:flex;align-items:center;gap:7px">
          <span style="font-size:18px">${g.emoji||'🎯'}</span>
          <span style="font-weight:600;font-size:14px">${g.name}</span>
        </div>
        <span style="font-size:13px;font-weight:700;color:${fill}">${Math.round(pct)}%</span>
      </div>
      <div class="budget-bar" style="margin-bottom:5px"><div class="budget-fill ok" style="width:${pct}%;background:${fill}"></div></div>
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:12px;color:var(--muted)">${fmt(prog)} / ${fmt(g.target)}</span>
        ${comp
          ? `<button onclick="archiveGoal('${g.id}')" style="background:var(--green);border:none;color:#fff;padding:4px 12px;border-radius:99px;font-size:12px;font-weight:600;cursor:pointer">${tr('archive')}</button>`
          : `<span style="font-size:12px;color:var(--muted)">${appLang === 'pt' ? tr('to_go') + ' ' + fmt(rem) : fmt(rem) + ' ' + tr('to_go')}</span>`}
      </div>
    </div>`;
  }).join('')}</div>`;
}

function archiveGoal(id) {
  const goal = state.goals.find(g => g.id === id);
  if (!goal || !confirm(tr('confirm_archive', { name: goal.name }))) return;
  goal.archived = true;
  goalCarouselIdx = 0;
  save();
  renderBudgets();
  renderGoalCarousel();
}

function addGoal(e) {
  e.preventDefault();
  if (goalRawCents <= 0) { showToast(tr('toast_enter_target')); return; }
  const name = document.getElementById('goal-name').value.trim();
  if (!name) return;
  state.goals.push({
    id:        'goal_' + uid(),
    name,
    emoji:     document.getElementById('goal-emoji').value || '🎯',
    target:    goalRawCents / 100,
    archived:  false,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  goalRawCents = 0;
  resetEmojiPicker('goal-emoji-picker', 'goal-emoji');
  document.getElementById('goal-name').value   = '';
  document.getElementById('goal-amount').value = '';
  save();
  renderBudgets();
  closeSheet('sheet-goal');
  showToast(tr('toast_goal_created'));
}

function initGoalAmountInput() {
  const input = document.getElementById('goal-amount');
  input.addEventListener('beforeinput', e => {
    e.preventDefault();
    switch (e.inputType) {
      case 'deleteContentBackward':
      case 'deleteContentForward':
        goalRawCents = Math.floor(goalRawCents / 10);
        break;
      case 'insertText':
      case 'insertFromPaste':
        for (const ch of (e.data || '')) {
          if (ch >= '0' && ch <= '9' && goalRawCents < 9999999) goalRawCents = goalRawCents * 10 + parseInt(ch);
        }
        break;
    }
    input.value = goalRawCents > 0 ? fmt(goalRawCents / 100) : '';
  });
}

// ── Plan sub-tabs + add sheets ───────────────────────────
let planTab = 'categories';

function setPlanTab(tab) {
  planTab = tab;
  document.querySelectorAll('.plan-tab').forEach(b => b.classList.toggle('active', b.dataset.plan === tab));
  document.querySelectorAll('.plan-panel').forEach(p => p.classList.toggle('active', p.id === 'plan-' + tab));
  if (tab === 'methods') renderPaymentMethods();
}

function openSheet(id)  { document.getElementById(id).classList.add('open'); }
function closeSheet(id) { document.getElementById(id).classList.remove('open'); }

function openDrawer()  { document.getElementById('drawer-overlay').classList.add('open'); }
function closeDrawer() { document.getElementById('drawer-overlay').classList.remove('open'); }

// ── Budget rollover (Centa Pro) ──────────────────────────
// Effective budget = base limit + last month's leftover (or minus overspend).
// Computed on the fly — no stored state, so backups stay v3 and toggling is instant.
// Single-month carry only: budgets have no start date, so cumulative rollover is
// undefined without stored history. Carry is skipped if the previous month had no
// activity at all (avoids a phantom double budget for a month you didn't use Centa).
function rolloverOn() { return isPro() && localStorage.getItem('ft_rollover') === '1'; }

function monthHasActivity(ym) { return state.transactions.some(t => t.date.startsWith(ym)); }

function categorySpent(ym, cat) {
  return state.transactions
    .filter(t => t.type === 'expense' && t.category === cat && t.date.startsWith(ym))
    .reduce((s, t) => s + t.amount, 0);
}

function budgetCarry(cat) {
  if (!rolloverOn()) return 0;
  const pm = prevMonth(state.currentMonth);
  if (!monthHasActivity(pm)) return 0;
  return (state.budgets[cat] || 0) - categorySpent(pm, cat);
}

// { base, carry, limit } — limit is what spending is measured against this month
function effectiveBudget(cat) {
  const base = state.budgets[cat] || 0;
  const carry = budgetCarry(cat);
  return { base, carry, limit: Math.max(base + carry, 0) };
}

function carryLabel(carry) {
  if (!carry) return '';
  const sign = carry > 0 ? '+' : '−';
  return `<div class="b-carry">${sign} ${fmt(Math.abs(carry))} ${tr('carried')}</div>`;
}

function syncRolloverUI() {
  const sw = document.getElementById('rollover-switch');
  if (!sw) return;
  sw.setAttribute('aria-checked', rolloverOn() ? 'true' : 'false');
  document.getElementById('rollover-pro-tag').classList.toggle('hide', isPro());
}

function toggleRollover() {
  if (!requirePro('rollover')) return;
  const on = localStorage.getItem('ft_rollover') !== '1';
  localStorage.setItem('ft_rollover', on ? '1' : '0');
  syncRolloverUI();
  renderBudgets();
  renderDashboard();
  showToast(tr(on ? 'toast_rollover_on' : 'toast_rollover_off'));
}

// ── Budgets Page ─────────────────────────────────────────
function renderBudgets() {
  renderCategoryList();
  renderGoalList();
  renderRecurringList();
  const list = document.getElementById('budget-list');
  const entries = Object.entries(state.budgets);
  const txs = txForMonth(state.currentMonth);
  const spent = {};
  txs.filter(t => t.type === 'expense').forEach(t => { spent[t.category] = (spent[t.category] || 0) + t.amount; });

  if (entries.length === 0) {
    list.innerHTML = `<div class="empty"><div class="icon">🎯</div><p>${tr('no_budgets')}</p></div>`;
  } else {
    list.innerHTML = entries.map(([cat]) => {
      const { carry, limit } = effectiveBudget(cat);
      const s = spent[cat] || 0;
      const pct = limit > 0 ? Math.min((s / limit) * 100, 100) : 100;
      const cls = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
      const c = catInfo(cat);
      return `<div class="budget-item">
        <div class="budget-row">
          <div class="b-name">${c.emoji} <strong>${c.label}</strong></div>
          <div style="display:flex;align-items:center;gap:8px">
            <div class="b-amounts">${fmt(s)} / ${fmt(limit)}</div>
            <button onclick="removeBudget('${cat}')" style="background:none;border:none;color:var(--muted);cursor:pointer;font-size:16px">×</button>
          </div>
        </div>
        <div class="budget-bar"><div class="budget-fill ${cls}" style="width:${pct}%"></div></div>
        ${carryLabel(carry)}
        ${pct >= 80 ? `<div style="font-size:11px;color:${pct>=100?'var(--red)':'var(--yellow)'};margin-top:4px">${pct>=100?tr('over_budget'):tr('pct_used',{pct:Math.round(pct)})}</div>` : ''}
      </div>`;
    }).join('');
  }

  // Populate budget category selector (only cats not already budgeted)
  const sel = document.getElementById('budget-category');
  const available = allCats('expense').filter(c => !state.budgets[c.id]);
  sel.innerHTML = available.length
    ? available.map(c => `<option value="${c.id}">${c.emoji} ${c.label}</option>`).join('')
    : `<option value="">${tr('all_budgeted')}</option>`;
  document.getElementById('budget-submit').disabled = available.length === 0;

  // Keep subscription category dropdown in sync
  rebuildRecCategory();
}

function addBudget(e) {
  e.preventDefault();
  const cat    = document.getElementById('budget-category').value;
  const amount = parseFloat(document.getElementById('budget-amount').value);
  if (!cat || !amount || amount <= 0) return;
  state.budgets[cat] = amount;
  save();
  document.getElementById('budget-amount').value = '';
  renderBudgets();
  renderPage('dashboard');
  closeSheet('sheet-budget');
}

function removeBudget(cat) {
  delete state.budgets[cat];
  save();
  renderBudgets();
  renderPage('dashboard');
}

// ── Custom Categories ─────────────────────────────────────
let catTab = 'expense';

function setCatTab(type) {
  catTab = type;
  document.getElementById('cat-tab-expense').classList.toggle('active', type === 'expense');
  document.getElementById('cat-tab-income').classList.toggle('active', type === 'income');
  renderCategoryList();
}

function renderCategoryList() {
  const wrap = document.getElementById('cat-list-wrap');
  if (!wrap) return;
  const customs = state.customCategories[catTab] || [];
  if (!customs.length) {
    wrap.innerHTML = `<div class="card card-sm" style="color:var(--muted);font-size:13px;text-align:center;padding:14px">${catTab === 'income' ? tr('no_custom_inc') : tr('no_custom_exp')}</div>`;
    return;
  }
  wrap.innerHTML = `<div class="card card-sm">${customs.map(c => `
    <div class="cat-item">
      <span class="cat-item-label">${c.emoji} ${c.label}</span>
      <button class="cat-item-del" onclick="deleteCategory('${c.id}','${catTab}')">×</button>
    </div>`).join('')}</div>`;
}

function addCategory(e) {
  e.preventDefault();
  const name = document.getElementById('cat-name').value.trim();
  if (!name) return;
  const emoji = document.getElementById('cat-emoji').value || '📦';
  const id = 'cat_' + uid();
  state.customCategories[catTab].push({ id, label: name, emoji });
  save();
  document.getElementById('cat-name').value = '';
  resetEmojiPicker('cat-emoji-picker', 'cat-emoji');
  renderCategoryList();
  rebuildRecCategory();
  renderBudgets();
  closeSheet('sheet-cat');
  showToast(tr('toast_cat_added'));
}

function deleteCategory(id, type) {
  const cat = (state.customCategories[type] || []).find(c => c.id === id);
  if (!cat || !confirm(tr('confirm_del_cat', { name: cat.label }))) return;
  const fallback = type === 'expense' ? 'other' : 'other_inc';
  state.transactions.forEach(t => { if (t.category === id) t.category = fallback; });
  delete state.budgets[id];
  state.customCategories[type] = state.customCategories[type].filter(c => c.id !== id);
  save();
  renderCategoryList();
  rebuildRecCategory();
  renderPage(currentPage);
  showToast(`"${cat.label}" deleted`);
}

function rebuildRecCategory() {
  const sel = document.getElementById('rec-category');
  if (!sel) return;
  sel.innerHTML = allCats('expense').map(c => `<option value="${c.id}">${c.emoji} ${c.label}</option>`).join('');
}

// ── Charts ───────────────────────────────────────────────
let barChart = null;

// Expense palette matches the dashboard donut so slice colors are consistent Home ↔ Charts.
const EXPENSE_COLORS = ['#6366f1','#ef4444','#f59e0b','#06b6d4','#22c55e','#a855f7','#f97316','#ec4899','#14b8a6','#94a3b8'];
const SAVE_COLORS    = ['#06b6d4','#0ea5e9','#38bdf8','#67e8f9','#22d3ee','#7dd3fc'];

function renderCharts() {
  const txs = txForMonth(state.currentMonth);
  document.getElementById('charts-month-label').textContent = monthLabel(state.currentMonth);
  renderExpensePie(txs);
  renderChartsInsights(txs);
  renderMethodDonut(txs);
  renderSavingsPie(txs);
  renderBar();
}

// Spending grouped by payment method (Pro) — uses each method's own colour.
// Hidden entirely when no transaction in the month is tagged with a method.
function renderMethodDonut(txs) {
  const section = document.getElementById('method-chart-section');
  const wrap = document.getElementById('method-chart');
  if (!section || !wrap) return;
  const byMethod = {};
  txs.filter(t => t.type === 'expense' && methodInfo(t.method)).forEach(t => { byMethod[t.method] = (byMethod[t.method] || 0) + t.amount; });
  const ids = Object.keys(byMethod);
  if (!ids.length) { section.style.display = 'none'; return; }
  section.style.display = '';
  const total = ids.reduce((s, id) => s + byMethod[id], 0);
  const mask = v => balanceHidden ? '••••••' : v;
  const segs = ids.map(id => { const mi = methodInfo(id); return { amt: byMethod[id], emoji: mi.emoji, label: mi.name, color: mi.color }; });
  segs.sort((a, b) => b.amt - a.amt);
  segs.forEach(s => (s.frac = s.amt / total));
  const ring = donutRing(segs.map(s => ({ frac: s.frac, color: s.color, emoji: s.emoji })), { labels: true });
  const legend = segs.map(s => `<div class="donut-legend-item">
      <span class="dl-dot" style="background:${s.color}"></span>
      <span class="dl-label">${escapeHtml(s.label)}</span>
      <span class="dl-amt">${mask(fmt(s.amt))}</span>
    </div>`).join('')
    + `<div class="donut-legend-item dl-total">
      <span class="dl-dot" style="background:transparent"></span>
      <span class="dl-label">${tr('total')}</span>
      <span class="dl-amt">${mask(fmt(total))}</span>
    </div>`;
  wrap.innerHTML = `<div class="donut-chart-svg">${ring}</div><div class="donut-legend">${legend}</div>`;
}

// Two-column category donut: SVG ring with emoji segments (left) + legend with % (right).
function renderCategoryDonut(containerId, byCat, colors, emptyIcon, emptyMsg) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;
  const ids   = Object.keys(byCat);
  const total = ids.reduce((s, id) => s + byCat[id], 0);

  if (!total) {
    wrap.innerHTML = `<div class="donut-empty"><div style="font-size:36px">${emptyIcon}</div>${emptyMsg}</div>`;
    return;
  }

  const mask = v => balanceHidden ? '••••••' : v;
  const segs = ids.map(id => ({ amt: byCat[id], emoji: catInfo(id).emoji, label: catInfo(id).label }));
  segs.sort((a, b) => b.amt - a.amt);
  segs.forEach((s, i) => { s.frac = s.amt / total; s.color = colors[i % colors.length]; });

  const ring = donutRing(segs.map(s => ({ frac: s.frac, color: s.color, emoji: s.emoji })), { labels: true });
  const legend = segs.map(s => `<div class="donut-legend-item">
      <span class="dl-dot" style="background:${s.color}"></span>
      <span class="dl-label">${s.label}</span>
      <span class="dl-amt">${mask(fmt(s.amt))}</span>
    </div>`).join('')
    + `<div class="donut-legend-item dl-total">
      <span class="dl-dot" style="background:transparent"></span>
      <span class="dl-label">${tr('total')}</span>
      <span class="dl-amt">${mask(fmt(total))}</span>
    </div>`;

  wrap.innerHTML = `<div class="donut-chart-svg">${ring}</div><div class="donut-legend">${legend}</div>`;
}

function renderExpensePie(txs) {
  const byCat = {};
  txs.filter(t => t.type === 'expense').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  renderCategoryDonut('expense-chart', byCat, EXPENSE_COLORS, '📊', tr('no_expense_data'));
}

function renderSavingsPie(txs) {
  const byCat = {};
  txs.filter(t => t.type === 'savings').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  renderCategoryDonut('savings-chart', byCat, SAVE_COLORS, '🏦', tr('no_savings_month'));
}

function renderBar() {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push(d.toISOString().slice(0, 7));
  }
  const sum    = (m, type) => txForMonth(m).filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  const incomes  = months.map(m => sum(m, 'income'));
  const expenses = months.map(m => sum(m, 'expense'));
  const savings  = months.map(m => sum(m, 'savings'));
  const labels   = months.map(m => { const [y, mo] = m.split('-'); return new Date(+y, +mo-1,1).toLocaleDateString(dateLocale(),{month:'short'}); });

  const ctx = document.getElementById('bar-chart').getContext('2d');
  if (barChart) barChart.destroy();
  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Income',  data: incomes,  backgroundColor: 'rgba(34,197,94,.7)',  borderRadius: 4 },
        { label: 'Expense', data: expenses, backgroundColor: 'rgba(239,68,68,.7)', borderRadius: 4 },
        { label: 'Savings', data: savings,  backgroundColor: 'rgba(6,182,212,.7)', borderRadius: 4 },
      ],
    },
    options: {
      plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,.05)' } },
        y: { ticks: { color: '#94a3b8', callback: v => currencyConf().symbol + v }, grid: { color: 'rgba(255,255,255,.05)' } },
      },
    },
  });
}

// ── Month Navigation ─────────────────────────────────────
function changeMonth(delta) {
  const [y, m] = state.currentMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  state.currentMonth = d.toISOString().slice(0, 7);
  renderPage(currentPage);
}

// ── Toast ────────────────────────────────────────────────
function showToast(msg, undoFn) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText = 'position:fixed;bottom:88px;left:50%;transform:translateX(-50%);background:#1e293b;color:#f1f5f9;padding:10px 20px;border-radius:99px;font-size:14px;z-index:999;box-shadow:0 4px 20px rgba(0,0,0,.4);transition:opacity .3s;display:flex;align-items:center;gap:12px;white-space:nowrap;max-width:90vw';
    document.body.appendChild(t);
  }
  clearTimeout(t._timer);
  t.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = msg;
  t.appendChild(span);
  if (undoFn) {
    const btn = document.createElement('button');
    btn.textContent = 'Undo';
    btn.style.cssText = 'background:var(--accent2);border:none;color:#fff;padding:4px 12px;border-radius:99px;font-size:13px;font-weight:700;cursor:pointer;flex-shrink:0';
    btn.onclick = () => { undoFn(); t.style.opacity = '0'; };
    t.appendChild(btn);
  }
  t.style.opacity = '1';
  t._timer = setTimeout(() => { t.style.opacity = '0'; }, undoFn ? 4000 : 2000);
}

// ── Backup & Restore ─────────────────────────────────────
// The v3 backup object — shared by file export and Drive backup.
function backupData() {
  return {
    version: 4,
    exportedAt:       new Date().toISOString(),
    transactions:     state.transactions,
    budgets:          state.budgets,
    goals:            state.goals,
    recurring:        state.recurring,
    recurringLog:     state.recurringLog,
    customCategories: state.customCategories,
    paymentMethods:   state.paymentMethods,
  };
}

// Load a parsed backup object into state — shared by file import and Drive restore.
function applyBackupObject(data) {
  if (!data || !Array.isArray(data.transactions)) return false;
  state.transactions     = data.transactions;
  state.budgets          = data.budgets          || {};
  state.goals            = data.goals            || [];
  state.recurring        = data.recurring        || [];
  state.recurringLog     = data.recurringLog     || {};
  state.customCategories = data.customCategories || { expense: [], income: [] };
  state.paymentMethods   = data.paymentMethods   || [];  // v4; absent in v3 backups
  save();
  return true;
}

async function exportBackup() {
  const ok = await saveFile(`finance-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backupData(), null, 2), 'application/json');
  if (ok) showToast(tr('toast_backup_exported'));
}

function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = evt => {
    try {
      if (!applyBackupObject(JSON.parse(evt.target.result))) throw new Error('bad format');
      showPage('dashboard');
      showToast(tr('toast_backup_restored'));
    } catch {
      showToast(tr('toast_invalid_backup'));
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

// ── Google Drive backup (Centa Pro) ───────────────────────
// Backups live in the private appDataFolder of the USER's own Drive — Centa has no
// server and can't read the rest of their Drive. Only sign-in is native (yields an
// access token); upload/list/download are plain fetch to the Drive REST API.
const DRIVE_FILE = 'centa-backup.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
// From your Google Cloud project — the WEB OAuth client ID (see docs/DRIVE_SETUP.md).
const DRIVE_WEB_CLIENT_ID = '530933807470-7i38bsddqip6iteo0gfnqev94r0u8g6t.apps.googleusercontent.com';

// Auth seam: @capgo/capacitor-social-login (Capacitor 8). Only sign-in is native;
// it returns an access token that the REST calls below use as a Bearer.
// NOTE: in a no-bundler app, window.Capacitor is the injected native bridge which
// has NO registerPlugin() — native plugins are exposed on Capacitor.Plugins.<Name>.
let _socialInit;
function socialPlugin() {
  return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.SocialLogin) || null;
}
async function ensureSocialInit(SL) {
  if (_socialInit) return;
  await SL.initialize({ google: { webClientId: DRIVE_WEB_CLIENT_ID, mode: 'online' } });
  _socialInit = true;
}

// interactive=false → silent: only if already signed in; never pops the account chooser.
async function driveGetAccessToken(interactive) {
  const SL = socialPlugin();
  if (!SL) throw new Error('drive-no-native');
  await ensureSocialInit(SL);
  if (!interactive) {
    let state;
    try { state = await SL.isLoggedIn({ provider: 'google' }); } catch { throw new Error('drive-need-interactive'); }
    if (!state || !state.isLoggedIn) throw new Error('drive-need-interactive');
  }
  const res = await SL.login({ provider: 'google', options: { scopes: [DRIVE_SCOPE] } });
  const token = res && res.result && res.result.accessToken && res.result.accessToken.token;
  if (!token) throw new Error('drive-no-token');
  return token;
}

async function driveFindFile(token) {
  const q = encodeURIComponent(`name='${DRIVE_FILE}'`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&pageSize=1`;
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('drive-list-' + r.status);
  const d = await r.json();
  return (d.files && d.files[0]) || null;
}

async function driveUpload(token, jsonStr) {
  const existing = await driveFindFile(token);
  if (existing) {
    const r = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existing.id}?uploadType=media&fields=id,modifiedTime`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: jsonStr,
    });
    if (!r.ok) throw new Error('drive-update-' + r.status);
    return r.json();
  }
  const boundary = 'centa' + Date.now();
  const metadata = { name: DRIVE_FILE, parents: ['appDataFolder'] };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${jsonStr}\r\n--${boundary}--`;
  const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!r.ok) throw new Error('drive-create-' + r.status);
  return r.json();
}

async function driveDownload(token) {
  const f = await driveFindFile(token);
  if (!f) return null;
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`, { headers: { Authorization: 'Bearer ' + token } });
  if (!r.ok) throw new Error('drive-download-' + r.status);
  return { json: await r.text(), modifiedTime: f.modifiedTime };
}

async function backupToDrive(silent) {
  if (!isPro()) return false;
  try {
    const token = await driveGetAccessToken(!silent);
    if (!token) throw new Error('drive-no-token');
    await driveUpload(token, JSON.stringify(backupData()));
    localStorage.setItem('ft_driveLastBackup', new Date().toISOString());
    syncDriveUI();
    if (!silent) showToast(tr('toast_drive_done'));
    return true;
  } catch (e) {
    console.error('drive backup failed', e);
    if (!silent) showToast(tr('toast_drive_fail'));
    return false;
  }
}

async function restoreFromDrive() {
  if (!confirm(tr('drive_confirm_restore'))) return;
  try {
    const token = await driveGetAccessToken(true);
    if (!token) throw new Error('drive-no-token');
    const res = await driveDownload(token);
    if (!res) { showToast(tr('toast_drive_none')); return; }
    if (!applyBackupObject(JSON.parse(res.json))) throw new Error('bad backup');
    closeSheet('sheet-drive');
    showPage('dashboard');
    showToast(tr('toast_backup_restored'));
  } catch (e) {
    console.error('drive restore failed', e);
    showToast(tr('toast_drive_fail'));
  }
}

async function toggleDrive() {
  if (!requirePro('drive')) return;
  const turningOn = localStorage.getItem('ft_driveBackupOn') !== '1';
  if (turningOn) {
    const ok = await backupToDrive(false); // interactive sign-in + first backup
    if (!ok) return;                        // don't flip on if sign-in/backup failed
    localStorage.setItem('ft_driveBackupOn', '1');
  } else {
    localStorage.setItem('ft_driveBackupOn', '0');
    try { const SL = socialPlugin(); if (SL) await SL.logout({ provider: 'google' }); } catch {}
  }
  syncDriveUI();
}

// Debounced auto-backup: fired from save() when enabled; silent (never pops sign-in).
let _driveTimer;
function maybeScheduleDrive() {
  if (!(isPro() && localStorage.getItem('ft_driveBackupOn') === '1')) return;
  clearTimeout(_driveTimer);
  _driveTimer = setTimeout(() => backupToDrive(true), 30000);
}

function driveLastLabel() {
  const iso = localStorage.getItem('ft_driveLastBackup');
  if (!iso) return tr('drive_never');
  return tr('drive_last', { when: new Date(iso).toLocaleString(dateLocale()) });
}

function syncDriveUI() {
  const sw = document.getElementById('drive-switch');
  if (sw) sw.setAttribute('aria-checked', localStorage.getItem('ft_driveBackupOn') === '1' ? 'true' : 'false');
  const last = document.getElementById('drive-last');
  if (last) last.textContent = driveLastLabel();
}

function proDriveTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  openDriveSheet();
}
function openDriveSheet() {
  if (!requirePro('drive')) return;
  syncDriveUI();
  openSheet('sheet-drive');
}

// ── CSV import (free) ─────────────────────────────────────
// Bring history in from a bank statement or spreadsheet. Handles ; , and tab
// delimiters, quoted fields, BR "1.234,56" and US "1,234.56" amounts, and a few
// date layouts. Imported rows become normal transactions with fresh ids.
let csvRows = [];      // all parsed rows (array of arrays), header included
let csvNCols = 0;

function csvPad(n) { return String(n).padStart(2, '0'); }

function detectDelimiter(sample) {
  const lines = sample.split(/\r?\n/).filter(l => l.trim()).slice(0, 5);
  let best = ',', bestScore = -1;
  for (const d of [',', ';', '\t', '|']) {
    const counts = lines.map(l => l.split(d).length);
    const cols = counts[0] || 1;
    if (cols < 2) continue;
    const consistent = counts.every(c => c === cols);
    const score = cols * (consistent ? 10 : 1);
    if (score > bestScore) { bestScore = score; best = d; }
  }
  return best;
}

function parseCSV(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); // strip BOM
  const delim = detectDelimiter(text);
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  // drop fully-empty rows
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

function parseCsvAmount(str) {
  if (str == null) return NaN;
  let s = String(str).trim();
  const neg = /^\(.*\)$/.test(s) || s.includes('-');
  s = s.replace(/[^0-9.,]/g, '');
  if (!s) return NaN;
  const lastDot = s.lastIndexOf('.'), lastComma = s.lastIndexOf(',');
  const lastSep = Math.max(lastDot, lastComma);
  let val;
  if (lastSep === -1) {
    val = parseFloat(s);
  } else {
    const bothSeps = lastDot > -1 && lastComma > -1;
    const trailing = s.length - lastSep - 1;
    if (bothSeps || trailing <= 2) {           // decimal separator = the last one
      val = parseFloat(s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1));
    } else {                                   // single separator w/ 3 trailing digits → thousands
      val = parseFloat(s.replace(/[.,]/g, ''));
    }
  }
  if (isNaN(val)) return NaN;
  return neg ? -Math.abs(val) : val;
}

function parseCsvDate(str, fmt) {
  if (!str) return null;
  const s = String(str).trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);   // ISO-ish
  if (m) { const mo = +m[2], d = +m[3]; return (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) ? `${m[1]}-${csvPad(mo)}-${csvPad(d)}` : null; }
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (!m) { const d = new Date(s); return isNaN(d) ? null : d.toISOString().slice(0, 10); }
  let a = +m[1], b = +m[2], y = m[3];
  if (y.length === 2) y = (+y > 70 ? '19' : '20') + y;
  let day, mon;
  if (fmt === 'dmy') { day = a; mon = b; }
  else if (fmt === 'mdy') { day = b; mon = a; }
  else if (a > 12) { day = a; mon = b; }          // auto
  else if (b > 12) { day = b; mon = a; }
  else if (appLang === 'pt') { day = a; mon = b; } // ambiguous → locale
  else { day = b; mon = a; }
  if (mon < 1 || mon > 12 || day < 1 || day > 31) return null;
  return `${y}-${csvPad(mon)}-${csvPad(day)}`;
}

function handleCsvFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = evt => {
    csvRows = parseCSV(evt.target.result || '');
    if (!csvRows.length) { showToast(tr('toast_csv_empty')); return; }
    csvNCols = csvRows.reduce((mx, r) => Math.max(mx, r.length), 0);
    openCsvSheet();
  };
  reader.readAsText(file);
  e.target.value = '';
}

function csvHeaderOn() { return document.getElementById('csv-header-switch').getAttribute('aria-checked') === 'true'; }
function csvSignNeg()  { return document.getElementById('csv-sign-switch').getAttribute('aria-checked') === 'true'; }
function csvHeaderLabels() {
  return csvHeaderOn() && csvRows[0]
    ? csvRows[0].map((h, i) => (h || '').trim() || tr('csv_column', { n: i + 1 }))
    : Array.from({ length: csvNCols }, (_, i) => tr('csv_column', { n: i + 1 }));
}
function csvDataRows() { return csvHeaderOn() ? csvRows.slice(1) : csvRows; }

function guessCol(labels, re, fallback) {
  const i = labels.findIndex(l => re.test(l));
  return i > -1 ? i : (fallback < csvNCols ? fallback : -1);
}

function fillColSelect(sel, labels, selected, allowNone) {
  sel.innerHTML = (allowNone ? `<option value="-1">—</option>` : '') +
    labels.map((l, i) => `<option value="${i}">${escapeHtml(l)}</option>`).join('');
  sel.value = String(selected);
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function fillCatSelect(sel, type, preferred) {
  const cats = allCats(type);
  sel.innerHTML = cats.map(c => `<option value="${c.id}">${c.emoji} ${escapeHtml(c.label)}</option>`).join('');
  if (cats.some(c => c.id === preferred)) sel.value = preferred;
}

function openCsvSheet() {
  const labels = csvHeaderLabels();
  fillColSelect(document.getElementById('csv-col-date'),   labels, guessCol(labels, /date|data|dia|posted|when|fecha/i, 0), false);
  fillColSelect(document.getElementById('csv-col-amount'), labels, guessCol(labels, /amount|valor|value|montante|quantia|total|price|pre[çc]o|debit|credit/i, 1), false);
  fillColSelect(document.getElementById('csv-col-desc'),   labels, guessCol(labels, /desc|hist|memo|note|detail|estabelec|lan[çc]amento|title|name|obs/i, 2), true);
  document.getElementById('csv-date-fmt').value = 'auto';
  fillCatSelect(document.getElementById('csv-cat-expense'), 'expense', 'other');
  fillCatSelect(document.getElementById('csv-cat-income'),  'income',  'other_inc');
  renderCsvPreview();
  openSheet('sheet-csv');
}

function csvBuildRow(row, cfg) {
  const date   = parseCsvDate(row[cfg.dateCol], cfg.fmt);
  const amtRaw = parseCsvAmount(row[cfg.amtCol]);
  if (!date || isNaN(amtRaw) || amtRaw === 0) return null;
  const isExpense = cfg.signNeg ? amtRaw < 0 : amtRaw > 0;
  const notes = cfg.descCol > -1 ? (row[cfg.descCol] || '').trim() : '';
  return {
    id: uid(),
    type: isExpense ? 'expense' : 'income',
    amount: Math.abs(amtRaw),
    category: isExpense ? cfg.catExp : cfg.catInc,
    date,
    notes,
  };
}

function csvConfig() {
  return {
    dateCol: +document.getElementById('csv-col-date').value,
    amtCol:  +document.getElementById('csv-col-amount').value,
    descCol: +document.getElementById('csv-col-desc').value,
    fmt:     document.getElementById('csv-date-fmt').value,
    signNeg: csvSignNeg(),
    catExp:  document.getElementById('csv-cat-expense').value,
    catInc:  document.getElementById('csv-cat-income').value,
  };
}

function csvExistingKeys() {
  return new Set(state.transactions.map(t => `${t.date}|${t.amount.toFixed(2)}|${t.type}|${t.notes || ''}`));
}
function csvKey(e) { return `${e.date}|${e.amount.toFixed(2)}|${e.type}|${e.notes || ''}`; }

function renderCsvPreview() {
  const cfg = csvConfig();
  const rows = csvDataRows();
  const existing = csvExistingKeys();
  const seen = new Set();
  let ok = 0, dup = 0, unreadable = 0;
  const sample = [];
  rows.forEach(r => {
    const e = csvBuildRow(r, cfg);
    if (!e) { unreadable++; return; }
    const k = csvKey(e);
    if (existing.has(k) || seen.has(k)) { dup++; return; }
    seen.add(k); ok++;
    if (sample.length < 4) sample.push(e);
  });
  const summary = dup
    ? tr('csv_summary_dupes', { ok, dup, skip: unreadable })
    : tr('csv_summary', { ok, skip: unreadable });
  let html;
  if (sample.length) {
    html = sample.map(e => {
      const c = catInfo(e.category);
      const dstr = new Date(e.date + 'T12:00:00').toLocaleDateString(dateLocale(), { day: '2-digit', month: '2-digit', year: '2-digit' });
      const label = e.notes || c.label;
      return `<div class="csv-prow"><span class="csv-p-left">${dstr} · ${escapeHtml(label)}</span><span class="csv-p-amt ${e.type === 'expense' ? 'exp' : 'inc'}">${e.type === 'expense' ? '-' : '+'} ${fmt(e.amount)}</span></div>`;
    }).join('') + `<div class="csv-summary">${summary}</div>`;
  } else {
    // nothing importable: distinguish "all duplicates" from "columns look wrong"
    const hint = (dup > 0 && unreadable <= dup) ? tr('csv_all_dupes') : tr('csv_none_readable');
    html = `<div class="csv-summary bad">${hint}</div><div class="csv-summary">${summary}</div>`;
  }
  document.getElementById('csv-preview').innerHTML = html;
  document.getElementById('csv-import-btn').disabled = ok === 0;
}

function toggleCsvHeader() {
  const sw = document.getElementById('csv-header-switch');
  sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
  openCsvSheet(); // header toggle changes labels + data rows → rebuild
}
function toggleCsvSign() {
  const sw = document.getElementById('csv-sign-switch');
  sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
  renderCsvPreview();
}

function runCsvImport() {
  const cfg = csvConfig();
  const existing = csvExistingKeys();
  const seen = new Set();
  let dup = 0;
  const toAdd = [];
  csvDataRows().forEach(r => {
    const e = csvBuildRow(r, cfg);
    if (!e) return;
    const k = csvKey(e);
    if (existing.has(k) || seen.has(k)) { dup++; return; }
    seen.add(k); toAdd.push(e);
  });
  if (!toAdd.length) { showToast(tr('toast_csv_none')); return; }
  state.transactions.push(...toAdd);
  save();
  closeSheet('sheet-csv');
  showPage('dashboard');
  const msg = dup ? tr('toast_csv_done_dupes', { n: toAdd.length, d: dup })
    : (toAdd.length === 1 ? tr('toast_csv_done_one') : tr('toast_csv_done', { n: toAdd.length }));
  showToast(msg);
}

// ── Year in Review (Centa Pro) ────────────────────────────
// A shareable "wrapped"-style summary card, drawn as one self-contained SVG
// (accent colors inlined so it rasterizes correctly), shared as a PNG via canvas.
let reviewYearVal = null;

function reviewYears() {
  return [...new Set(state.transactions.map(t => t.date.slice(0, 4)))].sort();
}
function defaultReviewYear() {
  const ys = reviewYears();
  return ys.length ? ys[ys.length - 1] : String(new Date().getFullYear());
}

function proReviewTap() {
  if (!isPro()) return;      // free tap already has the panel open
  closeSheet('sheet-pro');
  openReview();
}

function openReview() {
  if (!requirePro('review')) return;
  reviewYearVal = defaultReviewYear();
  renderReview();
  document.getElementById('review-overlay').classList.add('open');
}
function closeReview() { document.getElementById('review-overlay').classList.remove('open'); }
function reviewYear(delta) { reviewYearVal = String((+reviewYearVal) + delta); renderReview(); }

function renderReview() {
  document.getElementById('review-year-label').textContent = reviewYearVal;
  document.getElementById('review-card').innerHTML = buildReviewCard(reviewYearVal);
}

function buildReviewCard(year) {
  const cs = getComputedStyle(document.documentElement);
  const g1 = cs.getPropertyValue('--grad1').trim() || '#4f46e5';
  const g2 = cs.getPropertyValue('--grad2').trim() || '#7c3aed';
  const W = 360, H = 620;
  const txs = state.transactions.filter(t => t.date.slice(0, 4) === year);

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Barlow, 'Segoe UI', Roboto, sans-serif">
    <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g1}"/><stop offset="1" stop-color="${g2}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" rx="18" fill="url(#rg)"/>
    <text x="24" y="42" fill="#fff" fill-opacity="0.85" font-size="12" font-weight="700" letter-spacing="2">CENTA</text>
    <text x="24" y="80" fill="#fff" font-size="34" font-weight="800">${year}</text>
    <text x="${W - 24}" y="46" text-anchor="end" fill="#fff" fill-opacity="0.85" font-size="11.5" font-weight="600" letter-spacing="1.2">${tr('review_wrapped')}</text>`;

  if (!txs.length) {
    return svg + `<text x="${W / 2}" y="320" text-anchor="middle" fill="#fff" fill-opacity="0.9" font-size="15">${escapeHtml(tr('review_empty', { year }))}</text>
      <text x="${W / 2}" y="${H - 22}" text-anchor="middle" fill="#fff" fill-opacity="0.7" font-size="11" font-weight="600">${tr('review_footer')}</text></svg>`;
  }

  const sum = t => txs.filter(x => x.type === t).reduce((s, x) => s + x.amount, 0);
  const income = sum('income'), expense = sum('expense'), savings = sum('savings');
  const net = income - expense - savings;
  const rate = income > 0 ? Math.max(0, Math.round((savings / income) * 100)) : 0;

  // Hero tiles (2×2)
  const tiles = [[tr('review_earned'), income], [tr('review_spent'), expense], [tr('review_saved'), savings], [tr('review_net'), net]];
  const tileW = 152, tileH = 64, tx = [24, 184], ty = [100, 172];
  tiles.forEach((t, i) => {
    const x = tx[i % 2], y = ty[Math.floor(i / 2)];
    svg += `<rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="#fff" fill-opacity="0.14"/>
      <text x="${x + 14}" y="${y + 22}" fill="#fff" fill-opacity="0.8" font-size="10.5" font-weight="600" letter-spacing="0.5">${escapeHtml(t[0].toUpperCase())}</text>
      <text x="${x + 14}" y="${y + 47}" fill="#fff" font-size="15" font-weight="800">${escapeHtml(fmt(t[1]))}</text>`;
  });

  if (income > 0) svg += `<text x="24" y="258" fill="#fff" fill-opacity="0.92" font-size="12.5">${escapeHtml(tr('review_rate', { pct: rate }))}</text>`;

  // Top categories
  const byCat = {};
  txs.filter(t => t.type === 'expense').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const maxCat = cats.length ? cats[0][1] : 1;
  svg += `<text x="24" y="292" fill="#fff" fill-opacity="0.7" font-size="11" font-weight="700" letter-spacing="1">${tr('review_top_cats')}</text>`;
  cats.forEach((c, i) => {
    const y = 314 + i * 34;
    svg += `<text x="24" y="${y}" fill="#fff" font-size="13" font-weight="600">${escapeHtml(catInfo(c[0]).label)}</text>
      <text x="336" y="${y}" text-anchor="end" fill="#fff" fill-opacity="0.85" font-size="12" font-weight="700">${escapeHtml(fmt(c[1]))}</text>
      <rect x="24" y="${y + 5}" width="312" height="5" rx="2.5" fill="#fff" fill-opacity="0.18"/>
      <rect x="24" y="${y + 5}" width="${(312 * (c[1] / maxCat)).toFixed(1)}" height="5" rx="2.5" fill="#fff"/>`;
  });

  // Monthly spending bars
  const monthly = Array(12).fill(0);
  txs.filter(t => t.type === 'expense').forEach(t => { monthly[+t.date.slice(5, 7) - 1] += t.amount; });
  const maxM = Math.max(...monthly, 1);
  const biggestIdx = monthly.indexOf(Math.max(...monthly));
  svg += `<text x="24" y="446" fill="#fff" fill-opacity="0.7" font-size="11" font-weight="700" letter-spacing="1">${tr('review_monthly')}</text>`;
  const baseY = 516, maxBarH = 48, slot = 312 / 12;
  for (let i = 0; i < 12; i++) {
    const h = monthly[i] > 0 ? Math.max(3, maxBarH * (monthly[i] / maxM)) : 0;
    const x = 24 + i * slot + slot * 0.15, bw = slot * 0.7;
    svg += `<rect x="${x.toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="#fff" fill-opacity="${i === biggestIdx ? '1' : '0.45'}"/>`;
    const mLabel = new Date(2020, i, 1).toLocaleDateString(dateLocale(), { month: 'narrow' });
    svg += `<text x="${(x + bw / 2).toFixed(1)}" y="530" text-anchor="middle" fill="#fff" fill-opacity="0.65" font-size="8">${escapeHtml(mLabel)}</text>`;
  }

  const biggestName = new Date(2020, biggestIdx, 1).toLocaleDateString(dateLocale(), { month: 'long' });
  svg += `<text x="24" y="558" fill="#fff" fill-opacity="0.92" font-size="12">${escapeHtml(tr('review_biggest', { month: biggestName }))}</text>`;
  svg += `<text x="24" y="576" fill="#fff" fill-opacity="0.75" font-size="12">${escapeHtml(tr('review_txcount', { n: txs.length }))}</text>`;
  svg += `<text x="${W / 2}" y="602" text-anchor="middle" fill="#fff" fill-opacity="0.7" font-size="11" font-weight="600">${tr('review_footer')}</text>`;
  return svg + `</svg>`;
}

// Rasterize the on-screen SVG to a PNG (base64) via canvas — no external refs, so it stays untainted.
function svgToPng(svgStr, w, h, scale) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = w * scale; cv.height = h * scale;
      const ctx = cv.getContext('2d');
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      try {
        const b64 = cv.toDataURL('image/png').split(',')[1];
        resolve(b64);
      } catch (e) { reject(e); }
    };
    img.onerror = e => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

async function shareReview() {
  const svgEl = document.querySelector('#review-card svg');
  if (!svgEl) return;
  try {
    const b64 = await svgToPng(new XMLSerializer().serializeToString(svgEl), 360, 620, 3);
    if (await saveFile(`centa-review-${reviewYearVal}.png`, b64, 'image/png', true)) showToast(tr('toast_review_shared'));
  } catch (e) {
    console.error('review share failed', e);
    showToast(tr('toast_review_fail'));
  }
}

// ── Payment methods: management + selectors (Centa Pro) ──
let editingMethodId = null;
let methodColor = METHOD_COLORS[0];

function proCardsTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  showPage('budgets');
  setPlanTab('methods');
}

function proRolloverTap() {
  if (!isPro()) return;
  closeSheet('sheet-pro');
  showPage('budgets');
  setPlanTab('budgets');
}

function renderPaymentMethods() {
  const wrap = document.getElementById('method-list');
  const addBtn = document.getElementById('method-add-btn');
  if (!wrap) return;
  if (!isPro()) {
    if (addBtn) addBtn.style.display = 'none';
    wrap.innerHTML = `<div class="card card-sm" style="text-align:center;padding:20px">
      <div style="font-size:34px;margin-bottom:8px">💳</div>
      <div style="font-weight:700;margin-bottom:4px">${tr('pro_f_cards_t')}</div>
      <div style="font-size:13px;color:var(--muted);margin:0 auto 14px;line-height:1.5;max-width:260px">${tr('methods_pro_blurb')}</div>
      <button class="btn" onclick="openProPanel('cards')">${tr('pro_get')}</button>
    </div>`;
    return;
  }
  if (addBtn) addBtn.style.display = '';
  const list = state.paymentMethods || [];
  if (!list.length) {
    wrap.innerHTML = `<div class="card card-sm" style="color:var(--muted);font-size:13px;text-align:center;padding:16px">${tr('no_methods')}</div>`;
    return;
  }
  wrap.innerHTML = list.map(m => {
    const sub = [methodKindLabel(m.kind), m.brand].filter(Boolean).join(' · ');
    return `<div class="method-item">
      <div class="method-swatch" style="background:${m.color || '#64748b'}">${methodKindMeta(m.kind).emoji}</div>
      <div class="method-main"><div class="method-name">${escapeHtml(methodDisplayName(m))}</div><div class="method-sub">${escapeHtml(sub)}</div></div>
      <button class="tx-edit" onclick="openMethodSheet('${m.id}')" aria-label="Edit">✏</button>
      <button class="cat-item-del" onclick="deleteMethod('${m.id}')" aria-label="Delete">×</button>
    </div>`;
  }).join('');
}

function openMethodSheet(id) {
  if (!requirePro('cards')) return;
  editingMethodId = id || null;
  document.getElementById('method-kind').innerHTML =
    METHOD_KINDS.map(k => `<option value="${k.id}">${k.emoji} ${appLang === 'pt' ? k.pt : k.en}</option>`).join('');
  document.getElementById('method-color-row').innerHTML =
    METHOD_COLORS.map(c => `<button type="button" class="accent-dot method-color-dot" data-c="${c}" style="background:${c};color:${c}" onclick="pickMethodColor('${c}')"></button>`).join('');
  const m = id ? (state.paymentMethods || []).find(x => x.id === id) : null;
  document.getElementById('method-name').value  = m ? (m.name || '') : '';
  document.getElementById('method-brand').value = m ? (m.brand || '') : '';
  const kindSel = document.getElementById('method-kind');
  kindSel.value  = m ? m.kind : 'card';
  kindSel.onchange = onMethodKindChange;
  onMethodKindChange();
  methodColor = m ? (m.color || METHOD_COLORS[0]) : METHOD_COLORS[0];
  syncMethodColorDots();
  document.getElementById('method-sheet-title').textContent = tr(id ? 'edit_method' : 'new_method');
  openSheet('sheet-method');
}

// PIX/Cash don't need a name; make it optional (and hint the fallback).
function onMethodKindChange() {
  const kind = document.getElementById('method-kind').value;
  const nameInput = document.getElementById('method-name');
  nameInput.required = methodNeedsName(kind);
  nameInput.placeholder = methodNeedsName(kind) ? tr('ph_method') : methodKindLabel(kind);
}
function pickMethodColor(c) { methodColor = c; syncMethodColorDots(); }
function syncMethodColorDots() {
  document.querySelectorAll('#method-color-row .method-color-dot').forEach(d => d.classList.toggle('active', d.dataset.c === methodColor));
}

function submitMethod(e) {
  e.preventDefault();
  const name = document.getElementById('method-name').value.trim();
  const kind  = document.getElementById('method-kind').value;
  if (methodNeedsName(kind) && !name) { showToast(tr('toast_enter_name')); return false; }
  const brand = document.getElementById('method-brand').value.trim();
  if (editingMethodId) {
    const m = state.paymentMethods.find(x => x.id === editingMethodId);
    if (m) { m.name = name; m.kind = kind; m.brand = brand; m.color = methodColor; }
  } else {
    state.paymentMethods.push({ id: 'pm_' + uid(), name, kind, brand, color: methodColor });
  }
  save();
  closeSheet('sheet-method');
  renderPaymentMethods();
  rebuildMethodSelects();
  showToast(tr(editingMethodId ? 'toast_method_saved' : 'toast_method_added'));
  return false;
}

function deleteMethod(id) {
  if (!confirm(tr('confirm_del_method'))) return;
  state.paymentMethods = (state.paymentMethods || []).filter(m => m.id !== id);
  // Orphaned tx.method references are null-safe (methodInfo returns null → no chip).
  save();
  renderPaymentMethods();
  rebuildMethodSelects();
}

// Add/Edit "paid with" selectors — Pro only, and only when methods exist.
function rebuildMethodSelects() {
  const opts = `<option value="">${tr('method_none')}</option>` +
    (state.paymentMethods || []).map(m => `<option value="${m.id}">${methodKindMeta(m.kind).emoji} ${escapeHtml(methodDisplayName(m))}</option>`).join('');
  ['add-method', 'edit-method', 'rec-method'].forEach(id => { const s = document.getElementById(id); if (s) s.innerHTML = opts; });
  const showAdd = isPro() && (state.paymentMethods || []).length > 0;
  ['add-method-group', 'rec-method-group'].forEach(id => { const g = document.getElementById(id); if (g) g.style.display = showAdd ? '' : 'none'; });
}

// ── Recurring Subscriptions ───────────────────────────────
let recurringRawCents = 0;
let editingRecId      = null; // null = add mode, else editing this recurring id

function recFreq(r) { return r.frequency || 'monthly'; } // back-compat: legacy subs are monthly

// Capitalize a locale name (pt-BR month/weekday names come back lowercase).
function capFirst(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function weekdayName(i, style = 'long') { return capFirst(new Intl.DateTimeFormat(dateLocale(), { weekday: style }).format(new Date(2024, 0, 7 + Number(i)))); } // 2024-01-07 = Sunday
function monthName(m, style = 'long')   { return capFirst(new Intl.DateTimeFormat(dateLocale(), { month: style }).format(new Date(2024, Number(m) - 1, 1))); }

// The current billing period for a recurring def: a period-key (already-billed
// marker stored in recurringLog), the ISO date to stamp the charge with, and
// whether that moment has been reached today. Monthly keeps the legacy 'YYYY-MM'
// key so existing logs stay valid.
function recurringDue(r, today) {
  const f = recFreq(r);
  const y = today.getFullYear();
  if (f === 'yearly') {
    const mo = r.billMonth || 1;
    const lastDay = new Date(y, mo, 0).getDate();
    const day = Math.min(r.dayOfMonth || 1, lastDay);
    const due = new Date(y, mo - 1, day);
    return { period: 'Y' + y, reached: today >= due, date: `${y}-${String(mo).padStart(2, '0')}-${String(day).padStart(2, '0')}` };
  }
  if (f === 'weekly') {
    const wd = r.dayOfWeek == null ? 1 : r.dayOfWeek;      // 0=Sun … 6=Sat
    const occ = new Date(today);
    occ.setHours(0, 0, 0, 0);
    occ.setDate(today.getDate() - ((today.getDay() - wd + 7) % 7)); // most recent billing weekday
    return { period: 'W' + occ.toISOString().slice(0, 10), reached: true, date: occ.toISOString().slice(0, 10) };
  }
  const mo = today.getMonth() + 1;
  const lastDay = new Date(y, mo, 0).getDate();
  const day = Math.min(r.dayOfMonth || 1, lastDay);
  const ym = today.toISOString().slice(0, 7);
  return { period: ym, reached: today.getDate() >= day, date: `${ym}-${String(day).padStart(2, '0')}` };
}

// Monthly-equivalent cost so the dashboard total stays comparable across cadences.
function monthlyEquiv(r) {
  const f = recFreq(r);
  return f === 'weekly' ? r.amount * 52 / 12 : f === 'yearly' ? r.amount / 12 : r.amount;
}

// Compact "when" for the dashboard row; full cadence label for the Plan list.
function recurringShortWhen(r) {
  const f = recFreq(r);
  if (f === 'weekly') return weekdayName(r.dayOfWeek || 0, 'short');
  if (f === 'yearly') return monthName(r.billMonth || 1, 'short') + ' ' + (r.dayOfMonth || 1);
  return tr('day') + ' ' + (r.dayOfMonth || 1);
}
function recurringWhenLabel(r) {
  const f = recFreq(r);
  if (f === 'weekly') return tr('freq_weekly') + ' · ' + weekdayName(r.dayOfWeek || 0);
  if (f === 'yearly') return tr('freq_yearly') + ' · ' + monthName(r.billMonth || 1) + ' ' + (r.dayOfMonth || 1);
  return tr('freq_monthly') + ' · ' + tr('day') + ' ' + (r.dayOfMonth || 1);
}

// Called at boot / on profile switch: inserts the current period's charge for any
// active subscription whose billing moment has passed and isn't logged yet.
function autoAddRecurring() {
  const today = new Date();
  let changed = false;
  state.recurring.filter(r => r.active).forEach(r => {
    if (!state.recurringLog[r.id]) state.recurringLog[r.id] = [];
    const { period, reached, date } = recurringDue(r, today);
    if (!reached) return;
    if (state.recurringLog[r.id].includes(period)) return; // already billed this period
    state.transactions.push({
      id:          uid(),
      type:        'expense',
      amount:      r.amount,
      category:    r.category,
      date,
      notes:       `🔄 ${r.name}`,
      method:      r.method || null,
      recurringId: r.id,
    });
    state.recurringLog[r.id].push(period);
    changed = true;
  });
  if (changed) save();
}

function renderRecurringDashboard() {
  const wrap   = document.getElementById('dash-recurring');
  const active = state.recurring.filter(r => r.active);
  if (!active.length) { wrap.innerHTML = ''; return; }

  const today  = new Date();
  const total  = active.reduce((s, r) => s + monthlyEquiv(r), 0);
  const sorted = [...active].sort((a, b) => recurringDue(a, today).date.localeCompare(recurringDue(b, today).date));

  wrap.innerHTML = `
    <div class="section-title">${tr('monthly_subscriptions')}</div>
    <div class="card card-sm">
      <div class="recurring-header">
        <span>💳 ${tr('subs_count', { n: active.length, s: active.length !== 1 ? 's' : '' })}</span>
        <span><strong>${fmt(total)}</strong><span class="recurring-period">${tr('per_mo')}</span></span>
      </div>
      ${sorted.map(r => {
        const billed = (state.recurringLog[r.id] || []).includes(recurringDue(r, today).period);
        return `<div class="insight-row">
          <span class="insight-cat">${r.emoji || '💳'} ${r.name}</span>
          <span class="insight-pct" style="color:${billed ? 'var(--muted)' : 'var(--yellow)'}">
            ${billed ? '✓' : '⏳ ' + recurringShortWhen(r)} · ${fmt(r.amount)}
          </span>
        </div>`;
      }).join('')}
    </div>`;
}

function renderRecurringList() {
  const wrap = document.getElementById('recurring-list');
  if (!wrap) return;
  if (!state.recurring.length) {
    wrap.innerHTML = `<div style="padding:12px 16px;color:var(--muted);font-size:14px;text-align:center">${tr('no_subs')}</div>`;
    return;
  }
  wrap.innerHTML = state.recurring.map(r => {
    const cat = catInfo(r.category);
    const mi  = methodInfo(r.method);
    return `<div class="goal-list-item" style="${r.active ? '' : 'opacity:0.5'}">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:15px">${r.emoji || '💳'} <strong>${r.name}</strong></span>
        <span style="font-weight:600;color:var(--red)">-${fmt(r.amount)}</span>
      </div>
      <div style="font-size:13px;color:var(--muted);margin-top:4px">${cat.emoji} ${cat.label} · ${recurringWhenLabel(r)}</div>
      ${mi ? `<div class="tx-method" style="margin-top:4px"><span class="dot" style="background:${mi.color}"></span>${mi.emoji} ${escapeHtml(mi.name)}</div>` : ''}
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn btn-outline" style="flex:1;font-size:12px;padding:6px"
          onclick="openEditRecurring('${r.id}')">✏ ${tr('edit')}</button>
        <button class="btn btn-outline" style="flex:1;font-size:12px;padding:6px"
          onclick="toggleRecurring('${r.id}')">${r.active ? tr('pause') : tr('resume')}</button>
        <button class="btn btn-outline" style="flex:1;font-size:12px;padding:6px;color:var(--red);border-color:var(--red)"
          onclick="deleteRecurring('${r.id}')">🗑 ${tr('delete')}</button>
      </div>
    </div>`;
  }).join('');
}

function toggleRecurring(id) {
  const r = state.recurring.find(r => r.id === id);
  if (!r) return;
  r.active = !r.active;
  save();
  renderRecurringList();
  renderRecurringDashboard();
}

function deleteRecurring(id) {
  if (!confirm(tr('confirm_del_sub'))) return;
  state.recurring = state.recurring.filter(r => r.id !== id);
  save();
  renderRecurringList();
  renderRecurringDashboard();
}

// (Re)build the weekday + month dropdowns in the sub sheet, respecting language.
function populateRecWhenSelects() {
  const wd = document.getElementById('rec-weekday');
  if (wd) wd.innerHTML = [0,1,2,3,4,5,6].map(i => `<option value="${i}">${weekdayName(i)}</option>`).join('');
  const mo = document.getElementById('rec-month');
  if (mo) mo.innerHTML = [1,2,3,4,5,6,7,8,9,10,11,12].map(m => `<option value="${m}">${monthName(m)}</option>`).join('');
}

// Show/hide the day / weekday / month inputs based on the chosen frequency.
function syncRecFrequencyFields() {
  const f = document.getElementById('rec-frequency').value;
  document.getElementById('rec-weekday-group').style.display = f === 'weekly' ? '' : 'none';
  document.getElementById('rec-month-group').style.display   = f === 'yearly' ? '' : 'none';
  document.getElementById('rec-day-group').style.display     = f === 'weekly' ? 'none' : '';
  document.getElementById('rec-day-label').textContent   = tr(f === 'yearly' ? 'day_of_month' : 'billing_day');
  document.getElementById('rec-amount-label').textContent = tr(f === 'weekly' ? 'weekly_amount' : f === 'yearly' ? 'yearly_amount' : 'monthly_amount');
}

// Open the sub sheet in ADD mode (fresh form).
function openRecSheet() {
  editingRecId = null;
  rebuildMethodSelects();
  populateRecWhenSelects();
  document.getElementById('rec-sheet-title').textContent  = tr('add_subscription_title');
  document.getElementById('rec-submit-btn').textContent   = tr('add_subscription');
  document.getElementById('rec-name').value   = '';
  document.getElementById('rec-amount').value = '';
  recurringRawCents = 0;
  resetEmojiPicker('rec-emoji-picker', 'rec-emoji');
  document.getElementById('rec-frequency').value = 'monthly';
  document.getElementById('rec-day').value     = '';
  document.getElementById('rec-weekday').value = '1';
  document.getElementById('rec-month').value   = '1';
  document.getElementById('rec-method').value  = '';
  syncRecFrequencyFields();
  openSheet('sheet-rec');
}

// Open the sub sheet in EDIT mode, pre-filled from an existing subscription.
function openEditRecurring(id) {
  const r = state.recurring.find(x => x.id === id);
  if (!r) return;
  editingRecId = id;
  rebuildMethodSelects();
  populateRecWhenSelects();
  document.getElementById('rec-sheet-title').textContent = tr('edit_subscription_title');
  document.getElementById('rec-submit-btn').textContent  = tr('save_changes');
  document.getElementById('rec-name').value = r.name;
  setEmojiPicker('rec-emoji-picker', 'rec-emoji', r.emoji || '💳');
  recurringRawCents = Math.round(r.amount * 100);
  document.getElementById('rec-amount').value   = fmt(r.amount);
  document.getElementById('rec-category').value = r.category;
  document.getElementById('rec-frequency').value = recFreq(r);
  document.getElementById('rec-day').value     = r.dayOfMonth || '';
  document.getElementById('rec-weekday').value = r.dayOfWeek == null ? '1' : String(r.dayOfWeek);
  document.getElementById('rec-month').value   = String(r.billMonth || 1);
  syncRecFrequencyFields();
  document.getElementById('rec-method').value  = r.method || '';
  openSheet('sheet-rec');
}

function submitRecurring(e) {
  e.preventDefault();
  if (recurringRawCents <= 0) { showToast(tr('toast_enter_amount')); return; }
  const name = document.getElementById('rec-name').value.trim();
  if (!name) return;
  const freq = document.getElementById('rec-frequency').value;
  const day  = parseInt(document.getElementById('rec-day').value, 10);
  if (freq !== 'weekly' && (!day || day < 1 || day > 31)) { showToast(tr('toast_enter_day')); return; }

  const def = {
    name,
    emoji:      document.getElementById('rec-emoji').value || '💳',
    amount:     recurringRawCents / 100,
    category:   document.getElementById('rec-category').value,
    frequency:  freq,
    dayOfMonth: freq === 'weekly' ? null : day,
    dayOfWeek:  freq === 'weekly' ? parseInt(document.getElementById('rec-weekday').value, 10) : null,
    billMonth:  freq === 'yearly' ? parseInt(document.getElementById('rec-month').value, 10) : null,
    method:     isPro() ? (document.getElementById('rec-method').value || null) : null,
  };

  const isEdit = !!editingRecId;
  if (isEdit) {
    const r = state.recurring.find(x => x.id === editingRecId);
    if (r) Object.assign(r, def); // keep id, active, and existing log (past charges unchanged)
  } else {
    state.recurring.push({ id: 'rec_' + uid(), ...def, active: true });
  }
  editingRecId = null;
  recurringRawCents = 0;
  save();
  renderRecurringList();
  renderRecurringDashboard();
  renderPage(currentPage);
  closeSheet('sheet-rec');
  showToast(tr(isEdit ? 'toast_sub_saved' : 'toast_sub_added'));
}

function initRecurringAmountInput() {
  const input = document.getElementById('rec-amount');
  input.addEventListener('beforeinput', e => {
    e.preventDefault();
    switch (e.inputType) {
      case 'deleteContentBackward':
      case 'deleteContentForward':
        recurringRawCents = Math.floor(recurringRawCents / 10);
        break;
      case 'insertText':
      case 'insertFromPaste':
        for (const ch of (e.data || '')) {
          if (ch >= '0' && ch <= '9' && recurringRawCents < 9999999)
            recurringRawCents = recurringRawCents * 10 + parseInt(ch);
        }
    }
    input.value = recurringRawCents > 0 ? fmt(recurringRawCents / 100) : '';
  });
}

// ── Emoji Picker ─────────────────────────────────────────
function initEmojiPicker(pickerId, hiddenInputId) {
  const picker = document.getElementById(pickerId);
  const input  = document.getElementById(hiddenInputId);
  picker.querySelectorAll('.emoji-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      picker.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      input.value = btn.dataset.emoji;
    });
  });
}

function resetEmojiPicker(pickerId, hiddenInputId) {
  const picker = document.getElementById(pickerId);
  const btns   = picker.querySelectorAll('.emoji-btn');
  btns.forEach((b, i) => b.classList.toggle('active', i === 0));
  document.getElementById(hiddenInputId).value = btns[0]?.dataset.emoji || '';
}

// Select a specific emoji in a picker (for edit flows); highlights it if present.
function setEmojiPicker(pickerId, hiddenInputId, emoji) {
  const picker = document.getElementById(pickerId);
  picker.querySelectorAll('.emoji-btn').forEach(b => b.classList.toggle('active', b.dataset.emoji === emoji));
  document.getElementById(hiddenInputId).value = emoji;
}

// ── Edit Transaction ─────────────────────────────────────
let editingTxId  = null;
let editRawCents = 0;
let editType     = 'expense';

function openEditModal(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;
  editingTxId  = id;
  editType     = tx.type;
  editRawCents = Math.round(tx.amount * 100);

  setEditType(tx.type, tx.category);
  document.getElementById('edit-amount').value = fmt(tx.amount);
  document.getElementById('edit-date').value   = tx.date;
  document.getElementById('edit-notes').value  = tx.notes || '';
  rebuildMethodSelects();
  const eg = document.getElementById('edit-method-group');
  eg.style.display = (isPro() && (state.paymentMethods || []).length) ? '' : 'none';
  document.getElementById('edit-method').value = tx.method || '';

  // Move-to-profile: only meaningful when more than one profile exists.
  const profs = getProfiles();
  const moveGroup = document.getElementById('edit-move-group');
  if (profs.length > 1) {
    document.getElementById('edit-move-profile').innerHTML =
      profs.map(p => `<option value="${p.id}"${p.id === activeProfileId() ? ' selected' : ''}>${p.emoji} ${escapeHtml(p.name)}</option>`).join('');
    moveGroup.style.display = '';
  } else {
    moveGroup.style.display = 'none';
  }

  document.getElementById('edit-overlay').classList.add('open');
}

function closeEditModal() {
  document.getElementById('edit-overlay').classList.remove('open');
  editingTxId = null;
}

function setEditType(type, selectedCat) {
  editType = type;
  document.getElementById('edit-expense-btn').className = 'type-btn' + (type === 'expense' ? ' active-expense' : '');
  document.getElementById('edit-income-btn').className  = 'type-btn' + (type === 'income'  ? ' active-income'  : '');
  document.getElementById('edit-savings-btn').className = 'type-btn' + (type === 'savings' ? ' active-savings' : '');
  const sel  = document.getElementById('edit-category');
  let   cats = allCats(type);
  if (type === 'savings') {
    const goalCats = state.goals.filter(g => !g.archived).map(g => ({ id: g.id, label: g.name, emoji: g.emoji || '🎯' }));
    cats = [...cats, ...goalCats];
  }
  sel.innerHTML = cats.map(c => `<option value="${c.id}"${c.id === selectedCat ? ' selected' : ''}>${c.emoji} ${c.label}</option>`).join('');
}

function submitEditTx() {
  if (!editingTxId || editRawCents <= 0) { showToast(tr('toast_enter_valid')); return; }
  const tx = state.transactions.find(t => t.id === editingTxId);
  if (!tx) return;
  tx.type     = editType;
  tx.amount   = editRawCents / 100;
  tx.category = document.getElementById('edit-category').value;
  tx.date     = document.getElementById('edit-date').value;
  tx.notes    = document.getElementById('edit-notes').value.trim();
  if (isPro()) tx.method = document.getElementById('edit-method').value || null;
  save();
  closeEditModal();
  renderPage(currentPage);
  showToast(tr('toast_tx_updated'));
}

// Duplicate the transaction being edited: a fresh copy (new id, today's date) so
// repeat purchases are one tap. Opens the copy for immediate tweaking.
function duplicateTx() {
  const tx = state.transactions.find(t => t.id === editingTxId);
  if (!tx) return;
  const copy = { ...tx, id: uid(), date: new Date().toISOString().slice(0, 10) };
  delete copy.recurringId; // a manual copy isn't an auto-billed subscription charge
  state.transactions.push(copy);
  save();
  closeEditModal();
  renderPage(currentPage);
  showToast(tr('toast_tx_duplicated'));
  openEditModal(copy.id);
}

// Move the edited transaction into another profile's data set. The other profile
// isn't loaded in memory, so we write straight to its namespaced store.
function moveTxToProfile(targetId) {
  if (!editingTxId || targetId === activeProfileId()) return;
  const idx = state.transactions.findIndex(t => t.id === editingTxId);
  if (idx < 0) return;
  const tx = state.transactions[idx];
  const key = storeKey('transactions', targetId);
  const targetTxs = JSON.parse(localStorage.getItem(key) || '[]');
  targetTxs.push(tx);
  localStorage.setItem(key, JSON.stringify(targetTxs));
  state.transactions.splice(idx, 1); // remove from the active profile
  save();
  closeEditModal();
  renderPage(currentPage);
  renderDashboard();
  const p = getProfiles().find(x => x.id === targetId);
  showToast(tr('toast_tx_moved', { name: p ? p.name : '' }));
}

function initEditAmountInput() {
  const input = document.getElementById('edit-amount');
  input.addEventListener('beforeinput', e => {
    e.preventDefault();
    switch (e.inputType) {
      case 'deleteContentBackward':
      case 'deleteContentForward':
        editRawCents = Math.floor(editRawCents / 10);
        break;
      case 'insertText':
      case 'insertFromPaste':
        for (const ch of (e.data || '')) {
          if (ch >= '0' && ch <= '9' && editRawCents < 9999999) editRawCents = editRawCents * 10 + parseInt(ch);
        }
        break;
    }
    input.value = editRawCents > 0 ? fmt(editRawCents / 100) : '';
  });
}

// ── Onboarding ───────────────────────────────────────────
function checkOnboarding() {
  if (localStorage.getItem('ft_onboarded')) return;
  document.getElementById('onboarding-overlay').style.display = 'flex';
}

function dismissOnboarding() {
  localStorage.setItem('ft_onboarded', '1');
  document.getElementById('onboarding-overlay').style.display = 'none';
}

// ── Boot ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  ensureProfiles();   // seed the default profile before first load
  load();
  autoAddRecurring(); // auto-insert this month's subscriptions
  initAddPage();

  // Profiles: switcher form + emoji picker + drawer chip
  document.getElementById('profile-form').onsubmit = addProfileFromForm;
  initEmojiPicker('prof-emoji-picker', 'prof-emoji');
  updateDrawerProfile();

  // Nav
  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => showPage(btn.dataset.page));
  });

  // Floating add button
  document.querySelector('.fab').addEventListener('click', () => showPage('add'));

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
  initEmojiPicker('goal-emoji-picker', 'goal-emoji');

  // Edit modal
  document.getElementById('edit-expense-btn').onclick = () => setEditType('expense');
  document.getElementById('edit-income-btn').onclick  = () => setEditType('income');
  document.getElementById('edit-savings-btn').onclick = () => setEditType('savings');
  initEditAmountInput();

  // Category form
  document.getElementById('cat-form').onsubmit = addCategory;
  initEmojiPicker('cat-emoji-picker', 'cat-emoji');

  // Recurring / Subscriptions form
  document.getElementById('recurring-form').onsubmit = submitRecurring;
  initRecurringAmountInput();
  initEmojiPicker('rec-emoji-picker', 'rec-emoji');
  rebuildRecCategory();
  populateRecWhenSelects();
  syncRecFrequencyFields();

  // Budget form
  document.getElementById('budget-form').onsubmit = addBudget;

  // Month nav buttons
  document.querySelectorAll('[data-month-delta]').forEach(btn => {
    btn.addEventListener('click', () => changeMonth(+btn.dataset.monthDelta));
  });

  // Backup file input (export/backup/restore are triggered from the utility drawer)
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
  expSel.addEventListener('change', () => localStorage.setItem('ft_exportMode', expSel.value));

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

  applyStaticI18n();
  syncProUI();
  initLock();
  checkOnboarding();
  syncEyeIcon();
  showPage('dashboard');
  initBilling(); // sync entitlement from Play + fetch price (native builds only)
});
