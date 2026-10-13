// data.js — App state object + category definitions (the core data model)
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

// ── Storage keys (the persistence contract) ──────────────
// The complete list of localStorage keys this app owns. These STRINGS ARE
// FROZEN: existing installs (Gabriel's + friend's phones) already store data
// under them, so a value here may never change without a data migration.
// Read/write everywhere via KEYS.<name> — never re-type the raw 'ft_…' string.
//
// Two families of persisted data:
//   1. Singleton settings/flags below — one value each, global to the app.
//   2. Per-PROFILE data stores (transactions, budgets, goals, …) — NOT here.
//      Those keys are built at runtime by storeKey() in profiles.js as
//      `ft_<store>` (default profile) or `ft_<store>__<profileId>`, driven by
//      the PROFILE_STORES array. See profiles.js for that half of the contract.
//
// NOTE: index.html has a tiny inline <head> script that reads ft_theme /
// ft_accent / ft_lockOn as raw literals BEFORE these modules load (to paint
// the theme with no flash). Those three literals intentionally mirror KEYS
// below — if you ever rename one, update index.html too.
const KEYS = {
  // Localization & display
  lang:              'ft_lang',
  currency:          'ft_currency',
  secondaryCurrency: 'ft_secondaryCurrency',
  rateCache:         'ft_rateCache',
  theme:             'ft_theme',
  accent:            'ft_accent',
  balanceHidden:     'ft_balanceHidden',
  exportMode:        'ft_exportMode',
  dashGoalId:        'ft_dashGoalId',
  onboarded:         'ft_onboarded',
  // Profiles (which profile is active + the profile list; per-profile DATA
  // stores are handled by storeKey()/PROFILE_STORES in profiles.js)
  profiles:          'ft_profiles',
  activeProfile:     'ft_activeProfile',
  // Centa Pro
  pro:               'ft_pro',
  rollover:          'ft_rollover',
  driveBackupOn:     'ft_driveBackupOn',
  driveLastBackup:   'ft_driveLastBackup',
  // PIN app lock
  planTab:           'ft_planTab',   // v4.0: last Plan tab opened
  lockOn:            'ft_lockOn',
  pinHash:           'ft_pinHash',
  pinSalt:           'ft_pinSalt',
};

// ── State ────────────────────────────────────────────────
let state = {
  transactions: [],
  budgets: {},
  goals: [],
  recurring:        [],   // subscription definitions
  recurringLog:     {},   // { 'rec_id': ['2026-05', ...] } — months already auto-added
  customCategories: { expense: [], income: [] },
  paymentMethods:   [],   // Pro: { id, name, kind:'card'|'pix'|'cash'|'other', brand?, color? }
  currentMonth: (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)(new Date()), // YYYY-MM, local time
};

const CATEGORIES = {
  expense: [
    { id: 'food',          label: 'Food & Dining',    emoji: '🍔', icon: 'food' },
    { id: 'housing',       label: 'Housing & Rent',   emoji: '🏠', icon: 'home' },
    { id: 'transport',     label: 'Transport',         emoji: '🚗', icon: 'car' },
    { id: 'entertainment', label: 'Entertainment',     emoji: '🎮', icon: 'gamepad' },
    { id: 'healthcare',    label: 'Healthcare',        emoji: '💊', icon: 'health' },
    { id: 'shopping',      label: 'Shopping',          emoji: '🛍️', icon: 'bag' },
    { id: 'utilities',     label: 'Utilities',         emoji: '⚡', icon: 'bolt' },
    { id: 'education',     label: 'Education',         emoji: '📚', icon: 'grad' },
    { id: 'other',         label: 'Other',             emoji: '📦', icon: 'box' },
  ],
  income: [
    { id: 'salary',     label: 'Salary',       emoji: '💼', icon: 'briefcase' },
    { id: 'freelance',  label: 'Freelance',    emoji: '💻', icon: 'laptop' },
    { id: 'gift',       label: 'Gift',         emoji: '🎁', icon: 'gift' },
    { id: 'other_inc',  label: 'Other',        emoji: '💰', icon: 'coins' },
  ],
  savings: [
    { id: 'invest',    label: 'Investments',    emoji: '📈', icon: 'trend' },
    { id: 'emergency', label: 'Emergency Fund', emoji: '🛡️', icon: 'shield' },
    { id: 'retire',    label: 'Retirement',     emoji: '🏖️', icon: 'sun' },
    { id: 'gen_save',  label: 'General Savings',emoji: '🏦', icon: 'bank' },
  ],
};

