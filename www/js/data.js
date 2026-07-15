// data.js — App state object + category definitions (the core data model)
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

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

