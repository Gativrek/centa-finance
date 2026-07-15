// pdf.js — Monthly PDF report generation (Pro), self-contained via jsPDF
// Part of Centa. Loaded as a plain <script> (no bundler); all files share global scope.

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

