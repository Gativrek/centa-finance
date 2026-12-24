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
  // Features that were Pro until v4.5 (now free)
  rollover:          'ft_rollover',
  driveBackupOn:     'ft_driveBackupOn',
  driveLastBackup:   'ft_driveLastBackup',
  folderCopyOn:      'ft_folderCopyOn',     // backup kept up to date in a picked folder
  folderCopyLast:    'ft_folderCopyLast',
  folderCopyFailed:  'ft_folderCopyFailed',
  // PIN app lock
  planTab:           'ft_planTab',   // v4.0: last Plan tab opened
  homeFolded:        'ft_homeFolded', // v4.1: Home sections folded away (JSON list)
  reviewSeen:        'ft_reviewSeen', // v4.1: year whose Home review banner was dismissed
  lockOn:            'ft_lockOn',
  lockDelay:         'ft_lockDelay',  // v4.1: ms in background before re-locking
  pinThrottle:       'ft_pinThrottle', // v4.2: '0' turns off the wrong-PIN pause
  pinFails:          'ft_pinFails',
  pinWaitUntil:      'ft_pinWaitUntil',
  hideOnOpen:        'ft_hideOnOpen',  // v4.2: amounts start hidden on every open
  backupPw:          'ft_backupPw',    // v4.2: backup password (device-local, never backed up)
  bioUnlock:         'ft_bioUnlock',   // v4.2: fingerprint/face unlock on top of the PIN
  pinHash:           'ft_pinHash',
  pinSalt:           'ft_pinSalt',
  // Sprouty / Brotinho (js/sprouty.js): settings, and what he already reacted to
  sprouty:           'ft_sprouty',
  sproutyLog:        'ft_sproutyLog',
  cdi:               'ft_cdi',       // CDI rate for Investments (js/invest-math.js)
};

// ── State ────────────────────────────────────────────────
let state = {
  transactions: [],
  budgets: {},
  goals: [],
  recurring:        [],   // subscription definitions
  recurringLog:     {},   // { 'rec_id': ['2026-05', ...] } — months already auto-added
  customCategories: { expense: [], income: [] },
  paymentMethods:   [],   // { id, name, kind:'card'|'pix'|'cash'|'other', brand?, color? }
  investments:      [],   // see js/invest-math.js
  meta:             {},   // v4.3: { openingBalance, startDate:'YYYY-MM-DD', invest: true when the Investments tab is on } — where this profile's story starts
  currentMonth: (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)(new Date()), // YYYY-MM, local time
};

const CATEGORIES = {
  expense: [
    { id: 'food',          label: 'Food & Dining',    emoji: '🍔', icon: 'food', color: 'orange' },
    { id: 'housing',       label: 'Housing & Rent',   emoji: '🏠', icon: 'home', color: 'indigo' },
    { id: 'transport',     label: 'Transport',         emoji: '🚗', icon: 'car', color: 'sky' },
    { id: 'entertainment', label: 'Entertainment',     emoji: '🎮', icon: 'gamepad', color: 'violet' },
    { id: 'healthcare',    label: 'Healthcare',        emoji: '💊', icon: 'health', color: 'red' },
    { id: 'shopping',      label: 'Shopping',          emoji: '🛍️', icon: 'bag', color: 'pink' },
    { id: 'utilities',     label: 'Utilities',         emoji: '⚡', icon: 'bolt', color: 'amber' },
    { id: 'education',     label: 'Education',         emoji: '📚', icon: 'grad', color: 'emerald' },
    { id: 'other',         label: 'Other',             emoji: '📦', icon: 'box', color: 'slate' },
  ],
  income: [
    { id: 'salary',     label: 'Salary',       emoji: '💼', icon: 'briefcase', color: 'emerald' },
    { id: 'freelance',  label: 'Freelance',    emoji: '💻', icon: 'laptop', color: 'teal' },
    { id: 'gift',       label: 'Gift',         emoji: '🎁', icon: 'gift', color: 'pink' },
    { id: 'redeem',     label: 'Withdrawal',   emoji: '↩️', icon: 'swap', color: 'sky' }, // money back from an investment
    { id: 'other_inc',  label: 'Other',        emoji: '💰', icon: 'coins', color: 'slate' },
  ],
  savings: [
    { id: 'invest',    label: 'Investments',    emoji: '📈', icon: 'trend', color: 'teal' },
    { id: 'emergency', label: 'Emergency Fund', emoji: '🛡️', icon: 'shield', color: 'amber' },
    { id: 'retire',    label: 'Retirement',     emoji: '🏖️', icon: 'sun', color: 'orange' },
    { id: 'gen_save',  label: 'General Savings',emoji: '🏦', icon: 'bank', color: 'sky' },
  ],
};

