// Shared PDF design system (A4, 18 mm margins). Every PDF report is built with this kit so letterhead, title block,
// numbered sections, key-value grids, KPI cards, zebra tables, vector charts, signature block and footer look the same.
// Nothing here knows any chamber detail: the chamber name and contacts come from the Chamber settings and anything
// that is not configured is simply left out.
import { FONT_FAMILY, FONT_SEMI, loadLogo, prepareImage, registerPdfFonts } from './assets';
import { getTheme, toneForStatus } from './theme';

export const PAGE_W = 210;
export const PAGE_H = 297;
export const MARGIN = 18;
export const CONTENT_W = PAGE_W - MARGIN * 2;
const BOTTOM = 277; // last y a block may use; the footer sits below it
const TOP_CONT = 20; // top of continuation pages

/** Characters the embedded font can draw. Anything else becomes "?" so a PDF never shows a missing-glyph box. */
const SMART = { '‘': "'", '’': "'", '‚': ',', '“': '"', '”': '"', '−': '-', '→': '->', ' ': ' ', '​': '', '✓': 'Yes', '★': '*' };
export function safeText(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[‘’‚“”− ​→✓★]/g, (c) => SMART[c] ?? '')
    .replace(/[\r\t]+/g, ' ')
    .replace(/[^\n\x20-\x7E¡-ÿ–—•…€]/g, '?');
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '');

/** Letterhead lines: only what is configured in Admin Settings > Chamber info. */
export function chamberLetterheadLines(chamber) {
  const lines = [];
  if (clean(chamber?.legalStatus)) lines.push(clean(chamber.legalStatus));
  if (clean(chamber?.headOffice)) lines.push(clean(chamber.headOffice));
  const contact = [
    clean(chamber?.hotline) && `Hotline: ${clean(chamber.hotline)}`,
    clean(chamber?.email) && `Email: ${clean(chamber.email)}`,
    clean(chamber?.website) && `Web: ${clean(chamber.website)}`,
  ].filter(Boolean);
  if (contact.length) lines.push(contact.join('   |   '));
  return lines;
}

