/* app.js (Khatty v2) - editor, settings panels, preview, documents, downloads */
import {
  FONTS, INKS, FLAT_PAPERS, SCENES, ZOOMS, PRESETS, DEFAULTS, GOOGLE_FONTS_URLS,
  allFonts, registerCustomFont, removeCustomFont, sceneById, pairedSceneId,
  fontById, fontStack, layoutDocument, drawPage, renderPageCanvas, pageSize, computeMetrics, inkColor, formatEquation, hasArabic, hashString
} from './renderer.js?v=3';
import { canvasToBlob, downloadBlob, buildPdf, buildZip, timestamp, safeName } from './exporters.js?v=3';

/* ---------- i18n ---------- */
const T = {
  ar: {
    brandSub: 'حوّل نصك إلى خط يد', docs: 'مستنداتي', docName: 'اسم المستند', saved: 'محفوظ على جهازك', saving: 'بيتحفظ…',
    download: 'تنزيل الصفحات', dlOptions: 'خيارات التنزيل', help: 'المساعدة واختصارات لوحة المفاتيح',
    para: 'فقرة', heading: 'عنوان', bold: 'عريض (Ctrl+B)', italic: 'مائل (Ctrl+I)', underline: 'تسطير (Ctrl+U)', strike: 'يتوسطه خط',
    ul: 'قائمة نقطية', ol: 'قائمة مرقمة', aLeft: 'محاذاة لليسار', aCenter: 'توسيط', aRight: 'محاذاة لليمين',
    eq: 'إدراج معادلة', table: 'إدراج جدول', image: 'إدراج صورة', importTxt: 'استيراد ملف نصي', draw: 'رسم', more: 'خيارات أخرى للمستند',
    words: 'كلمة', chars: 'حرف', local: 'نصك لا يغادر جهازك', editorLabel: 'نص المستند', placeholder: 'اكتب أو الصق نصك هنا…',
    zoomPage: 'تكبير الصفحة', prev: 'الصفحة السابقة', next: 'الصفحة التالية', page: 'صفحة', of: 'من', thisPage: 'هذه الصفحة',
    quick: 'شكل جاهز بضغطة واحدة', reset: 'إعادة ضبط',
    tFont: 'الخط', tSize: 'الحجم', tPaper: 'الورق', tReal: 'الواقعية', tMargins: 'الهوامش',
    pFont: 'الخط والحبر', pSize: 'الحجم والمسافات', pPaper: 'الورق والكشكول', pReal: 'الواقعية', pMargins: 'هوامش الصفحة',
    ink: 'الحبر', allColors: 'كل الألوان', fewColors: 'ألوان أقل', customInk: 'لون مخصص', search: 'ابحث عن خط', allLang: 'كل اللغات', latin: 'لاتيني', arabic: 'عربي', chinese: 'صيني', myFonts: 'خطوطي',
    fontCount: 'خط · مكتبة خطوط مفتوحة المصدر', favs: 'المفضلة', realismScore: 'الواقعية',
    ownFontTitle: 'خط يدك أنت', ownFontDesc: 'ارفع ملف خط بصيغة TTF أو OTF أو WOFF أو WOFF2. يبقى محفوظًا في هذا المتصفح.', ownFontBtn: 'رفع ملف خط', ownFontSaved: 'تم حفظ الخط وإضافته للقائمة', ownFontErr: 'صيغة الملف غير مدعومة أو الملف تالف', delFont: 'حذف الخط',
    autoSize: 'حجم تلقائي', autoSizeD: 'يختار أنسب حجم للحروف حسب الخط والورقة. اختيار حجم بنفسك يوقفه.',
    fontSize: 'حجم الخط', lineH: 'ارتفاع السطر', letterSp: 'المسافة بين الحروف', wordSp: 'المسافة بين الكلمات', paraSp: 'المسافة بين الفقرات',
    breakWords: 'تقسيم الكلمات', breakWordsD: 'تقسيم الكلمات الطويلة في نهاية السطر.', followLines: 'اكتب على السطور', followLinesD: 'اتبع سطور الكشكول المطبوعة.',
    flat: 'ورقة مسطحة', scene: 'صورة كشكول', paperHint: 'اكتب على ورقة نظيفة للطباعة، أو على صورة كشكول.',
    side: 'جهة البداية', left: 'يسار', right: 'يمين', angle: 'الزاوية', randomPages: 'صور عشوائية', randomPagesD: 'غيّر صورة الكشكول في كل صفحة.',
    examName: 'الاسم في ورقة الامتحان', examSubject: 'المادة', pageSideNote: 'صور الكشكول تستخدم صفحات يمين ويسار حقيقية، واليد تظل فوق الكتابة.',
    realHint: 'حرّك ناحية «عفوي» والكتابة تبان أسرع وأقرب لإيد إنسان.', tidy: 'مرتب', natural: 'طبيعي', spont: 'عفوي',
    fine: 'تحكم دقيق', wobble: 'اهتزاز السطر', pressure: 'ضغط القلم', jitter: 'عدم انتظام الحروف', slant: 'ميل الحروف',
    look: 'شكل الصفحة', texture: 'ملمس الورق', textureD: 'سطح ورق حقيقي للصفحة.', shadows: 'الظلال', shadowsD: 'ضوء وظل على الصفحة.',
    blur: 'غباشة الكاميرا', blurD: 'غباشة خفيفة مثل صورة سريعة بالموبايل.', strength: 'الشدة',
    customMargins: 'هوامش مخصصة (مم)', linkAll: 'ربط الكل', autoMargins: 'ضبط تلقائي', top: 'فوق', bottom: 'تحت', evenPages: 'هوامش مختلفة للصفحات الزوجية', evenD: 'اقلب الهوامش اليمين/الشمال في الصفحات الزوجية.',
    showGuides: 'إظهار الهوامش', mm: 'مم',
    dlTitle: 'اختار طريقة حفظ صفحاتك', dlSub: 'صور للمشاركة، أو PDF للطباعة، أو ملفات بطبقات للتعديل.', dlQuality: 'الجودة',
    qStd: 'عادية', qHd: 'HD', q4k: '4K', png: 'صورة PNG', pngD: 'الصفحة الحالية بأعلى دقة', jpg: 'JPG', jpgD: 'الصفحة الحالية كصورة JPG',
    zip: 'كل الصفحات · ZIP', zipD: 'كل صفحة كصورة PNG منفصلة', pdf: 'طباعة / حفظ PDF', pdfD: 'كل الصفحات في مستند واحد',
    layers: 'حزمة طبقات قابلة للتعديل', layersD: 'الصفحة الحالية: ورقة وحبر شفاف ومعاينة كصور PNG منفصلة', dlNote: 'مفيش علامة مائية على أي ملف.',
    working: 'جاري تجهيز الملف…', done: 'تم التنزيل',
    docsTitle: 'مستنداتي', newDoc: 'مستند جديد', dupDoc: 'نسخة', delDoc: 'حذف', untitled: 'مستند بدون اسم', confirmDel: 'تحذف المستند ده؟', pagesN: 'صفحة',
    eqTitle: 'إدراج معادلة', eqHint: 'اكتب المعادلة. بتفهم: x^2 و \\frac{a}{b} و \\sqrt{x} و \\pi و \\times وغيرها.', eqPreview: 'المعاينة', insert: 'إدراج', cancel: 'إلغاء',
    tblTitle: 'إدراج جدول', rows: 'الصفوف', cols: 'الأعمدة',
    drawPen: 'قلم', drawUndo: 'تراجع', drawClear: 'مسح الرسم', drawDone: 'تم', drawHint: 'ارسم على الصفحة بالماوس أو بإصبعك.',
    helpTitle: 'اختصارات لوحة المفاتيح', fullscreen: 'تكبير', tabText: 'النص', tabPreview: 'المعاينة', tabStyle: 'الشكل', legal: 'للاستخدام الشخصي والتعليمي. لا تقدّم الصفحات على أنها بخط يدك في مكان يمنع ذلك.',
    privacy: 'الخصوصية', credits: 'رخص الخطوط', home: 'الرئيسية', fontsLoading: 'جاري تحميل الخطوط…',
    sampleTitle: 'ملاحظات المذاكرة', sampleBody: 'اكتب أو الصق نصك هنا، وهيظهر على الكشكول بخط اليد.\nبتقدر تكتب Arabic و English مع بعض في نفس السطر.',
    sk: { bold: 'عريض', italic: 'مائل', underline: 'تسطير', save: 'حفظ', dl: 'تنزيل الصفحات', prev: 'الصفحة السابقة', next: 'الصفحة التالية', help: 'فتح المساعدة', esc: 'إغلاق النوافذ' }
  },
  en: {
    brandSub: 'Turn text into handwriting', docs: 'My documents', docName: 'Document name', saved: 'Saved on your device', saving: 'Saving…',
    download: 'Download pages', dlOptions: 'Download options', help: 'Help and keyboard shortcuts',
    para: 'Paragraph', heading: 'Heading', bold: 'Bold (Ctrl+B)', italic: 'Italic (Ctrl+I)', underline: 'Underline (Ctrl+U)', strike: 'Strikethrough',
    ul: 'Bulleted list', ol: 'Numbered list', aLeft: 'Align left', aCenter: 'Center', aRight: 'Align right',
    eq: 'Insert equation', table: 'Insert table', image: 'Insert image', importTxt: 'Import a text file', draw: 'Draw', more: 'More document options',
    words: 'words', chars: 'characters', local: 'Your text never leaves your device', editorLabel: 'Document text', placeholder: 'Type or paste your text here…',
    zoomPage: 'Enlarge page', prev: 'Previous page', next: 'Next page', page: 'Page', of: 'of', thisPage: 'This page',
    quick: 'One-tap looks', reset: 'Reset',
    tFont: 'Font', tSize: 'Size', tPaper: 'Paper', tReal: 'Realism', tMargins: 'Margins',
    pFont: 'Font and ink', pSize: 'Size and spacing', pPaper: 'Paper and notebooks', pReal: 'Realism', pMargins: 'Page margins',
    ink: 'Ink', allColors: 'All colors', fewColors: 'Fewer colors', customInk: 'Custom color', search: 'Search fonts', allLang: 'All languages', latin: 'Latin', arabic: 'Arabic', chinese: 'Chinese', myFonts: 'My fonts',
    fontCount: 'fonts · open-source library', favs: 'Favorites', realismScore: 'Realism',
    ownFontTitle: 'Your own handwriting', ownFontDesc: 'Upload a TTF, OTF, WOFF or WOFF2 font file. It stays saved in this browser.', ownFontBtn: 'Upload font file', ownFontSaved: 'Font saved and added to the list', ownFontErr: 'Unsupported or invalid font file', delFont: 'Remove font',
    autoSize: 'Auto size', autoSizeD: 'Picks a natural letter size for the font and paper. Choosing a size yourself turns it off.',
    fontSize: 'Font size', lineH: 'Line height', letterSp: 'Letter spacing', wordSp: 'Word spacing', paraSp: 'Paragraph spacing',
    breakWords: 'Break long words', breakWordsD: 'Split long words at the end of a line.', followLines: 'Write on the lines', followLinesD: 'Follow the printed ruling of the notebook.',
    flat: 'Flat sheet', scene: 'Notebook photo', paperHint: 'Write on a clean printable sheet, or on a notebook photo.',
    side: 'Start side', left: 'Left', right: 'Right', angle: 'Camera', randomPages: 'Random photos', randomPagesD: 'Use a different notebook photo on every page.',
    examName: 'Name on exam sheet', examSubject: 'Subject', pageSideNote: 'Notebook photos use real left and right pages, and the hand stays above the writing.',
    realHint: 'Move toward "Spontaneous" for writing that looks faster and more human.', tidy: 'Tidy', natural: 'Natural', spont: 'Spontaneous',
    fine: 'Fine control', wobble: 'Line wobble', pressure: 'Pen pressure', jitter: 'Letter irregularity', slant: 'Letter slant',
    look: 'Page look', texture: 'Paper texture', textureD: 'Real paper surface.', shadows: 'Shadows', shadowsD: 'Light and shadow on the page.',
    blur: 'Camera blur', blurD: 'A slight blur like a quick phone photo.', strength: 'Strength',
    customMargins: 'Custom margins (mm)', linkAll: 'Link all', autoMargins: 'Auto', top: 'Top', bottom: 'Bottom', evenPages: 'Different margins on even pages', evenD: 'Mirror left/right margins on even pages.',
    showGuides: 'Show margins', mm: 'mm',
    dlTitle: 'Choose how to save your pages', dlSub: 'Images to share, PDF to print, or layered files to edit.', dlQuality: 'Quality',
    qStd: 'Standard', qHd: 'HD', q4k: '4K', png: 'PNG image', pngD: 'Current page, highest detail', jpg: 'JPG', jpgD: 'Current page as a JPG image',
    zip: 'All pages · ZIP', zipD: 'Each page as a separate PNG', pdf: 'Print / save PDF', pdfD: 'All pages in one document',
    layers: 'Editable layers pack', layersD: 'Current page: paper, transparent ink and preview as separate PNGs', dlNote: 'No watermark on any file.',
    working: 'Preparing your file…', done: 'Downloaded',
    docsTitle: 'My documents', newDoc: 'New document', dupDoc: 'Copy', delDoc: 'Delete', untitled: 'Untitled document', confirmDel: 'Delete this document?', pagesN: 'pages',
    eqTitle: 'Insert equation', eqHint: 'Type the equation. Understands x^2, \\frac{a}{b}, \\sqrt{x}, \\pi, \\times and more.', eqPreview: 'Preview', insert: 'Insert', cancel: 'Cancel',
    tblTitle: 'Insert table', rows: 'Rows', cols: 'Columns',
    drawPen: 'Pen', drawUndo: 'Undo', drawClear: 'Clear drawing', drawDone: 'Done', drawHint: 'Draw on the page with the mouse or your finger.',
    helpTitle: 'Keyboard shortcuts', fullscreen: 'Zoom', tabText: 'Text', tabPreview: 'Preview', tabStyle: 'Style', legal: 'For personal and educational use. Do not present the pages as your own handwriting where that is not allowed.',
    privacy: 'Privacy', credits: 'Font licenses', home: 'Home', fontsLoading: 'Loading fonts…',
    sampleTitle: 'Study notes', sampleBody: 'Type or paste your text here and it appears on the notebook in handwriting.\nYou can mix Arabic and English in the same line.',
    sk: { bold: 'Bold', italic: 'Italic', underline: 'Underline', save: 'Save', dl: 'Download pages', prev: 'Previous page', next: 'Next page', help: 'Open help', esc: 'Close dialogs' }
  }
};

