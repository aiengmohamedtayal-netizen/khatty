/* ==========================================================================
   renderer.js  (Khatty v2)
   Lays rich text out on a sheet and draws it as handwriting on canvas.
   Everything is procedural: paper, notebooks, desks, spirals, shadows.
   The same document + settings always draw the same page (seeded), so the
   preview and the downloaded files match.
   ========================================================================== */

/* ---------- catalogues ---------- */

// k = size multiplier so different faces look the same size at the same slider value
// lhk = natural line-height ratio of the face
const L = (id, name, k = 1, lhk = 1.0) => ({ id, name, family: `"${name}"`, script: 'lt', k, lhk });
const A = (id, name, k = 1, lhk = 1.2) => ({ id, name, family: `"${name}"`, script: 'ar', k, lhk });

export const FONTS = [
  L('reenie', 'Reenie Beanie', 1.25, 0.95),
  L('caveat', 'Caveat', 1.05, 0.95),
  L('nothing', 'Nothing You Could Do', 0.95, 1.0),
  L('homemade', 'Homemade Apple', 0.72, 1.25),
  L('belle', 'La Belle Aurore', 0.9, 1.1),
  L('fuggles', 'Fuggles', 0.95, 1.3),
  L('dawning', 'Dawning of a New Day', 1.0, 1.0),
  L('patrick', 'Patrick Hand', 1.0, 1.0),
  L('indie', 'Indie Flower', 0.95, 1.0),
  L('kalam', 'Kalam', 0.95, 1.05),
  L('architects', 'Architects Daughter', 0.9, 1.0),
  L('shadows', 'Shadows Into Light', 1.05, 1.0),
  L('shadows2', 'Shadows Into Light Two', 1.05, 1.0),
  L('gloria', 'Gloria Hallelujah', 0.82, 1.1),
  L('gochi', 'Gochi Hand', 0.95, 1.0),
  L('covered', 'Covered By Your Grace', 1.1, 1.0),
  L('rocksalt', 'Rock Salt', 0.62, 1.4),
  L('marker', 'Permanent Marker', 0.8, 1.1),
  L('schoolbell', 'Schoolbell', 0.95, 1.0),
  L('handlee', 'Handlee', 0.95, 1.0),
  L('shortstack', 'Short Stack', 0.85, 1.05),
  L('justanother', 'Just Another Hand', 1.35, 0.9),
  L('sue', 'Sue Ellen Francisco', 1.3, 0.9),
  L('waiting', 'Waiting for the Sunrise', 1.0, 1.0),
  L('zeyada', 'Zeyada', 1.25, 0.95),
  L('rainbow', 'Over the Rainbow', 1.05, 1.0),
  L('cedarville', 'Cedarville Cursive', 0.95, 1.0),
  L('loved', 'Loved by the King', 1.05, 1.0),
  L('mansalva', 'Mansalva', 0.95, 1.0),
  L('nanum', 'Nanum Pen Script', 1.35, 0.9),
  L('walter', 'Walter Turncoat', 0.85, 1.0),
  L('coming', 'Coming Soon', 0.85, 1.0),
  L('sedgwick', 'Sedgwick Ave', 0.95, 1.0),
  L('annie', 'Annie Use Your Telescope', 1.0, 1.0),
  L('giveyou', 'Give You Glory', 1.0, 1.0),
  L('kristi', 'Kristi', 1.35, 0.95),
  L('marck', 'Marck Script', 1.05, 1.0),
  L('gaegu', 'Gaegu', 1.0, 1.0),
  L('delicious', 'Delicious Handrawn', 1.2, 0.95),
  L('squarepeg', 'Square Peg', 1.3, 0.9),
  L('edu', 'Edu AU VIC WA NT Hand', 0.95, 1.1),
  L('edusa', 'Edu SA Beginner', 0.95, 1.1),
  L('playpen', 'Playpen Sans', 0.9, 1.1),
  A('ruqaa', 'Aref Ruqaa', 1.0, 1.15),
  A('ruqaaink', 'Aref Ruqaa Ink', 1.0, 1.15),
  A('nastaliq', 'Noto Nastaliq Urdu', 0.8, 1.6),
  A('marhey', 'Marhey', 0.95, 1.2),
  A('lateef', 'Lateef', 1.25, 1.0),
  A('scheherazade', 'Scheherazade New', 1.0, 1.25),
  A('katibeh', 'Katibeh', 1.1, 1.0),
  A('gulzar', 'Gulzar', 0.95, 1.5),
  A('mirza', 'Mirza', 1.0, 1.2),
  A('harmattan', 'Harmattan', 1.15, 1.1),
  A('vibes', 'Vibes', 1.1, 1.0),
  A('playpenar', 'Playpen Sans Arabic', 0.9, 1.2),
  A('blakaink', 'Blaka Ink', 1.0, 1.2),
  A('lemonada', 'Lemonada', 0.85, 1.25),
  A('rakkas', 'Rakkas', 0.95, 1.15),
  A('reemink', 'Reem Kufi Ink', 0.95, 1.15),
  A('kufam', 'Kufam', 0.9, 1.2),
  A('qahiri', 'Qahiri', 1.0, 1.1),
  A('elmessiri', 'El Messiri', 0.95, 1.15),
  A('naskh', 'Noto Naskh Arabic', 0.9, 1.4),
  A('amiri', 'Amiri', 0.95, 1.4)
];

export const fontById = (id) => FONTS.find((f) => f.id === id) || FONTS[0];

export const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?' +
  [...FONTS.map((f) => f.name), 'Cairo'].map((n) => 'family=' + n.replace(/ /g, '+')).join('&') +
  '&display=swap';

