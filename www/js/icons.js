// icons.js — Line-icon registry (24×24 stroke icons), icon pickers' sets, and the
// one-way emoji → icon migration for data created before v4.0.
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// Every icon is the inner markup of a 24×24 viewBox drawn with stroke="currentColor",
// so it takes the color of whatever element it sits in. Stored data only ever holds
// an icon NAME (a key of ICONS); iconSvg() falls back to a default for unknown names,
// so a corrupted/foreign backup can never inject markup.

const ICONS = {
  // ── Built-in categories ──
  food:      '<path d="M7 3v7a2 2 0 0 0 2 2v9"/><path d="M11 3v7a2 2 0 0 1-2 2"/><path d="M17 21V3c-2 1.5-3 4-3 7s1 4 3 4"/>',
  home:      '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  car:       '<rect x="3" y="11" width="18" height="6" rx="2"/><path d="M6 11l2-5h8l2 5"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
  gamepad:   '<rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="16" cy="11.5" r="1"/><circle cx="18" cy="14" r="1"/>',
  health:    '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
  bag:       '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  bolt:      '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  grad:      '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>',
  box:       '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  laptop:    '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  gift:      '<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6 1 6-1.5S14 5 12 9z"/>',
  coins:     '<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3"/>',
  trend:     '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  shield:    '<path d="M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6z"/>',
  sun:       '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  bank:      '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',

  // ── Custom-category set ──
  paw:       '<circle cx="5.5" cy="10" r="1.8"/><circle cx="9.5" cy="5.5" r="1.8"/><circle cx="14.5" cy="5.5" r="1.8"/><circle cx="18.5" cy="10" r="1.8"/><path d="M12 11c-3 0-5.5 4-5.5 6.5 0 1.8 1.5 2.5 3 2.5 1 0 1.6-.5 2.5-.5s1.5.5 2.5.5c1.5 0 3-.7 3-2.5C17.5 15 15 11 12 11z"/>',
  lipstick:  '<path d="M8 21h8v-8H8z"/><path d="M10 13V7l4-3v9"/><path d="M7 13h10"/>',
  scissors:  '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1L20 20M8.1 15.9L20 4"/>',
  beer:      '<path d="M5 8h10v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M15 11h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2"/><path d="M5 8a2.5 2.5 0 0 1 3-3.5 3 3 0 0 1 5 0A2 2 0 0 1 15 8"/><path d="M9 12v5M12 12v5"/>',
  guitar:    '<path d="M13.5 10.5L20 4"/><path d="M18 2l4 4"/><path d="M11 9.5c-1.8-1.6-4.8-1-6 .9-.9 1.4-.4 2.9-1.5 4.1-1.3 1.6-.5 4.2 1.6 5.2 2.1.9 4.4.3 5.5-1.1 1-1.3 2.9-1.4 4-3 1.4-2-.1-4.6-1.7-5.4"/><circle cx="8.5" cy="15" r="1.5"/>',
  palette:   '<path d="M12 3a9 9 0 0 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-7.8-9-7.8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  trophy:    '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8 21h8M10 17h4v4h-4z"/>',
  leaf:      '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l8-8"/>',
  lotus:     '<path d="M12 20c-4 0-8-2-9-6 3-1 6 0 9 3 3-3 6-4 9-3-1 4-5 6-9 6z"/><path d="M12 17c-2-2-2.5-6 0-10 2.5 4 2 8 0 10z"/>',
  ball:      '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/><path d="M12 3v4.5M20.6 9.5l-4.6.9M3.4 9.5l4.6.9M9.5 15l-2.5 4.5M14.5 15l2.5 4.5"/>',
  cake:      '<path d="M4 21v-8h16v8z"/><path d="M4 16.5c2 1.3 4 1.3 6 0s4-1.3 6 0 3 1 4 0"/><path d="M8 13v-3M12 13v-3M16 13v-3"/><path d="M8 6.5v.5M12 6.5v.5M16 6.5v.5"/>',
  bottle:    '<path d="M10 2h4v3h-4z"/><path d="M9 5h6l1 4v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9z"/><path d="M8 12h3M8 15h3"/>',
  wrench:    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  coffee:    '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 2v3M12 2v3"/>',
  plane:     '<path d="M3 11l18-7-7 18-3-8z"/><path d="M11 14l10-10"/>',
  book:      '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20"/>',
  dumbbell:  '<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>',
  heart:     '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  cart:      '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12L22 7H6.2"/>',
  film:      '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  music:     '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',

  // ── Goals / subscriptions / profiles / payment methods ──
  target:    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  ring:      '<circle cx="12" cy="15" r="6"/><path d="M9 5l3-2 3 2-3 4z"/>',
  umbrella:  '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v7a2 2 0 0 1-4 0"/>',
  globe:     '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  phone:     '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  tv:        '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  cloud:     '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 11a3.5 3.5 0 0 1 0 7z"/>',
  bot:       '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 17h6"/>',
  news:      '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 13h5"/>',
  lock:      '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  wifi:      '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/><path d="M1.5 9a15 15 0 0 1 21 0"/>',
  card:      '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  pix:       '<path d="M12 3l9 9-9 9-9-9z"/><path d="M8.5 8.5L12 12l3.5-3.5M8.5 15.5L12 12l3.5 3.5"/>',
  cash:      '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  tag:       '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  chart:     '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  building:  '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/>',
  user:      '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users:     '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"/>',
  rocket:    '<path d="M12 15l-3-3c1-5 4-8.5 10-9-.5 6-4 9-9 10z"/><path d="M9 12l-4 1-2 3 4 1M12 15l-1 4 3 2 1-4"/><circle cx="15" cy="9" r="1.5"/>',
  sprout:    '<path d="M12 21v-9"/><path d="M12 12c0-4 3-7 8-7 0 5-3 8-8 7z"/><path d="M12 14c0-3-2.5-5.5-7-5.5 0 4 2.5 6 7 5.5z"/>',
  bulb:      '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  star:      '<path d="M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.3 9.2l6.1-.6z"/>',
  repeat:    '<path d="M17 2l4 4-4 4"/><path d="M3 12v-2a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 12v2a4 4 0 0 1-4 4H3"/>',

  // ── UI chrome ──
  doc:       '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  code:      '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
  download:  '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  upload:    '<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 17v3h16v-3"/>',
  grid:      '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  chev:      '<path d="M9 18l6-6-6-6"/>',
  chevDown:  '<path d="M6 9l6 6 6-6"/>',
  back:      '<path d="M15 18l-6-6 6-6"/>',
  info:      '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  pencil:    '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  plus:      '<path d="M12 5v14M5 12h14"/>',
  x:         '<path d="M6 6l12 12M18 6L6 18"/>',
  check:     '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  search:    '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  chevUp:    '<path d="M18 15l-6-6-6 6"/>',
  more:      '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  backspace: '<path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-5 6M12 9l5 6"/>',
  calendar:  '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  copy:      '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  trash:     '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  pause:     '<path d="M9 5v14M15 5v14"/>',
  play:      '<path d="M8 5l11 7-11 7z"/>',
  fingerprint: '<path d="M6.5 5.5A8 8 0 0 1 20 11.5"/><path d="M4 9.5a8 8 0 0 0-.2 4"/><path d="M8 18.5c1-1.8 1.5-4 1.5-6.5a2.5 2.5 0 0 1 5 0c0 3.3-.5 6-1.6 8.5"/><path d="M6.5 15.5c.5-1.1.6-2.3.6-3.5a4.9 4.9 0 0 1 9.8 0c0 1.6-.1 3.2-.4 4.6"/><path d="M12 12c0 3.4-.8 6.4-2.3 9"/><path d="M19.5 15c-.2 1.5-.6 2.9-1.1 4.2"/>',
  swap:      '<path d="M7 4L3 8l4 4"/><path d="M3 8h14"/><path d="M17 20l4-4-4-4"/><path d="M21 16H7"/>',
};

