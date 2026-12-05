/* ==========================================================================
   exporters.js — PNG / JPG / PDF / ZIP export, all in the browser
   No libraries: a small PDF writer (one JPEG per page) and a store-only ZIP.
   ========================================================================== */

/* ---------- canvas -> blob ---------- */

export function canvasToBlob(canvas, type = 'image/png', quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas export failed'))), type, quality);
  });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- CRC32 (ZIP) ---------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/* ---------- ZIP (store, no compression) ---------- */

function dosDateTime(date) {
  const time = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((date.getSeconds() / 2) & 0x1f);
  const day = (((date.getFullYear() - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
  return { time, day };
}

/**
 * Build a ZIP from [{ name, data: Uint8Array }].
 */
export function buildZip(entries, date = new Date()) {
  const enc = new TextEncoder();
  const { time, day } = dosDateTime(date);
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, time, true);
    lv.setUint16(12, day, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    locals.push(local, entry.data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, day, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centrals.push(central);

    offset += local.length + size;
  }

  const centralSize = centrals.reduce((sum, c) => sum + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...locals, ...centrals, end], { type: 'application/zip' });
}

/* ---------- PDF ---------- */

const PAGE_POINTS = { a4: [595.28, 841.89], a5: [419.53, 595.28] };

function pdfText(str) {
  return '(' + String(str).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ')';
}

function pad10(n) {
  return String(n).padStart(10, '0');
}

/**
 * Build a PDF where every page is a full-bleed JPEG image.
 * @param {HTMLCanvasElement[]} canvases
 * @param {{pageSize?: 'a4'|'a5', title?: string}} meta
 */
export async function buildPdf(canvases, meta = {}) {
  const [pw, ph0] = PAGE_POINTS[meta.pageSize] || PAGE_POINTS.a4;
  const ph = meta.ratio ? pw * meta.ratio : ph0;
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;

  const pushBytes = (bytes) => {
    const arr = typeof bytes === 'string' ? enc.encode(bytes) : bytes;
    chunks.push(arr);
    length += arr.length;
  };
  const beginObject = (num) => {
    offsets[num] = length;
    pushBytes(`${num} 0 obj\n`);
  };
  const endObject = () => pushBytes('endobj\n');

  // header with binary marker
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const pageCount = canvases.length;
  const pageNums = [];
  const contentNums = [];
  const imageNums = [];
  for (let i = 0; i < pageCount; i++) {
    pageNums.push(4 + i * 3);
    contentNums.push(5 + i * 3);
    imageNums.push(6 + i * 3);
  }

  // 1: catalog
  beginObject(1);
  pushBytes('<< /Type /Catalog /Pages 2 0 R >>\n');
  endObject();

  // 2: page tree
  beginObject(2);
  pushBytes(`<< /Type /Pages /Count ${pageCount} /Kids [${pageNums.map((n) => `${n} 0 R`).join(' ')}] >>\n`);
  endObject();

  // 3: document info
  beginObject(3);
  pushBytes(`<< /Title ${pdfText(meta.title || 'Khatty document')} /Producer (Khatty) /Creator (Khatty) >>\n`);
  endObject();

  const jpegs = [];
  for (const canvas of canvases) {
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.93);
    jpegs.push(new Uint8Array(await blob.arrayBuffer()));
  }

  for (let i = 0; i < pageCount; i++) {
    const canvas = canvases[i];
    const jpeg = jpegs[i];
    const content = `q ${pw.toFixed(2)} 0 0 ${ph.toFixed(2)} 0 0 cm /Im0 Do Q\n`;

    beginObject(pageNums[i]);
    pushBytes(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw.toFixed(2)} ${ph.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 ${imageNums[i]} 0 R >> >> /Contents ${contentNums[i]} 0 R >>\n`
    );
    endObject();

    beginObject(contentNums[i]);
    pushBytes(`<< /Length ${content.length} >>\nstream\n`);
    pushBytes(content);
    pushBytes('endstream\n');
    endObject();

    beginObject(imageNums[i]);
    pushBytes(
      `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
    );
    pushBytes(jpeg);
    pushBytes('\nendstream\n');
    endObject();
  }

  const xrefStart = length;
  const total = 3 + pageCount * 3;
  let xref = `xref\n0 ${total + 1}\n0000000000 65535 f \n`;
  for (let n = 1; n <= total; n++) xref += `${pad10(offsets[n] || 0)} 00000 n \n`;
  pushBytes(xref);
  pushBytes(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}

/* ---------- helpers ---------- */

export function timestamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}`;
}

export function safeName(name, fallback = 'khatty') {
  const cleaned = String(name || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return cleaned || fallback;
}