export const INKS = [
  { id: 'black', name: ['أسود', 'Black'], value: '#1b1b1d' },
  { id: 'blue', name: ['أزرق', 'Blue'], value: '#1f3f9b' },
  { id: 'red', name: ['أحمر', 'Red'], value: '#9b2222' },
  { id: 'green', name: ['أخضر', 'Green'], value: '#1f5c3a' },
  { id: 'purple', name: ['بنفسجي', 'Purple'], value: '#4c2f8a' },
  { id: 'navy', name: ['كحلي', 'Navy'], value: '#14234d' },
  { id: 'pencil', name: ['رصاص', 'Pencil'], value: '#555a62' },
  { id: 'teal', name: ['تركواز', 'Teal'], value: '#127a7a' },
  { id: 'brown', name: ['بني', 'Brown'], value: '#5b3a1e' },
  { id: 'pink', name: ['وردي', 'Pink'], value: '#b02a6b' },
  { id: 'orange', name: ['برتقالي', 'Orange'], value: '#c25a0c' },
  { id: 'gray', name: ['رمادي', 'Gray'], value: '#6b7078' }
];

export const FLAT_PAPERS = [
  { id: 'ruled', name: ['مسطّرة', 'Ruled'] },
  { id: 'school', name: ['مسطّرة بهامش', 'Ruled + margin'] },
  { id: 'grid', name: ['مربعات', 'Grid'] },
  { id: 'dotted', name: ['منقّطة', 'Dotted'] },
  { id: 'blank', name: ['سادة', 'Blank'] },
  { id: 'exam', name: ['ورقة امتحان', 'Exam sheet'] },
  { id: 'legal', name: ['أصفر قانوني', 'Legal pad'] },
  { id: 'aged', name: ['ورق قديم', 'Aged'] }
];

// photo-style notebooks, all drawn from code
export const SCENES = [
  { id: 'spiral', name: ['كشكول سلك', 'Spiral notebook'], desk: 'wood', bind: 'spiral', rule: 'ruled', paper: '#f4f1e8', line: 'rgba(86,112,168,0.55)' },
  { id: 'stitched', name: ['كشكول مخيّط', 'Stitched notebook'], desk: 'light', bind: 'stitch', rule: 'ruled', paper: '#f7f3e6', line: 'rgba(112,128,150,0.5)' },
  { id: 'grid', name: ['كشكول مربعات', 'Graph notebook'], desk: 'mat', bind: 'spiral', rule: 'grid', paper: '#f5f4ee', line: 'rgba(66,128,150,0.45)' },
  { id: 'cafe', name: ['نوتة كافيه', 'Café notebook'], desk: 'marble', bind: 'stitch', rule: 'dotted', paper: '#f8f1e0', line: 'rgba(120,100,80,0.5)' },
  { id: 'night', name: ['مكتب بالليل', 'Night desk'], desk: 'night', bind: 'spiral', rule: 'ruled', paper: '#efe9d9', line: 'rgba(90,110,150,0.5)' },
  { id: 'green', name: ['كشكول أخضر', 'Green school'], desk: 'green', bind: 'spiral', rule: 'ruled', paper: '#f3f5ea', line: 'rgba(70,130,110,0.55)' }
];

export const ZOOMS = {
  wide: { name: ['واسعة', 'Wide'], r: [0.075, 0.05, 0.85, 0.9], rot: 1.3 },
  close: { name: ['أقرب', 'Closer'], r: [0.025, 0.012, 0.95, 0.976], rot: 0.9 },
  closest: { name: ['الأقرب', 'Closest'], r: [-0.04, -0.03, 1.08, 1.06], rot: 0.6 }
};

export const PRESETS = [
  { id: 'school', name: ['كشكول مدرسة', 'School notebook'], dot: '#1f3f9b',
    set: { mode: 'scene', scene: 'spiral', zoom: 'wide', ink: 'blue', realism: 1, autoSize: true, followLines: true, texture: true, shadow: true, blur: false } },
  { id: 'exam', name: ['ورقة امتحان', 'Exam paper'], dot: '#1b1b1d',
    set: { mode: 'flat', paper: 'exam', ink: 'black', realism: 0, autoSize: true, followLines: true, texture: false, shadow: false, blur: false } },
  { id: 'memo', name: ['مذكرة أنيقة', 'Neat notes'], dot: '#14234d',
    set: { mode: 'flat', paper: 'school', ink: 'navy', realism: 0, autoSize: true, followLines: true, texture: true, shadow: false, blur: false } },
  { id: 'quick', name: ['كتابة مستعجلة', 'Quick scribble'], dot: '#555a62',
    set: { mode: 'scene', scene: 'stitched', zoom: 'close', ink: 'pencil', realism: 2, autoSize: true, followLines: true, texture: true, shadow: true, blur: true } }
];

export const DEFAULTS = {
  latinFont: 'reenie',
  arabicFont: 'ruqaa',
  autoSize: true,
  size: 34,
  lineHeight: 1.1,
  letterSpacing: 0,
  wordSpacing: 0,
  paraSpacing: 0,
  breakWords: true,
  ink: 'blue',
  customInk: '#1f3f9b',
  mode: 'scene', // 'scene' | 'flat'
  paper: 'ruled',
  scene: 'spiral',
  zoom: 'wide',
  side: 'right', // which page of the spread we write on
  randomScenes: false,
  followLines: true,
  realism: 1,
  fine: false,
  wobble: 50, pressure: 50, jitter: 50, slant: 50,
  texture: true, shadow: true, blur: false, effectStrength: 40,
  marginsCustom: false,
  mt: 14, mr: 10, mb: 12, ml: 16,
  marginsEven: false,
  examName: '', examSubject: '',
  defaultDir: 'rtl'
};

/* ---------- helpers ---------- */

const AR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LAT_RE = /[A-Za-z\u00C0-\u024F0-9]/;
export const hasArabic = (s) => AR_RE.test(s);
const MM = 96 / 25.4;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

let mctx = null;
function measureCtx() {
  if (!mctx) { const c = document.createElement('canvas'); c.width = c.height = 4; mctx = c.getContext('2d'); }
  return mctx;
}

export function fontStack(opts) {
  const l = fontById(opts.latinFont), a = fontById(opts.arabicFont);
  return `${l.family}, ${a.family}, "Cairo", sans-serif`;
}

function activeFonts(opts) {
  return { l: fontById(opts.latinFont), a: fontById(opts.arabicFont) };
}

/* ---------- metrics ---------- */

export function pageSize(opts) {
  return opts.mode === 'scene' ? { W: 794, H: 1058 } : { W: 794, H: 1123 };
}