// Icon choices offered by each picker (order = grid order).
const CAT_ICON_SET     = ['paw', 'lipstick', 'scissors', 'beer', 'guitar', 'palette', 'trophy', 'leaf', 'lotus', 'ball',
                          'cake', 'bottle', 'wrench', 'coffee', 'plane', 'book', 'dumbbell', 'gift', 'heart', 'box',
                          'home', 'car', 'cart', 'film', 'music'];
const GOAL_ICON_SET    = ['target', 'plane', 'home', 'car', 'ring', 'grad', 'umbrella', 'coins', 'phone', 'laptop',
                          'gift', 'dumbbell', 'globe', 'health', 'palette'];
const REC_ICON_SET     = ['card', 'film', 'music', 'tv', 'gamepad', 'laptop', 'book', 'bot', 'cloud', 'phone',
                          'dumbbell', 'grad', 'cart', 'news', 'lock', 'wifi', 'bolt', 'home'];
const PROFILE_ICON_SET = ['chart', 'briefcase', 'building', 'bag', 'home', 'user', 'users', 'rocket', 'sprout', 'bulb'];

// Custom-category colors: [id, light-theme shade, dark-theme shade, en, pt]. Stored by id.
const CAT_COLORS = [
  ['indigo', '#4338ca', '#a5b4fc', 'Indigo', 'Índigo'],   ['sky', '#0369a1', '#7dd3fc', 'Sky', 'Céu'],
  ['emerald', '#047857', '#6ee7b7', 'Emerald', 'Esmeralda'], ['amber', '#b45309', '#fcd34d', 'Amber', 'Âmbar'],
  ['red', '#b91c1c', '#fca5a5', 'Red', 'Vermelho'],      ['pink', '#be185d', '#f9a8d4', 'Pink', 'Rosa'],
  ['violet', '#6d28d9', '#c4b5fd', 'Violet', 'Violeta'],  ['slate', '#475569', '#cbd5e1', 'Slate', 'Ardósia'],
];
function catColorIds() { return CAT_COLORS.map(c => c[0]); }
// Built-in categories may also use these two (not offered in the custom picker).
const BUILTIN_TINTS = ['orange', 'teal'];

