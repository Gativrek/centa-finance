// i18n.js — Translations (EN/PT), tr() helper, category & payment-method lookups
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── i18n ─────────────────────────────────────────────────
// On first launch, default to the device language (Portuguese phones → 'pt',
// everything else → 'en'). Once the user picks a language it's saved in ft_lang.
function detectLang() {
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  return /^pt/i.test(nav) ? 'pt' : 'en';
}
let appLang = localStorage.getItem(KEYS.lang) || detectLang();
const LANG_LOCALE = { en: 'en-US', pt: 'pt-BR' };
function dateLocale() { return LANG_LOCALE[appLang] || 'en-US'; }

const I18N = {
  en: {
    app_name: 'Centa',
    running_balance: 'Running balance', s_income: 'Income', s_expenses: 'Expenses', s_savings: 'Savings',
    budget_overview: 'Budget Overview', recent_tx: 'Recent Transactions',
    add_transaction: 'Add Transaction', history: 'Transactions', plan: 'Plan', charts: 'Charts',
    type: 'Type', amount: 'Amount', category: 'Category', date: 'Date', notes_optional: 'Notes (optional)',
    t_expense: 'Expense', t_income: 'Income', t_savings: 'Savings', ph_note: 'Add a note…',
    view_calendar: 'Calendar', view_list: 'List',
    f_all: 'All', f_expenses: 'Expenses', f_income: 'Income', f_savings: 'Savings',
    cal_sun: 'Sun', cal_mon: 'Mon', cal_tue: 'Tue', cal_wed: 'Wed', cal_thu: 'Thu', cal_fri: 'Fri', cal_sat: 'Sat',
    pt_categories: 'Categories', pt_goals: 'Goals', pt_subs: 'Subs', pt_budgets: 'Budgets',
    cat_tab_expense: 'Expense', cat_tab_income: 'Income',
    add_category_btn: '+ Add category', new_goal_btn: '+ New goal', add_sub_btn: '+ Add bill', add_budget_btn: '+ Add budget',
    chart_expenses: 'Expenses by Category', chart_savings: 'Savings Breakdown', chart_bar: 'Income, expenses and savings, last 6 months',
    chart_methods: 'Spending by Payment Method',
    edit_transaction: 'Edit Transaction', save_changes: 'Save changes', cancel: 'Cancel', undo: 'Undo',
    no_goals_plan: 'No goals yet. Set a target and save toward it to see when you’ll get there.', add_goal_btn: '+ New goal',
    ps_opening_title: 'Starting balance', ps_as_of: 'As of', ps_as_of_hint: 'Everything you log from this date on adds to it.', ps_cap_opening: 'across your accounts', ps_save_opening: 'Set balance', toast_opening_saved: 'Starting balance saved',
    ps_type_bill: 'Bill', ps_type_income: 'Income', ps_new_income: 'Recurring income', ps_edit_income: 'Edit recurring income', ph_income: 'Salary', ps_paid_on: 'Paid on', ps_save_income: 'Add income', toast_income_added: 'Recurring income added', toast_income_saved: 'Recurring income updated', confirm_del_income: 'Delete this recurring income?',
    onb2_title: 'Make it yours', onb2_sub: 'Pick your language and the currency you use.', onb_continue: 'Continue', onb3_title: 'Set up your month', onb3_sub: 'All optional. You can change any of it later in Plan or You.', onb_balance_q: 'How much do you have right now?', onb_paycheck: 'When do you get paid?', onb_not_set: 'Tap to set', onb_bills_label: 'Regular bills', onb_done: 'Start using Centa', onb_skip: 'Skip for now',
    safe_need_income: 'Add this month’s income to see what’s free to spend.', add_income_cta: 'Add income',
    stat_kept: 'Kept', ins_since: 'Counting from {date}, when you started.', ins_first_month: 'No previous month to compare', review_kept: 'You kept {kept}% of what you earned', review_kept_saved: 'You kept {kept}% of what you earned · set aside {pct}%',
    ins_proj: 'At this pace you’ll spend about {amt} by {date}.', ins_proj_under: 'That’s {amt} less than you have coming in.', ins_proj_over: 'That’s {amt} more than you have coming in.', ins_fixed_title: 'Fixed vs everyday', ins_fixed: 'Bills', ins_fixed_due: 'Bills still due', ins_everyday: 'Everyday', ins_fixed_share: 'Bills are {pct} of this month’s spending.', ins_suggest_title: 'Suggested budgets', ins_suggest_meta: 'from your recent months', ins_suggest_avg: '≈ {amt} a month', ins_suggest_set: 'Set {amt}',
    ps_new_bill: 'New bill', ps_edit_bill: 'Edit bill', ps_repeats: 'Repeats', ps_charged_on: 'Charged on', ps_day: 'Day',
    ps_day_each_month: 'Day {d} of every month', ps_short_month_hint: 'In shorter months it’s charged on the last day.',
    ps_cap_month: 'per month', ps_cap_week: 'per week', ps_cap_year: 'per year', ps_cap_goal: 'to save',
    ps_save_budget: 'Set budget', ps_save_goal: 'Create goal', ps_save_bill: 'Add bill', ps_enter_name: 'Give it a name',
    ph_bill: 'Rent, Netflix…', toast_budget_set: 'Budget set', toast_budget_saved: 'Budget updated',
    new_category: 'New category', new_goal: 'New goal', add_subscription_title: 'Add subscription', add_budget_title: 'Add budget',
    icon: 'Icon', name: 'Name', target_amount: 'Target Amount', monthly_amount: 'Monthly Amount', billing_day: 'Billing Day (1–31)', monthly_limit: 'Monthly Limit',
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
    theme: 'Theme', theme_light: 'Light', theme_dark: 'Dark', theme_system: 'System', accent: 'Accent', accent_mono: 'Grayscale',
    currency_note: "Changes how amounts are displayed. Your existing amounts aren't converted.",
    security: 'Security', app_lock: 'App lock (PIN)', change_pin: 'Change PIN',
    pin_note: "Don't forget your PIN. It can't be recovered.",
    pin_set_title: 'Set a 4-digit PIN', pin_confirm_title: 'Confirm your PIN', pin_current_title: 'Enter your current PIN', pin_enter_title: 'Enter your PIN',
    pin_mismatch: "PINs didn't match. Try again",
    toast_pin_set: 'App lock enabled', toast_pin_changed: 'PIN changed', toast_lock_off: 'App lock disabled',
    pro_title: 'Centa Pro', pro_get: 'Get Centa Pro', pro_manage: 'Centa Pro',
    entry_new: 'New transaction', save_expense: 'Save expense', save_income: 'Save income', save_savings: 'Move to savings', enter_amount: 'Enter an amount',
    pt_bills: 'Bills', duplicate_short: 'Duplicate',
    budgets_used: '{pct}% used · {month}% of month', budgets_left: 'left of {amt}', left_suffix: 'left', per_day_of: '{day} a day · of {limit}',
    goals_saved: '{amt} saved · {n} active', goals_saved_one: '{amt} saved · 1 active', goal_eta_long: '{when} at {amt} a month', goal_reached_amt: '{amt} reached',
    goal_add_money: 'Save toward {name}', archive_short: 'Archive',
    method_credit: 'Credit card', inst_label: 'Installments', inst_full: 'Paid in full', inst_value: '{n}x of {amt}', inst_per_month: '{amt} a month', inst_until: 'Last one in {month}', inst_of: 'Installment {n} of {of}', toast_inst_added: '{n} installments added', toast_inst_deleted: '{n} installments deleted',
    edit_goal: 'Edit goal', edit_goal_named: 'Edit {name}', remove_goal: 'Remove goal', toast_goal_saved: 'Goal updated', toast_goal_removed: 'Goal removed',
    confirm_del_goal: 'Remove "{name}"?', confirm_del_goal_saved: 'Remove "{name}"? The {amt} you saved toward it stays in your history.',
    bills_title: 'Bills & subscriptions', per_year: '{amt} a year', still_due: 'Still due in {month}', paused: 'Paused',
    pause_sub: 'Pause', resume_sub: 'Resume', no_subs_plan: 'No bills yet. Add rent, utilities or subscriptions to see what’s coming up.',
    color: 'Color', edit_category: 'Edit category', cat_icons_note: 'for your own categories', cat_preview_sub: 'Preview',
    cat_note: 'Built-in categories keep their own icons. These are the ones you created.', cat_uses: '{n} transactions', cat_uses_one: '1 transaction', toast_cat_saved: 'Category saved',
    n_tx: '{n} transactions', n_tx_one: '1 transaction', search_label: 'Search transactions', daily_spending: 'Daily spending',
    heat_less: 'Less', heat_more: 'More', tap_day_hint: 'Tap a day to filter the list', showing_day: 'Showing {day} · {amt}', clear: 'Clear',
    insights_through: 'through day {d}', insights_full: 'full month',
    story_now: 'You’ve spent {amt} so far', story_past: 'You spent {amt} in {month}',
    compare_more_now: '{amt} more than at this point in {prev}', compare_less_now: '{amt} less than at this point in {prev}', compare_same_now: 'about the same as at this point in {prev}',
    compare_more_past: '{amt} more than in {prev}', compare_less_past: '{amt} less than in {prev}', compare_same_past: 'about the same as in {prev}', mainly_in: ', mostly in {cat}',
    stat_savings_rate: 'Savings rate', stat_avg_day: 'Avg per day', stat_no_spend: 'No-spend days',
    where_went: 'Where it went', vs_prev_same_day: 'vs {prev}, same day', vs_prev: 'vs {prev}', same: 'same', no_spend_month: 'No spending recorded this month.',
    last6: 'Last 6 months', gap_note: 'The gap at the top of each bar is income you neither spent nor saved.',
    by_card: 'By card', savings_where: 'Where savings went', review_teaser: 'Your {year} in review', review_teaser_sub: 'A shareable recap of your year', review_banner_title: 'Your {year} in review is here', review_banner_sub: 'See how your year went, and share it',
    toast_tx_deleted: 'Deleted: {name}', rename: 'Rename', edit_profile: 'Edit profile', profile_active: 'Active', toast_profile_saved: 'Profile saved',
    over_title: 'Over budget', edit_budget: 'Edit budget', remove_budget: 'Remove budget', no_budgets_plan: 'No budgets yet. Set a monthly limit for a category to track your pace.', more_cats: 'More', fewer_cats: 'Less', pick_date: 'Pick date', other_date: 'Another date…', del_digit: 'Delete digit',
    hide_amounts: 'Hide amounts', prev_month: 'Previous month', next_month: 'Next month',
    lbl_income: 'Income', lbl_expenses: 'Expenses', lbl_savings: 'Savings', net_this_month: '{amt} this month',
    days_left_n: '{left} days left', day_last: 'Last day of the month', month_closed: 'Month closed', month_future: 'Not started yet',
    safe_title: 'Free to spend', left_over_title: 'Left over', short_title: 'Overspent', safe_per_day: '≈ {amt} a day until {date}',
    safe_over: 'More is committed than came in this month', safe_info_label: 'How this is calculated',
    safe_info: 'Income (and pay still expected) − spent − saved − bills still due this month. In your first month, your starting balance counts too.',
    leg_spent: 'Spent', leg_saved: 'Saved', leg_unspent: 'Unspent', leg_bills: 'Bills due', leg_free: 'Free',
    upcoming_bills: 'Upcoming bills', bills_count: '{n} bills · {amt}', bills_total: '{amt}', bills_count_one: '1 bill · {amt}', bill_today: 'Today', bill_tomorrow: 'Tomorrow', bill_in_days: 'In {n} days', no_bills_left: 'No more bills this month',
    see_all: 'See all', see_all_tx: 'See all', of_amt: '{a} of {b}',
    pace_ahead: 'Ahead of pace', pace_ok: 'On track', pace_within: 'Within budget', per_day_left: '{amt} a day left', over_by: 'Over by {amt}',
    bud_over_amt: '{amt} over', bud_left_amt: '{amt} left', no_budgets_home: 'No budgets yet. Set one in Plan.',
    goal_label: 'Goal', goal_eta: 'on track for {when}', goal_no_eta: 'save toward it to see an estimate', goal_reached: 'goal reached',
    recent: 'Recent', today: 'Today', yesterday: 'Yesterday',
    you_title: 'You', you_open: 'Profile and settings', profile_label: 'Profile', back: 'Back', manage_profiles: 'Manage profiles',
    you_manage: 'Manage', you_cards: 'Cards & payment methods', you_data: 'Your Data', you_appearance: 'Appearance', you_region: 'Region', you_privacy: 'Privacy',
    you_privacy_note: 'Everything stays on this phone. Centa has no servers and no account.',
    you_support_title: 'Support Centa', you_support_sub: 'One-time · no ads, no tracking, ever',
    you_support_body: 'Everything you use today stays free. As a thank-you, supporting unlocks Drive backup, PDF reports, cards, budget rollover, extra accents and Year in Review.',
    you_pro_thanks: 'Thank you for supporting Centa. Your extras are unlocked.', you_pro_see: 'See your extras',
    pro_pitch: 'Centa is free, with no ads or tracking. Pro supports development and adds a few extras as a thank-you.',
    pro_unlocked: 'Pro unlocked. Thank you.', pro_cta: 'Support & unlock', pro_restore: 'Restore purchase',
    pro_cta_soon: 'Purchases arrive with the Play Store release', pro_soon_chip: 'Soon',
    toast_pro_thanks: 'Thank you for supporting Centa', toast_pro_fail: "Purchase didn't go through",
    toast_pro_restored: 'Purchase restored', toast_pro_none: 'No purchase found on this account',
    pro_free_note: 'Everything you already use stays free, forever.',
    pro_f_themes_t: 'Premium accent colors', pro_f_themes_s: 'Ocean, Sunset, Grape & Sky',
    pro_f_drive_t: 'Auto-backup to Google Drive', pro_f_drive_s: 'Your own Drive. Centa still has no servers',
    pro_f_pdf_t: 'PDF monthly report', pro_f_pdf_s: 'A polished statement you can share',
    pro_f_csv_t: 'CSV import', pro_f_csv_s: 'Bring history from your bank or spreadsheet',
    pro_f_roll_t: 'Budget rollover', pro_f_roll_s: 'Unspent budget carries into next month',
    pro_f_review_t: 'Year in review', pro_f_review_s: 'Your money story, wrapped up yearly',
    pro_f_cards_t: 'Cards & payment methods', pro_f_cards_s: 'Tag each spend: card, PIX, cash',
    pt_methods: 'Cards', add_method_btn: '+ Add card / method', new_method: 'New card / method', edit_method: 'Edit card / method',
    method_kind: 'Type', method_brand: 'Brand (optional)', method_color: 'Color', save_method: 'Save',
    ph_method: 'Nubank', ph_brand: 'Visa', method_paid_with: 'Paid with', method_none: 'None',
    no_methods: 'No cards or methods yet. Add one below.',
    methods_pro_blurb: 'Organize spending by card, PIX or cash. Names only, never card numbers.',
    confirm_del_method: 'Delete this card/method? Your transactions stay, just untagged.',
    profiles: 'Profiles', personal_profile: 'Personal', new_profile: 'New profile', profile_name: 'Profile name',
    add_profile: '+ Add profile', switch_profile: 'Switch', move_to_profile: 'Move to profile', lock_after: 'Lock again after', lock_now: 'Immediately', lock_1m: '1 minute', lock_5m: '5 minutes', lock_15m: '15 minutes', pin_throttle: 'Pause after 5 wrong PINs', pin_wait: 'Too many tries. Try again in {t}', hide_on_open: 'Always open with amounts hidden', bio_unlock: 'Unlock with fingerprint or face', bio_title: 'Unlock Centa', bio_use_pin: 'Use PIN', erase_all: 'Erase data', erase_t1: 'Erase data?', erase_scope_profile: 'Only this profile ({name})', erase_scope_profile_sub: 'Its transactions, budgets, goals, bills, categories and cards. The profile and your settings stay.', erase_scope_all: 'Everything', erase_scope_all_sub: 'Every profile, plus your settings and PIN.', erase_drive_pause: 'Google Drive auto-backup will be paused so that backup isn’t overwritten.', erase_b2_profile: 'This can’t be undone. The {name} profile will be empty.', erase_confirm_profile: 'Erase {name}’s data', toast_profile_erased: '{name} is now empty', erase_b1b: 'Backups on Google Drive and files you exported are not deleted.', erase_pro: 'Centa Pro stays unlocked.', erase_backup_first: 'Export a backup first', erase_continue: 'Continue', erase_t2: 'Are you absolutely sure?', erase_b2: 'This can’t be undone. Centa will start over like a fresh install.', erase_confirm: 'Erase everything', pin_erase_title: 'Enter your PIN to erase', backup_pw: 'Protect backups with a password', backup_pw_note: 'Applies to backup files and Google Drive. CSV and PDF exports aren’t encrypted.', bpw_set_title: 'Set a backup password', bpw_set_warn: 'If you forget it, backups made with it can’t be opened. Centa can’t recover it.', bpw_open_title: 'This backup has a password', bpw_ph: 'Password', bpw_ph2: 'Repeat password', bpw_short: 'Use at least 6 characters', bpw_mismatch: 'Passwords don’t match', bpw_wrong: 'Wrong password', bpw_save: 'Save password', bpw_open: 'Open backup', toast_bpw_on: 'Backups are now password-protected', toast_bpw_off: 'Backups will be saved without a password', duplicate: 'Duplicate',
    confirm_del_profile: 'Delete profile "{name}" and all its data? This cannot be undone.',
    toast_profile_added: 'Profile added',
    toast_method_added: 'Method added', toast_method_saved: 'Method updated', toast_enter_name: 'Enter a name',
    toast_pro_dev_on: 'Pro unlocked (dev)', toast_pro_dev_off: 'Pro locked (dev)',
    rollover_label: 'Roll over unused budget', carried: 'carried',
    toast_rollover_on: 'Budget rollover on', toast_rollover_off: 'Budget rollover off',
    about_text: 'Your money, your data. Everything stays on your device. No accounts, no tracking.',
    drawer_data: 'Data', drawer_prefs: 'Preferences', export_csv: 'Export to CSV', export_backup: 'Export backup', import_backup: 'Import backup',
    nav_home: 'Home', nav_history: 'History', nav_plan: 'Plan', nav_charts: 'Charts', nav_activity: 'Activity', nav_insights: 'Insights',
    onb_sub: 'Your money, your data.<br>Everything stays on your device.',
    onb_f1_t: 'Log income, spending and what you save.',
    onb_f2_t: 'Set budgets, goals and bills.',
    onb_f3_t: 'See where your money went each month.',
    get_started: 'Get started',
    // dynamic
    toast_goal_created: 'Goal created', toast_enter_target: 'Enter a target amount',
    toast_cat_added: 'Category added', toast_tx_added: 'Transaction added', toast_enter_valid: 'Enter a valid amount',
    toast_tx_updated: 'Transaction updated', toast_sub_added: 'Bill added', toast_sub_saved: 'Bill updated', toast_enter_amount: 'Enter an amount', toast_enter_day: 'Enter a valid day',
    toast_tx_duplicated: 'Transaction duplicated', toast_tx_moved: 'Moved to {name}',
    toast_no_export: 'No transactions to export', toast_backup_exported: 'Backup exported',
    toast_backup_restored: 'Backup restored', toast_invalid_backup: 'Invalid backup file', toast_restored: 'Restored',
    confirm_archive: 'Archive "{name}"?', confirm_del_cat: 'Delete "{name}"? Transactions will be moved to "Other".', confirm_del_sub: 'Delete this bill?',
    spending: 'Spending', tap_breakdown: 'Tap for breakdown ›', no_expenses: 'No expenses',
    no_expense_data: 'No expense data', no_savings_month: 'No savings this month',
    goals_label: 'Goals', no_goal_yet: 'No goal yet', tap_to_add: 'Tap to add ›', goal_progress: 'Goal progress', done_emoji: 'done',
    total: 'Total', spending_insights: 'Spending Insights', spending_insights_pct: 'Spending Insights (% of income)', pct_of_income: '% of income',
    remaining: 'remaining', to_go: 'to go', goal_complete: 'Goal complete', archive_goal: 'Archive this goal', archive: 'Archive',
    carried_over: 'Carried Over', balance_from: 'Balance from {month}',
    subs_count: '{n} subscription{s}', per_mo: '/mo', day: 'Day', pause: 'Pause', resume: 'Resume', delete: 'Delete',
    over_budget: 'Over budget', pct_used: '{pct}% used', no_budgets: 'No budgets set yet.<br>Add one below.',
    no_custom_exp: 'No custom expense categories yet. Add one below.', no_custom_inc: 'No custom income categories yet. Add one below.',
    no_goals_yet: 'No goals yet. Add one below.', no_subs: 'No subscriptions added yet', no_tx_month: 'No transactions this month', no_tx_found: 'No transactions found',
    search_tx: 'Search transactions…', search_results: '{n} result(s) across all months',
    no_budgets_set: 'No budgets set', no_transactions: 'No transactions', monthly_subscriptions: 'Monthly Subscriptions', all_budgeted: 'All categories have budgets',
    csv_date: 'Date', csv_type: 'Type', csv_category: 'Category', csv_amount: 'Amount', csv_notes: 'Notes',
    pdf_report: 'Export PDF report', pdf_title: 'Monthly report', pdf_generated: 'Generated on {date}',
    pdf_income: 'Income', pdf_expenses: 'Expenses', pdf_savings: 'Savings', pdf_net: 'Net balance',
    pdf_by_category: 'Expenses by category', pdf_budgets: 'Budgets', pdf_goals: 'Goals', pdf_methods: 'Spending by payment method', pdf_transactions: 'Transactions',
    pdf_date: 'Date', pdf_category: 'Category', pdf_note: 'Note', pdf_amount: 'Amount',
    pdf_footer: 'Generated by Centa. Your data stays on your device',
    toast_pdf_done: 'PDF report exported',
    import_csv: 'Import from CSV',
    csv_import_title: 'Import from CSV', csv_import_sub: "Match your file's columns, then review the preview below.",
    csv_has_header: 'First row is a header', csv_col_date: 'Date column', csv_col_amount: 'Amount column', csv_col_desc: 'Description column',
    csv_date_format: 'Date format', csv_fmt_auto: 'Auto-detect',
    csv_neg_expense: 'Negative amounts are expenses', csv_cat_expense: 'Category for expenses', csv_cat_income: 'Category for income',
    csv_preview: 'Preview', csv_do_import: 'Import', csv_column: 'Column {n}',
    csv_summary: '{ok} to import · {skip} skipped', csv_summary_dupes: '{ok} to import · {dup} duplicates · {skip} unreadable',
    csv_none_readable: 'No readable rows. Check your column choices',
    csv_all_dupes: 'All these rows are already in Centa',
    toast_csv_empty: 'That file looks empty', toast_csv_none: 'Nothing to import',
    toast_csv_done_one: '1 transaction imported', toast_csv_done: '{n} transactions imported',
    toast_csv_done_dupes: '{n} imported · {d} duplicates skipped',
    review_title: 'Year in Review', review_share: 'Share', review_wrapped: 'YEAR IN REVIEW',
    review_earned: 'Earned', review_spent: 'Spent', review_saved: 'Saved', review_net: 'Net',
    review_rate: 'You set aside {pct}% of what you earned',
    review_top_cats: 'TOP CATEGORIES', review_monthly: 'MONTHLY SPENDING',
    review_biggest: 'Biggest month: {month}', review_txcount: '{n} transactions logged',
    review_footer: 'Made with Centa', review_empty: 'Nothing logged in {year} yet',
    toast_review_shared: 'Summary image ready to share', toast_review_fail: "Couldn't create the image",
    drive_title: 'Google Drive backup',
    drive_desc: "Backups go to a private app folder in your own Google Drive. Centa has no servers and can't see your data.",
    drive_auto: 'Auto-backup after changes', drive_backup_now: 'Back up now', drive_restore: 'Restore from Drive',
    drive_last: 'Last backup: {when}', drive_never: 'No backup yet',
    drive_confirm_restore: 'Restore the backup from Google Drive? Its profiles replace the same profiles on this phone; any others are kept.',
    toast_drive_done: 'Backed up to Drive', toast_drive_fail: "Couldn't reach Google Drive", toast_drive_none: 'No backup found on Drive',
  },
  pt: {
    app_name: 'Centa',
    running_balance: 'Saldo total', s_income: 'Receita', s_expenses: 'Despesas', s_savings: 'Poupança',
    budget_overview: 'Visão Geral do Orçamento', recent_tx: 'Transações Recentes',
    add_transaction: 'Adicionar Transação', history: 'Histórico', plan: 'Plano', charts: 'Gráficos',
    type: 'Tipo', amount: 'Valor', category: 'Categoria', date: 'Data', notes_optional: 'Observações (opcional)',
    t_expense: 'Despesa', t_income: 'Receita', t_savings: 'Poupança', ph_note: 'Adicionar uma observação…',
    view_calendar: 'Calendário', view_list: 'Lista',
    f_all: 'Todos', f_expenses: 'Despesas', f_income: 'Receitas', f_savings: 'Poupança',
    cal_sun: 'Dom', cal_mon: 'Seg', cal_tue: 'Ter', cal_wed: 'Qua', cal_thu: 'Qui', cal_fri: 'Sex', cal_sat: 'Sáb',
    pt_categories: 'Categorias', pt_goals: 'Metas', pt_subs: 'Assinaturas', pt_budgets: 'Orçamentos',
    cat_tab_expense: 'Despesa', cat_tab_income: 'Receita',
    add_category_btn: '+ Adicionar categoria', new_goal_btn: '+ Nova meta', add_sub_btn: '+ Adicionar conta', add_budget_btn: '+ Adicionar orçamento',
    chart_expenses: 'Despesas por Categoria', chart_savings: 'Distribuição da Poupança', chart_bar: 'Receita, despesas e poupança nos últimos 6 meses',
    chart_methods: 'Gastos por Forma de Pagamento',
    edit_transaction: 'Editar Transação', save_changes: 'Salvar alterações', cancel: 'Cancelar', undo: 'Desfazer',
    no_goals_plan: 'Nenhuma meta ainda. Defina um valor e vá juntando para ver quando vai chegar lá.', add_goal_btn: '+ Nova meta',
    ps_opening_title: 'Saldo inicial', ps_as_of: 'Na data', ps_as_of_hint: 'Tudo o que você registrar a partir dessa data soma a ele.', ps_cap_opening: 'somando suas contas', ps_save_opening: 'Definir saldo', toast_opening_saved: 'Saldo inicial salvo',
    ps_type_bill: 'Conta', ps_type_income: 'Renda', ps_new_income: 'Renda recorrente', ps_edit_income: 'Editar renda recorrente', ph_income: 'Salário', ps_paid_on: 'Cai em', ps_save_income: 'Adicionar renda', toast_income_added: 'Renda recorrente adicionada', toast_income_saved: 'Renda recorrente atualizada', confirm_del_income: 'Excluir esta renda recorrente?',
    onb2_title: 'Do seu jeito', onb2_sub: 'Escolha o idioma e a moeda que você usa.', onb_continue: 'Continuar', onb3_title: 'Monte o seu mês', onb3_sub: 'Tudo opcional. Dá para mudar depois em Plano ou Você.', onb_balance_q: 'Quanto você tem agora?', onb_paycheck: 'Quando você recebe?', onb_not_set: 'Toque para definir', onb_bills_label: 'Contas fixas', onb_done: 'Começar a usar o Centa', onb_skip: 'Pular por agora',
    safe_need_income: 'Adicione a renda deste mês para ver quanto está livre para gastar.', add_income_cta: 'Adicionar renda',
    stat_kept: 'Sobrou', ins_since: 'Contando desde {date}, quando você começou.', ins_first_month: 'Sem mês anterior para comparar', review_kept: 'Você ficou com {kept}% do que recebeu', review_kept_saved: 'Você ficou com {kept}% do que recebeu · guardou {pct}%',
    ins_proj: 'Nesse ritmo, você vai gastar cerca de {amt} até {date}.', ins_proj_under: 'São {amt} a menos do que você tem para o mês.', ins_proj_over: 'São {amt} a mais do que você tem para o mês.', ins_fixed_title: 'Fixo x dia a dia', ins_fixed: 'Contas', ins_fixed_due: 'Contas a vencer', ins_everyday: 'Dia a dia', ins_fixed_share: 'As contas são {pct} dos gastos deste mês.', ins_suggest_title: 'Orçamentos sugeridos', ins_suggest_meta: 'com base nos últimos meses', ins_suggest_avg: '≈ {amt} por mês', ins_suggest_set: 'Definir {amt}',
    ps_new_bill: 'Nova conta', ps_edit_bill: 'Editar conta', ps_repeats: 'Repete', ps_charged_on: 'Cobrada em', ps_day: 'Dia',
    ps_day_each_month: 'Todo dia {d}', ps_short_month_hint: 'Em meses mais curtos, cai no último dia.',
    ps_cap_month: 'por mês', ps_cap_week: 'por semana', ps_cap_year: 'por ano', ps_cap_goal: 'para juntar',
    ps_save_budget: 'Definir orçamento', ps_save_goal: 'Criar meta', ps_save_bill: 'Adicionar conta', ps_enter_name: 'Dê um nome',
    ph_bill: 'Aluguel, Netflix…', toast_budget_set: 'Orçamento definido', toast_budget_saved: 'Orçamento atualizado',
    new_category: 'Nova categoria', new_goal: 'Nova meta', add_subscription_title: 'Adicionar assinatura', add_budget_title: 'Adicionar orçamento',
    icon: 'Ícone', name: 'Nome', target_amount: 'Valor Alvo', monthly_amount: 'Valor Mensal', billing_day: 'Dia de Cobrança (1–31)', monthly_limit: 'Limite Mensal',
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
    theme: 'Tema', theme_light: 'Claro', theme_dark: 'Escuro', theme_system: 'Sistema', accent: 'Cor de destaque', accent_mono: 'Escala de cinza',
    currency_note: 'Altera como os valores são exibidos. Seus valores não são convertidos.',
    security: 'Segurança', app_lock: 'Bloqueio do app (PIN)', change_pin: 'Alterar PIN',
    pin_note: 'Não esqueça seu PIN. Ele não pode ser recuperado.',
    pin_set_title: 'Defina um PIN de 4 dígitos', pin_confirm_title: 'Confirme seu PIN', pin_current_title: 'Digite seu PIN atual', pin_enter_title: 'Digite seu PIN',
    pin_mismatch: 'Os PINs não coincidem. Tente novamente',
    toast_pin_set: 'Bloqueio ativado', toast_pin_changed: 'PIN alterado', toast_lock_off: 'Bloqueio desativado',
    pro_title: 'Centa Pro', pro_get: 'Conheça o Centa Pro', pro_manage: 'Centa Pro',
    entry_new: 'Nova transação', save_expense: 'Salvar despesa', save_income: 'Salvar receita', save_savings: 'Mover para poupança', enter_amount: 'Digite um valor',
    pt_bills: 'Contas', duplicate_short: 'Duplicar',
    budgets_used: '{pct}% usado · {month}% do mês', budgets_left: 'restantes de {amt}', left_suffix: 'restam', per_day_of: '{day} por dia · de {limit}',
    goals_saved: '{amt} guardados · {n} ativas', goals_saved_one: '{amt} guardados · 1 ativa', goal_eta_long: '{when} com {amt} por mês', goal_reached_amt: '{amt} alcançados',
    goal_add_money: 'Guardar para {name}', archive_short: 'Arquivar',
    method_credit: 'Cartão de crédito', inst_label: 'Parcelas', inst_full: 'À vista', inst_value: '{n}x de {amt}', inst_per_month: '{amt} por mês', inst_until: 'Última em {month}', inst_of: 'Parcela {n} de {of}', toast_inst_added: '{n} parcelas adicionadas', toast_inst_deleted: '{n} parcelas excluídas',
    edit_goal: 'Editar meta', edit_goal_named: 'Editar {name}', remove_goal: 'Remover meta', toast_goal_saved: 'Meta atualizada', toast_goal_removed: 'Meta removida',
    confirm_del_goal: 'Remover "{name}"?', confirm_del_goal_saved: 'Remover "{name}"? Os {amt} que você guardou para ela continuam no histórico.',
    bills_title: 'Contas e assinaturas', per_year: '{amt} por ano', still_due: 'Ainda vencem em {month}', paused: 'Pausada',
    pause_sub: 'Pausar', resume_sub: 'Retomar', no_subs_plan: 'Nenhuma conta ainda. Adicione aluguel, serviços ou assinaturas para ver o que vem por aí.',
    color: 'Cor', edit_category: 'Editar categoria', cat_icons_note: 'para suas categorias', cat_preview_sub: 'Prévia',
    cat_note: 'As categorias padrão têm ícones próprios. Estas são as que você criou.', cat_uses: '{n} transações', cat_uses_one: '1 transação', toast_cat_saved: 'Categoria salva',
    n_tx: '{n} transações', n_tx_one: '1 transação', search_label: 'Buscar transações', daily_spending: 'Gastos por dia',
    heat_less: 'Menos', heat_more: 'Mais', tap_day_hint: 'Toque num dia para filtrar a lista', showing_day: 'Mostrando {day} · {amt}', clear: 'Limpar',
    insights_through: 'até o dia {d}', insights_full: 'mês completo',
    story_now: 'Você gastou {amt} até agora', story_past: 'Você gastou {amt} em {month}',
    compare_more_now: '{amt} a mais que no mesmo ponto de {prev}', compare_less_now: '{amt} a menos que no mesmo ponto de {prev}', compare_same_now: 'praticamente igual ao mesmo ponto de {prev}',
    compare_more_past: '{amt} a mais que em {prev}', compare_less_past: '{amt} a menos que em {prev}', compare_same_past: 'praticamente igual a {prev}', mainly_in: ', principalmente em {cat}',
    stat_savings_rate: 'Taxa de poupança', stat_avg_day: 'Média por dia', stat_no_spend: 'Dias sem gastos',
    where_went: 'Para onde foi', vs_prev_same_day: 'vs. {prev}, mesmo dia', vs_prev: 'vs. {prev}', same: 'igual', no_spend_month: 'Nenhum gasto registrado neste mês.',
    last6: 'Últimos 6 meses', gap_note: 'O espaço no topo de cada barra é a receita que você não gastou nem poupou.',
    by_card: 'Por cartão', savings_where: 'Para onde foi a poupança', review_teaser: 'Sua retrospectiva de {year}', review_teaser_sub: 'Um resumo do seu ano para compartilhar', review_banner_title: 'Sua retrospectiva de {year} chegou', review_banner_sub: 'Veja como foi seu ano e compartilhe',
    toast_tx_deleted: 'Excluída: {name}', rename: 'Renomear', edit_profile: 'Editar perfil', profile_active: 'Em uso', toast_profile_saved: 'Perfil salvo',
    over_title: 'Estourou', edit_budget: 'Editar orçamento', remove_budget: 'Remover orçamento', no_budgets_plan: 'Nenhum orçamento ainda. Defina um limite mensal para uma categoria e acompanhe seu ritmo.', more_cats: 'Mais', fewer_cats: 'Menos', pick_date: 'Escolher data', other_date: 'Outra data…', del_digit: 'Apagar dígito',
    hide_amounts: 'Ocultar valores', prev_month: 'Mês anterior', next_month: 'Próximo mês',
    lbl_income: 'Receita', lbl_expenses: 'Despesas', lbl_savings: 'Poupança', net_this_month: '{amt} neste mês',
    days_left_n: '{left} dias restantes', day_last: 'Último dia do mês', month_closed: 'Mês encerrado', month_future: 'Ainda não começou',
    safe_title: 'Livre para gastar', left_over_title: 'Sobrou', short_title: 'Faltou', safe_per_day: '≈ {amt} por dia até {date}',
    safe_over: 'Mais comprometido do que entrou neste mês', safe_info_label: 'Como é calculado',
    safe_info: 'Receita (e salário ainda por cair) − gastos − poupança − contas que ainda vencem neste mês. No seu primeiro mês, o saldo inicial também conta.',
    leg_spent: 'Gasto', leg_saved: 'Poupado', leg_unspent: 'Sobra', leg_bills: 'Contas a vencer', leg_free: 'Livre',
    upcoming_bills: 'Próximas contas', bills_count: '{n} contas · {amt}', bills_total: '{amt}', bills_count_one: '1 conta · {amt}', bill_today: 'Hoje', bill_tomorrow: 'Amanhã', bill_in_days: 'Em {n} dias', no_bills_left: 'Nenhuma conta até o fim do mês',
    see_all: 'Ver todos', see_all_tx: 'Ver tudo', of_amt: '{a} de {b}',
    pace_ahead: 'Acima do ritmo', pace_ok: 'No ritmo', pace_within: 'Dentro do orçamento', per_day_left: 'restam {amt} por dia', over_by: 'Estourou em {amt}',
    bud_over_amt: '{amt} acima', bud_left_amt: 'Restam {amt}', no_budgets_home: 'Nenhum orçamento ainda. Crie um no Plano.',
    goal_label: 'Meta', goal_eta: 'previsão: {when}', goal_no_eta: 'guarde para ver a previsão', goal_reached: 'meta alcançada',
    recent: 'Recentes', today: 'Hoje', yesterday: 'Ontem',
    you_title: 'Você', you_open: 'Perfil e ajustes', profile_label: 'Perfil', back: 'Voltar', manage_profiles: 'Gerenciar perfis',
    you_manage: 'Gerenciar', you_cards: 'Cartões e formas de pagamento', you_data: 'Seus Dados', you_appearance: 'Aparência', you_region: 'Região', you_privacy: 'Privacidade',
    you_privacy_note: 'Tudo fica neste celular. O Centa não tem servidores nem conta.',
    you_support_title: 'Apoie o Centa', you_support_sub: 'Pagamento único · sem anúncios, sem rastreamento',
    you_support_body: 'Tudo o que você usa hoje continua grátis. Como agradecimento, o apoio libera backup no Drive, relatório em PDF, cartões, acúmulo de orçamento, cores extras e a Retrospectiva do Ano.',
    you_pro_thanks: 'Obrigado por apoiar o Centa. Seus extras estão liberados.', you_pro_see: 'Ver seus extras',
    pro_pitch: 'O Centa é gratuito, sem anúncios e sem rastreamento. O Pro apoia o desenvolvimento e traz alguns extras de agradecimento.',
    pro_unlocked: 'Pro desbloqueado. Obrigado.', pro_cta: 'Apoiar e desbloquear', pro_restore: 'Restaurar compra',
    pro_cta_soon: 'As compras chegam com o lançamento na Play Store', pro_soon_chip: 'Em breve',
    toast_pro_thanks: 'Obrigado por apoiar o Centa', toast_pro_fail: 'A compra não foi concluída',
    toast_pro_restored: 'Compra restaurada', toast_pro_none: 'Nenhuma compra encontrada nesta conta',
    pro_free_note: 'Tudo o que você já usa continua gratuito, para sempre.',
    pro_f_themes_t: 'Cores premium', pro_f_themes_s: 'Oceano, Pôr do sol, Uva e Céu',
    pro_f_drive_t: 'Backup automático no Google Drive', pro_f_drive_s: 'No seu próprio Drive. O Centa continua sem servidores',
    pro_f_pdf_t: 'Relatório mensal em PDF', pro_f_pdf_s: 'Um extrato caprichado para compartilhar',
    pro_f_csv_t: 'Importar CSV', pro_f_csv_s: 'Traga o histórico do seu banco ou planilha',
    pro_f_roll_t: 'Orçamento acumulativo', pro_f_roll_s: 'O que sobrar do orçamento passa para o próximo mês',
    pro_f_review_t: 'Retrospectiva do ano', pro_f_review_s: 'A história do seu dinheiro, todo ano',
    pro_f_cards_t: 'Cartões e formas de pagamento', pro_f_cards_s: 'Marque cada gasto: cartão, PIX, dinheiro',
    pt_methods: 'Cartões', add_method_btn: '+ Adicionar cartão / método', new_method: 'Novo cartão / método', edit_method: 'Editar cartão / método',
    method_kind: 'Tipo', method_brand: 'Bandeira (opcional)', method_color: 'Cor', save_method: 'Salvar',
    ph_method: 'Nubank', ph_brand: 'Visa', method_paid_with: 'Pago com', method_none: 'Nenhum',
    no_methods: 'Nenhum cartão ou método ainda. Adicione um abaixo.',
    methods_pro_blurb: 'Organize os gastos por cartão, PIX ou dinheiro. Só nomes, nunca números de cartão.',
    confirm_del_method: 'Excluir este cartão/método? Suas transações permanecem, apenas sem marcação.',
    profiles: 'Perfis', personal_profile: 'Pessoal', new_profile: 'Novo perfil', profile_name: 'Nome do perfil',
    add_profile: '+ Adicionar perfil', switch_profile: 'Trocar', move_to_profile: 'Mover para perfil', lock_after: 'Bloquear de novo após', lock_now: 'Na hora', lock_1m: '1 minuto', lock_5m: '5 minutos', lock_15m: '15 minutos', pin_throttle: 'Pausar após 5 PINs errados', pin_wait: 'Muitas tentativas. Tente de novo em {t}', hide_on_open: 'Sempre abrir com valores ocultos', bio_unlock: 'Desbloquear com digital ou rosto', bio_title: 'Desbloquear o Centa', bio_use_pin: 'Usar PIN', erase_all: 'Apagar dados', erase_t1: 'Apagar dados?', erase_scope_profile: 'Só este perfil ({name})', erase_scope_profile_sub: 'Transações, orçamentos, metas, contas, categorias e cartões dele. O perfil e suas configurações continuam.', erase_scope_all: 'Tudo', erase_scope_all_sub: 'Todos os perfis, mais suas configurações e o PIN.', erase_drive_pause: 'O backup automático no Google Drive será pausado para que esse backup não seja sobrescrito.', erase_b2_profile: 'Isso não pode ser desfeito. O perfil {name} ficará vazio.', erase_confirm_profile: 'Apagar dados de {name}', toast_profile_erased: 'O perfil {name} foi esvaziado', erase_b1b: 'Backups no Google Drive e arquivos que você exportou não são apagados.', erase_pro: 'O Centa Pro continua liberado.', erase_backup_first: 'Exportar um backup antes', erase_continue: 'Continuar', erase_t2: 'Tem certeza absoluta?', erase_b2: 'Isso não pode ser desfeito. O Centa vai recomeçar como uma instalação nova.', erase_confirm: 'Apagar tudo', pin_erase_title: 'Digite seu PIN para apagar', backup_pw: 'Proteger backups com senha', backup_pw_note: 'Vale para arquivos de backup e Google Drive. Exportações CSV e PDF não são criptografadas.', bpw_set_title: 'Defina uma senha de backup', bpw_set_warn: 'Se você esquecer, os backups feitos com ela não poderão ser abertos. O Centa não consegue recuperá-la.', bpw_open_title: 'Este backup tem senha', bpw_ph: 'Senha', bpw_ph2: 'Repita a senha', bpw_short: 'Use pelo menos 6 caracteres', bpw_mismatch: 'As senhas não conferem', bpw_wrong: 'Senha incorreta', bpw_save: 'Salvar senha', bpw_open: 'Abrir backup', toast_bpw_on: 'Backups agora protegidos por senha', toast_bpw_off: 'Backups serão salvos sem senha', duplicate: 'Duplicar',
    confirm_del_profile: 'Excluir o perfil "{name}" e todos os seus dados? Isso não pode ser desfeito.',
    toast_profile_added: 'Perfil adicionado',
    toast_method_added: 'Método adicionado', toast_method_saved: 'Método atualizado', toast_enter_name: 'Digite um nome',
    toast_pro_dev_on: 'Pro desbloqueado (dev)', toast_pro_dev_off: 'Pro bloqueado (dev)',
    rollover_label: 'Acumular orçamento não usado', carried: 'acumulado',
    toast_rollover_on: 'Acúmulo de orçamento ativado', toast_rollover_off: 'Acúmulo de orçamento desativado',
    about_text: 'Seu dinheiro, seus dados. Tudo fica no seu dispositivo. Sem contas, sem rastreamento.',
    drawer_data: 'Dados', drawer_prefs: 'Preferências', export_csv: 'Exportar CSV', export_backup: 'Exportar backup', import_backup: 'Importar backup',
    nav_home: 'Início', nav_history: 'Histórico', nav_plan: 'Plano', nav_charts: 'Gráficos', nav_activity: 'Atividade', nav_insights: 'Análises',
    onb_sub: 'Seu dinheiro, seus dados.<br>Tudo fica no seu dispositivo.',
    onb_f1_t: 'Registre receitas, gastos e o que você poupa.',
    onb_f2_t: 'Defina orçamentos, metas e contas fixas.',
    onb_f3_t: 'Veja para onde foi o dinheiro a cada mês.',
    get_started: 'Começar',
    // dynamic
    toast_goal_created: 'Meta criada', toast_enter_target: 'Insira um valor alvo',
    toast_cat_added: 'Categoria adicionada', toast_tx_added: 'Transação adicionada', toast_enter_valid: 'Insira um valor válido',
    toast_tx_updated: 'Transação atualizada', toast_sub_added: 'Conta adicionada', toast_sub_saved: 'Conta atualizada', toast_enter_amount: 'Informe o valor', toast_enter_day: 'Informe um dia válido',
    toast_tx_duplicated: 'Transação duplicada', toast_tx_moved: 'Movida para {name}',
    toast_no_export: 'Nenhuma transação para exportar', toast_backup_exported: 'Backup exportado',
    toast_backup_restored: 'Backup restaurado', toast_invalid_backup: 'Arquivo de backup inválido', toast_restored: 'Restaurado',
    confirm_archive: 'Arquivar "{name}"?', confirm_del_cat: 'Excluir "{name}"? As transações serão movidas para "Outros".', confirm_del_sub: 'Excluir esta conta?',
    spending: 'Gastos', tap_breakdown: 'Toque para detalhes ›', no_expenses: 'Sem despesas',
    no_expense_data: 'Sem dados de despesas', no_savings_month: 'Sem poupança neste mês',
    goals_label: 'Metas', no_goal_yet: 'Nenhuma meta ainda', tap_to_add: 'Toque para adicionar ›', goal_progress: 'Progresso da meta', done_emoji: 'concluída',
    total: 'Total', spending_insights: 'Análise de Gastos', spending_insights_pct: 'Análise de Gastos (% da renda)', pct_of_income: '% da renda',
    remaining: 'restante', to_go: 'faltam', goal_complete: 'Meta concluída', archive_goal: 'Arquivar esta meta', archive: 'Arquivar',
    carried_over: 'Saldo Anterior', balance_from: 'Saldo de {month}',
    subs_count: '{n} assinatura{s}', per_mo: '/mês', day: 'Dia', pause: 'Pausar', resume: 'Retomar', delete: 'Excluir',
    over_budget: 'Orçamento estourado', pct_used: '{pct}% utilizado', no_budgets: 'Nenhum orçamento definido.<br>Adicione um abaixo.',
    no_custom_exp: 'Nenhuma categoria de despesa personalizada. Adicione uma abaixo.', no_custom_inc: 'Nenhuma categoria de receita personalizada. Adicione uma abaixo.',
    no_goals_yet: 'Nenhuma meta ainda. Adicione uma abaixo.', no_subs: 'Nenhuma assinatura adicionada', no_tx_month: 'Nenhuma transação neste mês', no_tx_found: 'Nenhuma transação encontrada',
    search_tx: 'Buscar transações…', search_results: '{n} resultado(s) em todos os meses',
    no_budgets_set: 'Nenhum orçamento definido', no_transactions: 'Nenhuma transação', monthly_subscriptions: 'Assinaturas Mensais', all_budgeted: 'Todas as categorias têm orçamento',
    csv_date: 'Data', csv_type: 'Tipo', csv_category: 'Categoria', csv_amount: 'Valor', csv_notes: 'Observações',
    pdf_report: 'Exportar relatório PDF', pdf_title: 'Relatório mensal', pdf_generated: 'Gerado em {date}',
    pdf_income: 'Receitas', pdf_expenses: 'Despesas', pdf_savings: 'Poupança', pdf_net: 'Saldo do mês',
    pdf_by_category: 'Despesas por categoria', pdf_budgets: 'Orçamentos', pdf_goals: 'Metas', pdf_methods: 'Gastos por forma de pagamento', pdf_transactions: 'Transações',
    pdf_date: 'Data', pdf_category: 'Categoria', pdf_note: 'Observação', pdf_amount: 'Valor',
    pdf_footer: 'Gerado pelo Centa. Seus dados ficam no seu dispositivo',
    toast_pdf_done: 'Relatório PDF exportado',
    import_csv: 'Importar de CSV',
    csv_import_title: 'Importar de CSV', csv_import_sub: 'Escolha as colunas do seu arquivo e confira a prévia abaixo.',
    csv_has_header: 'A primeira linha é um cabeçalho', csv_col_date: 'Coluna da data', csv_col_amount: 'Coluna do valor', csv_col_desc: 'Coluna da descrição',
    csv_date_format: 'Formato da data', csv_fmt_auto: 'Detectar automaticamente',
    csv_neg_expense: 'Valores negativos são despesas', csv_cat_expense: 'Categoria para despesas', csv_cat_income: 'Categoria para receitas',
    csv_preview: 'Prévia', csv_do_import: 'Importar', csv_column: 'Coluna {n}',
    csv_summary: '{ok} para importar · {skip} ignoradas', csv_summary_dupes: '{ok} para importar · {dup} duplicadas · {skip} ilegíveis',
    csv_none_readable: 'Nenhuma linha legível. Confira as colunas escolhidas',
    csv_all_dupes: 'Todas essas linhas já estão no Centa',
    toast_csv_empty: 'Esse arquivo parece vazio', toast_csv_none: 'Nada para importar',
    toast_csv_done_one: '1 transação importada', toast_csv_done: '{n} transações importadas',
    toast_csv_done_dupes: '{n} importadas · {d} duplicadas ignoradas',
    review_title: 'Retrospectiva do Ano', review_share: 'Compartilhar', review_wrapped: 'RETROSPECTIVA DO ANO',
    review_earned: 'Recebido', review_spent: 'Gasto', review_saved: 'Poupado', review_net: 'Saldo',
    review_rate: 'Você guardou {pct}% do que recebeu',
    review_top_cats: 'PRINCIPAIS CATEGORIAS', review_monthly: 'GASTOS POR MÊS',
    review_biggest: 'Maior mês: {month}', review_txcount: '{n} transações registradas',
    review_footer: 'Feito com o Centa', review_empty: 'Nada registrado em {year} ainda',
    toast_review_shared: 'Imagem pronta para compartilhar', toast_review_fail: 'Não foi possível criar a imagem',
    drive_title: 'Backup no Google Drive',
    drive_desc: 'Os backups vão para uma pasta privada do app no seu próprio Google Drive. O Centa não tem servidores e não vê seus dados.',
    drive_auto: 'Backup automático após alterações', drive_backup_now: 'Fazer backup agora', drive_restore: 'Restaurar do Drive',
    drive_last: 'Último backup: {when}', drive_never: 'Nenhum backup ainda',
    drive_confirm_restore: 'Restaurar o backup do Google Drive? Os perfis dele substituem os mesmos perfis neste celular; os outros são mantidos.',
    toast_drive_done: 'Backup salvo no Drive', toast_drive_fail: 'Não foi possível acessar o Google Drive', toast_drive_none: 'Nenhum backup encontrado no Drive',
  },
};