function sceneOf(opts) { return SCENES.find((s) => s.id === opts.scene) || SCENES[0]; }

export function computeMetrics(opts, pageIndex = 0) {
  const { W, H } = pageSize(opts);
  const f = activeFonts(opts);
  const lead = f.l.script === 'lt' && f.a ? f : f;
  const kAvg = (f.l.k + f.a.k) / 2;
  const kUse = opts.arabicPrimary ? f.a.k : kAvg;
  const lhk = (f.l.lhk + f.a.lhk) / 2;
  let rect = { x: 0, y: 0, w: W, h: H };
  if (opts.mode === 'scene') {
    const z = ZOOMS[opts.zoom] || ZOOMS.wide;
    rect = { x: z.r[0] * W, y: z.r[1] * H, w: z.r[2] * W, h: z.r[3] * H };
  }
  // ruling pitch (px) of the paper
  const pitch = opts.mode === 'scene' ? Math.round(rect.w / 25.5) + 0 : 33;
  let size, lh;
  if (opts.autoSize) {
    size = Math.round(pitch * (opts.mode === 'scene' ? 1.08 : 0.95) * kUse);
  } else size = opts.size;
  const baseLh = size * (opts.lineHeight || 1.1) * (lhk / 1.0) / Math.max(0.8, kUse) * 0.95;
  if (opts.followLines) {
    lh = pitch * Math.max(1, Math.round(baseLh / pitch));
  } else lh = Math.max(10, Math.round(baseLh));
  const examHead = opts.mode === 'flat' && opts.paper === 'exam' ? lh * 3 : 0;
  // margins
  let mar;
  const mm = (v) => v * MM;
  const even = pageIndex % 2 === 1;
  if (opts.marginsCustom) {
    mar = { t: mm(opts.mt), r: mm(opts.mr), b: mm(opts.mb), l: mm(opts.ml) };
    if (opts.marginsEven && even) mar = { t: mar.t, b: mar.b, l: mar.r, r: mar.l };
  } else if (opts.mode === 'scene') {
    const bindLeft = opts.side === 'right';
    const inner = rect.w * 0.095, outer = rect.w * 0.045;
    mar = { t: rect.h * 0.075, b: rect.h * 0.06, l: bindLeft ? inner : outer, r: bindLeft ? outer : inner };
  } else {
    mar = { t: mm(18), r: mm(16), b: mm(16), l: mm(16) };
    if (opts.paper === 'school') { mar.l = mm(24); mar.r = mm(14); }
  }
  const top = rect.y + mar.t + examHead;
  const firstBaseline = top + Math.round(lh * 0.8);
  const bottomEdge = rect.y + rect.h - mar.b;
  const capacityPx = bottomEdge - (firstBaseline - lh * 0.8);
  const contentW = Math.max(60, rect.w - mar.l - mar.r);
  const left = rect.x + mar.l;
  return { W, H, rect, mar, size, lh, pitch, contentW, left, top, firstBaseline, bottomEdge, capacityPx, examHead, kUse };
}

/* ---------- measuring words ---------- */

function setFont(ctx, opts, size, st) {
  const w = st && st.b ? '700' : '400';
  ctx.font = `${w} ${size}px ${fontStack(opts)}`;
}

function wordScript(t) {
  if (hasArabic(t)) return 'ar';
  if (LAT_RE.test(t)) return 'lt';
  return 'n';
}

function measureWord(ctx, word, opts, m) {
  setFont(ctx, opts, word.size || m.size, word);
  const base = ctx.measureText(word.t).width;
  const ls = word.sc === 'ar' ? 0 : (opts.letterSpacing || 0) * word.t.length;
  return base + ls;
}

/* ---------- document layout ---------- */

/**
 * blocks: [{type:'p'|'h', runs:[{t,b,i,u,s}], align, list, n}, {type:'table', rows:[[runs]]}, {type:'img', src, w, h}]
 * returns { pages: [{items:[...]}], m }
 */