const qs = new URLSearchParams(location.search);
let lang = localStorage.getItem('khatty.lang') || 'ar';
if (qs.get('lang') === 'en' || qs.get('lang') === 'ar') lang = qs.get('lang');
const t = (k) => (T[lang][k] != null ? T[lang][k] : T.ar[k] != null ? T.ar[k] : k);
const nm = (arr) => (Array.isArray(arr) ? arr[lang === 'ar' ? 0 : 1] : arr);
const digits = (n) => (lang === 'ar' ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));

/* ---------- tiny DOM helper ---------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(kid));
  return el;
}
const $ = (s, r = document) => r.querySelector(s);

/* ---------- state ---------- */
const STORE = 'khatty.docs.v2';
let docs = [];
let doc = null;
let opts = { ...DEFAULTS };
let strokesByPage = {};
let pageIdx = 0;
let layout = { pages: [{ items: [] }], m: null };
let favs = new Set(JSON.parse(localStorage.getItem('khatty.favs') || '[]'));
let panel = 'font';
let allInks = false;
let showGuides = false;
let docSeed = 1;

function loadDocs() {
  try { docs = JSON.parse(localStorage.getItem(STORE) || '[]'); } catch (_) { docs = []; }
}
function persist() {
  try { localStorage.setItem(STORE, JSON.stringify(docs)); } catch (_) { /* quota */ }
}
function newDoc(name, html) {
  const d = { id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 999), name: name || t('untitled'), html: html || '', opts: { ...DEFAULTS }, strokes: {}, updated: Date.now(), seed: 1 + Math.floor(Math.random() * 40) };
  docs.unshift(d); return d;
}
function openDoc(d) {
  doc = d; localStorage.setItem('khatty.current', d.id);
  opts = { ...DEFAULTS, ...d.opts };
  strokesByPage = d.strokes || {};
  docSeed = d.seed || 1;
  $('#docName').value = d.name;
  editor.innerHTML = d.html || '';
  pageIdx = 0;
  buildPanels();
  refresh();
}