// " tinted tint-<color>" for a category with a color (class suffix for tiles).
function catTint(c) {
  return c && (catColorIds().includes(c.color) || BUILTIN_TINTS.includes(c.color)) ? ` tinted tint-${c.color}` : '';
}

// Default icon per entity kind (also the migration fallback).
const ICON_DEFAULT = { category: 'box', goal: 'target', recurring: 'card', profile: 'user' };

function iconSvg(name, size = 20) {
  const body = ICONS[name] || ICONS.box;
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// Static markup marks icon slots with data-ico="<name>"; fill them once at boot.
function fillStaticIcons(root = document) {
  root.querySelectorAll('[data-ico]').forEach(el => { el.innerHTML = iconSvg(el.dataset.ico, +(el.dataset.icoSize || 20)); });
}

// A stored icon name, or the fallback when missing/unknown.
function safeIcon(name, fallback = 'box') { return ICONS[name] ? name : fallback; }

// ── Emoji → icon migration (pre-v4.0 data) ───────────────
// Keys are emoji with the U+FE0F variation selector stripped.
const EMOJI_TO_ICON = {
  '🍔': 'food', '🍕': 'food', '🍽': 'food', '🍴': 'food', '🥗': 'food', '🍎': 'food', '🍜': 'food',
  '🏠': 'home', '🏡': 'home', '🚗': 'car', '🚕': 'car', '🚌': 'car', '🚙': 'car', '⛽': 'car', '🏍': 'car',
  '🎮': 'gamepad', '💊': 'health', '🏥': 'health', '🩺': 'health', '🛍': 'bag', '👗': 'bag', '👕': 'bag',
  '⚡': 'bolt', '💡': 'bulb', '📚': 'book', '📖': 'book', '🎓': 'grad', '📦': 'box',
  '💼': 'briefcase', '💻': 'laptop', '🖥': 'laptop', '🎁': 'gift', '💰': 'coins', '💸': 'coins', '🪙': 'coins',
  '💵': 'cash', '📈': 'trend', '🛡': 'shield', '🏖': 'umbrella', '🏦': 'bank', '🐷': 'bank',
  '🐾': 'paw', '🐶': 'paw', '🐱': 'paw', '🐕': 'paw', '🐈': 'paw', '💄': 'lipstick', '💅': 'lipstick',
  '✂': 'scissors', '💇': 'scissors', '🍺': 'beer', '🍻': 'beer', '🍷': 'beer', '🍸': 'beer',
  '🎸': 'guitar', '🎨': 'palette', '🖌': 'palette', '🏆': 'trophy', '🥇': 'trophy',
  '🌿': 'leaf', '🪴': 'leaf', '🍃': 'leaf', '🌱': 'sprout', '🧘': 'lotus', '💆': 'lotus',
  '⚽': 'ball', '🏀': 'ball', '🎾': 'ball', '🎂': 'cake', '🎉': 'cake', '🥳': 'cake',
  '👶': 'bottle', '🍼': 'bottle', '🔧': 'wrench', '🔨': 'wrench', '🛠': 'wrench', '☕': 'coffee',
  '✈': 'plane', '🧳': 'plane', '🌎': 'globe', '🌍': 'globe', '🌏': 'globe', '🌐': 'globe',
  '🏋': 'dumbbell', '💪': 'dumbbell', '❤': 'heart', '💖': 'heart', '🙏': 'heart',
  '🛒': 'cart', '🎬': 'film', '🍿': 'film', '🎵': 'music', '🎶': 'music', '🎧': 'music',
  '📺': 'tv', '📱': 'phone', '☁': 'cloud', '🤖': 'bot', '📰': 'news', '🔐': 'lock', '🔒': 'lock',
  '📶': 'wifi', '💳': 'card', '🎯': 'target', '💍': 'ring', '📊': 'chart', '🏢': 'building',
  '👤': 'user', '👨‍👩‍👧': 'users', '👪': 'users', '🚀': 'rocket', '⭐': 'star', '🏷': 'tag', '🔄': 'repeat',
};

function emojiToIcon(emoji, fallback = 'box') {
  if (!emoji) return fallback;
  return EMOJI_TO_ICON[String(emoji).replace(/️/g, '')] || fallback;
}

// Give every custom category / goal / subscription in `state` an `icon`, derived from
// its legacy emoji. Additive only (emoji is kept). Returns true when anything changed.
function migrateIcons() {
  let changed = false;
  const fill = (list, fallback) => (list || []).forEach(x => {
    if (x && !x.icon) { x.icon = emojiToIcon(x.emoji, fallback); changed = true; }
  });
  fill(state.customCategories && state.customCategories.expense, ICON_DEFAULT.category);
  fill(state.customCategories && state.customCategories.income,  ICON_DEFAULT.category);
  // Custom categories also get a color tint (cycled through the palette).
  ['expense', 'income'].forEach(type => ((state.customCategories || {})[type] || []).forEach((c, i) => {
    if (c && !c.color) { c.color = CAT_COLORS[i % CAT_COLORS.length][0]; changed = true; }
  }));
  fill(state.goals,     ICON_DEFAULT.goal);
  fill(state.recurring, ICON_DEFAULT.recurring);
  return changed;
}

// Same for the profile list (stored globally, not per profile).
function migrateProfileIcons() {
  const profs = getProfiles();
  let changed = false;
  profs.forEach(p => { if (!p.icon) { p.icon = emojiToIcon(p.emoji, ICON_DEFAULT.profile); changed = true; } });
  if (changed) localStorage.setItem(KEYS.profiles, JSON.stringify(profs));
}
