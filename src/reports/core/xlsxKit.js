// Shared Excel design system. Every Excel report is built with this kit so each sheet has the same official look as the
// PDFs: logo top-left, chamber lines from Settings only, accent rule, title block, KPI cells, branded table header, zebra
// rows, thin borders, frozen header, auto-filter, typed dates and numbers, A4 landscape print setup, footer, and the
// authorisation block on the Summary sheet.
//
// Charts: ExcelJS cannot write native chart parts, so the Summary chart is an embedded picture drawn with the same
// theme as the PDF (colour, or greyscale with hatching and value labels for Black & white).
import { getTheme, argb } from './theme';
import { loadLogo, prepareImage } from './assets';

const clean = (v) => (typeof v === 'string' ? v.trim() : '');
const PX_PER_CHAR = 7;
const colPx = (w) => Math.round(w * PX_PER_CHAR + 5);
const ROW_PT = 15; // default row height in points (20 px)
export const DATE_FMT = 'dd/mm/yyyy';

const safeSheetName = (name, used) => {
  let base = String(name).replace(/[\\/?*[\]:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Sheet';
  let n = base;
  let i = 2;
  while (used.has(n.toLowerCase())) n = `${base.slice(0, 28)} ${i++}`;
  used.add(n.toLowerCase());
  return n;
};

/** ISO / Date -> a real Excel date (UTC midnight so the cell shows the same calendar day everywhere). */
export function excelDate(v) {
  if (!v) return null;
  const s = v instanceof Date ? null : String(v);
  if (s && /^\d{4}-\d{2}-\d{2}/.test(s)) return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

const toNumber = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// ---------- chart picture (canvas) ----------
function patternCanvas(kind, fg, bg) {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 8, 8);
  g.strokeStyle = fg;
  g.fillStyle = fg;
  g.lineWidth = 1.2;
  g.beginPath();
  if (kind === 'hatch-fwd') { g.moveTo(0, 8); g.lineTo(8, 0); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(6, 10); g.lineTo(10, 6); }
  else if (kind === 'hatch-back') { g.moveTo(0, 0); g.lineTo(8, 8); g.moveTo(-2, 6); g.lineTo(2, 10); g.moveTo(6, -2); g.lineTo(10, 2); }
  else if (kind === 'cross') { g.moveTo(0, 4); g.lineTo(8, 4); g.moveTo(4, 0); g.lineTo(4, 8); }
  else if (kind === 'horizontal') { g.moveTo(0, 2); g.lineTo(8, 2); g.moveTo(0, 6); g.lineTo(8, 6); }
  g.stroke();
  if (kind === 'dots') { g.beginPath(); g.arc(2, 2, 1.1, 0, 7); g.arc(6, 6, 1.1, 0, 7); g.fill(); }
  return c;
}

/**
 * Horizontal bar chart as a PNG data URL. Colour uses the brand palette; B&W uses grey shades PLUS hatching and always
 * prints the value at the end of each bar, so it is readable on a mono printer.
 */
export function renderBarChartPng({ title, items, mode, width = 640 }) {
  const theme = getTheme(mode);
  const rows = items.slice(0, 12);
  const scale = 2;
  const rowH = 24;
  const top = title ? 34 : 12;
  const height = top + rows.length * rowH + 30;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, width, height);
  g.textBaseline = 'middle';
  if (title) {
    g.fillStyle = theme.ink;
    g.font = '600 13px "Segoe UI", Arial, sans-serif';
    g.fillText(title, 10, 16);
  }
  const labelW = 200;
  const barX = 10 + labelW;
  const barMax = width - barX - 50;
  const max = Math.max(1, ...rows.map((r) => Number(r.value) || 0));
  const nice = Math.max(4, Math.ceil(max / 4) * 4);
  const plotH = rows.length * rowH;
  // light grey gridlines + tick labels
  g.font = '10px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  for (let i = 0; i <= 4; i += 1) {
    const x = barX + (barMax * i) / 4;
    g.strokeStyle = '#DDDDDD';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, top); g.lineTo(x, top + plotH); g.stroke();
    g.fillStyle = '#666666';
    g.fillText(String(Math.round((nice * i) / 4)), x, top + plotH + 12);
  }
  // thin axes
  g.strokeStyle = '#222222';
  g.beginPath(); g.moveTo(barX, top); g.lineTo(barX, top + plotH); g.lineTo(barX + barMax, top + plotH); g.stroke();
  const fillStyle = mode === 'bw' ? g.createPattern(patternCanvas('hatch-fwd', '#000000', '#8C8C8C'), 'repeat') : theme.primary;
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    g.textAlign = 'right';
    g.fillStyle = theme.ink;
    g.font = '12px "Segoe UI", Arial, sans-serif';
    let label = String(r.label ?? '');
    if (g.measureText(label).width > labelW - 8) {
      while (g.measureText(`${label}...`).width > labelW - 8 && label.length > 3) label = label.slice(0, -1);
      label = `${label}...`;
    }
    g.fillText(label, barX - 8, y + rowH / 2);
    const w = ((Number(r.value) || 0) / nice) * barMax;
    if (w > 0) {
      g.fillStyle = fillStyle;
      g.fillRect(barX, y + 5, w, rowH - 10);
      if (mode === 'bw') { g.strokeStyle = '#000000'; g.strokeRect(barX + 0.5, y + 5.5, w, rowH - 11); }
    }
    g.textAlign = 'left';
    g.fillStyle = theme.ink;
    g.font = '600 12px "Segoe UI", Arial, sans-serif';
    g.fillText(Number(r.value ?? 0).toLocaleString('en-US'), barX + w + 5, y + rowH / 2);
  });
  return { dataUrl: canvas.toDataURL('image/png'), width, height };
}