// Built-in category labels per language (custom categories keep the user's text).
const CAT_LABELS = {
  en: { food:'Food & Dining', housing:'Housing & Rent', transport:'Transport', entertainment:'Entertainment', healthcare:'Healthcare', shopping:'Shopping', utilities:'Utilities', education:'Education', other:'Other', salary:'Salary', freelance:'Freelance', gift:'Gift', other_inc:'Other', invest:'Investments', emergency:'Emergency Fund', retire:'Retirement', gen_save:'General Savings' },
  pt: { food:'Alimentação', housing:'Moradia e Aluguel', transport:'Transporte', entertainment:'Lazer', healthcare:'Saúde', shopping:'Compras', utilities:'Contas e Serviços', education:'Educação', other:'Outros', salary:'Salário', freelance:'Freelance', gift:'Presente', other_inc:'Outros', invest:'Investimentos', emergency:'Reserva de Emergência', retire:'Aposentadoria', gen_save:'Poupança Geral' },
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
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', tr(el.dataset.i18nAria)); });
}

function setLang(code) {
  appLang = code;
  localStorage.setItem(KEYS.lang, code);
  const ls = document.getElementById('setting-language');
  if (ls) ls.value = code;
  applyStaticI18n();
  syncProUI(); // You-page Pro card text is set dynamically, not via data-i18n
  if (document.getElementById('entry-sheet').classList.contains('open')) renderEntry(); // open add/edit sheet
  if (planSheetOpen()) { renderPsHead(); renderPsFields(); renderPlanSheet(); if (ps.picker) renderPsPicker(); }
  renderOnboarding();
  renderBudgets();               // Plan lists
  renderPaymentMethods();        // Cards list + kind labels
  renderDashboard();
  renderPage(currentPage);
}