export function layoutDocument(blocks, opts) {
  const ctx = measureCtx();
  const m0 = computeMetrics(opts, 0);
  const lines = []; // flat list of layout units
  let lastDir = opts.defaultDir || 'rtl';

  const spaceW = (size) => { ctx.font = `400 ${size}px ${fontStack(opts)}`; return ctx.measureText(' ').width + (opts.wordSpacing || 0); };

  function tokenise(runs, headScale) {
    const words = [];
    for (const r of runs) {
      const parts = String(r.t).split(/(\s+)/);
      for (const p of parts) {
        if (!p || /^\s+$/.test(p)) { if (words.length) words[words.length - 1].gap = true; continue; }
        words.push({ t: p, b: !!r.b, i: !!r.i, u: !!r.u, s: !!r.s, sc: wordScript(p), size: m0.size * headScale, gap: false });
      }
    }
    return words;
  }

  function wrap(words, width, m) {
    const out = [];
    let cur = [], curW = 0;
    const sp = spaceW(m.size);
    for (let w of words) {
      let ww = measureWord(ctx, w, opts, m);
      if (ww > width && opts.breakWords && w.t.length > 1) {
        // hard-break an over-long word into chunks
        let rest = w.t;
        while (rest.length) {
          let cut = rest.length;
          const probe = (n) => measureWord(ctx, { ...w, t: rest.slice(0, n) }, opts, m);
          const room = width - (cur.length ? curW + sp : 0);
          while (cut > 1 && probe(cut) > (cur.length ? room : width)) cut--;
          if (cur.length && probe(cut) > room) { out.push(cur); cur = []; curW = 0; continue; }
          const piece = { ...w, t: rest.slice(0, cut), gap: cut === rest.length ? w.gap : false };
          const pw = probe(cut);
          cur.push({ ...piece, w: pw }); curW += (cur.length > 1 ? sp : 0) + pw;
          rest = rest.slice(cut);
          if (rest.length) { out.push(cur); cur = []; curW = 0; }
        }
        continue;
      }
      w = { ...w, w: ww };
      const add = (cur.length ? sp : 0) + ww;
      if (cur.length && curW + add > width) { out.push(cur); cur = [w]; curW = ww; }
      else { cur.push(w); curW += add; }
    }
    if (cur.length) out.push(cur);
    return out;
  }

  function dirOf(words, forced) {
    for (const w of words) {
      if (w.sc === 'ar') return 'rtl';
      if (w.sc === 'lt' && /[A-Za-z\u00C0-\u024F]/.test(w.t)) return 'ltr';
    }
    return forced || lastDir;
  }

  for (const b of blocks) {
    if (b.type === 'table') {
      const cols = Math.max(1, ...b.rows.map((r) => r.length));
      const cellW = m0.contentW / cols;
      const rows = b.rows.map((r) => {
        const cells = [];
        for (let c = 0; c < cols; c++) {
          const words = tokenise(r[c] || [], 1);
          const d = dirOf(words);
          const wrapped = wrap(words, cellW - 16, m0);
          cells.push({ lines: wrapped, dir: d });
        }
        const n = Math.max(1, ...cells.map((c) => c.lines.length));
        return { cells, n };
      });
      for (const row of rows) lines.push({ kind: 'row', n: row.n, cells: row.cells, cols, cellW, h: row.n * m0.lh });
      lines.push({ kind: 'gap', h: Math.round(m0.lh * 0.3) });
      continue;
    }
    if (b.type === 'img') {
      const w = Math.min(m0.contentW, b.w || m0.contentW * 0.6);
      const h = Math.round((b.h && b.w ? (w * b.h) / b.w : w * 0.66) / m0.lh) * m0.lh || m0.lh * 4;
      lines.push({ kind: 'img', src: b.src, w, h: Math.max(m0.lh * 2, h), el: b.el });
      continue;
    }
    const head = b.type === 'h' ? 1.28 : 1;
    let words = tokenise(b.runs || [], head);
    if (!words.length) { lines.push({ kind: 'blank', h: m0.lh }); continue; }
    if (head > 1) words.forEach((w) => { w.b = true; });
    const dir = dirOf(words, b.dir);
    lastDir = dir;
    const indent = b.list ? Math.round(m0.size * 1.5) : 0;
    const wrapped = wrap(words, m0.contentW - indent, m0);
    const labelText = b.list === 'ol' ? `${b.n || 1}.` : b.list === 'ul' ? '•' : '';
    wrapped.forEach((ws, i) => {
      lines.push({
        kind: 'text', words: ws, dir, align: b.align || 'start', indent,
        label: i === 0 && labelText ? labelText : '', last: i === wrapped.length - 1,
        h: m0.lh * (head > 1 ? 1 : 1), size: m0.size * head
      });
    });
    if (opts.paraSpacing) lines.push({ kind: 'gap', h: opts.paraSpacing });
  }

  // paginate (page capacity can differ by page when margins differ; recompute per page)
  const pages = [];
  let cur = { items: [] }, y = 0, idx = 0, m = computeMetrics(opts, 0);
  const flush = () => { pages.push(cur); cur = { items: [] }; y = 0; idx++; m = computeMetrics(opts, idx); };
  for (const ln of lines) {
    const h = ln.h || m.lh;
    if (ln.kind === 'gap') { if (y + h < m.capacityPx) y += h; continue; }
    if (y + h > m.capacityPx + 1 && cur.items.length) flush();
    if (ln.kind === 'blank' && y === 0 && !cur.items.length && false) continue;
    cur.items.push({ ...ln, y, h });
    y += h;
  }
  if (cur.items.length || !pages.length) pages.push(cur);
  return { pages, m: m0 };
}

/* ---------- desk + paper drawing ---------- */

function noiseDots(ctx, x, y, w, h, count, rnd, color) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = color(rnd());
    ctx.fillRect(x + rnd() * w, y + rnd() * h, 1 + (rnd() > 0.9 ? 1 : 0), 1);
  }
  ctx.restore();
}

function drawDesk(ctx, W, H, kind, rnd, strong) {
  ctx.save();
  if (kind === 'wood') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#9c7348'); g.addColorStop(1, '#7d5632');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) {
      const y = rnd() * H;
      ctx.strokeStyle = `rgba(${rnd() > 0.5 ? '60,38,18' : '200,160,110'},${0.05 + rnd() * 0.09})`;
      ctx.lineWidth = 0.6 + rnd() * 2.2;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 60) ctx.lineTo(x, y + Math.sin(x / 140 + i) * 5 + (rnd() - 0.5) * 2);
      ctx.stroke();
    }
  } else if (kind === 'light') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d9d6d0'); g.addColorStop(1, '#c4c0b8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    noiseDots(ctx, 0, 0, W, H, 4000, rnd, (a) => `rgba(90,80,70,${a * 0.1})`);
  } else if (kind === 'mat') {
    ctx.fillStyle = '#2f5d4a'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
  } else if (kind === 'marble') {
    ctx.fillStyle = '#e8e6e3'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = `rgba(110,110,120,${0.05 + rnd() * 0.08})`; ctx.lineWidth = 1 + rnd() * 2.5;
      ctx.beginPath(); let x = rnd() * W, y = 0; ctx.moveTo(x, y);
      while (y < H) { x += (rnd() - 0.5) * 70; y += 30 + rnd() * 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else if (kind === 'night') {
    ctx.fillStyle = '#1c2029'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.6, H * 0.3, 40, W * 0.5, H * 0.5, W * 1.0);
    g.addColorStop(0, 'rgba(255,210,140,0.30)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (kind === 'green') {
    ctx.fillStyle = '#4b6b52'; ctx.fillRect(0, 0, W, H);
    noiseDots(ctx, 0, 0, W, H, 5000, rnd, (a) => `rgba(20,40,25,${a * 0.18})`);
  }
  ctx.restore();
}

function ruling(ctx, r, m, kind, color, opts, rnd, wobbly) {
  // pitch-aligned ruling covering rect r; baselines at m.firstBaseline + i*pitch
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 1.1;
  const p = m.pitch;
  const off = (m.firstBaseline + m.lh * 0.2) % p;
  if (kind === 'ruled') {
    for (let y = r.y + off; y < r.y + r.h; y += p) {
      ctx.beginPath(); ctx.moveTo(r.x, y);
      if (wobbly) { for (let x = r.x; x <= r.x + r.w; x += 80) ctx.lineTo(x, y + (rnd() - 0.5) * 0.9); }
      else ctx.lineTo(r.x + r.w, y);
      ctx.stroke();
    }
  } else if (kind === 'grid') {
    const g = p * 0.78;
    for (let y = r.y + off; y < r.y + r.h; y += g) { ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke(); }
    for (let x = r.x + (m.left % g); x < r.x + r.w; x += g) { ctx.beginPath(); ctx.moveTo(x, r.y); ctx.lineTo(x, r.y + r.h); ctx.stroke(); }
  } else if (kind === 'dotted') {
    ctx.fillStyle = color;
    for (let y = r.y + off; y < r.y + r.h; y += p)
      for (let x = r.x + (m.left % p); x < r.x + r.w; x += p) { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 6.3); ctx.fill(); }
  }
  ctx.restore();
}

