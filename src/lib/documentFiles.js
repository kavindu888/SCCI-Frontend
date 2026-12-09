// P4c-1: the upload rule for membership documents, same as the API (Services/DocumentFiles.cs):
// scanned PDF or a PNG/JPG/JPEG image, at most 10 MB (the photo: PNG or JPG). No OCR, no templates.

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_ACCEPT = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';
export const PHOTO_ACCEPT = '.png,.jpg,.jpeg,image/png,image/jpeg';

const DOC_TYPES = { 'application/pdf': 'PDF', 'image/png': 'PNG', 'image/jpeg': 'JPG' };
const EXTENSIONS = { pdf: 'PDF', png: 'PNG', jpg: 'JPG', jpeg: 'JPG' };

export function formatBytes(bytes) {
  if (bytes == null || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const kindOf = (file) => DOC_TYPES[file.type] ?? EXTENSIONS[(file.name.split('.').pop() || '').toLowerCase()] ?? null;

/** Null when the file is accepted, else the message to show. */
export function checkDocumentFile(file, { what = 'The file', photo = false } = {}) {
  if (!file) return `${what}: choose a file.`;
  const kind = kindOf(file);
  const allowed = photo ? ['PNG', 'JPG'] : ['PDF', 'PNG', 'JPG'];
  const kinds = photo ? 'PNG or JPG image' : 'PDF, PNG or JPG file';
  if (!kind || !allowed.includes(kind)) {
    return `${what} must be a ${kinds} (up to 10 MB). "${file.name}" is not accepted.`;
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return `${what} is larger than 10 MB (${formatBytes(file.size)}). Upload a ${kinds} of at most 10 MB.`;
  }
  return null;
}

export function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** { name, type, size } of a stored document (a data URL plus its stored file name). */
export function describeDocument(dataUrl, name) {
  if (!dataUrl) return null;
  if (!dataUrl.startsWith('data:')) {
    const ext = (dataUrl.split('.').pop() || '').toLowerCase();
    return { name: name || dataUrl, type: EXTENSIONS[ext] || 'File', size: null, sizeLabel: '' };
  }
  const mime = dataUrl.slice(5, dataUrl.indexOf(';'));
  const payload = dataUrl.length - dataUrl.indexOf(',') - 1;
  const padding = dataUrl.endsWith('==') ? 2 : dataUrl.endsWith('=') ? 1 : 0;
  const size = Math.max(0, Math.floor((payload * 3) / 4) - padding);
  return { name: name || 'Uploaded file', type: DOC_TYPES[mime] || mime || 'File', size, sizeLabel: formatBytes(size), mime };
}

/** "name · PDF · 120.4 KB" */
export const documentLine = (info) => (info ? [info.name, info.type, info.sizeLabel].filter(Boolean).join(' · ') : '');

/** Downloads a stored file (data URL or link) as "<title>.<ext>". */
export function downloadDocument(doc) {
  if (!doc) return;
  const url = doc.url || doc.previewUrl || doc.fileData || doc.documentUrl || doc.fileReference || '';
  const title = String(doc.title || doc.fileName || 'Document').replace(/\s+/g, '_');
  if (!url) return;
  let href = url;
  let ext = '';
  if (url.startsWith('data:')) {
    const declared = url.slice(5, url.indexOf(';'));
    // SEC-R1: never build a blob with a caller-declared type such as text/html (a blob URL shares this site's origin).
    const mime = /^(application\/pdf|image\/(png|jpe?g|webp))$/i.test(declared) ? declared : 'application/octet-stream';
    ext = mime.includes('pdf') ? '.pdf' : mime.includes('jpeg') ? '.jpg' : mime.includes('png') ? '.png' : '';
    const bytes = atob(url.slice(url.indexOf(',') + 1));
    const arr = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i += 1) arr[i] = bytes.charCodeAt(i);
    href = URL.createObjectURL(new Blob([arr], { type: mime }));
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
  const a = document.createElement('a');
  a.href = href;
  a.download = /\.[a-z0-9]{2,4}$/i.test(title) ? title : `${title}${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
