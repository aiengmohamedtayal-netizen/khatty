/* ==========================================================================
   renderer.js — lays text out on paper and draws it as handwriting
   Pure canvas, no dependencies. Deterministic: the same text + settings
   always produce the same page (seeded randomness), so the preview and the
   downloaded file match.
   ========================================================================== */

/* ---------- catalogues ---------- */

export const FONTS = [
  // Arabic hands
  { id: 'ruqaa', label: 'رقعة عربية', family: '"Aref Ruqaa", serif', script: 'ar', lh: 1.12 },
  { id: 'ruqaa-ink', label: 'رقعة بالحبر', family: '"Aref Ruqaa Ink", serif', script: 'ar', lh: 1.12 },
  { id: 'nastaliq', label: 'نستعليق', family: '"Noto Nastaliq Urdu", serif', script: 'ar', lh: 1.5 },
  { id: 'marhey', label: 'خط مرح', family: '"Marhey", cursive', script: 'ar', lh: 1.22 },
  { id: 'lateef', label: 'خط لطيف', family: '"Lateef", serif', script: 'ar', lh: 1.18 },
  { id: 'scheherazade', label: 'خط شهرزاد', family: '"Scheherazade New", serif', script: 'ar', lh: 1.24 },
  // Latin hands
  { id: 'caveat', label: 'Caveat', family: '"Caveat", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'patrick', label: 'Patrick Hand', family: '"Patrick Hand", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'indie', label: 'Indie Flower', family: '"Indie Flower", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'kalam', label: 'Kalam', family: '"Kalam", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'architects', label: 'Architects Daughter', family: '"Architects Daughter", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'shadows', label: 'Shadows Into Light', family: '"Shadows Into Light", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'gloria', label: 'Gloria Hallelujah', family: '"Gloria Hallelujah", cursive', script: 'en', lh: 1.0, width: 1.0 },
  { id: 'gochi', label: 'Gochi Hand', family: '"Gochi Hand", cursive', script: 'en', lh: 1.0, width: 1.0 }
];

export const INKS = [
  { id: 'blue', label: 'أزرق', value: '#1f3f8f' },
  { id: 'black', label: 'أسود', value: '#1a1a1a' },
  { id: 'navy', label: 'كحلي', value: '#12224a' },
  { id: 'green', label: 'أخضر', value: '#14532d' },
  { id: 'red', label: 'أحمر', value: '#8e1f1f' },
  { id: 'purple', label: 'بنفسجي', value: '#4a2a7a' },
  { id: 'pencil', label: 'رصاص', value: '#4a4f57' }
];

export const PAPERS = [
  { id: 'ruled', label: 'مسطر' },
  { id: 'spiral', label: 'حلزوني' },
  { id: 'grid', label: 'مربعات' },
  { id: 'blank', label: 'سادة' },
  { id: 'exam', label: 'امتحان' },
  { id: 'aged', label: 'قديم' }
];

export const PAGE_SIZES = {
  a4: { w: 794, h: 1123, label: 'A4' },
  a5: { w: 559, h: 794, label: 'A5' }
};

export const DEFAULT_OPTIONS = {
  fontId: 'ruqaa',
  fontSize: 30,
  lineSpacing: 1.62,
  margin: 64,
  ink: 'blue',
  paper: 'ruled',
  realism: 1,
  bold: false,
  underline: false,
  align: 'right',
  pageSize: 'a4'
};

/* ---------- small utils ---------- */

const AR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LATIN_RE = /[A-Za-z\u00C0-\u024F]/;

export const hasArabic = (s) => AR_RE.test(s);
export const hasLatin = (s) => LATIN_RE.test(s);

export function lineDirection(text) {
  const ar = hasArabic(text);
  const la = hasLatin(text);
  if (ar && la) return 'mixed';
  if (ar) return 'rtl';
  return 'ltr';
}

