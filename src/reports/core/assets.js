// Lazy report assets: static TTF fonts and the real SCCI logo. Loaded only when a report is built (the report dialog
// opens), never at app start, so they add nothing to the main bundle.
import ceybaseUrl from '@/assets/brand/ceybase-logo-2x.png?url';
import fontRegularUrl from '../fonts/PlusJakartaSans-400.ttf?url';
import fontSemiUrl from '../fonts/PlusJakartaSans-600.ttf?url';
import fontBoldUrl from '../fonts/PlusJakartaSans-700.ttf?url';
const logoColourUrl = `${import.meta.env.BASE_URL}brand/scci-logo-report.png`;
const logoBwUrl = `${import.meta.env.BASE_URL}brand/scci-logo-report-bw.png`;

export const FONT_FAMILY = 'PlusJakartaSans';
export const FONT_SEMI = 'PlusJakartaSansSemi';

const cache = new Map();
const memo = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn().catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};

async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load report asset ${url} (${res.status})`);
  return res.arrayBuffer();
}

const toBinaryString = (buf) => {
  const bytes = new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return out;
};

export const loadFontFiles = () =>
  memo('fonts', async () => {
    const [regular, semi, bold] = await Promise.all([fontRegularUrl, fontSemiUrl, fontBoldUrl].map(fetchBuffer));
    return { regular, semi, bold };
  });

/** Registers the static TrueType fonts in a jsPDF document: regular, bold and a separate semibold family. */
export async function registerPdfFonts(doc) {
  const f = await loadFontFiles();
  doc.addFileToVFS('PlusJakartaSans-400.ttf', toBinaryString(f.regular));
  doc.addFont('PlusJakartaSans-400.ttf', FONT_FAMILY, 'normal');
  doc.addFileToVFS('PlusJakartaSans-700.ttf', toBinaryString(f.bold));
  doc.addFont('PlusJakartaSans-700.ttf', FONT_FAMILY, 'bold');
  doc.addFileToVFS('PlusJakartaSans-600.ttf', toBinaryString(f.semi));
  doc.addFont('PlusJakartaSans-600.ttf', FONT_SEMI, 'normal');
}

/** The real SCCI logo as bytes + pixel size, in colour or greyscale. */
export const loadLogo = (mode = 'colour') =>
  memo(`logo-${mode}`, async () => {
    const buffer = await fetchBuffer(mode === 'bw' ? logoBwUrl : logoColourUrl);
    const blob = new Blob([buffer], { type: 'image/png' });
    const bitmap = await createImageBitmap(blob);
    const bytes = new Uint8Array(buffer);
    let b64 = '';
    for (let i = 0; i < bytes.length; i += 0x8000) b64 += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { dataUrl: `data:image/png;base64,${btoa(b64)}`, buffer, width: bitmap.width, height: bitmap.height };
  });

/** The Ceybase IT logo (PNG data URL + pixel size) for the PDF footer. Null when it cannot be loaded: the footer then has the text only. */
export const loadCeybase = () =>
  memo('ceybase-logo', async () => {
    try {
      const buffer = await fetchBuffer(ceybaseUrl);
      const bitmap = await createImageBitmap(new Blob([buffer], { type: 'image/png' }));
      const bytes = new Uint8Array(buffer);
      let b64 = '';
      for (let i = 0; i < bytes.length; i += 0x8000) b64 += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { dataUrl: `data:image/png;base64,${btoa(b64)}`, width: bitmap.width, height: bitmap.height };
    } catch {
      return null;
    }
  });

/** Pixel size of any image data URL / URL. */
export async function imageSize(src) {
  const img = new Image();
  img.decoding = 'async';
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('image unreadable'));
    img.src = src;
  });
  return { width: img.naturalWidth, height: img.naturalHeight };
}

/** Any uploaded image (signature, seal, photo) as a PNG data URL, optionally greyscale, plus its size. Null when unreadable. */
export async function prepareImage(src, { grey = false, maxPx = 900, aspect = 0 } = {}) {
  if (!src) return null;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = src;
    });
    // aspect (width / height) > 0 centre-crops the image to that ratio (a passport photo box), otherwise it is kept whole
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (aspect > 0) {
      if (sw / sh > aspect) {
        const nw = sh * aspect;
        sx = (sw - nw) / 2;
        sw = nw;
      } else {
        const nh = sw / aspect;
        sy = (sh - nh) / 2;
        sh = nh;
      }
    }
    const scale = Math.min(1, maxPx / Math.max(sw, sh));
    const w = Math.max(1, Math.round(sw * scale));
    const h = Math.max(1, Math.round(sh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    if (grey) {
      const d = ctx.getImageData(0, 0, w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const g = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2];
        d.data[i] = d.data[i + 1] = d.data[i + 2] = g;
      }
      ctx.putImageData(d, 0, 0);
    }
    return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
  } catch {
    return null;
  }
}