function allCats(type) {
  // Built-in labels are translated per language; custom categories keep the user's text.
  const base   = (CATEGORIES[type] || []).map(c => ({ id: c.id, emoji: c.emoji, icon: c.icon, color: c.color, label: (CAT_LABELS[appLang] && CAT_LABELS[appLang][c.id]) || c.label }));
  const custom = ((state.customCategories && state.customCategories[type]) || [])
    .map(c => ({ ...c, icon: safeIcon(c.icon, ICON_DEFAULT.category), custom: true }));
  return [...base, ...custom];
}

// { label, icon, emoji?, custom?, color? } for any category id — built-in, custom, or a goal.
function catInfo(id) {
  const found = [...CATEGORIES.expense, ...CATEGORIES.income, ...CATEGORIES.savings].find(c => c.id === id);
  if (found) return { emoji: found.emoji, icon: found.icon, color: found.color, label: (CAT_LABELS[appLang] && CAT_LABELS[appLang][id]) || found.label };
  for (const type of ['expense', 'income']) {
    const c = (state.customCategories[type] || []).find(c => c.id === id);
    if (c) return { ...c, icon: safeIcon(c.icon, ICON_DEFAULT.category), custom: true };
  }
  const goal = state.goals.find(g => g.id === id);
  if (goal) return { label: goal.name, emoji: goal.emoji || '🎯', icon: safeIcon(goal.icon, ICON_DEFAULT.goal) };
  return { label: id, emoji: '💸', icon: ICON_DEFAULT.category };
}

// ── Payment methods (Centa Pro) ──────────────────────────
// Non-sensitive metadata only (name, brand, colour, kind) — no card numbers,
// no balances. A transaction's optional `method` field references one by id.
const METHOD_KINDS = [
  { id: 'card',  emoji: '💳', icon: 'card', en: 'Card',  pt: 'Cartão' },
  { id: 'pix',   emoji: '⚡', icon: 'pix',  en: 'PIX',   pt: 'PIX' },
  { id: 'cash',  emoji: '💵', icon: 'cash', en: 'Cash',  pt: 'Dinheiro' },
  { id: 'other', emoji: '🏷️', icon: 'tag',  en: 'Other', pt: 'Outro' },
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
  return { name: methodDisplayName(m), kind: m.kind, brand: m.brand || '', color: m.color || '#64748b', emoji: methodKindMeta(m.kind).emoji, icon: methodKindMeta(m.kind).icon,
    credit: m.kind === 'card' && !!m.credit };
}