/** Creates a workbook kit. */
export async function createXlsxKit(cfg) {
  const ExcelJS = (await import('exceljs')).default;
  const theme = getTheme(cfg.mode);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SCCI Membership System';
  wb.title = cfg.reportName;
  wb.created = new Date();
  const logo = await loadLogo(cfg.mode);
  const logoId = wb.addImage({ base64: logo.dataUrl, extension: 'png' });
  const generatedAt = new Date();
  const shortName = clean(cfg.chamber?.shortName) || 'SCCI';
  const used = new Set();
  const grey = cfg.mode === 'bw';
  const thin = { style: 'thin', color: { argb: argb(theme.line) } };
  const border = { top: thin, left: thin, bottom: thin, right: thin };
  const fill = (hex) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: argb(hex) } });

  const lines = [];
  if (clean(cfg.chamber?.legalStatus)) lines.push(clean(cfg.chamber.legalStatus));
  if (clean(cfg.chamber?.headOffice)) lines.push(clean(cfg.chamber.headOffice));
  const contact = [
    clean(cfg.chamber?.hotline) && `Hotline: ${clean(cfg.chamber.hotline)}`,
    clean(cfg.chamber?.email) && `Email: ${clean(cfg.chamber.email)}`,
    clean(cfg.chamber?.website) && `Web: ${clean(cfg.chamber.website)}`,
  ].filter(Boolean);
  if (contact.length) lines.push(contact.join('   |   '));

  const kit = { wb, theme, generatedAt, cfg };

  /** Adds a worksheet with the official letterhead + title block. widths = column widths in characters. */
  kit.sheet = ({ name, widths, kicker, title, meta = [] }) => {
    const ws = wb.addWorksheet(safeSheetName(name, used), { views: [{ showGridLines: false }] });
    const n = widths.length;
    widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    ws.properties.defaultRowHeight = ROW_PT;
    ws.pageSetup = {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.7, right: 0.7, top: 0.9, bottom: 0.8, header: 0.4, footer: 0.4 },
      horizontalCentered: false,
    };
    ws.headerFooter = { oddFooter: `&L${shortName} | ${cfg.reportName}&CPage &P of &N&R${cfg.vendorMark === false ? '' : 'Powered by Ceybase IT (Pvt) Ltd | '}Confidential` };

    const s = { ws, n, widths, row: 1, tableHeaderRow: 0 };
    const rowHeight = (r, pt) => { ws.getRow(r).height = pt; };

    // Letterhead: logo (104 x 48 px) over rows 1-2, chamber name + contact lines to its right (from Settings only).
    rowHeight(1, 18);
    rowHeight(2, 18);
    ws.addImage(logoId, { tl: { col: 0, row: 0 }, ext: { width: 104, height: 48 }, editAs: 'oneCell' });
    // the text starts just right of the logo: in column A (indented) when A is wide, else in the first column past it
    let acc = 0;
    let textCol = 1;
    let indent = 0;
    if (colPx(widths[0]) >= 140) indent = 13;
    else {
      for (let i = 0; i < n; i += 1) { if (acc >= 116) break; acc += colPx(widths[i]); textCol = i + 2; }
      textCol = Math.min(textCol, n);
    }
    const name1 = clean(cfg.chamber?.name);
    const nameCell = ws.getCell(1, textCol);
    if (name1) { nameCell.value = name1; nameCell.font = { name: 'Calibri', bold: true, size: 14, color: { argb: argb(theme.primary) } }; }
    nameCell.alignment = { vertical: 'middle', indent };
    const contactCell = ws.getCell(2, textCol);
    if (lines.length) { contactCell.value = lines.join('   |   '); contactCell.font = { size: 9, color: { argb: argb(theme.muted) } }; }
    contactCell.alignment = { vertical: 'middle', indent };
    // accent rule
    rowHeight(3, 4);
    for (let c = 1; c <= n; c += 1) ws.getCell(3, c).fill = fill(theme.primary);
    rowHeight(4, 8);
    // title block
    if (kicker) {
      const k = ws.getCell(5, 1);
      k.value = kicker.toUpperCase();
      k.font = { size: 9, bold: true, color: { argb: argb(theme.accent) } };
    }
    const t = ws.getCell(6, 1);
    t.value = title;
    t.font = { size: 16, bold: true, color: { argb: argb(theme.primary) } };
    rowHeight(6, 24);
    const m = ws.getCell(7, 1);
    m.value = [`Generated ${generatedAt.toLocaleDateString('en-GB')} ${generatedAt.toTimeString().slice(0, 5)}`, cfg.generatedBy && `By ${cfg.generatedBy}`, ...meta]
      .filter(Boolean)
      .join('   |   ');
    m.font = { size: 9, color: { argb: argb(theme.muted) } };
    rowHeight(8, 8);
    s.row = 9;

    /** Section heading, e.g. "1  Members by category". */
    s.heading = (text) => {
      const c = ws.getCell(s.row, 1);
      c.value = text;
      c.font = { size: 12, bold: true, color: { argb: argb(theme.primary) } };
      for (let i = 1; i <= n; i += 1) ws.getCell(s.row, i).border = { bottom: { style: 'medium', color: { argb: argb(theme.primary) } } };
      rowHeight(s.row, 20);
      s.row += 1;
    };

    /** Short note line (muted). */
    s.note = (text) => {
      const c = ws.getCell(s.row, 1);
      c.value = text;
      c.font = { size: 9, italic: true, color: { argb: argb(theme.muted) } };
      s.row += 1;
    };

    /** KPI cells: label above, big value below. Each KPI spans `span` columns. */
    s.kpis = (items, span = 2) => {
      const hair = { style: 'hair', color: { argb: argb(theme.line) } };
      items.forEach((k, i) => {
        const c0 = 1 + i * span;
        if (c0 + span - 1 > n) return;
        const val = ws.getCell(s.row, c0);
        const lab = ws.getCell(s.row + 1, c0);
        if (span > 1) { ws.mergeCells(s.row, c0, s.row, c0 + span - 1); ws.mergeCells(s.row + 1, c0, s.row + 1, c0 + span - 1); }
        val.value = k.value;
        if (typeof k.value === 'number') val.numFmt = Number.isInteger(k.value) ? '#,##0' : '#,##0.0';
        val.font = { size: 18, bold: true, color: { argb: argb(theme.ink) } };
        val.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
        lab.value = k.label;
        lab.font = { size: 8.5, color: { argb: argb(theme.muted) } };
        lab.alignment = { vertical: 'top', horizontal: 'left', wrapText: true, indent: 1 };
        for (let q = c0; q < c0 + span; q += 1) {
          ws.getCell(s.row, q).border = { top: hair };
          ws.getCell(s.row + 1, q).border = { bottom: hair };
        }
        if (i > 0) { ws.getCell(s.row, c0).border = { ...ws.getCell(s.row, c0).border, left: hair }; ws.getCell(s.row + 1, c0).border = { ...ws.getCell(s.row + 1, c0).border, left: hair }; }
      });
      rowHeight(s.row, 30);
      rowHeight(s.row + 1, 26);
      s.row += 3;
    };

    /**
     * Table with branded header, zebra rows, thin borders. types: 'text' | 'int' | 'dec' | 'pct' | 'date' per column.
     * opts.filter adds the auto-filter, opts.freeze freezes the panes under the header, opts.total styles the last row.
     */
    s.table = ({ head, rows, types = [], filter = false, freeze = false, total = false, wrap = [] }) => {
      const hr = s.row;
      head.forEach((h, i) => {
        const c = ws.getCell(hr, i + 1);
        c.value = h;
        c.font = { bold: true, size: 10, color: { argb: argb(theme.headFg) } };
        c.fill = fill(theme.headBg);
        c.border = border;
        c.alignment = { vertical: 'middle', horizontal: ['int', 'dec', 'pct'].includes(types[i]) ? 'right' : 'left', wrapText: true };
      });
      rowHeight(hr, 24);
      rows.forEach((r, ri) => {
        const rr = hr + 1 + ri;
        const isTotal = total && ri === rows.length - 1;
        r.forEach((raw, i) => {
          const c = ws.getCell(rr, i + 1);
          const type = types[i] || 'text';
          if (type === 'date') { const d = excelDate(raw); c.value = d; c.numFmt = DATE_FMT; c.alignment = { horizontal: 'left' }; }
          else if (type === 'int' || type === 'dec' || type === 'pct') {
            const v = toNumber(raw);
            c.value = v;
            c.numFmt = type === 'int' ? '#,##0' : type === 'pct' ? '0.0"%"' : '#,##0.00';
            c.alignment = { horizontal: 'right' };
          } else {
            c.value = raw === null || raw === undefined ? '' : String(raw);
            c.alignment = { vertical: 'top', wrapText: wrap.includes(i) };
          }
          c.font = { size: 10, bold: isTotal, color: { argb: argb(theme.ink) } };
          c.border = border;
          if (isTotal) c.fill = fill(theme.soft);
          else if (ri % 2 === 1) c.fill = fill(theme.zebra);
        });
      });
      const last = hr + rows.length;
      if (filter && rows.length) ws.autoFilter = { from: { row: hr, column: 1 }, to: { row: last, column: head.length } };
      if (freeze) {
        ws.views = [{ showGridLines: false, state: 'frozen', xSplit: 0, ySplit: hr, topLeftCell: `A${hr + 1}` }];
        ws.pageSetup.printTitlesRow = `${hr}:${hr}`;
      }
      s.tableHeaderRow = hr;
      s.row = last + 2;
      return { header: hr, first: hr + 1, last };
    };

    /** Empty-section line, e.g. "None recorded". */
    s.none = (text = 'None recorded') => {
      const c = ws.getCell(s.row, 1);
      c.value = text;
      c.font = { size: 10, italic: true, color: { argb: argb(theme.muted) } };
      s.row += 2;
    };

    /** Embedded chart picture below the current row. */
    s.chart = (chartCfg) => {
      const img = renderBarChartPng({ ...chartCfg, mode: cfg.mode });
      const id = wb.addImage({ base64: img.dataUrl, extension: 'png' });
      ws.addImage(id, { tl: { col: 0, row: s.row - 1 }, ext: { width: img.width, height: img.height }, editAs: 'oneCell' });
      s.row += Math.ceil(img.height / 20) + 1;
    };

    /** Authorisation block: names + titles ALWAYS under the lines; signature image or blank space; seal image or "( Official seal )". */
    s.signature = async ({ signatories = [], signatureMode = 'blank', sealMode = 'blank', sealImage = '' }) => {
      const sigs = signatories.filter((x) => clean(x?.name)).slice(0, 2);
      const slots = sigs.length ? sigs : [{ name: '', title: 'Authorised signatory' }, { name: '', title: 'Authorised signatory' }];
      const k = Math.max(1, Math.ceil(n / 3));
      const groups = [[1, k], [k + 1, n - k], [n - k + 1, n]];
      if (groups[1][0] > groups[1][1]) groups[1] = [k, k];
      s.heading('Authorised by');
      const imgRow = s.row; // signature / seal space (about 15 mm)
      const lineRow = imgRow + 1;
      const nameRow = imgRow + 2;
      const titleRow = imgRow + 3;
      rowHeight(imgRow, 46);
      const groupPx = (g) => { let w = 0; for (let c = g[0]; c <= g[1]; c += 1) w += colPx(widths[c - 1]); return w; };
      const place = (img, g, maxW, maxH) => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = img.width * ratio;
        const h = img.height * ratio;
        const gw = groupPx(g);
        // anchor inside the first column of the group when it is wide enough, else at its left edge
        let colIdx = g[0] - 1;
        let off = Math.max(0, (gw - w) / 2);
        while (colIdx < g[1] - 1 && off >= colPx(widths[colIdx])) { off -= colPx(widths[colIdx]); colIdx += 1; }
        const id = wb.addImage({ base64: img.dataUrl, extension: 'png' });
        ws.addImage(id, {
          tl: { col: colIdx + off / colPx(widths[colIdx]), row: imgRow - 1 + Math.max(0, (46 / 0.75 - h) / 2 / 61) },
          ext: { width: w, height: h },
          editAs: 'oneCell',
        });
      };
      const sigImages = await Promise.all(slots.map((x) => (signatureMode === 'digital' && x.signature ? prepareImage(x.signature, { grey, maxPx: 500 }) : null)));
      const seal = sealMode === 'print' && sealImage ? await prepareImage(sealImage, { grey, maxPx: 500 }) : null;
      [groups[0], groups[2]].forEach((g, i) => {
        const x = slots[i];
        if (!x) return; // only one signatory configured: one line, same as the PDF
        for (let c = g[0]; c <= g[1]; c += 1) ws.getCell(lineRow, c).border = { top: { style: 'thin', color: { argb: argb(theme.ink) } } };
        const merge = (r) => { if (g[1] > g[0]) ws.mergeCells(r, g[0], r, g[1]); };
        merge(nameRow);
        merge(titleRow);
        const nc = ws.getCell(nameRow, g[0]);
        const tc = ws.getCell(titleRow, g[0]);
        if (x.name) { nc.value = x.name; nc.font = { bold: true, size: 10, color: { argb: argb(theme.ink) } }; }
        tc.value = x.title || (x.name ? '' : 'Authorised signatory');
        tc.font = { size: 9, color: { argb: argb(theme.muted) } };
        tc.alignment = { wrapText: true, vertical: 'top' };
        if (!x.name) {
          // the title takes the name's place directly under the line
          nc.value = x.title || 'Authorised signatory';
          nc.font = { size: 9, color: { argb: argb(theme.muted) } };
          tc.value = '';
        }
        if (sigImages[i]) place(sigImages[i], g, Math.min(groupPx(g) - 10, 200), 56);
      });
      const sg = groups[1];
      if (seal) place(seal, sg, 70, 56);
      else {
        if (sg[1] > sg[0]) ws.mergeCells(imgRow, sg[0], imgRow, sg[1]);
        const sc = ws.getCell(imgRow, sg[0]);
        sc.value = '( Official seal )';
        sc.font = { size: 9, italic: true, color: { argb: argb(theme.muted) } };
        sc.alignment = { horizontal: 'center', vertical: 'bottom' };
      }
      s.row = titleRow + 2;
    };

    return s;
  };

  kit.finish = async () => wb.xlsx.writeBuffer();
  return kit;
}