const pad2 = (n) => String(n).padStart(2, '0');
export const fmtDate = (v) => {
  if (!v) return '';
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
};
export const fmtDateTime = (v) => {
  const d = v instanceof Date ? v : new Date(v);
  return `${fmtDate(d)}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const WEIGHTS = {
  regular: [FONT_FAMILY, 'normal'],
  semi: [FONT_SEMI, 'normal'],
  bold: [FONT_FAMILY, 'bold'],
};

/**
 * @param {object} cfg
 *  reportName   footer / title name, e.g. "Membership Dossier"
 *  mode         'colour' | 'bw'
 *  chamber      Chamber settings object (name, shortName, headOffice, hotline, email, website, legalStatus)
 *  generatedBy  display name of the user
 */
export async function createPdfKit(cfg) {
  const { jsPDF } = await import('jspdf');
  const autoTableMod = await import('jspdf-autotable');
  const autoTable = autoTableMod.default || autoTableMod.autoTable;
  const theme = getTheme(cfg.mode);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  await registerPdfFonts(doc);
  const logo = await loadLogo(cfg.mode);
  doc.setProperties({ title: cfg.reportName, creator: 'SCCI Membership System', subject: cfg.reportName });

  const kit = {
    doc,
    theme,
    y: MARGIN,
    cfg,
    generatedAt: cfg.generatedAt || new Date(),
    reservedRight: null, // { width, untilY } - a box (the member photo) that content must stay clear of
  };

  // ---------------------------------------------------------------- primitives
  const color = (key) => theme.rgb(key);
  kit.setText = (key = 'ink') => doc.setTextColor(...color(key));
  kit.setFill = (key) => doc.setFillColor(...color(key));
  kit.setDraw = (key) => doc.setDrawColor(...color(key));

  /** Draws text at (x, y baseline). weight: regular | semi | bold. */
  kit.text = (str, x, y, o = {}) => {
    const [fam, style] = WEIGHTS[o.weight || 'regular'];
    doc.setFont(fam, style);
    doc.setFontSize(o.size || 9);
    kit.setText(o.color || 'ink');
    if (o.charSpace) doc.setCharSpace(o.charSpace);
    doc.text(safeText(str), x, y, { align: o.align || 'left', baseline: o.baseline || 'alphabetic' });
    if (o.charSpace) doc.setCharSpace(0);
  };
  kit.width = (str, size = 9, weight = 'regular') => {
    const [fam, style] = WEIGHTS[weight];
    doc.setFont(fam, style);
    doc.setFontSize(size);
    return doc.getTextWidth(safeText(str));
  };
  /** Wraps to a width in mm and returns lines (long unbroken words are split so nothing is cut off). */
  kit.wrap = (str, maxW, size = 9, weight = 'regular') => {
    const [fam, style] = WEIGHTS[weight];
    doc.setFont(fam, style);
    doc.setFontSize(size);
    const words = safeText(str).split(/(\s+)/);
    const fitted = [];
    for (const w of words) {
      if (!w || /^\s+$/.test(w) || doc.getTextWidth(w) <= maxW) {
        fitted.push(w);
        continue;
      }
      let chunk = '';
      for (const ch of w) {
        if (doc.getTextWidth(chunk + ch) > maxW) {
          fitted.push(`${chunk} `);
          chunk = ch;
        } else chunk += ch;
      }
      fitted.push(chunk);
    }
    return doc.splitTextToSize(fitted.join(''), maxW);
  };

  kit.rightEdge = () => {
    const r = kit.reservedRight;
    if (r && kit.y < r.untilY) return PAGE_W - MARGIN - r.width - 6;
    return PAGE_W - MARGIN;
  };
  kit.reserveRight = (width, untilY) => {
    kit.reservedRight = { width, untilY };
  };
  kit.contentWidth = () => kit.rightEdge() - MARGIN;

  kit.newPage = (o = {}) => {
    doc.addPage();
    kit.y = TOP_CONT;
    kit.reservedRight = null;
    if (o.letterhead) kit.letterhead();
  };
  /** Starts a new page when the next block of height h does not fit. */
  kit.need = (h) => {
    if (kit.y + h > BOTTOM) kit.newPage();
  };
  kit.gap = (h = 4) => {
    kit.y += h;
  };

  // ---------------------------------------------------------------- letterhead (real logo + chamber info)
  kit.letterhead = () => {
    const logoH = 15.5;
    const logoW = (logoH * logo.width) / logo.height;
    kit.y = MARGIN;
    doc.addImage(logo.dataUrl, 'PNG', MARGIN, kit.y, logoW, logoH, undefined, 'FAST');
    const tx = MARGIN + logoW + 5;
    const tw = PAGE_W - MARGIN - tx;
    let ty = kit.y + 4.6;
    const name = clean(cfg.chamber?.name);
    if (name) {
      const nameLines = kit.wrap(name.toUpperCase(), tw, 12, 'bold').slice(0, 2);
      for (const line of nameLines) {
        kit.text(line, tx, ty, { size: 12, weight: 'bold', color: 'primary' });
        ty += 5;
      }
    }
    // every configured line is printed (legal status, address, contacts); the letterhead grows when there are many
    for (const line of chamberLetterheadLines(cfg.chamber)) {
      for (const l of kit.wrap(line, tw, 7.5)) {
        kit.text(l, tx, ty, { size: 7.5, color: 'muted' });
        ty += 3.6;
      }
    }
    const ruleY = Math.max(kit.y + logoH, ty - 2.2) + 3;
    kit.setDraw('primary');
    doc.setLineWidth(0.5);
    doc.line(MARGIN, ruleY, PAGE_W - MARGIN, ruleY);
    kit.setDraw('accent');
    doc.setLineWidth(0.9);
    doc.line(MARGIN, ruleY, MARGIN + 22, ruleY);
    kit.y = ruleY + 7;
  };

  // ---------------------------------------------------------------- title block
  /** kicker (small caps cyan), big title, optional badges, and meta lines on the right. Returns bottom y. */
  kit.titleBlock = ({ kicker, title, badges = [], metaLines = [], metaRight = PAGE_W - MARGIN, metaLeft = null }) => {
    const top = kit.y;
    kit.text(String(kicker || '').toUpperCase(), MARGIN, top + 3, { size: 8, weight: 'bold', color: 'accent' });
    const maxTitleW = (metaLeft ?? metaRight) - MARGIN - 4;
    const titleLines = kit.wrap(title, maxTitleW, 21, 'bold').slice(0, 2);
    let ty = top + 11;
    for (const l of titleLines) {
      kit.text(l, MARGIN, ty, { size: 21, weight: 'bold', color: 'ink' });
      ty += 8.6;
    }
    ty -= 8.6;
    let by = ty + 3.5;
    if (badges.length) {
      let bx = MARGIN;
      for (const b of badges) {
        bx += kit.badge(b.text, bx, by, b.tone || toneForStatus(b.text)) + 2;
      }
      by += 6;
    }
    let my = top + 3;
    for (const m of metaLines) {
      for (const l of kit.wrap(m, 60, 7.5)) {
        kit.text(l, metaRight, my, { size: 7.5, color: 'muted', align: 'right' });
        my += 3.9;
      }
    }
    kit.y = Math.max(by, my) + 6;
    return kit.y;
  };

  // ---------------------------------------------------------------- badge / pill (text always inside: B&W never relies on colour)
  /** Draws a pill with its text at (x, yTop). Returns its width. */
  kit.badge = (text, x, yTop, tone = 'neutral', o = {}) => {
    const size = o.size || 7;
    const spec = theme.badge[tone] || theme.badge.neutral;
    const w = kit.width(text, size, 'semi') + 5;
    const h = o.height || 4.6;
    doc.setFillColor(...theme.hex(spec.fill));
    if (spec.stroke) {
      doc.setDrawColor(...theme.hex(spec.stroke));
      doc.setLineWidth(0.25);
      doc.roundedRect(x, yTop, w, h, h / 2, h / 2, 'FD');
    } else {
      doc.roundedRect(x, yTop, w, h, h / 2, h / 2, 'F');
    }
    kit.text(text, x + w / 2, yTop + h / 2 + 0.95, { size, weight: 'semi', color: spec.text, align: 'center' });
    return w;
  };

  // ---------------------------------------------------------------- numbered section heading
  kit.section = (number, title, o = {}) => {
    kit.need(o.keepWith || 40);
    if (kit.y > TOP_CONT + 12) kit.y += 3; // breathing room above a heading that does not start a page
    const y = kit.y;
    if (number !== null && number !== undefined) {
      kit.setFill('primary');
      doc.roundedRect(MARGIN, y - 4.2, 5.4, 5.4, 1.3, 1.3, 'F');
      kit.text(String(number), MARGIN + 2.7, y - 0.35, { size: 7.5, weight: 'bold', color: '#FFFFFF', align: 'center' });
    }
    const tx = number !== null && number !== undefined ? MARGIN + 8 : MARGIN;
    kit.text(title, tx, y, { size: 11.5, weight: 'semi', color: 'primary' });
    const tw = kit.width(title, 11.5, 'semi');
    kit.setDraw('line');
    doc.setLineWidth(0.25);
    const re = kit.rightEdge();
    if (tx + tw + 4 < re) doc.line(tx + tw + 4, y - 1.4, re, y - 1.4);
    kit.y = y + 5;
  };

  /** A muted paragraph (notes, footnotes) wrapped inside the margins. */
  kit.note = (str, o = {}) => {
    const size = o.size || 7.5;
    const lines = kit.wrap(str, kit.contentWidth(), size);
    kit.need(lines.length * 3.7 + 2);
    for (const l of lines) {
      kit.text(l, MARGIN, kit.y + 2.6, { size, color: o.color || 'muted', weight: o.weight });
      kit.y += 3.7;
    }
    kit.y += 2;
  };

  /** A soft rounded box with a bold label and wrapped text (club rules, notices). */
  kit.callout = (label, text) => {
    const w = kit.contentWidth();
    const lines = kit.wrap(`${label} ${text}`, w - 9, 8.2);
    const h = lines.length * 4 + 5;
    kit.need(h + 3);
    kit.setFill('soft');
    kit.setDraw('line');
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, kit.y, w, h, 2.2, 2.2, 'FD');
    const lw = kit.width(`${label} `, 8.2, 'bold');
    lines.forEach((l, i) => {
      if (i === 0) {
        kit.text(label, MARGIN + 4.5, kit.y + 5.4, { size: 8.2, weight: 'bold' });
        kit.text(l.slice(label.length + 1), MARGIN + 4.5 + lw, kit.y + 5.4, { size: 8.2 });
      } else kit.text(l, MARGIN + 4.5, kit.y + 5.4 + i * 4, { size: 8.2 });
    });
    kit.y += h + 4;
  };

  kit.none = (text = 'None recorded') => {
    kit.need(8);
    kit.text(text, MARGIN, kit.y + 3, { size: 8.5, color: 'muted' });
    kit.y += 8;
  };

  // ---------------------------------------------------------------- key-value grid
  /**
   * rows: [[label, value], ...] laid out in `cols` columns inside a rounded bordered box. Long values wrap; rows never split.
   * A row item may be { label, value, full: true } to span the full width.
   */
  kit.kv = (rows, o = {}) => {
    const cols = o.cols || 2;
    const width = o.width || kit.contentWidth();
    const x0 = MARGIN;
    const colW = width / cols;
    const labelW = o.labelW || 27;
    const items = rows.map((r) => (Array.isArray(r) ? { label: r[0], value: r[1] } : r)).filter((r) => r.label !== undefined);
    // lay out rows
    const lines = [];
    let current = [];
    for (const it of items) {
      if (it.full) {
        if (current.length) {
          lines.push(current);
          current = [];
        }
        lines.push([it]);
      } else {
        current.push(it);
        if (current.length === cols) {
          lines.push(current);
          current = [];
        }
      }
    }
    if (current.length) lines.push(current);
    const measured = lines.map((cells) => {
      const spanFull = cells.length === 1 && (cells[0].full || cols === 1);
      const cw = spanFull ? width : colW;
      const valW = cw - labelW - 7;
      const h = Math.max(
        ...cells.map((c) => {
          const vLines = kit.wrap(c.value === '' || c.value == null ? '-' : c.value, spanFull ? valW : valW, 8.6, 'semi');
          return Math.max(1, vLines.length);
        }),
      );
      return { cells, spanFull, cw, rowH: 4.4 + h * 3.9 };
    });
    const total = measured.reduce((a, m) => a + m.rowH, 0);
    kit.need(Math.min(total + 2, 60));
    let y = kit.y;
    const top = y;
    // draw rows with page breaks between rows
    let boxTop = top;
    const drawBox = (from, to) => {
      kit.setDraw('line');
      doc.setLineWidth(0.3);
      kit.setFill('#FFFFFF');
      doc.roundedRect(x0, from, width, to - from, 2, 2, 'S');
    };
    measured.forEach((m, idx) => {
      if (y + m.rowH > BOTTOM) {
        drawBox(boxTop, y);
        kit.newPage();
        y = kit.y;
        boxTop = y;
      }
      m.cells.forEach((c, i) => {
        const cx = x0 + i * colW;
        kit.text(c.label, cx + 3.5, y + 5.2, { size: 7.8, color: 'muted' });
        const vLines = kit.wrap(c.value === '' || c.value == null ? '-' : c.value, m.cw - labelW - 7, 8.6, 'semi');
        vLines.forEach((l, li) => kit.text(l, cx + 3.5 + labelW, y + 5.2 + li * 3.9, { size: 8.6, weight: 'semi', color: 'ink' }));
      });
      y += m.rowH;
      if (idx < measured.length - 1 && !(y + measured[idx + 1].rowH > BOTTOM)) {
        kit.setDraw('line');
        doc.setLineWidth(0.15);
        doc.line(x0 + 0.4, y, x0 + width - 0.4, y);
      }
      if (cols > 1 && !m.spanFull) {
        kit.setDraw('line');
        doc.setLineWidth(0.15);
        doc.line(x0 + colW, y - m.rowH, x0 + colW, y);
      }
    });
    drawBox(boxTop, y);
    kit.y = y + 6;
  };

  // ---------------------------------------------------------------- KPI cards
  kit.kpis = (cards) => {
    const n = cards.length;
    const gapX = 4;
    const w = (kit.contentWidth() - gapX * (n - 1)) / n;
    const h = 22;
    kit.need(h + 5);
    cards.forEach((c, i) => {
      const x = MARGIN + i * (w + gapX);
      const [fill, border, num] = theme.tints[c.tone || 'blue'];
      doc.setFillColor(...theme.hex(fill));
      doc.setDrawColor(...theme.hex(border));
      doc.setLineWidth(0.3);
      doc.roundedRect(x, kit.y, w, h, 2.4, 2.4, 'FD');
      const valueSize = kit.width(c.value, 17, 'bold') > w - 8 ? 12 : 17;
      kit.text(c.value, x + 4, kit.y + 9.2, { size: valueSize, weight: 'bold', color: num });
      kit.wrap(c.label, w - 8, 7.5)
        .slice(0, 2)
        .forEach((lab, li) => kit.text(lab, x + 4, kit.y + 14.6 + li * 3.4, { size: 7.5, color: theme.mode === 'bw' ? '#000000' : 'ink' }));
    });
    kit.y += h + 6;
  };

  // ---------------------------------------------------------------- tables
  /**
   * head: ['Name', ...]; body: [[...], ...]; widths: relative weights; align: per-column 'left'|'right'|'center';
   * badgeCols: column indexes drawn as status pills. Header repeats on every page and rows never split across pages.
   */
  kit.table = ({ head, body, widths, align = [], badgeCols = [], fontSize = 8, x = MARGIN, width, totalRow = false }) => {
    const tableW = width || kit.contentWidth();
    const sum = widths.reduce((a, b) => a + b, 0);
    const mm = widths.map((w) => (w / sum) * tableW);
    const padX = 2.6;
    const vPad = fontSize <= 7.8 ? 1.7 : 2.3;
    const prepared = body.map((row) =>
      row.map((cell, ci) => {
        const text = cell === null || cell === undefined || cell === '' ? '-' : safeText(cell);
        if (badgeCols.includes(ci)) return text;
        return kit.wrap(text, mm[ci] - padX * 2 - 0.4, fontSize).join('\n');
      }),
    );
    kit.need(24);
    autoTable(doc, {
      startY: kit.y,
      head: [head.map((h) => safeText(h))],
      body: prepared,
      theme: 'plain',
      tableWidth: tableW,
      margin: { left: x, right: PAGE_W - x - tableW, top: TOP_CONT, bottom: PAGE_H - BOTTOM },
      rowPageBreak: 'avoid',
      showHead: 'everyPage',
      styles: {
        font: FONT_FAMILY,
        fontSize,
        textColor: theme.hex(theme.ink),
        cellPadding: { top: vPad, bottom: vPad, left: padX, right: padX },
        lineWidth: 0,
        overflow: 'linebreak',
        valign: 'middle',
      },
      headStyles: {
        fillColor: theme.hex(theme.headBg),
        textColor: theme.hex(theme.headFg),
        fontStyle: 'bold',
        fontSize: fontSize - 0.2,
        cellPadding: { top: 2.6, bottom: 2.6, left: padX, right: padX },
      },
      alternateRowStyles: { fillColor: theme.hex(theme.zebra) },
      columnStyles: Object.fromEntries(mm.map((w, i) => [i, { cellWidth: w, halign: align[i] || 'left' }])),
      didParseCell: (d) => {
        if (d.section === 'body') {
          if (badgeCols.includes(d.column.index)) {
            d.cell.raw_badge = Array.isArray(d.cell.text) ? d.cell.text.join(' ') : String(d.cell.text);
            d.cell.text = [''];
          }
          if (totalRow && d.row.index === body.length - 1) d.cell.styles.fontStyle = 'bold';
        }
        if (d.section === 'head' && align[d.column.index]) d.cell.styles.halign = align[d.column.index];
      },
      didDrawCell: (d) => {
        if (d.section === 'body') {
          // thin row separator
          doc.setDrawColor(...theme.hex(theme.line));
          doc.setLineWidth(0.12);
          doc.line(d.cell.x, d.cell.y + d.cell.height, d.cell.x + d.cell.width, d.cell.y + d.cell.height);
          if (d.cell.raw_badge && d.cell.raw_badge !== '-') {
            const tone = toneForStatus(d.cell.raw_badge);
            kit.badge(d.cell.raw_badge, d.cell.x + padX - 1, d.cell.y + (d.cell.height - 4.6) / 2, tone, { size: 6.8 });
          }
        }
      },
    });
    kit.y = doc.lastAutoTable.finalY + 6;
  };

  // ---------------------------------------------------------------- charts (vector; B&W uses grey shades + hatching + labels)
  kit.card = (h, draw) => {
    kit.need(h + 3);
    kit.setFill('#FFFFFF');
    kit.setDraw('line');
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, kit.y, kit.contentWidth(), h, 2.4, 2.4, 'S');
    draw({ x: MARGIN, y: kit.y, w: kit.contentWidth(), h });
    kit.y += h + 5;
  };

  const hatch = (box, style, rgb) => {
    // draws pattern lines inside box {x,y,w,h}; the caller has set the clip
    doc.setDrawColor(...rgb);
    doc.setLineWidth(0.22);
    const { x, y, w, h } = box;
    const step = 1.5;
    if (style === 'hatch-fwd' || style === 'cross') for (let k = -h; k < w; k += step) doc.line(x + k, y + h, x + k + h, y);
    if (style === 'hatch-back' || style === 'cross') for (let k = -h; k < w; k += step) doc.line(x + k, y, x + k + h, y + h);
    if (style === 'horizontal') for (let k = step; k < h; k += step) doc.line(x, y + k, x + w, y + k);
    if (style === 'dots') {
      doc.setFillColor(...rgb);
      for (let a = step / 2; a < w; a += step * 1.1) for (let b = step / 2; b < h; b += step * 1.1) doc.circle(x + a, y + b, 0.22, 'F');
    }
  };

  /** Fills a shape (given by a path-drawing fn) with series colour i, with a pattern in B&W. */
  const paintSeries = (i, pathFn, boundsBox) => {
    const col = theme.chart[i % theme.chart.length];
    const pat = theme.patterns[i % theme.patterns.length];
    doc.setFillColor(...theme.hex(col));
    pathFn('F');
    if (pat !== 'solid') {
      doc.saveGraphicsState();
      pathFn(null);
      doc.clip().discardPath();
      hatch(boundsBox, pat, theme.hex(theme.mode === 'bw' ? (i % theme.chart.length < 3 ? '#FFFFFF' : '#222222') : '#FFFFFF'));
      doc.restoreGraphicsState();
    }
    if (theme.mode === 'bw') {
      doc.setDrawColor(40, 40, 40);
      doc.setLineWidth(0.3);
      pathFn('S');
    }
  };

  /** Horizontal bar chart inside a card. items: [{label, value, display?}]. */
  kit.barChart = ({ title, items, valueFormat, seriesIndex = 0, x = MARGIN, width, height }) => {
    const w = width || kit.contentWidth();
    const rows = items.length ? items : [];
    const h = height || 12 + Math.max(1, rows.length) * 8.2;
    const draw = (box) => {
      kit.text(title, box.x + 5, box.y + 7, { size: 8.8, weight: 'semi', color: 'ink' });
      const max = Math.max(1, ...rows.map((r) => r.value));
      const labelW = 38;
      const barX = box.x + 5 + labelW;
      const barMax = box.w - 5 - labelW - 22;
      rows.forEach((r, i) => {
        const by = box.y + 14 + i * 8.2;
        kit.text(kit.wrap(r.label, labelW - 2, 7.5)[0], box.x + 5, by + 2.9, { size: 7.5, color: 'ink' });
        const bw = Math.max(r.value > 0 ? 1.6 : 0.01, (r.value / max) * barMax);
        if (r.value > 0) paintSeries(seriesIndex, (style) => doc.roundedRect(barX, by, bw, 3.8, 1.4, 1.4, style), { x: barX, y: by, w: bw, h: 3.8 });
        kit.text(r.display ?? (valueFormat ? valueFormat(r.value) : String(r.value)), barX + bw + 2, by + 3, { size: 7.5, weight: 'semi', color: 'ink' });
      });
      if (!rows.length) kit.text('No data for this selection', box.x + 5, box.y + 15, { size: 8, color: 'muted' });
    };
    kit.need(h + 3);
    kit.setFill('#FFFFFF');
    kit.setDraw('line');
    doc.setLineWidth(0.3);
    doc.roundedRect(x, kit.y, w, h, 2.4, 2.4, 'S');
    draw({ x, y: kit.y, w, h });
    kit.y += h + 5;
    return h;
  };

  /** Donut + legend inside a card. items: [{label, value}]. total shown in the legend as "Label n (p%)". */
  kit.donutChart = ({ title, items, x = MARGIN, width, height: minHeight = 40 }) => {
    const w = width || kit.contentWidth();
    const height = Math.max(minHeight, 16 + items.length * 5.6);
    const total = items.reduce((a, b) => a + b.value, 0);
    kit.need(height + 3);
    kit.setFill('#FFFFFF');
    kit.setDraw('line');
    doc.setLineWidth(0.3);
    doc.roundedRect(x, kit.y, w, height, 2.4, 2.4, 'S');
    kit.text(title, x + 5, kit.y + 7, { size: 8.8, weight: 'semi', color: 'ink' });
    const cx = x + 20;
    const cy = kit.y + 8 + (height - 8) / 2;
    const R = Math.min(15, (height - 14) / 2);
    const r = R * 0.62;
    if (total <= 0) {
      kit.text('No data', cx - 6, cy, { size: 8, color: 'muted' });
    } else {
      let a0 = -Math.PI / 2;
      items.forEach((it, i) => {
        if (it.value <= 0) return;
        const frac = it.value / total;
        const a1 = a0 + frac * Math.PI * 2 - (frac < 1 ? 0.012 : 0);
        const pts = [];
        const steps = Math.max(4, Math.ceil(frac * 90));
        for (let s = 0; s <= steps; s += 1) {
          const a = a0 + ((a1 - a0) * s) / steps;
          pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
        }
        for (let s = steps; s >= 0; s -= 1) {
          const a = a0 + ((a1 - a0) * s) / steps;
          pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
        const segs = pts.slice(1).map((p, k) => [p[0] - pts[k][0], p[1] - pts[k][1]]);
        paintSeries(
          i,
          (style) => doc.lines(segs, pts[0][0], pts[0][1], [1, 1], style, true),
          { x: cx - R, y: cy - R, w: R * 2, h: R * 2 },
        );
        a0 += frac * Math.PI * 2;
      });
    }
    // legend
    const lx = x + 42;
    const rowH = Math.min(6.2, (height - 12) / Math.max(1, items.length));
    items.forEach((it, i) => {
      const ly = kit.y + 12 + i * rowH;
      paintSeries(i, (style) => doc.rect(lx, ly - 2.6, 3.2, 3.2, style), { x: lx, y: ly - 2.6, w: 3.2, h: 3.2 });
      const pct = total > 0 ? Math.round((it.value / total) * 100) : 0;
      kit.text(`${it.label} ${it.value} (${pct}%)`, lx + 5.5, ly, { size: 7.8, color: 'ink' });
    });
    kit.y += height + 5;
    return height;
  };

  /** Two cards side by side: kit.pair((x,w)=>..., (x,w)=>...). Both draw starting at the same y; y moves past the taller. */
  kit.pair = (leftFn, rightFn) => {
    const gapX = 5;
    const w = (kit.contentWidth() - gapX) / 2;
    const y0 = kit.y;
    const hl = leftFn({ x: MARGIN, width: w });
    kit.y = y0;
    const hr = rightFn({ x: MARGIN + w + gapX, width: w });
    kit.y = y0 + Math.max(hl, hr) + 5;
  };

  // ---------------------------------------------------------------- photo box (35 x 45 mm)
  kit.photoBox = ({ x, y, image, initials, caption = 'Member photo (35 x 45 mm)', w = 35, h = 45 }) => {
    if (image) {
      doc.addImage(image.dataUrl, 'PNG', x, y, w, h, undefined, 'FAST');
      kit.setDraw('line');
      doc.setLineWidth(0.3);
      doc.rect(x, y, w, h, 'S');
    } else {
      doc.setFillColor(...theme.hex(theme.mode === 'bw' ? '#EDEDED' : '#E3E9FA'));
      kit.setDraw('line');
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');
      kit.text(initials || '', x + w / 2, y + h / 2 + 3, { size: 22, weight: 'bold', color: 'primary', align: 'center' });
    }
    kit.text(caption, x + w / 2, y + h + 4, { size: 6.5, color: 'muted', align: 'center' });
  };

  // ---------------------------------------------------------------- signature block
  /**
   * signatories: [{name, title, signature}] (max 2). signatureMode: 'digital' | 'blank'. sealMode: 'print' | 'blank'.
   * Names and titles are always printed under the lines. Nobody configured -> two blank lines "Authorised signatory".
   */
  kit.signatureBlock = async ({ signatories = [], signatureMode = 'blank', sealMode = 'blank', sealImage = '' }) => {
    const grey = theme.mode === 'bw';
    const sigs = signatories.filter((s) => clean(s?.name)).slice(0, 2);
    const slots = sigs.length ? sigs : [{ name: '', title: 'Authorised signatory' }, { name: '', title: 'Authorised signatory' }];
    const sigImages = await Promise.all(
      slots.map((s) => (signatureMode === 'digital' && s.signature ? prepareImage(s.signature, { grey }) : null)),
    );
    const seal = sealMode === 'print' && sealImage ? await prepareImage(sealImage, { grey }) : null;
    const blockH = 46;
    kit.need(blockH + 8);
    kit.section(null, 'Authorisation', { keepWith: blockH + 12 });
    const top = kit.y;
    const lineW = 62;
    const lineY = top + 24; // ~24 mm above the line is clear for a handwritten signature or the image
    const xs = [MARGIN, PAGE_W - MARGIN - lineW];
    slots.forEach((s, i) => {
      const x = xs[i];
      const img = sigImages[i];
      if (img) {
        const maxW = lineW - 8;
        const maxH = 20;
        const ratio = Math.min(maxW / img.width, maxH / img.height);
        const iw = img.width * ratio;
        const ih = img.height * ratio;
        doc.addImage(img.dataUrl, 'PNG', x + (lineW - iw) / 2, lineY - ih - 1, iw, ih, undefined, 'FAST');
      }
      kit.setDraw('ink');
      doc.setLineWidth(0.3);
      doc.line(x, lineY, x + lineW, lineY);
      if (s.name) kit.text(s.name, x, lineY + 5, { size: 8.8, weight: 'bold' });
      const titleLines = kit.wrap(s.title || (s.name ? '' : 'Authorised signatory'), lineW, 7.8);
      titleLines.slice(0, 2).forEach((l, k) => kit.text(l, x, lineY + (s.name ? 9.2 : 5) + k * 3.6, { size: 7.8, color: 'muted' }));
    });
    // seal between the two signatures, never overlapping text
    const sealD = 24;
    const scx = PAGE_W / 2;
    const scy = lineY - sealD / 2 + 4;
    if (seal) {
      const ratio = Math.min(sealD / seal.width, sealD / seal.height);
      doc.addImage(seal.dataUrl, 'PNG', scx - (seal.width * ratio) / 2, scy - (seal.height * ratio) / 2, seal.width * ratio, seal.height * ratio, undefined, 'FAST');
    } else {
      kit.setDraw('faint');
      doc.setLineWidth(0.25);
      doc.circle(scx, scy, sealD / 2, 'S');
    }
    kit.text('Official seal', scx, scy + sealD / 2 + 4.2, { size: 7, color: 'muted', align: 'center' });
    kit.y = top + blockH;
  };

  // ---------------------------------------------------------------- finish: footer on every page, returns bytes
  kit.finish = () => {
    const pages = doc.getNumberOfPages();
    const short = clean(cfg.chamber?.shortName) || 'SCCI';
    for (let p = 1; p <= pages; p += 1) {
      doc.setPage(p);
      kit.setDraw('line');
      doc.setLineWidth(0.2);
      doc.line(MARGIN, PAGE_H - 13, PAGE_W - MARGIN, PAGE_H - 13);
      kit.text(`${short}  |  ${cfg.reportName}  |  Confidential`, MARGIN, PAGE_H - 8.6, { size: 7, color: 'muted' });
      kit.text(`Page ${p} of ${pages}`, PAGE_W - MARGIN, PAGE_H - 8.6, { size: 7, color: 'muted', align: 'right' });
    }
    return doc.output('arraybuffer');
  };

  return kit;
}

export const standardMeta = ({ generatedAt, generatedBy, extra = [] }) => [
  `Generated ${fmtDateTime(generatedAt)}`,
  generatedBy ? `By ${generatedBy}` : '',
  ...extra,
].filter(Boolean);
