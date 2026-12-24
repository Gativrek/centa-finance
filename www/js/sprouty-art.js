// sprouty-art.js — Sprouty / Brotinho's drawing. The ONLY place his art lives.
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.
//
// Placeholder art: to swap in an artist's version, replace what sproutySvg() returns.
// Keep the moods below and the group classes (sp-body, sp-leaf, sp-eyes, sp-spark,
// sp-zzz, sp-drop, sp-dots): style.css animates those.

const SPROUTY_MOODS = {
  //          mouth path                              filled  eye height
  party:     ['M23 44 Q32 54 41 44 Z',                 true,  3.2],
  happy:     ['M25 45 Q32 51 39 45',                   false, 3.2],
  surprised: ['M29 47 a3 3.6 0 1 0 6 0 a3 3.6 0 1 0 -6 0', false, 4.2],
  pensive:   ['M27 47 Q31 45 37 47',                   false, 2.6],
  sleepy:    ['M28 47 Q32 49 36 47',                   false, 0.6],
  worried:   ['M26 49 Q32 44 38 49',                   false, 3],
  calm:      ['M25 45 Q32 50 39 45',                   false, 3.2],
  tight:     ['M27 48 Q32 45 37 48',                   false, 2.8],
};

const SPROUTY_EXTRAS = {
  party: `<g class="sp-spark" fill="#f59e0b"><path d="M8 14l1.6 3.4 3.4 1.6-3.4 1.6L8 24l-1.6-3.4L3 19l3.4-1.6z"/><path d="M56 18l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2z"/><path d="M54 50l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/></g>`,
  sleepy: `<g class="sp-zzz" fill="none" stroke="#7c8594" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M48 17h5l-5 6h5"/><path d="M55 8h4l-4 5h4"/></g>`,
  worried: `<path class="sp-drop" d="M51 26c0 0-4 5-4 7.5a4 4 0 0 0 8 0C55 31 51 26 51 26z" fill="#67e8f9"/>`,
  pensive: `<g class="sp-dots" fill="#7c8594"><circle cx="50" cy="16" r="1.8"/><circle cx="55" cy="11" r="2.4"/><circle cx="60" cy="5" r="3"/></g>`,
};

// opts: size (px); play = run the mood's one-shot reaction; idle = keep swaying;
// face = compact version for small sizes (no extras, bolder features).
function sproutySvg(mood, opts = {}) {
  const m = SPROUTY_MOODS[mood] ? mood : 'calm';
  const [mouth, filled, eye] = SPROUTY_MOODS[m];
  const size = opts.size || 72;
  const face = !!opts.face;
  const cls = ['sprouty', 'sp-' + m, opts.play ? 'sp-play' : '', opts.idle ? 'sp-idle' : '', sproutyAnimated() ? '' : 'sp-still'].filter(Boolean).join(' ');
  const brows = m === 'worried' || m === 'tight'
    ? `<path d="M21.5 32.5l6-2.5M42.5 32.5l-6-2.5" stroke="#fff" stroke-width="${face ? 2.2 : 1.8}" stroke-linecap="round"/>` : '';
  const blush = (m === 'party' || m === 'happy') && !face
    ? '<circle cx="20" cy="45" r="2.6" fill="#f472b6" opacity=".8"/><circle cx="44" cy="45" r="2.6" fill="#f472b6" opacity=".8"/>' : '';
  const ry = face && eye > 1 ? eye + .6 : eye;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="${face ? '6 2 52 60' : '0 0 64 64'}" aria-hidden="true">
    <g class="sp-body">
      <g class="sp-leaf">
        <path d="M32 21v-4" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M32 18C26 17 21 13 20 6c7 0 11 5 12 12z" fill="#22c55e"/>
        <path d="M32 18c6-3 11-7 13-14-7 0-12 6-13 14z" fill="#16a34a"/>
      </g>
      <circle cx="32" cy="40" r="20" fill="#5b54ea"/>
      <g class="sp-eyes" fill="#fff"><ellipse cx="25" cy="38" rx="${face ? 3.2 : 2.8}" ry="${ry}"/><ellipse cx="39" cy="38" rx="${face ? 3.2 : 2.8}" ry="${ry}"/></g>
      ${brows}${blush}
      <path d="${mouth}" stroke="#fff" stroke-width="${face ? 2.8 : 2.2}" stroke-linecap="round" stroke-linejoin="round" fill="${filled ? '#fff' : 'none'}"/>
    </g>${face ? '' : SPROUTY_EXTRAS[m] || ''}
  </svg>`;
}