function drawFlatPaper(ctx, opts, m, rnd, strength) {
  const { W, H } = m;
  const r = { x: 0, y: 0, w: W, h: H };
  const id = opts.paper;
  ctx.fillStyle = id === 'aged' ? '#f2e6c9' : id === 'legal' ? '#fbf3a8' : '#fffefa';
  ctx.fillRect(0, 0, W, H);
  if (id === 'aged') {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, W * 0.15, W / 2, H / 2, W);
    g.addColorStop(0, 'rgba(255,248,228,0.9)'); g.addColorStop(1, 'rgba(190,155,100,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) {
      const x = rnd() * W, y = rnd() * H, rr = 20 + rnd() * 90;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rr);
      rg.addColorStop(0, `rgba(150,115,65,${0.03 + rnd() * 0.06})`); rg.addColorStop(1, 'rgba(150,115,65,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.3); ctx.fill();
    }
  }
  if (id === 'ruled' || id === 'school' || id === 'legal' || id === 'aged') ruling(ctx, r, m, 'ruled', id === 'legal' ? 'rgba(90,120,170,0.6)' : 'rgba(110,150,205,0.6)', opts, rnd, false);
  if (id === 'grid') ruling(ctx, r, m, 'grid', 'rgba(120,160,200,0.45)', opts, rnd, false);
  if (id === 'dotted') ruling(ctx, r, m, 'dotted', 'rgba(120,130,150,0.55)', opts, rnd, false);
  if (id === 'school' || id === 'legal') {
    ctx.save(); ctx.strokeStyle = 'rgba(220,100,100,0.65)'; ctx.lineWidth = 1.5;
    const x1 = m.left - 12; ctx.beginPath(); ctx.moveTo(x1, 0); ctx.lineTo(x1, H); ctx.stroke();
    if (id === 'school') { ctx.beginPath(); ctx.moveTo(x1 - 4, 0); ctx.lineTo(x1 - 4, H); ctx.stroke(); }
    if (id === 'legal') { ctx.strokeStyle = 'rgba(220,100,100,0.65)'; ctx.beginPath(); ctx.moveTo(0, m.top - 8); ctx.lineTo(W, m.top - 8); ctx.stroke(); }
    ctx.restore();
  }
  if (id === 'exam') {
    const pad = m.left, boxTop = Math.round(m.mar.t * 0.7), boxH = Math.round(m.top - boxTop - m.lh * 0.5);
    ctx.save(); ctx.strokeStyle = 'rgba(70,90,120,0.7)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(pad, boxTop, m.contentW, boxH);
    const mid = pad + m.contentW * 0.45;
    ctx.beginPath(); ctx.moveTo(mid, boxTop); ctx.lineTo(mid, boxTop + boxH); ctx.moveTo(pad, boxTop + boxH / 2); ctx.lineTo(pad + m.contentW, boxTop + boxH / 2); ctx.stroke();
    ctx.fillStyle = 'rgba(55,75,105,0.9)'; ctx.font = `700 ${Math.max(11, Math.round(m.lh * 0.34))}px "Cairo", sans-serif`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'right'; ctx.fillText('الاسم / Name', pad + m.contentW - 10, boxTop + boxH / 4); ctx.fillText('المادة / Subject', pad + m.contentW - 10, boxTop + boxH * 0.75);
    ctx.textAlign = 'left'; ctx.fillText('Date / التاريخ', pad + 10, boxTop + boxH / 4); ctx.fillText('Score / الدرجة', pad + 10, boxTop + boxH * 0.75);
    ctx.restore();
    ruling(ctx, { x: 0, y: m.top, w: W, h: H - m.top }, m, 'ruled', 'rgba(110,150,205,0.55)', opts, rnd, false);
  }
  if (opts.texture) noiseDots(ctx, 0, 0, W, H, Math.round(2600 * strength), rnd, (a) => `rgba(110,95,70,${a * 0.12})`);
}