/** Small deterministic PRNG so a page always renders the same way. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const REALISM = [
  { jx: 0.2, jy: 0.3, rot: 0.1, alpha: 0.03, slant: 0.006, adv: 0.0, sc: 0.005, line: 0.25, bleed: 0 },
  { jx: 1.0, jy: 1.1, rot: 0.95, alpha: 0.11, slant: 0.03, adv: 0.55, sc: 0.022, line: 0.9, bleed: 1 },
  { jx: 2.0, jy: 1.9, rot: 1.9, alpha: 0.19, slant: 0.055, adv: 1.3, sc: 0.04, line: 1.7, bleed: 1 }
];

/* ---------- measuring ---------- */

let measureCtx = null;
function getMeasureCtx() {
  if (!measureCtx) {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    measureCtx = c.getContext('2d');
  }
  return measureCtx;
}

export function getFont(opts) {
  return FONTS.find((f) => f.id === opts.fontId) || FONTS[0];
}

function fontSpec(opts) {
  const f = getFont(opts);
  const weight = opts.bold ? '700' : '400';
  return `${weight} ${opts.fontSize}px ${f.family}`;
}

function measure(text, opts) {
  const ctx = getMeasureCtx();
  ctx.font = fontSpec(opts);
  return ctx.measureText(text).width;
}

/* ---------- layout ---------- */

export function computeMetrics(opts) {
  const page = PAGE_SIZES[opts.pageSize] || PAGE_SIZES.a4;
  const font = getFont(opts);
  const lh = Math.round(opts.fontSize * opts.lineSpacing * font.lh);
  const header = opts.paper === 'exam' ? Math.round(opts.fontSize * 3.4) : 0;
  const top = opts.margin + header;
  const firstBaseline = top + Math.round(lh * 0.82);
  const bottom = opts.margin;
  const capacity = Math.max(1, Math.floor((page.h - bottom - firstBaseline) / lh) + 1);
  return { pageW: page.w, pageH: page.h, lh, top, firstBaseline, bottom, capacity, margin: opts.margin };
}

/** Split text into pages of lines that fit the content width. */
export function layoutText(text, opts) {
  const m = computeMetrics(opts);
  const contentW = m.pageW - opts.margin * 2;
  const paragraphs = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { lines.push(''); continue; }

    let current = '';
    for (let word of words) {
      // a single word wider than the page: hard-break it
      while (measure(word, opts) > contentW && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && measure(word.slice(0, cut), opts) > contentW) cut--;
        const head = word.slice(0, cut);
        if (current) { lines.push(current); current = ''; }
        lines.push(head);
        word = word.slice(cut);
      }
      const candidate = current ? current + ' ' + word : word;
      if (measure(candidate, opts) <= contentW) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  const pages = [];
  for (let i = 0; i < lines.length; i += m.capacity) {
    pages.push(lines.slice(i, i + m.capacity));
  }
  if (!pages.length) pages.push(['']);
  return { pages, metrics: m, lines };
}

/* ---------- paper ---------- */