/* ---------- editor <-> blocks ---------- */
const editor = $('#editor');

function sampleHtml() {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<h2>${esc(t('sampleTitle'))}</h2>` + t('sampleBody').split('\n').map((l) => `<div>${esc(l)}</div>`).join('') +
    `<ul><li>${lang === 'ar' ? 'الخطوط والحبر والورق' : 'Fonts, ink and paper'}</li><li>${lang === 'ar' ? 'تحميل PNG و PDF و ZIP' : 'PNG, PDF and ZIP downloads'}</li></ul>`;
}

function parseInline(node, st, out) {
  if (node.nodeType === 3) { if (node.nodeValue) out.push({ t: node.nodeValue, ...st }); return; }
  if (node.nodeType !== 1) return;
  const tag = node.tagName;
  if (tag === 'BR') { out.push({ t: '\n', ...st }); return; }
  const s = { ...st };
  if (tag === 'B' || tag === 'STRONG') s.b = true;
  if (tag === 'I' || tag === 'EM') s.i = true;
  if (tag === 'U') s.u = true;
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') s.s = true;
  const fw = node.style && node.style.fontWeight; if (fw === 'bold' || +fw >= 600) s.b = true;
  if (node.style && node.style.fontStyle === 'italic') s.i = true;
  const td = node.style && node.style.textDecorationLine || node.style && node.style.textDecoration || '';
  if (/underline/.test(td)) s.u = true; if (/line-through/.test(td)) s.s = true;
  node.childNodes.forEach((c) => parseInline(c, s, out));
}

function splitLines(runs) {
  // runs may contain '\n' (BR); split into separate paragraph run arrays
  const paras = [[]];
  for (const r of runs) {
    if (r.t === '\n') { paras.push([]); continue; }
    const parts = r.t.split('\n');
    parts.forEach((p, i) => { if (i) paras.push([]); if (p) paras[paras.length - 1].push({ ...r, t: p }); });
  }
  return paras;
}

function alignOf(el) {
  const a = (el.style && el.style.textAlign) || el.getAttribute('align') || '';
  return a === 'center' ? 'center' : a === 'left' ? 'left' : a === 'right' ? 'right' : null;
}

function parseBlocks() {
  const blocks = [];
  const pushPara = (runs, type, align, list, n) => {
    for (const p of splitLines(runs)) blocks.push({ type, runs: p, align, list, n });
  };
  const walk = (parent, ctxAlign) => {
    let loose = [];
    const flush = () => { if (loose.length) { pushPara(loose, 'p', ctxAlign, null); loose = []; } };
    parent.childNodes.forEach((n) => {
      if (n.nodeType === 3) { loose.push({ t: n.nodeValue }); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName;
      if (/^(DIV|P|H1|H2|H3|H4|BLOCKQUOTE)$/.test(tag)) {
        flush();
        const hasBlock = [...n.children].some((c) => /^(DIV|P|UL|OL|TABLE|H\d)$/.test(c.tagName));
        if (hasBlock) { walk(n, alignOf(n) || ctxAlign); return; }
        const runs = []; parseInline(n, {}, runs);
        pushPara(runs, /^H\d$/.test(tag) ? 'h' : 'p', alignOf(n) || ctxAlign, null);
      } else if (tag === 'UL' || tag === 'OL') {
        flush();
        let i = 1;
        n.querySelectorAll(':scope > li').forEach((li) => { const runs = []; parseInline(li, {}, runs); pushPara(runs, 'p', alignOf(li) || alignOf(n) || ctxAlign, tag === 'UL' ? 'ul' : 'ol', i++); });
      } else if (tag === 'TABLE') {
        flush();
        const rows = [];
        n.querySelectorAll('tr').forEach((tr) => { const cells = []; tr.querySelectorAll('td,th').forEach((td) => { const runs = []; parseInline(td, {}, runs); cells.push(runs); }); rows.push(cells); });
        blocks.push({ type: 'table', rows });
      } else if (tag === 'IMG') {
        flush();
        blocks.push({ type: 'img', src: n.src, w: n.naturalWidth || 300, h: n.naturalHeight || 200, el: n });
      } else if (tag === 'BR') { flush(); blocks.push({ type: 'p', runs: [], align: null }); }
      else { const runs = []; parseInline(n, {}, runs); loose.push(...runs); }
    });
    flush();
  };
  walk(editor, null);
  // collapse a trailing empty paragraph
  while (blocks.length && blocks[blocks.length - 1].type === 'p' && !blocks[blocks.length - 1].runs.length) blocks.pop();
  return blocks;
}

/* ---------- fonts & custom uploaded fonts (IndexedDB) ---------- */
let fontCssLoaded = false;
function ensureFontCss() {
  if (fontCssLoaded) return;
  fontCssLoaded = true;
  for (const href of GOOGLE_FONTS_URLS) {
    document.head.append(h('link', { rel: 'stylesheet', href }));
  }
}

const FONT_DB = 'khatty.customfonts.v1';
const FONT_STORE = 'fonts';
function openFontDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(FONT_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(FONT_STORE)) req.result.createObjectStore(FONT_STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function saveCustomFontRecord(rec) {
  try {
    const db = await openFontDb();
    await new Promise((res, rej) => {
      const tx = db.transaction(FONT_STORE, 'readwrite');
      tx.objectStore(FONT_STORE).put(rec);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
  } catch (_) {}
}
async function deleteCustomFontRecord(id) {
  try {
    const db = await openFontDb();
    await new Promise((res, rej) => {
      const tx = db.transaction(FONT_STORE, 'readwrite');
      tx.objectStore(FONT_STORE).delete(id);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
  } catch (_) {}
}
async function restoreCustomFonts() {
  try {
    const db = await openFontDb();
    const list = await new Promise((res, rej) => {
      const tx = db.transaction(FONT_STORE, 'readonly');
      const req = tx.objectStore(FONT_STORE).getAll();
      req.onsuccess = () => res(req.result || []); req.onerror = () => rej(req.error);
    });
    for (const rec of list) {
      try {
        const face = new FontFace(rec.family, rec.buffer);
        await face.load();
        document.fonts.add(face);
        registerCustomFont({ id: rec.id, name: rec.name, family: rec.family });
      } catch (_) {}
    }
    if (list.length) { buildPanels(); scheduleRefresh(40); }
  } catch (_) {}
}
async function handleCustomFontUpload(file) {
  if (!file) return;
  const buf = await file.arrayBuffer();
  const cleanName = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[_-]+/g, ' ').trim() || 'My Font';
  const id = 'custom_' + Date.now().toString(36) + Math.floor(Math.random() * 99);
  const family = 'KhattyUser_' + id;
  const face = new FontFace(family, buf);
  await face.load();
  document.fonts.add(face);
  registerCustomFont({ id, name: cleanName, family });
  await saveCustomFontRecord({ id, name: cleanName, family, buffer: buf });
  setOpt({ arabicFont: id, latinFont: id }, { rebuild: true });
}

const fontOk = new Set();
async function loadFonts(textSample) {
  if (!document.fonts) return;
  const l = fontById(opts.latinFont), a = fontById(opts.arabicFont), z = fontById(opts.cjkFont || 'chingsung');
  const jobs = [];
  const targets = [
    [l, 'Abc Data 123'],
    [a, 'ملاحظاتي مرحبا' + (textSample || '')],
    [z, '我的笔记'],
    [{ gfont: 'Cairo', script: 'ui' }, 'الاسم Name']
  ];
  for (const [f, sample] of targets) {
    if (!f || f.custom) continue;
    const gf = f.gfont || (Array.isArray(f.name) ? f.name[1] : f.name);
    for (const w of [400, 700]) {
      const key = gf + w + (f.script || '');
      if (fontOk.has(key)) continue;
      jobs.push(document.fonts.load(`${w} 32px "${gf}"`, sample).then(() => fontOk.add(key)).catch(() => {}));
    }
  }
  if (jobs.length) await Promise.all(jobs);
}

/* ---------- render / refresh ---------- */
const previewCanvas = $('#pageCanvas');
const drawCanvas = $('#drawCanvas');
const guideCanvas = $('#guideCanvas');
let renderTimer = 0, renderToken = 0;

function currentExtra(i = pageIdx) { return { strokes: strokesByPage[i] || [], docSeed }; }

function scheduleRefresh(delay = 140) { clearTimeout(renderTimer); renderTimer = setTimeout(refresh, delay); }

async function refresh() {
  const token = ++renderToken;
  ensureFontCss();
  const blocks = parseBlocks();
  const textAll = editor.innerText || '';
  const status = $('#previewStatus');
  const lf = fontById(opts.latinFont), af = fontById(opts.arabicFont);
  const needsFonts = !document.fonts || (!lf.custom && !fontOk.has((lf.gfont || lf.name) + 400 + 'lt')) || (!af.custom && !fontOk.has((af.gfont || af.name) + 400 + 'ar'));
  if (needsFonts) status.textContent = t('fontsLoading');
  await loadFonts(textAll.slice(0, 400));
  if (token !== renderToken) return;
  status.textContent = '';
  layout = layoutDocument(blocks, opts);
  if (pageIdx >= layout.pages.length) pageIdx = layout.pages.length - 1;
  drawPreview();
  updateCounts(textAll);
  buildThumbs();
  updatePager();
  paintGuides();
}

function drawPreview() {
  const { W, H } = pageSize(opts);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = 1.35 * dpr;
  const c = renderPageCanvas(layout.pages[pageIdx] || { items: [] }, opts, scale, pageIdx, currentExtra());
  previewCanvas.width = c.width; previewCanvas.height = c.height;
  previewCanvas.getContext('2d').drawImage(c, 0, 0);
  previewCanvas.style.aspectRatio = `${W} / ${H}`;
  for (const cv of [drawCanvas, guideCanvas]) { cv.style.aspectRatio = `${W} / ${H}`; }
  drawCanvas.width = Math.round(W * 1.2); drawCanvas.height = Math.round(H * 1.2);
  guideCanvas.width = Math.round(W * 1.2); guideCanvas.height = Math.round(H * 1.2);
  paintGuides();
}

function paintGuides() {
  const ctx = guideCanvas.getContext('2d');
  ctx.clearRect(0, 0, guideCanvas.width, guideCanvas.height);
  if (!showGuides) return;
  const m = computeMetrics(opts, pageIdx), k = 1.2;
  ctx.save(); ctx.scale(k, k);
  ctx.strokeStyle = '#e8590c'; ctx.lineWidth = 1.2; ctx.setLineDash([6, 5]);
  ctx.strokeRect(m.left, m.top - m.examHead, m.contentW, m.bottomEdge - (m.top - m.examHead));
  ctx.restore();
}

function updateCounts(text) {
  const w = (text.trim().match(/\S+/g) || []).length;
  $('#counts').textContent = `${digits(w)} ${t('words')} · ${digits(text.replace(/\s/g, '').length)} ${t('chars')}`;
}

function updatePager() {
  $('#pageNo').textContent = digits(pageIdx + 1);
  $('#pageTotal').textContent = digits(layout.pages.length);
  $('#prevPage').disabled = pageIdx <= 0;
  $('#nextPage').disabled = pageIdx >= layout.pages.length - 1;
  document.querySelectorAll('#thumbs canvas').forEach((c, i) => c.parentElement.classList.toggle('on', i === pageIdx));
}

let thumbToken = 0;
function buildThumbs() {
  const box = $('#thumbs'); const tok = ++thumbToken;
  box.innerHTML = '';
  const { W, H } = pageSize(opts);
  const n = Math.min(layout.pages.length, 40);
  for (let i = 0; i < n; i++) {
    const b = h('button', { class: 'thumb' + (i === pageIdx ? ' on' : ''), type: 'button', 'aria-label': `${t('page')} ${i + 1}`, onclick: () => { pageIdx = i; drawPreview(); updatePager(); } });
    const cv = h('canvas'); cv.width = 54; cv.height = Math.round((54 * H) / W);
    b.append(cv); box.append(b);
    ((idx, canvas) => setTimeout(() => {
      if (tok !== thumbToken) return;
      const big = renderPageCanvas(layout.pages[idx], opts, 54 / W, idx, currentExtra(idx));
      canvas.getContext('2d').drawImage(big, 0, 0, canvas.width, canvas.height);
    }, 40 + i * 25))(i, cv);
  }
}

/* ---------- saving ---------- */
let saveTimer = 0;
function markDirty() {
  $('#saveState').textContent = t('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 500);
}
function save() {
  if (!doc) return;
  doc.html = editor.innerHTML; doc.opts = { ...opts }; doc.strokes = strokesByPage; doc.updated = Date.now();
  doc.name = $('#docName').value || t('untitled');
  persist();
  $('#saveState').textContent = t('saved');
}

/* ---------- settings panels ---------- */
function setOpt(patch, { rebuild = false, layoutChange = true } = {}) {
  Object.assign(opts, patch);
  markDirty();
  if (rebuild) buildPanels();
  scheduleRefresh(60);
  updateRail();
}

function slider(label, key, min, max, step, fmt) {
  const out = h('output', { text: fmt(opts[key]) });
  const input = h('input', { type: 'range', min, max, step, value: opts[key], 'aria-label': label, oninput: () => { out.textContent = fmt(+input.value); setOpt({ [key]: +input.value }); } });
  return h('label', { class: 'row slider' }, h('span', { class: 'lbl' }, label), out, input);
}
function toggle(label, desc, key, after) {
  const cb = h('input', { type: 'checkbox', role: 'switch', onchange: () => { setOpt({ [key]: cb.checked }, { rebuild: !!after }); } });
  cb.checked = !!opts[key];
  return h('label', { class: 'row toggle' }, h('span', { class: 'tx' }, h('b', { text: label }), desc ? h('small', { text: desc }) : null), cb, h('i', { class: 'sw', 'aria-hidden': 'true' }));
}
function seg(options, key, onpick) {
  return h('div', { class: 'seg', role: 'group' }, options.map(([val, label]) =>
    h('button', { type: 'button', class: opts[key] === val ? 'on' : '', onclick: () => { setOpt({ [key]: val }, { rebuild: true }); onpick && onpick(val); } }, label)));
}

const thumbCache = new Map();
function miniPaper(patchOpts) {
  const key = JSON.stringify([patchOpts, opts.latinFont]);
  const cv = h('canvas', { class: 'pthumb' });
  cv.width = 96; cv.height = 128;
  const o = { ...opts, ...patchOpts, shadow: true, texture: true, effectStrength: 30, autoSize: true, followLines: true };
  const draw = () => {
    const { W, H } = pageSize(o);
    const full = document.createElement('canvas'); full.width = 96; full.height = Math.round(96 * H / W);
    const ctx = full.getContext('2d');
    const m = drawPage(ctx, { items: [] }, o, 96 / W, 3, { docSeed: 3 });
    cv.height = full.height; cv.getContext('2d').drawImage(full, 0, 0);
  };
  requestAnimationFrame(draw);
  return cv;
}

function inkSection() {
  const list = allInks ? INKS : INKS.slice(0, 5);
  const wrap = h('div', { class: 'inks' + (allInks ? ' expanded' : '') }, list.map((i) =>
    h('button', { type: 'button', class: 'ink' + (opts.ink === i.id ? ' on' : ''), onclick: () => setOpt({ ink: i.id }, { rebuild: true }) }, h('i', { style: `background:${i.value}` }), h('span', { text: nm(i.name) }))));
  const custom = h('label', { class: 'ink custom' + (opts.ink === 'custom' ? ' on' : '') }, h('input', { type: 'color', value: opts.customInk, oninput: (e) => setOpt({ ink: 'custom', customInk: e.target.value }) }), nm(t('customInk')));
  return h('div', { class: 'sec' },
    h('div', { class: 'sec-h' }, h('b', { text: t('ink') }), h('button', { type: 'button', class: 'link', onclick: () => { allInks = !allInks; buildPanels(); }, text: `${allInks ? t('fewColors') + ' ⌃' : `${t('allColors')} (${digits(INKS.length)}) ⌄`}` })),
    wrap, allInks ? custom : null);
}

let fontFilter = 'all', fontQuery = '';
function fontDisplayName(f) { return nm(f.name); }
function fontSearchHay(f) {
  const n = Array.isArray(f.name) ? f.name.join(' ') : f.name;
  const tag = f.hand && f.hand.tag ? f.hand.tag.join(' ') : '';
  return (n + ' ' + (f.gfont || '') + ' ' + tag).toLowerCase();
}
function fontSampleText(f) {
  if (f.script === 'ar') return 'ملاحظاتي';
  if (f.script === 'zh') return '我的笔记';
  if (f.script === 'custom') return lang === 'ar' ? 'ملاحظاتي' : 'Data';
  return 'Data';
}
function realismDots(r) {
  const n = Math.max(1, Math.min(5, r || 3));
  return '●'.repeat(n) + '○'.repeat(5 - n);
}

function fontPanel() {
  const grid = h('div', { class: 'fonts' });
  const metaEl = h('div', { class: 'meta' });
  const fill = () => {
    grid.innerHTML = '';
    const q = fontQuery.trim().toLowerCase();
    const pool = allFonts();
    let list = pool.filter((f) => {
      if (fontFilter === 'fav' && !favs.has(f.id)) return false;
      if (fontFilter === 'latin' && f.script !== 'lt') return false;
      if (fontFilter === 'arabic' && f.script !== 'ar') return false;
      if (fontFilter === 'chinese' && f.script !== 'zh') return false;
      if (fontFilter === 'custom' && !f.custom) return false;
      if (q && !fontSearchHay(f).includes(q)) return false;
      return true;
    });
    list.sort((a, b) => (!!b.custom - !!a.custom) || (favs.has(b.id) - favs.has(a.id)) || ((b.r || 3) - (a.r || 3)));
    metaEl.textContent = `${digits(list.length)} ${t('fontCount')}`;
    for (const f of list) {
      const active = opts.latinFont === f.id || opts.arabicFont === f.id || opts.cjkFont === f.id;
      const sampleStyle = `font-family:${f.family},serif;` + (f.hand && f.hand.previewCss ? f.hand.previewCss : '');
      const card = h('div', { class: 'fcard' + (active ? ' on' : ''), role: 'button', tabindex: '0',
        onclick: () => {
          const patch = f.script === 'ar' ? { arabicFont: f.id } : f.script === 'zh' ? { cjkFont: f.id } : f.script === 'custom' ? { arabicFont: f.id, latinFont: f.id } : { latinFont: f.id };
          setOpt(patch, { rebuild: true });
        },
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); } } },
        h('button', { type: 'button', class: 'star' + (favs.has(f.id) ? ' on' : ''), 'aria-label': t('favs'), onclick: (e) => { e.stopPropagation(); favs.has(f.id) ? favs.delete(f.id) : favs.add(f.id); localStorage.setItem('khatty.favs', JSON.stringify([...favs])); fill(); }, text: favs.has(f.id) ? '★' : '☆' }),
        f.custom ? h('button', { type: 'button', class: 'del-font', 'aria-label': t('delFont'), title: t('delFont'), onclick: async (e) => {
          e.stopPropagation();
          removeCustomFont(f.id);
          await deleteCustomFontRecord(f.id);
          const patch = {};
          if (opts.arabicFont === f.id) patch.arabicFont = DEFAULTS.arabicFont;
          if (opts.latinFont === f.id) patch.latinFont = DEFAULTS.latinFont;
          setOpt(patch, { rebuild: true });
        }, text: '×' }) : null,
        f.hand && f.hand.tag ? h('span', { class: 'ftag', text: nm(f.hand.tag) }) : null,
        h('span', { class: 'sample', style: sampleStyle, lang: f.script === 'ar' ? 'ar' : f.script === 'zh' ? 'zh' : 'en', text: fontSampleText(f) }),
        h('span', { class: 'fname', text: fontDisplayName(f) }),
        h('span', { class: 'frate', 'aria-label': `${t('realismScore')} ${f.r || 3}/5` },
          h('span', { class: 'rdots', 'aria-hidden': 'true', text: realismDots(f.r) }),
          ' ',
          `${t('realismScore')} ${digits(f.r || 3)}/${digits(5)}`));
      grid.append(card);
    }
  };
  ensureFontCss(); fill();
  const search = h('input', { type: 'search', class: 'search', placeholder: t('search'), value: fontQuery, oninput: (e) => { fontQuery = e.target.value; fill(); } });
  const sel = h('select', { class: 'sel', 'aria-label': t('allLang'), onchange: (e) => { fontFilter = e.target.value; fill(); } },
    ...[['all', t('allLang')], ['arabic', t('arabic')], ['latin', t('latin')], ['chinese', t('chinese')], ['custom', t('myFonts')], ['fav', '★ ' + t('favs')]].map(([v, l]) => h('option', { value: v, text: l, selected: v === fontFilter })));

  // Custom font upload box ("خط يدك أنت")
  const uploadStatus = h('span', { class: 'upload-status', role: 'status' });
  const fileInp = h('input', { type: 'file', accept: '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2', hidden: true, onchange: async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      await handleCustomFontUpload(file);
      uploadStatus.textContent = t('ownFontSaved');
    } catch (_) {
      uploadStatus.textContent = t('ownFontErr');
    }
  } });
  const uploadBox = h('div', { class: 'ownfont' },
    h('b', { text: t('ownFontTitle') }),
    h('p', { class: 'hint small', text: t('ownFontDesc') }),
    h('button', { type: 'button', class: 'mini ok', onclick: () => fileInp.click(), text: '⬆ ' + t('ownFontBtn') }),
    fileInp,
    uploadStatus);

  return h('div', { class: 'pane-body' }, inkSection(), h('div', { class: 'searchrow' }, search, sel),
    metaEl, grid, uploadBox);
}

function sizePanel() {
  const out = h('output', { text: digits(opts.size) + ' px' });
  const range = h('input', { type: 'range', min: 14, max: 64, step: 1, value: opts.autoSize ? computeMetrics(opts).size : opts.size, oninput: () => pick(+range.value) });
  const pick = (v) => { out.textContent = digits(v) + ' px'; range.value = v; setOpt({ size: v, autoSize: false }); const cb = $('#autoSizeCb'); if (cb) cb.checked = false; };
  const presets = [20, 23, 26, 30, 34, 40];
  return h('div', { class: 'pane-body' },
    (() => { const x = toggle(t('autoSize'), t('autoSizeD'), 'autoSize'); x.querySelector('input').id = 'autoSizeCb'; return x; })(),
    h('div', { class: 'chips' }, presets.map((p) => h('button', { type: 'button', class: 'chip', onclick: () => pick(p), text: digits(p) }))),
    h('div', { class: 'row stepper' }, h('span', { class: 'lbl', text: t('fontSize') }),
      h('button', { type: 'button', 'aria-label': '-', onclick: () => pick(Math.max(14, (opts.autoSize ? computeMetrics(opts).size : opts.size) - 1)), text: '−' }), out,
      h('button', { type: 'button', 'aria-label': '+', onclick: () => pick(Math.min(64, (opts.autoSize ? computeMetrics(opts).size : opts.size) + 1)), text: '+' }), range),
    slider(t('lineH'), 'lineHeight', 0.8, 2.2, 0.01, (v) => v.toFixed(2) + '×'),
    slider(t('letterSp'), 'letterSpacing', -2, 8, 0.5, (v) => v + ' px'),
    slider(t('wordSp'), 'wordSpacing', -6, 30, 1, (v) => v + ' px'),
    slider(t('paraSp'), 'paraSpacing', 0, 60, 2, (v) => v + ' px'),
    toggle(t('followLines'), t('followLinesD'), 'followLines'),
    toggle(t('breakWords'), t('breakWordsD'), 'breakWords'));
}

function paperPanel() {
  const body = h('div', { class: 'pane-body' });
  body.append(
    h('div', { class: 'seg big' },
      h('button', { type: 'button', class: opts.mode === 'flat' ? 'on' : '', onclick: () => setOpt({ mode: 'flat' }, { rebuild: true }), text: t('flat') }),
      h('button', { type: 'button', class: opts.mode === 'scene' ? 'on' : '', onclick: () => setOpt({ mode: 'scene' }, { rebuild: true }), text: t('scene') })),
    h('p', { class: 'hint', text: t('paperHint') }));
  if (opts.mode === 'flat') {
    body.append(h('div', { class: 'pgrid' }, FLAT_PAPERS.map((p) =>
      h('button', { type: 'button', class: 'pcard' + (opts.paper === p.id ? ' on' : ''), onclick: () => setOpt({ paper: p.id }, { rebuild: true }) }, miniPaper({ mode: 'flat', paper: p.id }), h('span', { text: nm(p.name) })))));
    body.append(toggle(t('followLines'), t('followLinesD'), 'followLines'));
    if (opts.paper === 'exam') body.append(
      h('label', { class: 'row field' }, h('span', { class: 'lbl', text: t('examName') }), h('input', { type: 'text', value: opts.examName, oninput: (e) => setOpt({ examName: e.target.value }) })),
      h('label', { class: 'row field' }, h('span', { class: 'lbl', text: t('examSubject') }), h('input', { type: 'text', value: opts.examSubject, oninput: (e) => setOpt({ examSubject: e.target.value }) })));
  } else {
    const curScene = sceneById(opts.scene).id;
    body.append(h('div', { class: 'pgrid scenes' }, SCENES.map((s) =>
      h('button', { type: 'button', class: 'pcard' + (curScene === s.id ? ' on' : ''), onclick: () => setOpt({ scene: s.id, side: s.side }, { rebuild: true }) }, miniPaper({ mode: 'scene', scene: s.id, side: s.side }), h('span', { text: nm(s.name) })))));
    body.append(
      toggle(t('followLines'), t('followLinesD'), 'followLines'),
      toggle(t('randomPages'), t('randomPagesD'), 'randomScenes'),
      h('div', { class: 'row' }, h('span', { class: 'lbl', text: t('angle') }), seg(Object.entries(ZOOMS).map(([k, z]) => [k, nm(z.name)]), 'zoom')),
      h('div', { class: 'row' }, h('span', { class: 'lbl', text: t('side') }), seg([['left', t('left')], ['right', t('right')]], 'side', (val) => {
        const paired = pairedSceneId(opts.scene, val);
        if (paired !== opts.scene) setOpt({ scene: paired, side: val }, { rebuild: true });
      })),
      h('p', { class: 'hint small', text: t('pageSideNote') }));
  }
  return body;
}

function realPanel() {
  const body = h('div', { class: 'pane-body' });
  body.append(h('p', { class: 'hint', text: t('realHint') }),
    h('div', { class: 'seg big' }, [[0, t('tidy')], [1, t('natural')], [2, t('spont')]].map(([v, l]) =>
      h('button', { type: 'button', class: opts.realism === v && !opts.fine ? 'on' : '', onclick: () => setOpt({ realism: v, fine: false }, { rebuild: true }), text: l }))),
    toggle(t('fine'), '', 'fine', true));
  if (opts.fine) body.append(slider(t('wobble'), 'wobble', 0, 100, 1, (v) => v + '%'), slider(t('pressure'), 'pressure', 0, 100, 1, (v) => v + '%'), slider(t('jitter'), 'jitter', 0, 100, 1, (v) => v + '%'), slider(t('slant'), 'slant', 0, 100, 1, (v) => v + '%'));
  body.append(h('div', { class: 'sec-h' }, h('b', { text: t('look') })),
    toggle(t('texture'), t('textureD'), 'texture'), toggle(t('shadows'), t('shadowsD'), 'shadow'), toggle(t('blur'), t('blurD'), 'blur'),
    slider(t('strength'), 'effectStrength', 0, 100, 1, (v) => v + '%'));
  return body;
}

let linkMargins = true;
function marginsPanel() {
  const body = h('div', { class: 'pane-body' });
  const m0 = computeMetrics({ ...opts, marginsCustom: false }, 0);
  const toMM = (px) => Math.round(px / (96 / 25.4));
  const auto = { mt: toMM(m0.mar.t), mr: toMM(m0.mar.r), mb: toMM(m0.mar.b), ml: toMM(m0.mar.l) };
  const field = (key, label) => {
    const inp = h('input', { type: 'number', min: 0, max: 80, step: 1, value: opts.marginsCustom ? opts[key] : auto[key], 'aria-label': label, oninput: () => {
      const v = Math.max(0, Math.min(80, +inp.value || 0));
      const patch = opts.marginsCustom ? {} : { marginsCustom: true, ...auto };
      patch[key] = v;
      if (linkMargins) Object.assign(patch, { mt: v, mr: v, mb: v, ml: v });
      setOpt(patch, { rebuild: linkMargins || !opts.marginsCustom });
    } });
    return h('label', { class: 'mfield' }, h('span', { text: label }), inp, h('em', { text: t('mm') }));
  };
  body.append(h('div', { class: 'sec-h' }, h('b', { text: t('customMargins') }),
    h('button', { type: 'button', class: 'link', onclick: () => { setOpt({ marginsCustom: false }, { rebuild: true }); }, text: t('autoMargins') })),
    h('label', { class: 'row inline' }, h('input', { type: 'checkbox', checked: linkMargins, onchange: (e) => { linkMargins = e.target.checked; } }), h('span', { text: t('linkAll') })),
    h('div', { class: 'mbox' }, h('div', { class: 'mtop' }, field('mt', t('top'))), h('div', { class: 'mmid' }, field('ml', t('left')), h('div', { class: 'mpage' }), field('mr', t('right'))), h('div', { class: 'mbot' }, field('mb', t('bottom')))),
    toggle(t('evenPages'), t('evenD'), 'marginsEven'));
  const g = h('input', { type: 'checkbox', onchange: (e) => { showGuides = e.target.checked; paintGuides(); } }); g.checked = showGuides;
  body.append(h('label', { class: 'row toggle' }, h('span', { class: 'tx' }, h('b', { text: t('showGuides') })), g, h('i', { class: 'sw' })));
  return body;
}

const PANELS = {
  font: { title: 'pFont', render: fontPanel },
  size: { title: 'pSize', render: sizePanel },
  paper: { title: 'pPaper', render: paperPanel },
  real: { title: 'pReal', render: realPanel },
  margins: { title: 'pMargins', render: marginsPanel }
};

function railSummary(id) {
  const m = computeMetrics(opts);
  if (id === 'font') return nm(fontById(lang === 'ar' ? opts.arabicFont : opts.latinFont).name);
  if (id === 'size') return digits(m.size);
  if (id === 'paper') return opts.mode === 'scene' ? nm(sceneById(opts.scene).name) : nm((FLAT_PAPERS.find((p) => p.id === opts.paper) || FLAT_PAPERS[0]).name);
  if (id === 'real') return [t('tidy'), t('natural'), t('spont')][opts.realism];
  if (id === 'margins') return opts.marginsCustom ? `${digits(opts.ml)} · ${digits(opts.mr)}` : t('autoMargins');
  return '';
}
const RAIL_LABEL = { font: 'tFont', size: 'tSize', paper: 'tPaper', real: 'tReal', margins: 'tMargins' };
const RAIL_ICON = { font: 'Ab', size: 'Aa', paper: '▤', real: '〰', margins: '⬚' };

function updateRail() {
  document.querySelectorAll('#rail button').forEach((b) => { const s = b.querySelector('small'); if (s) s.textContent = railSummary(b.dataset.id); });
}

function buildPanels() {
  const rail = $('#rail'); rail.innerHTML = '';
  for (const id of Object.keys(PANELS)) {
    rail.append(h('button', { type: 'button', 'data-id': id, role: 'tab', 'aria-selected': panel === id ? 'true' : 'false', class: panel === id ? 'on' : '', onclick: () => { panel = id; buildPanels(); } },
      h('span', { class: 'ic', text: RAIL_ICON[id] }), h('b', { text: t(RAIL_LABEL[id]) }), h('small', { text: railSummary(id) })));
  }
  rail.append(h('button', { type: 'button', class: 'reset', onclick: () => { opts = { ...DEFAULTS }; setOpt({}, { rebuild: true }); }, text: '↺ ' + t('reset') }));
  const host = $('#panelHost'); host.innerHTML = '';
  host.append(h('div', { class: 'pane-title' }, h('b', { text: t(PANELS[panel].title) })), PANELS[panel].render());
  const pre = $('#presets'); pre.innerHTML = '';
  pre.append(h('small', { class: 'cap', text: t('quick') }),
    h('div', { class: 'chips' }, PRESETS.map((p) => h('button', { type: 'button', class: 'chip dot', onclick: () => { Object.assign(opts, p.set); setOpt({}, { rebuild: true }); } }, h('i', { style: `background:${p.dot}` }), nm(p.name)))));
}

/* ---------- static UI text ---------- */
function applyLang() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = lang === 'ar' ? 'خطّي — محرر خط اليد' : 'Khatty - handwriting editor';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('[data-tl]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tl)); el.title = t(el.dataset.tl); });
  document.querySelectorAll('[data-tp]').forEach((el) => { el.setAttribute('placeholder', t(el.dataset.tp)); });
  $('#langBtn').textContent = lang === 'ar' ? 'EN' : 'AR';
  $('#langBtn').setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل للعربي');
  $('#paraStyle').options[0].text = t('para'); $('#paraStyle').options[1].text = t('heading');
  $('#saveState').textContent = t('saved');
}

/* ---------- toolbar ---------- */
function exec(cmd, val) { editor.focus(); document.execCommand(cmd, false, val || null); onEdit(); }
function onEdit() { markDirty(); scheduleRefresh(); }

function insertHtml(html) { editor.focus(); document.execCommand('insertHTML', false, html); onEdit(); }
const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

editor.addEventListener('input', onEdit);
editor.addEventListener('paste', (e) => {
  e.preventDefault();
  const txt = (e.clipboardData || window.clipboardData).getData('text/plain');
  const lines = txt.replace(/\r\n?/g, '\n').split('\n');
  document.execCommand('insertHTML', false, lines.map((l) => `<div>${l ? escHtml(l) : '<br>'}</div>`).join(''));
  onEdit();
});

$('#tbBold').onclick = () => exec('bold');
$('#tbItalic').onclick = () => exec('italic');
$('#tbUnder').onclick = () => exec('underline');
$('#tbStrike').onclick = () => exec('strikeThrough');
$('#tbUl').onclick = () => exec('insertUnorderedList');
$('#tbOl').onclick = () => exec('insertOrderedList');
$('#tbLeft').onclick = () => exec('justifyLeft');
$('#tbCenter').onclick = () => exec('justifyCenter');
$('#tbRight').onclick = () => exec('justifyRight');
$('#paraStyle').onchange = (e) => { exec('formatBlock', e.target.value === 'h' ? 'h2' : 'div'); };

function openDialog(id) { const d = $(id); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
function closeDialogs() { document.querySelectorAll('dialog[open]').forEach((d) => d.close && d.close()); }
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeDialogs));
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

// equation
$('#tbEq').onclick = () => { $('#eqInput').value = ''; $('#eqOut').textContent = ''; openDialog('#eqDlg'); setTimeout(() => $('#eqInput').focus(), 50); };
$('#eqInput').oninput = (e) => { $('#eqOut').textContent = formatEquation(e.target.value); };
$('#eqInsert').onclick = () => { const v = formatEquation($('#eqInput').value.trim()); closeDialogs(); if (v) insertHtml(`<div style="text-align:center">${escHtml(v)}</div>`); };
// table
$('#tbTable').onclick = () => openDialog('#tblDlg');
$('#tblInsert').onclick = () => {
  const r = Math.max(1, Math.min(12, +$('#tblRows').value || 3)), c = Math.max(1, Math.min(6, +$('#tblCols').value || 3));
  let html = '<table>'; for (let i = 0; i < r; i++) { html += '<tr>'; for (let j = 0; j < c; j++) html += '<td>&nbsp;</td>'; html += '</tr>'; }
  closeDialogs(); insertHtml(html + '</table><div><br></div>');
};
// image
$('#tbImg').onclick = () => $('#imgFile').click();
$('#imgFile').onchange = (e) => {
  const f = e.target.files[0]; if (!f) return;
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const k = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); insertHtml(`<img src="${c.toDataURL('image/jpeg', 0.85)}" alt=""><div><br></div>`);
    setTimeout(refresh, 200);
  };
  img.src = url; e.target.value = '';
};
// import text
$('#tbImport').onclick = () => $('#txtFile').click();
$('#txtFile').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const txt = await f.text();
  editor.innerHTML = txt.replace(/\r\n?/g, '\n').split('\n').map((l) => `<div>${l ? escHtml(l) : '<br>'}</div>`).join('');
  if (!$('#docName').value || $('#docName').value === t('untitled')) $('#docName').value = f.name.replace(/\.[^.]+$/, '');
  e.target.value = ''; onEdit();
};

/* ---------- pager / preview buttons ---------- */
$('#prevPage').onclick = () => { if (pageIdx > 0) { pageIdx--; drawPreview(); updatePager(); } };
$('#nextPage').onclick = () => { if (pageIdx < layout.pages.length - 1) { pageIdx++; drawPreview(); updatePager(); } };
$('#zoomBtn').onclick = () => { $('#previewPane').classList.toggle('full'); document.body.classList.toggle('noscroll'); };
$('#docName').addEventListener('input', markDirty);
$('#langBtn').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('khatty.lang', lang); applyLang(); buildPanels(); updateCounts(editor.innerText || ''); updatePager(); };
$('#helpBtn').onclick = () => { const l = $('#skList'); l.innerHTML = ''; const k = T[lang].sk; [['Ctrl + B', k.bold], ['Ctrl + I', k.italic], ['Ctrl + U', k.underline], ['Ctrl + S', k.save], ['Ctrl + Shift + D', k.dl], ['Alt + ←', lang === 'ar' ? k.next : k.prev], ['Alt + →', lang === 'ar' ? k.prev : k.next], ['?', k.help], ['Esc', k.esc]].forEach(([a, b]) => l.append(h('li', null, h('kbd', { text: a }), h('span', { text: b })))); openDialog('#helpDlg'); };

// tabs on mobile
document.querySelectorAll('#mobileTabs button').forEach((b) => b.addEventListener('click', () => {
  document.body.dataset.tab = b.dataset.tab;
  document.querySelectorAll('#mobileTabs button').forEach((x) => x.classList.toggle('on', x === b));
}));
document.body.dataset.tab = 'text';

/* ---------- draw mode ---------- */
let drawing = false, drawMode = false, currentStroke = null;
function setDrawMode(on) {
  drawMode = on; $('#previewPane').classList.toggle('drawing', on);
  $('#drawBtn').classList.toggle('on', on); $('#drawBar').hidden = !on;
}
$('#drawBtn').onclick = () => setDrawMode(!drawMode);
$('#tbDraw').onclick = () => { document.body.dataset.tab = 'preview'; setDrawMode(true); };
$('#drawDone').onclick = () => setDrawMode(false);
$('#drawUndo').onclick = () => { (strokesByPage[pageIdx] || []).pop(); markDirty(); drawPreview(); buildThumbs(); };
$('#drawClear').onclick = () => { strokesByPage[pageIdx] = []; markDirty(); drawPreview(); buildThumbs(); };
function pt(e) {
  const r = drawCanvas.getBoundingClientRect(); const { W, H } = pageSize(opts);
  return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
}
drawCanvas.addEventListener('pointerdown', (e) => {
  if (!drawMode) return; drawing = true; drawCanvas.setPointerCapture(e.pointerId);
  currentStroke = { c: $('#drawColor').value, w: +$('#drawWidth').value, pts: [pt(e)] };
  (strokesByPage[pageIdx] = strokesByPage[pageIdx] || []).push(currentStroke);
});
drawCanvas.addEventListener('pointermove', (e) => {
  if (!drawing) return; currentStroke.pts.push(pt(e));
  const ctx = drawCanvas.getContext('2d'); const k = drawCanvas.width / pageSize(opts).W;
  ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height); ctx.save(); ctx.scale(k, k);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const s of strokesByPage[pageIdx]) { ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.beginPath(); s.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
  ctx.restore();
});
const endDraw = () => { if (!drawing) return; drawing = false; drawCanvas.getContext('2d').clearRect(0, 0, drawCanvas.width, drawCanvas.height); markDirty(); drawPreview(); buildThumbs(); };
drawCanvas.addEventListener('pointerup', endDraw); drawCanvas.addEventListener('pointercancel', endDraw);

/* ---------- documents drawer ---------- */
function renderDocs() {
  const list = $('#docList'); list.innerHTML = '';
  for (const d of docs) {
    const plain = (() => { const x = document.createElement('div'); x.innerHTML = d.html || ''; return x.textContent.trim().slice(0, 70); })();
    list.append(h('li', { class: d.id === doc.id ? 'on' : '' },
      h('button', { type: 'button', class: 'open', onclick: () => { save(); openDoc(d); closeDialogs(); } }, h('b', { text: d.name || t('untitled') }), h('small', { text: plain || '—' }), h('em', { text: new Date(d.updated).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }) })),
      h('button', { type: 'button', class: 'mini', onclick: () => { save(); const c = newDoc((d.name || '') + ' (2)', d.html); c.opts = { ...d.opts }; c.strokes = JSON.parse(JSON.stringify(d.strokes || {})); persist(); renderDocs(); }, text: t('dupDoc') }),
      h('button', { type: 'button', class: 'mini danger', onclick: () => { if (!confirm(t('confirmDel'))) return; docs = docs.filter((x) => x !== d); if (!docs.length) newDoc(t('untitled'), sampleHtml()); persist(); if (d === doc) openDoc(docs[0]); renderDocs(); }, text: t('delDoc') })));
  }
}
$('#docsBtn').onclick = () => { save(); renderDocs(); openDialog('#docsDlg'); };
$('#newDocBtn').onclick = () => { save(); const d = newDoc(t('untitled'), ''); persist(); openDoc(d); closeDialogs(); editor.focus(); };

/* ---------- downloads ---------- */
let quality = 'hd';
const QSCALE = { std: 1.5, hd: 2.5, '4k': 4 };
$('#dlBtn').onclick = () => openDialog('#dlDlg');
$('#dlMore').onclick = () => openDialog('#dlDlg');
document.querySelectorAll('#qSeg button').forEach((b) => b.addEventListener('click', () => { quality = b.dataset.q; document.querySelectorAll('#qSeg button').forEach((x) => x.classList.toggle('on', x === b)); }));

function dlNote(msg) { $('#dlStatus').textContent = msg; }
async function allCanvases(scale) {
  const out = [];
  for (let i = 0; i < layout.pages.length; i++) {
    dlNote(`${t('working')} ${digits(i + 1)}/${digits(layout.pages.length)}`);
    out.push(renderPageCanvas(layout.pages[i], opts, scale, i, currentExtra(i)));
    await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}
async function doDownload(kind) {
  const base = safeName($('#docName').value, 'khatty');
  const scale = QSCALE[quality];
  try {
    await loadFonts(editor.innerText.slice(0, 400));
    dlNote(t('working'));
    if (kind === 'png' || kind === 'jpg') {
      const c = renderPageCanvas(layout.pages[pageIdx], opts, scale, pageIdx, currentExtra());
      const blob = await canvasToBlob(c, kind === 'png' ? 'image/png' : 'image/jpeg', 0.93);
      downloadBlob(blob, `${base}-${pageIdx + 1}.${kind}`);
    } else if (kind === 'zip') {
      const cs = await allCanvases(scale); const entries = [];
      for (let i = 0; i < cs.length; i++) entries.push({ name: `${base}-${String(i + 1).padStart(2, '0')}.png`, data: new Uint8Array(await (await canvasToBlob(cs[i])).arrayBuffer()) });
      downloadBlob(buildZip(entries), `${base}.zip`);
    } else if (kind === 'pdf') {
      const cs = await allCanvases(Math.min(scale, 2.5));
      downloadBlob(await buildPdf(cs, { pageSize: 'a4', title: $('#docName').value || 'Khatty', ratio: pageSize(opts).H / pageSize(opts).W }), `${base}.pdf`);
    } else if (kind === 'layers') {
      const mk = async (layers) => new Uint8Array(await (await canvasToBlob(renderPageCanvas(layout.pages[pageIdx], opts, scale, pageIdx, { ...currentExtra(), layers }))).arrayBuffer());
      const entries = [
        { name: 'paper.png', data: await mk('paper') }, { name: 'ink.png', data: await mk('ink') }, { name: 'preview.png', data: await mk('all') },
        { name: 'README.txt', data: new TextEncoder().encode('paper.png = background, ink.png = transparent handwriting layer, preview.png = final page.\nStack ink.png over paper.png in any editor.\n') }
      ];
      downloadBlob(buildZip(entries), `${base}-layers-${pageIdx + 1}.zip`);
    }
    dlNote(t('done'));
  } catch (err) { dlNote(String(err && err.message || err)); }
}
document.querySelectorAll('#dlDlg [data-dl]').forEach((b) => b.addEventListener('click', () => doDownload(b.dataset.dl)));
$('#thisPageBtn').onclick = () => doDownload('png');

/* ---------- shortcuts ---------- */
document.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  else if (mod && e.shiftKey && e.key.toLowerCase() === 'd') { e.preventDefault(); openDialog('#dlDlg'); }
  else if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); (lang === 'ar' ? $('#nextPage') : $('#prevPage')).click(); }
  else if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); (lang === 'ar' ? $('#prevPage') : $('#nextPage')).click(); }
  else if (e.key === '?' && document.activeElement !== editor && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { $('#helpBtn').click(); }
  else if (e.key === 'Escape') { closeDialogs(); $('#previewPane').classList.remove('full'); document.body.classList.remove('noscroll'); }
});
window.addEventListener('beforeunload', save);

/* ---------- boot ---------- */
loadDocs();
applyLang();
ensureFontCss();
let cur = docs.find((d) => d.id === localStorage.getItem('khatty.current')) || docs[0];
if (!cur) { cur = newDoc(t('untitled'), sampleHtml()); persist(); }
if (qs.get('o')) { try { cur.opts = { ...cur.opts, ...JSON.parse(qs.get('o')) }; } catch (_) {} }
if (qs.get('p') && PANELS[qs.get('p')]) panel = qs.get('p');
openDoc(cur);
restoreCustomFonts();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => scheduleRefresh(50));
window.__khatty = { get opts() { return opts; }, setOpt, refresh, get layout() { return layout; } };