function drawSceneBackground(ctx, opts, m, rnd, strength, rot) {
  const { W, H, rect } = m;
  const sc = sceneOf(opts);
  drawDesk(ctx, W, H, sc.desk, rnd, strength);
  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate(rot);
  ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2));
  // paper sheet with shadow
  const bindLeft = opts.side === 'right';
  ctx.save();
  if (opts.shadow) { ctx.shadowColor = `rgba(0,0,0,${0.25 + strength * 0.35})`; ctx.shadowBlur = 28; ctx.shadowOffsetX = bindLeft ? 6 : -6; ctx.shadowOffsetY = 10; }
  ctx.fillStyle = sc.paper;
  const rr = 6;
  ctx.beginPath();
  ctx.moveTo(rect.x + rr, rect.y); ctx.lineTo(rect.x + rect.w - rr, rect.y); ctx.quadraticCurveTo(rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rr);
  ctx.lineTo(rect.x + rect.w, rect.y + rect.h - rr); ctx.quadraticCurveTo(rect.x + rect.w, rect.y + rect.h, rect.x + rect.w - rr, rect.y + rect.h);
  ctx.lineTo(rect.x + rr, rect.y + rect.h); ctx.quadraticCurveTo(rect.x, rect.y + rect.h, rect.x, rect.y + rect.h - rr);
  ctx.lineTo(rect.x, rect.y + rr); ctx.quadraticCurveTo(rect.x, rect.y, rect.x + rr, rect.y); ctx.closePath();
  ctx.fill();
  ctx.restore();
  // page lighting
  const lg = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w, 0);
  if (opts.shadow) {
    lg.addColorStop(bindLeft ? 0 : 1, `rgba(60,45,25,${0.1 + strength * 0.22})`);
    lg.addColorStop(bindLeft ? 0.12 : 0.88, 'rgba(60,45,25,0)');
    lg.addColorStop(bindLeft ? 1 : 0, `rgba(60,45,25,${0.03 + strength * 0.06})`);
    ctx.fillStyle = lg; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }
  ruling(ctx, rect, m, sc.rule, sc.line, opts, rnd, true);
  // margin rule on the writing side of a school notebook
  if (sc.rule === 'ruled' && sc.id !== 'stitched') {
    ctx.save(); ctx.strokeStyle = 'rgba(205,90,90,0.55)'; ctx.lineWidth = 1.4;
    const x = rect.x + (bindLeft ? m.mar.l - 10 : rect.w - m.mar.r + 10);
    ctx.beginPath(); ctx.moveTo(x, rect.y); ctx.lineTo(x, rect.y + rect.h); ctx.stroke(); ctx.restore();
  }
  if (opts.texture) noiseDots(ctx, rect.x, rect.y, rect.w, rect.h, Math.round(3200 * strength), rnd, (a) => `rgba(100,85,60,${a * 0.14})`);
  // binding
  const bx = bindLeft ? rect.x : rect.x + rect.w;
  if (sc.bind === 'spiral') {
    const step = 27;
    for (let y = rect.y + 24; y < rect.y + rect.h - 10; y += step) {
      ctx.fillStyle = 'rgba(20,16,10,0.55)';
      ctx.beginPath(); ctx.ellipse(bx + (bindLeft ? 13 : -13), y, 6, 4.2, 0, 0, 6.3); ctx.fill();
      const rg = ctx.createLinearGradient(bx - 18, y - 6, bx + 18, y + 6);
      rg.addColorStop(0, '#f2f2f2'); rg.addColorStop(0.5, '#8d9097'); rg.addColorStop(1, '#d9dbe0');
      ctx.strokeStyle = rg; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + (bindLeft ? -20 : 20), y + 5);
      ctx.quadraticCurveTo(bx + (bindLeft ? -2 : 2), y - 11, bx + (bindLeft ? 20 : -20), y + 2);
      ctx.stroke();
    }
  } else {
    const gx = bindLeft ? rect.x : rect.x + rect.w - 34;
    const g = ctx.createLinearGradient(bindLeft ? gx : gx + 34, 0, bindLeft ? gx + 34 : gx, 0);
    g.addColorStop(0, 'rgba(40,30,15,0.38)'); g.addColorStop(1, 'rgba(40,30,15,0)');
    ctx.fillStyle = g; ctx.fillRect(gx, rect.y, 34, rect.h);
    ctx.save(); ctx.strokeStyle = 'rgba(70,60,50,0.55)'; ctx.lineWidth = 1.6; ctx.setLineDash([9, 7]);
    const sx = bindLeft ? rect.x + 8 : rect.x + rect.w - 8; ctx.beginPath(); ctx.moveTo(sx, rect.y); ctx.lineTo(sx, rect.y + rect.h); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

function finishLook(ctx, opts, m, strength) {
  if (opts.shadow) {
    const g = ctx.createRadialGradient(m.W / 2, m.H / 2, Math.min(m.W, m.H) * 0.42, m.W / 2, m.H / 2, Math.max(m.W, m.H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.12 + strength * 0.3})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, m.W, m.H);
  }
}

/* ---------- handwriting ---------- */

function realismParams(opts) {
  const base = [
    { jit: 0.15, wob: 0.15, prs: 0.04, slt: 0.004, rot: 0.1, adv: 0.0 },
    { jit: 0.9, wob: 0.9, prs: 0.14, slt: 0.03, rot: 0.8, adv: 0.6 },
    { jit: 1.9, wob: 1.8, prs: 0.24, slt: 0.06, rot: 1.8, adv: 1.3 }
  ][opts.realism] || { jit: 0.9, wob: 0.9, prs: 0.14, slt: 0.03, rot: 0.8, adv: 0.6 };
  if (!opts.fine) return base;
  const f = (v) => v / 50;
  return { jit: base.jit * 0 + 1.9 * (opts.jitter / 100), wob: 1.8 * (opts.wobble / 100), prs: 0.26 * (opts.pressure / 100), slt: 0.065 * (opts.slant / 100), rot: 1.8 * (opts.jitter / 100), adv: 1.3 * (opts.jitter / 100) };
}

function drawGlyphs(ctx, text, x, y, size, st, opts, R, rnd, ink, rtl) {
  const jx = (rnd() * 2 - 1) * R.jit, jy = (rnd() * 2 - 1) * R.jit;
  const rot = ((rnd() * 2 - 1) * R.rot * Math.PI) / 180;
  const alpha = 1 - rnd() * R.prs;
  ctx.save();
  ctx.translate(x + jx, y + jy);
  if (rot) ctx.rotate(rot);
  const sk = (st.i ? 0.22 : 0) + (rnd() * 2 - 1) * R.slt;
  if (sk) ctx.transform(1, 0, -sk, 1, 0, 0);
  ctx.fillStyle = ink; ctx.strokeStyle = ink;
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'left';
  ctx.globalAlpha = alpha;
  if (st.b) { ctx.lineWidth = Math.max(0.7, size * 0.035); ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0); }
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawWordSeeded(ctx, w, x, y, opts, R, rnd, ink, m) {
  const size = w.size || m.size;
  setFont(ctx, opts, size, w);
  const rtl = w.sc === 'ar';
  const perChar = !rtl && R.jit > 0.25 && w.t.length > 1;
  if (!perChar) {
    if (!rtl && opts.letterSpacing && 'letterSpacing' in ctx) ctx.letterSpacing = opts.letterSpacing + 'px';
    drawGlyphs(ctx, w.t, x, y, size, w, opts, R, rnd, ink, rtl);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return;
  }
  let cx = x;
  for (const ch of w.t) {
    const cw = ctx.measureText(ch).width;
    drawGlyphs(ctx, ch, cx, y, size, w, opts, R, rnd, ink, false);
    cx += cw + (opts.letterSpacing || 0) + (R.adv ? (rnd() * 2 - 1) * R.adv * 0.3 : 0);
  }
}