function noise(ctx, w, h, amount, seed) {
  const rnd = mulberry32(seed);
  const dots = Math.round((w * h) / 900) * amount;
  ctx.save();
  for (let i = 0; i < dots; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const a = rnd() * 0.05;
    ctx.fillStyle = `rgba(90,75,50,${a})`;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.restore();
}

function ruledLines(ctx, m, color, width, startX = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  for (let i = 0; i < m.capacity; i++) {
    const y = Math.round(m.firstBaseline + i * m.lh + m.lh * 0.24) + 0.5;
    if (y > m.pageH - m.bottom + 6) break;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(m.pageW, y);
    ctx.stroke();
  }
  ctx.restore();
}

function marginLine(ctx, m, color) {
  const x = Math.round(m.margin - 18) + 0.5;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, m.top * 0.35);
  ctx.lineTo(x, m.pageH - m.bottom * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawPaper(ctx, opts, m, seed) {
  const { pageW: W, pageH: H } = m;

  // base sheet
  const base = opts.paper === 'aged' ? '#f7ecd2' : '#fffdf7';
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  if (opts.paper === 'aged') {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.15, W * 0.5, H * 0.5, W * 0.95);
    g.addColorStop(0, 'rgba(255,248,228,0.9)');
    g.addColorStop(1, 'rgba(196,166,110,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const rnd = mulberry32(seed ^ 0x9e37);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 90;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(150,120,70,${0.03 + rnd() * 0.05})`);
      rg.addColorStop(1, 'rgba(150,120,70,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (opts.paper === 'grid') {
    const step = 18.9; // 5 mm at 96 dpi
    ctx.save();
    ctx.strokeStyle = 'rgba(140,170,205,0.45)';
    ctx.lineWidth = 1;
    for (let x = step; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H); ctx.stroke();
    }
    for (let y = step; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); ctx.stroke();
    }
    ctx.restore();
  }

  if (opts.paper === 'ruled' || opts.paper === 'spiral') {
    ruledLines(ctx, m, 'rgba(150,180,215,0.75)', 1, opts.paper === 'spiral' ? 50 : 0);
    marginLine(ctx, m, 'rgba(224,140,140,0.7)');
  }

  if (opts.paper === 'exam') {
    // header block
    const pad = opts.margin;
    const boxTop = Math.round(opts.margin * 0.55);
    const boxH = Math.round(m.top - boxTop - opts.margin * 0.35);
    ctx.save();
    ctx.strokeStyle = 'rgba(90,110,140,0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad, boxTop, W - pad * 2, boxH);
    ctx.beginPath();
    ctx.moveTo(W * 0.52, boxTop);
    ctx.lineTo(W * 0.52, boxTop + boxH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W * 0.52, boxTop + boxH / 2);
    ctx.lineTo(W - pad, boxTop + boxH / 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(60,80,110,0.85)';
    ctx.font = `600 ${Math.round(opts.fontSize * 0.62)}px "Cairo", sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('الاسم:', W - pad - 10, boxTop + boxH / 4);
    ctx.fillText('المادة:', W - pad - 10, boxTop + boxH * 0.75);
    ctx.textAlign = 'left';
    ctx.fillText('التاريخ:', W * 0.52 + 10, boxTop + boxH / 4);
    ctx.fillText('الدرجة:', W * 0.52 + 10, boxTop + boxH * 0.75);
    ctx.restore();
    ruledLines(ctx, m, 'rgba(150,180,215,0.7)', 1);
  }

  if (opts.paper === 'spiral') {
    // punch holes + wire binding on the binding edge (right side for RTL feel on left)
    const holeX = 26;
    const holes = Math.max(6, Math.round(H / 78));
    const step = (H - 80) / (holes - 1);
    ctx.save();
    for (let i = 0; i < holes; i++) {
      const y = 40 + i * step;
      ctx.fillStyle = 'rgba(120,110,95,0.16)';
      ctx.beginPath();
      ctx.arc(holeX, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbf8f0';
      ctx.beginPath();
      ctx.arc(holeX, y, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,120,130,0.65)';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(holeX + 1, y, 10.5, 6.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    // edge shading
    const g = ctx.createLinearGradient(0, 0, 46, 0);
    g.addColorStop(0, 'rgba(120,105,80,0.14)');
    g.addColorStop(1, 'rgba(120,105,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 46, H);
  }

  if (opts.paper !== 'aged') noise(ctx, W, H, opts.paper === 'blank' ? 0.35 : 0.7, seed);

  // soft edge shadow inside the sheet
  const edge = ctx.createLinearGradient(W - 22, 0, W, 0);
  edge.addColorStop(0, 'rgba(120,105,80,0)');
  edge.addColorStop(1, 'rgba(120,105,80,0.07)');
  ctx.fillStyle = edge;
  ctx.fillRect(W - 22, 0, 22, H);
}

/* ---------- handwriting ---------- */

function drawWord(ctx, word, x, y, opts, R, rnd, ink, dir = 'ltr') {
  const jx = (rnd() * 2 - 1) * R.jx;
  const jy = (rnd() * 2 - 1) * R.jy;
  const rot = (rnd() * 2 - 1) * (R.rot * Math.PI) / 180;
  const alpha = 1 - rnd() * R.alpha;
  const sc = 1 + (rnd() * 2 - 1) * (R.sc || 0);

  ctx.save();
  ctx.translate(x + jx, y + jy);
  if (rot) ctx.rotate(rot);
  if (sc !== 1) ctx.scale(sc, sc);
  if (R.slant) ctx.transform(1, 0, -R.slant, 1, 0, 0);
  ctx.fillStyle = ink;
  ctx.direction = dir === 'rtl' ? 'rtl' : 'ltr';
  ctx.globalAlpha = alpha;
  if (R.bleed) {
    // ink soaking into the paper: a soft second pass under the crisp one
    ctx.filter = 'blur(0.35px)';
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillText(word, 0.2, 0.15);
    ctx.filter = 'none';
    ctx.globalAlpha = alpha;
  }
  ctx.fillText(word, 0, 0);
  ctx.restore();
}

function drawWordByWord(ctx, text, baselineY, opts, R, rnd, ink) {
  const dir = lineDirection(text);
  const m = computeMetrics(opts);
  const spaceW = measure(' ', opts);
  const words = text.split(' ').filter((w, i, arr) => !(w === '' && i === arr.length - 1));

  if (dir === 'mixed') {
    // keep the browser's own bidi shaping: draw the whole line, jittered as a unit
    const w = measure(text, opts);
    let x = opts.margin;
    if (opts.align === 'right') x = m.pageW - opts.margin - w;
    else if (opts.align === 'center') x = (m.pageW - w) / 2;
    drawWord(ctx, text, x, baselineY, opts, R, rnd, ink, hasArabic(text) ? 'rtl' : 'ltr');
    return w;
  }

  const widths = words.map((w) => measure(w, opts));
  const total = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1);
  let cursor = opts.margin;
  if (opts.align === 'right') cursor = m.pageW - opts.margin - total;
  else if (opts.align === 'center') cursor = (m.pageW - total) / 2;

  const units = dir === 'rtl' ? words.slice().reverse() : words;
  const unitWidths = dir === 'rtl' ? widths.slice().reverse() : widths;

  for (let i = 0; i < units.length; i++) {
    const w = unitWidths[i];
    const advance = R.adv ? (rnd() * 2 - 1) * R.adv : 0;
    if (dir === 'ltr' && R.jx > 0.2 && w > 0) {
      drawCharByChar(ctx, units[i], cursor, baselineY, opts, R, rnd, ink);
    } else {
      drawWord(ctx, units[i], cursor, baselineY, opts, R, rnd, ink, dir === 'rtl' ? 'rtl' : 'ltr');
    }
    cursor += w + spaceW + advance;
  }
  return total;
}

function drawCharByChar(ctx, text, x, y, opts, R, rnd, ink) {
  const mctx = getMeasureCtx();
  mctx.font = fontSpec(opts);
  let cursor = x;
  for (const ch of text) {
    const w = mctx.measureText(ch).width;
    if (ch !== ' ') drawWord(ctx, ch, cursor, y, opts, R, rnd, ink);
    cursor += w + (R.adv ? (rnd() * 2 - 1) * R.adv * 0.35 : 0);
  }
}

function drawUnderline(ctx, startX, width, y, opts, R, rnd, ink) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  const step = 14;
  for (let x = 0; x <= width; x += step) {
    const yy = y + (rnd() * 2 - 1) * (R.jy + 0.3);
    if (x === 0) ctx.moveTo(startX, yy);
    else ctx.lineTo(startX + x, yy);
  }
  ctx.stroke();
  ctx.restore();
}

/* ---------- public render ---------- */

/**
 * Draw one laid-out page onto a 2D context.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string[]} lines
 * @param {object} opts  see DEFAULT_OPTIONS
 * @param {number} scale pixel scale (1 = 96 dpi)
 * @param {number} pageIndex used for the deterministic seed
 */
export function drawPage(ctx, lines, opts, scale = 1, pageIndex = 0) {
  const m = computeMetrics(opts);
  const ink = (INKS.find((i) => i.id === opts.ink) || INKS[0]).value;
  const R = REALISM[opts.realism] || REALISM[1];
  const seed = hashString(String(opts.fontId) + '|' + opts.paper + '|' + pageIndex + '|' + lines.join('\n'));

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, m.pageW, m.pageH);

  drawPaper(ctx, opts, m, seed);

  ctx.font = fontSpec(opts);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const rnd = mulberry32(seed);
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i];
    if (!text || !text.trim()) continue;
    const y = m.firstBaseline + i * m.lh;
    const drift = (rnd() * 2 - 1) * (R.line || 0);
    const tilt = (rnd() * 2 - 1) * 0.004 * (opts.realism + 0.4);

    ctx.save();
    ctx.translate(0, y + drift);
    if (tilt) ctx.rotate(tilt);
    const width = drawWordByWord(ctx, text, 0, opts, R, rnd, ink);
    if (opts.underline) {
      let startX = opts.margin;
      if (opts.align === 'right') startX = m.pageW - opts.margin - width;
      else if (opts.align === 'center') startX = (m.pageW - width) / 2;
      drawUnderline(ctx, startX, width, opts.fontSize * 0.22, opts, R, rnd, ink);
    }
    ctx.restore();
  }

  ctx.restore();
  return m;
}

/** Render one page to a fresh canvas at the given scale. */
export function renderPageCanvas(lines, opts, scale = 2, pageIndex = 0) {
  const m = computeMetrics(opts);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(m.pageW * scale);
  canvas.height = Math.round(m.pageH * scale);
  const ctx = canvas.getContext('2d');
  drawPage(ctx, lines, opts, scale, pageIndex);
  return canvas;
}

/** Small paper thumbnail used by the paper picker. */
export function renderPaperThumb(canvas, paperId, ink = '#1f3f8f') {
  const w = canvas.width || 120;
  const h = canvas.height || 68;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = paperId === 'aged' ? '#f7ecd2' : '#fffdf7';
  ctx.fillRect(0, 0, w, h);

  if (paperId === 'grid') {
    ctx.strokeStyle = 'rgba(140,170,205,0.5)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 9) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 9) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke();
    }
  }

  if (paperId === 'ruled' || paperId === 'spiral') {
    ctx.strokeStyle = 'rgba(150,180,215,0.8)';
    ctx.lineWidth = 1;
    for (let y = 12; y < h; y += 11) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(224,140,140,0.8)';
    ctx.beginPath(); ctx.moveTo(w - 18, 0); ctx.lineTo(w - 18, h); ctx.stroke();
  }

  if (paperId === 'spiral') {
    for (let y = 9; y < h; y += 12) {
      ctx.fillStyle = 'rgba(120,110,95,0.18)';
      ctx.beginPath(); ctx.arc(9, y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,120,130,0.7)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(9, y, 5.5, 3.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  if (paperId === 'exam') {
    ctx.strokeStyle = 'rgba(90,110,140,0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 6, w - 16, 18);
    ctx.beginPath(); ctx.moveTo(w * 0.45, 6); ctx.lineTo(w * 0.45, 24); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,180,215,0.8)';
    for (let y = 34; y < h; y += 11) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke();
    }
  }

  if (paperId === 'aged') {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.8);
    g.addColorStop(0, 'rgba(255,250,235,0.85)');
    g.addColorStop(1, 'rgba(190,160,105,0.4)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // a hint of ink so the swatch reads as paper with writing
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 3; i++) {
    const y = 17 + i * 14;
    ctx.beginPath();
    ctx.moveTo(w - 24, y);
    ctx.lineTo(26 + i * 10, y + (i % 2 ? 1 : -1));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
