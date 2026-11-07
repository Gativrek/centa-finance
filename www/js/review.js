// review.js — Year in Review shareable card (Pro)
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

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

function openReview(year) {
  if (!requirePro('review')) return;
  reviewYearVal = year || defaultReviewYear();
  renderReview();
  document.getElementById('review-overlay').classList.add('open');
}
// ── Home banner ──────────────────────────────────────────
// From 1 Dec to 31 Jan, Home announces the year's review (December: this year; January:
// the year just ended) until it is opened or dismissed. The rest of the year it lives
// on the Insights page.
function reviewSeasonYear(now = new Date()) {
  const m = now.getMonth();
  if (m === 11) return String(now.getFullYear());
  if (m === 0) return String(now.getFullYear() - 1);
  return null;
}

function renderReviewBanner() {
  const wrap = document.getElementById('dash-review');
  if (!wrap) return;
  const year = reviewSeasonYear();
  const show = year && localStorage.getItem(KEYS.reviewSeen) !== year && state.transactions.some(t => t.date.startsWith(year));
  if (!show) { wrap.innerHTML = ''; return; }
  wrap.innerHTML = `<div class="review-banner">
    <button class="review-banner-main" onclick="openReviewBanner('${year}')">
      <span class="review-banner-ico">${iconSvg('star', 24)}</span>
      <span class="goal-card-main"><span class="goal-card-name">${tr('review_banner_title', { year })}</span><span class="goal-card-sub">${tr('review_banner_sub')}</span></span>
      ${isPro() ? '' : '<span class="pro-tag">PRO</span>'}
    </button>
    <button class="review-banner-x" onclick="dismissReviewBanner('${year}')" aria-label="${tr('close')}">${iconSvg('x', 18)}</button>
  </div>`;
}

function dismissReviewBanner(year) {
  localStorage.setItem(KEYS.reviewSeen, year);
  renderReviewBanner();
}

function openReviewBanner(year) {
  openReview(year);
  if (isPro()) dismissReviewBanner(year); // seen; it stays on Insights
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
  // Kept = income not spent (savings are still yours); set aside = moved to savings.
  const kept = income > 0 ? Math.max(0, Math.round(((income - expense) / income) * 100)) : 0;

  // Hero tiles (2×2)
  const tiles = [[tr('review_earned'), income], [tr('review_spent'), expense], [tr('review_saved'), savings], [tr('review_net'), net]];
  const tileW = 152, tileH = 64, tx = [24, 184], ty = [100, 172];
  tiles.forEach((t, i) => {
    const x = tx[i % 2], y = ty[Math.floor(i / 2)];
    svg += `<rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="#fff" fill-opacity="0.14"/>
      <text x="${x + 14}" y="${y + 22}" fill="#fff" fill-opacity="0.8" font-size="10.5" font-weight="600" letter-spacing="0.5">${escapeHtml(t[0].toUpperCase())}</text>
      <text x="${x + 14}" y="${y + 47}" fill="#fff" font-size="15" font-weight="800">${escapeHtml(fmt(t[1]))}</text>`;
  });

  if (income > 0) svg += `<text x="24" y="258" fill="#fff" fill-opacity="0.92" font-size="12.5">${escapeHtml(tr(rate > 0 ? 'review_kept_saved' : 'review_kept', { kept, pct: rate }))}</text>`;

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