function orderWords(line) {
  // logical -> visual (left to right) using runs of equal script
  const runs = [];
  for (const w of line.words) {
    const sc = w.sc === 'n' ? (runs.length ? runs[runs.length - 1].sc : (line.dir === 'rtl' ? 'ar' : 'lt')) : w.sc;
    if (runs.length && runs[runs.length - 1].sc === sc) runs[runs.length - 1].words.push(w);
    else runs.push({ sc, words: [w] });
  }
  const vis = line.dir === 'rtl' ? runs.slice().reverse() : runs;
  const out = [];
  for (const r of vis) (r.sc === 'ar' ? r.words.slice().reverse() : r.words).forEach((w) => out.push(w));
  return out;
}

function wobbleLine(ctx, x0, x1, y, R, rnd, ink, width, alpha = 0.85) {
  ctx.save(); ctx.strokeStyle = ink; ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = x0, first = true; ; x += 12) {
    const xx = Math.min(x, x1), yy = y + (rnd() * 2 - 1) * (R.wob * 0.5 + 0.2);
    if (first) { ctx.moveTo(xx, yy); first = false; } else ctx.lineTo(xx, yy);
    if (xx >= x1) break;
  }
  ctx.stroke(); ctx.restore();
}

function drawTextLine(ctx, item, y, opts, R, rnd, ink, m) {
  const ordered = orderWords(item);
  const sp = (() => { ctx.font = `400 ${item.size}px ${fontStack(opts)}`; return ctx.measureText(' ').width + (opts.wordSpacing || 0); })();
  let total = 0;
  ordered.forEach((w, i) => { total += w.w + (i ? sp : 0); });
  const left = m.left + (item.dir === 'ltr' ? item.indent : 0);
  const right = m.left + m.contentW - (item.dir === 'rtl' ? item.indent : 0);
  const availL = left, availR = right;
  let a = item.align, x;
  if (a === 'start') a = item.dir === 'rtl' ? 'right' : 'left';
  if (a === 'end') a = item.dir === 'rtl' ? 'left' : 'right';
  if (a === 'center') x = (availL + availR) / 2 - total / 2;
  else if (a === 'right') x = availR - total;
  else x = availL;
  const startX = x;
  const drift = (rnd() * 2 - 1) * R.wob * 0.9;
  ctx.save();
  ctx.translate(0, y + drift);
  ctx.rotate(((rnd() * 2 - 1) * 0.0035 * (opts.realism + 0.4)) * (opts.fine ? opts.wobble / 50 : 1));
  if (item.label) {
    const lw = { t: item.label, sc: 'lt', size: item.size, b: false };
    setFont(ctx, opts, item.size, lw);
    const lx = item.dir === 'rtl' ? right + 4 - 0 : left - 0;
    const w0 = ctx.measureText(item.label).width;
    drawWordSeeded(ctx, lw, item.dir === 'rtl' ? m.left + m.contentW - w0 : m.left, 0, opts, R, rnd, ink, m);
  }
  ordered.forEach((w) => {
    const jitterAdv = R.adv ? (rnd() * 2 - 1) * R.adv : 0;
    drawWordSeeded(ctx, w, x, 0, opts, R, rnd, ink, m);
    if (w.u) wobbleLine(ctx, x, x + w.w, item.size * 0.14, R, rnd, ink, 1.2);
    if (w.s) wobbleLine(ctx, x, x + w.w, -item.size * 0.28, R, rnd, ink, 1.3);
    x += w.w + sp + jitterAdv;
  });
  ctx.restore();
}

function drawRow(ctx, item, y, opts, R, rnd, ink, m) {
  const top = y - m.lh * 0.8 + 2, h = item.h - 4;
  ctx.save();
  ctx.strokeStyle = ink; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  const x0 = m.left, x1 = m.left + item.cellW * item.cols;
  const hline = (yy) => { ctx.beginPath(); ctx.moveTo(x0 - 2, yy + (rnd() - 0.5) * 1.4); ctx.lineTo(x1 + 2, yy + (rnd() - 0.5) * 1.6); ctx.stroke(); };
  hline(top); hline(top + h + 2);
  for (let c = 0; c <= item.cols; c++) {
    const xx = x0 + c * item.cellW;
    ctx.beginPath(); ctx.moveTo(xx + (rnd() - 0.5) * 1.4, top - 1); ctx.lineTo(xx + (rnd() - 0.5) * 1.4, top + h + 3); ctx.stroke();
  }
  ctx.restore();
  item.cells.forEach((cell, ci) => {
    const cx = item.cols - 1 - ci; // first logical cell is at the right for RTL tables
    const col = (cell.dir === 'rtl' && item.rtlTable !== false) ? item.cols - 1 - ci : ci;
    const cellLeft = m.left + (cell.dir === 'rtl' ? (item.cols - 1 - ci) : ci) * item.cellW;
    cell.lines.forEach((ws, li) => {
      const fake = { words: ws, dir: cell.dir, align: 'start', indent: 0, size: m.size };
      const mm = { ...m, left: cellLeft + 8, contentW: item.cellW - 16 };
      drawTextLine(ctx, fake, y + li * m.lh, opts, R, rnd, ink, mm);
    });
  });
}

function drawStrokes(ctx, strokes, scale) {
  if (!strokes || !strokes.length) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of strokes) {
    if (s.pts.length < 1) continue;
    ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.moveTo(s.pts[0][0], s.pts[0][1]);
    if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
    for (let i = 1; i < s.pts.length - 1; i++) {
      const mx = (s.pts[i][0] + s.pts[i + 1][0]) / 2, my = (s.pts[i][1] + s.pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(s.pts[i][0], s.pts[i][1], mx, my);
    }
    if (s.pts.length > 1) ctx.lineTo(s.pts[s.pts.length - 1][0], s.pts[s.pts.length - 1][1]);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- public ---------- */

export function inkColor(opts) {
  if (opts.ink === 'custom') return opts.customInk || '#1f3f9b';
  return (INKS.find((i) => i.id === opts.ink) || INKS[1]).value;
}

/**
 * Draw one page. layers: 'all' | 'paper' | 'ink'
 */
export function drawPage(ctx, page, opts, scale = 1, pageIndex = 0, extra = {}) {
  const layers = extra.layers || 'all';
  const m = computeMetrics(opts, pageIndex);
  const strength = (opts.effectStrength ?? 40) / 100;
  const docSeed = extra.docSeed || 1;
  const seed = hashString(`${opts.latinFont}|${opts.arabicFont}|${opts.mode}|${opts.paper}|${opts.scene}|${pageIndex}|${docSeed}`);
  let sceneId = opts.scene;
  if (opts.mode === 'scene' && opts.randomScenes) sceneId = SCENES[(pageIndex + docSeed) % SCENES.length].id;
  const o = sceneId === opts.scene ? opts : { ...opts, scene: sceneId };
  const rnd = mulberry32(seed);
  const R = realismParams(opts);
  const ink = inkColor(opts);
  const z = ZOOMS[opts.zoom] || ZOOMS.wide;
  const rot = opts.mode === 'scene' ? (((seed % 2000) / 1000 - 1) * z.rot * Math.PI) / 180 : 0;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (layers !== 'ink') {
    if (opts.mode === 'scene') drawSceneBackground(ctx, o, m, mulberry32(seed ^ 77), strength, rot);
    else drawFlatPaper(ctx, o, m, mulberry32(seed ^ 77), strength);
  } else ctx.clearRect(0, 0, m.W, m.H);

  if (layers !== 'paper') {
    ctx.save();
    if (opts.mode === 'scene') {
      ctx.translate(m.rect.x + m.rect.w / 2, m.rect.y + m.rect.h / 2); ctx.rotate(rot); ctx.translate(-(m.rect.x + m.rect.w / 2), -(m.rect.y + m.rect.h / 2));
    }
    ctx.textBaseline = 'alphabetic';
    const wr = mulberry32(seed ^ 0x51ed);
    // exam header fields
    if (opts.mode === 'flat' && opts.paper === 'exam' && (opts.examName || opts.examSubject)) {
      const fy = Math.round(m.mar.t * 0.7);
      const bh = Math.round(m.top - fy - m.lh * 0.5);
      const fake = (t, dir, mx, mw, yy) => drawTextLine(ctx, { words: String(t).split(/\s+/).filter(Boolean).map((t2) => ({ t: t2, sc: wordScript(t2), size: m.size * 0.8, w: 0 })).map((w) => ({ ...w, w: measureWord(ctx, w, opts, m) })), dir, align: 'start', indent: 0, size: m.size * 0.8 }, yy, opts, R, wr, ink, { ...m, left: mx, contentW: mw });
      if (opts.examName) fake(opts.examName, hasArabic(opts.examName) ? 'rtl' : 'ltr', m.left + m.contentW * 0.46, m.contentW * 0.54 - m.lh * 3.2, fy + bh * 0.32);
      if (opts.examSubject) fake(opts.examSubject, hasArabic(opts.examSubject) ? 'rtl' : 'ltr', m.left + m.contentW * 0.46, m.contentW * 0.54 - m.lh * 3.2, fy + bh * 0.82);
    }
    for (const item of page.items) {
      const y = m.firstBaseline + item.y;
      if (item.kind === 'text') drawTextLine(ctx, item, y, opts, R, wr, ink, m);
      else if (item.kind === 'row') drawRow(ctx, item, y, opts, R, wr, ink, m);
      else if (item.kind === 'img' && item.el) {
        const x = m.left + (m.contentW - item.w) / 2, top = y - m.lh * 0.8;
        ctx.save(); ctx.globalAlpha = 0.95; ctx.filter = 'grayscale(0.2) contrast(1.05)';
        try { ctx.drawImage(item.el, x, top, item.w, item.h - 6); } catch (_) {}
        ctx.restore();
      }
    }
    ctx.restore();
  }
  if (layers === 'all') {
    if (opts.mode === 'scene') finishLook(ctx, opts, m, strength);
    drawStrokes(ctx, extra.strokes, scale);
  }
  ctx.restore();
  return m;
}

export function renderPageCanvas(page, opts, scale = 2, pageIndex = 0, extra = {}) {
  const { W, H } = pageSize(opts);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  drawPage(ctx, page, opts, scale, pageIndex, extra);
  if (opts.blur && (extra.layers || 'all') === 'all') {
    const tmp = document.createElement('canvas'); tmp.width = canvas.width; tmp.height = canvas.height;
    const t = tmp.getContext('2d'); t.filter = `blur(${(0.25 + (opts.effectStrength / 100) * 0.9) * scale}px)`;
    t.drawImage(canvas, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(tmp, 0, 0);
  }
  return canvas;
}

/* ---------- LaTeX-lite -> readable unicode for the equation button ---------- */
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', n: 'ⁿ', x: 'ˣ' };
const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋' };
export function formatEquation(src) {
  let s = String(src);
  s = s.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)').replace(/\\sqrt\{([^}]*)\}/g, '√($1)').replace(/\\sqrt/g, '√')
    .replace(/\\pi/g, 'π').replace(/\\theta/g, 'θ').replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β').replace(/\\Delta/g, 'Δ').replace(/\\sum/g, '∑').replace(/\\int/g, '∫')
    .replace(/\\infty/g, '∞').replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\leq?/g, '≤').replace(/\\geq?/g, '≥').replace(/\\neq/g, '≠').replace(/\\approx/g, '≈').replace(/\\pm/g, '±')
    .replace(/\\rightarrow|->/g, '→').replace(/\^\{([^}]*)\}/g, (_, a) => [...a].map((c) => SUP[c] || c).join('')).replace(/\^([0-9nx+-])/g, (_, a) => SUP[a] || '^' + a)
    .replace(/_\{([^}]*)\}/g, (_, a) => [...a].map((c) => SUB[c] || c).join('')).replace(/_([0-9])/g, (_, a) => SUB[a]);
  return s;
}
