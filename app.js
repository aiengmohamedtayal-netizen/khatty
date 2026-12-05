/* ==========================================================================
   app.js — UI wiring for خطّي
   ========================================================================== */

import {
  FONTS, INKS, PAPERS, DEFAULT_OPTIONS,
  layoutText, renderPageCanvas, computeMetrics, renderPaperThumb
} from './renderer.js';
import { buildPdf, buildZip, canvasToBlob, downloadBlob, timestamp, safeName } from './exporters.js';

const STORAGE_KEY = 'khatty.state.v2';
const PREVIEW_MAX_PAGES = 15;
const HERO_SAMPLE = 'محمد بيه،\nدي صفحة مكتوبة بخط الإيد على كشكول حقيقي.\nاكتب أي حاجة، وظبّط الخط والحبر والورق،\nوهتلاقي الصفحة جاهزة للتنزيل.\n\nNotes in English work too.\n— خطّي';

const SAMPLES = {
  arabic: 'ملخص محاضرة: مقدمة في قواعد البيانات\n\nقاعدة البيانات هي مجموعة من البيانات المنظمة بطريقة تسمح بالتخزين والاسترجاع بكفاءة. تنقسم إلى:\n١. قواعد بيانات علائقية: تعتمد على الجداول والعلاقات بينها.\n٢. قواعد بيانات غير علائقية: تعتمد على الوثائق أو المفاتيح والقيم.\n\nملاحظة: المفتاح الأساسي لازم يكون فريد لكل صف، ومينفعش يتكرر أو يكون فاضي.',
  mixed: 'خطة الأسبوع\n\nالسبت: مراجعة Algebra من صفحة ١٢ لـ ٣٠.\nالحد: شغل على مشروع الـ Data Pipeline.\nالاتنين: meeting مع الفريق الساعة ١٠ صباحًا.\n\nملاحظة: ابعت الـ report قبل يوم الاتنين.',
  latin: 'Study plan\n\nMonday: read chapter 4 and take notes.\nTuesday: practice problems 1-12.\nWednesday: review the summary before class.\n\nRemember: keep it short and clear.'
};

/* ---------- state ---------- */

const state = {
  text: '',
  opts: { ...DEFAULT_OPTIONS },
  pages: [],
  pageIndex: 0,
  exporting: false
};

const $ = (sel) => document.querySelector(sel);

const el = {
  text: $('#text'),
  counter: $('#counter'),
  fontSelect: $('#font-select'),
  fontSize: $('#font-size'),
  fontSizeOut: $('#font-size-out'),
  lineSpacing: $('#line-spacing'),
  lineSpacingOut: $('#line-spacing-out'),
  margin: $('#margin'),
  marginOut: $('#margin-out'),
  bold: $('#bold-btn'),
  underline: $('#underline-btn'),
  inks: $('#ink-swatches'),
  papers: $('#paper-grid'),
  realism: $('#realism-seg'),
  pageSize: $('#page-size'),
  quality: $('#quality'),
  pages: $('#pages'),
  pageIndicator: $('#page-indicator'),
  prev: $('#prev-page'),
  next: $('#next-page'),
  presets: $('#presets'),
  toast: $('#toast'),
  hint: $('#export-hint'),
  hero: $('#hero-canvas'),
  alignButtons: Array.from(document.querySelectorAll('[data-align]')),
  exportPdf: $('#export-pdf'),
  exportPng: $('#export-png'),
  exportZip: $('#export-zip'),
  exportJpg: $('#export-jpg')
};

/* ---------- persistence ---------- */

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ text: state.text, opts: state.opts }));
  } catch (_) { /* private mode: ignore */ }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (typeof data.text === 'string') state.text = data.text;
    if (data.opts && typeof data.opts === 'object') state.opts = { ...DEFAULT_OPTIONS, ...data.opts };
    return true;
  } catch (_) {
    return false;
  }
}

/* ---------- toast ---------- */

let toastTimer = 0;
function toast(message, ms = 2600) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), ms);
}

/* ---------- controls ---------- */

function buildFontSelect() {
  const groups = [
    { label: 'خطوط عربية', script: 'ar' },
    { label: 'Latin hands', script: 'en' }
  ];
  el.fontSelect.innerHTML = '';
  for (const group of groups) {
    const og = document.createElement('optgroup');
    og.label = group.label;
    for (const font of FONTS.filter((f) => f.script === group.script)) {
      const opt = document.createElement('option');
      opt.value = font.id;
      opt.textContent = font.label;
      og.appendChild(opt);
    }
    el.fontSelect.appendChild(og);
  }
  el.fontSelect.value = state.opts.fontId;
}

function buildInks() {
  el.inks.innerHTML = '';
  for (const ink of INKS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.style.background = ink.value;
    btn.dataset.ink = ink.id;
    btn.title = ink.label;
    btn.setAttribute('aria-label', ink.label);
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.opts.ink === ink.id));
    btn.addEventListener('click', () => {
      state.opts.ink = ink.id;
      syncInkState();
      rerender();
      save();
    });
    el.inks.appendChild(btn);
  }
}

function syncInkState() {
  for (const btn of el.inks.children) {
    btn.setAttribute('aria-checked', String(btn.dataset.ink === state.opts.ink));
  }
}

function buildPapers() {
  el.papers.innerHTML = '';
  for (const paper of PAPERS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'paper-opt';
    btn.dataset.paper = paper.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(state.opts.paper === paper.id));

    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 68;
    btn.appendChild(canvas);

    const label = document.createElement('span');
    label.textContent = paper.label;
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      state.opts.paper = paper.id;
      syncPaperState();
      rerender();
      save();
    });
    el.papers.appendChild(btn);
  }
  // thumbnails are drawn after fonts/layout are ready
  requestAnimationFrame(() => {
    for (const btn of el.papers.children) {
      const canvas = btn.querySelector('canvas');
      renderPaperThumb(canvas, btn.dataset.paper, (INKS.find((i) => i.id === state.opts.ink) || INKS[0]).value);
    }
  });
}

function syncPaperState() {
  for (const btn of el.papers.children) {
    btn.setAttribute('aria-checked', String(btn.dataset.paper === state.opts.paper));
  }
}

function syncControls() {
  el.text.value = state.text;
  el.fontSelect.value = state.opts.fontId;
  el.fontSize.value = state.opts.fontSize;
  el.fontSizeOut.textContent = state.opts.fontSize;
  el.lineSpacing.value = state.opts.lineSpacing;
  el.lineSpacingOut.textContent = Number(state.opts.lineSpacing).toFixed(2);
  el.margin.value = state.opts.margin;
  el.marginOut.textContent = state.opts.margin;
  el.pageSize.value = state.opts.pageSize;
  el.bold.setAttribute('aria-pressed', String(!!state.opts.bold));
  el.underline.setAttribute('aria-pressed', String(!!state.opts.underline));
  for (const btn of el.alignButtons) {
    btn.setAttribute('aria-pressed', String(btn.dataset.align === state.opts.align));
  }
  for (const btn of el.realism.children) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.realism) === state.opts.realism));
  }
  syncInkState();
  syncPaperState();
  updateCounter();
}

function updateCounter() {
  const text = state.text.trim();
  const words = text ? text.split(/\s+/).length : 0;
  const chars = text.length;
  el.counter.textContent = `${words.toLocaleString('ar-EG')} كلمة · ${chars.toLocaleString('ar-EG')} حرف`;
}

/* ---------- rendering ---------- */

let renderTimer = 0;
function scheduleRender(delay = 220) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(rerender, delay);
}

function rerender() {
  const { pages } = layoutText(state.text, state.opts);
  state.pages = pages;
  if (state.pageIndex >= pages.length) state.pageIndex = Math.max(0, pages.length - 1);

  const scale = Math.min(1.6, 1240 / computeMetrics(state.opts).pageW);
  const frag = document.createDocumentFragment();
  const shown = pages.slice(0, PREVIEW_MAX_PAGES);

  shown.forEach((lines, index) => {
    const card = document.createElement('div');
    card.className = 'page-card';
    card.dataset.page = String(index);
    const canvas = renderPageCanvas(lines, state.opts, scale, index);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', `صفحة ${index + 1}`);
    card.appendChild(canvas);

    const badge = document.createElement('span');
    badge.className = 'page-label';
    badge.textContent = `${index + 1} / ${pages.length}`;
    card.appendChild(badge);
    frag.appendChild(card);
  });

  if (pages.length > PREVIEW_MAX_PAGES) {
    const note = document.createElement('p');
    note.className = 'page-more';
    note.textContent = `المعاينة بتعرض أول ${PREVIEW_MAX_PAGES} صفحة — باقي ${pages.length - PREVIEW_MAX_PAGES} صفحة بيتنزّلوا عادي مع الـ PDF والـ ZIP.`;
    frag.appendChild(note);
  }

  el.pages.replaceChildren(frag);
  el.pageIndicator.textContent = `${state.pageIndex + 1} / ${pages.length}`;
  el.prev.disabled = state.pageIndex === 0;
  el.next.disabled = state.pageIndex >= pages.length - 1;
}

function goToPage(index) {
  const clamped = Math.max(0, Math.min(index, state.pages.length - 1));
  state.pageIndex = clamped;
  const card = el.pages.querySelector(`[data-page="${clamped}"]`);
  if (card) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
  el.pageIndicator.textContent = `${clamped + 1} / ${state.pages.length}`;
  el.prev.disabled = clamped === 0;
  el.next.disabled = clamped >= state.pages.length - 1;
}

function renderHero() {
  if (!el.hero) return;
  const opts = { ...DEFAULT_OPTIONS, paper: 'spiral', ink: 'blue', fontId: 'ruqaa', realism: 1, fontSize: 31, lineSpacing: 2.0, margin: 72 };
  const m = computeMetrics(opts);
  const scale = 560 / m.pageW;
  el.hero.width = Math.round(m.pageW * scale);
  el.hero.height = Math.round(m.pageH * scale);
  const ctx = el.hero.getContext('2d');
  import('./renderer.js').then(({ drawPage }) => {
    const { pages } = layoutText(HERO_SAMPLE, opts);
    drawPage(ctx, pages[0], opts, scale, 0);
  });
}

/* ---------- exports ---------- */

async function ensureFonts() {
  if (!document.fonts) return;
  const font = FONTS.find((f) => f.id === state.opts.fontId) || FONTS[0];
  try {
    await document.fonts.load(`${state.opts.bold ? '700' : '400'} 24px ${font.family}`);
    await document.fonts.load(`600 24px "Cairo"`);
  } catch (_) { /* ignore */ }
}

function setBusy(busy, message) {
  state.exporting = busy;
  for (const btn of [el.exportPdf, el.exportPng, el.exportZip, el.exportJpg]) btn.disabled = busy;
  el.hint.textContent = message || (busy ? 'بيتحوّل… استنى شوية' : 'كل حاجة بتتحوّل على جهازك');
}

async function withPages(scale, cb) {
  await ensureFonts();
  const { pages } = layoutText(state.text, state.opts);
  if (!pages.length) throw new Error('مفيش نص');
  if (pages.length > 100) throw new Error('النص أطول من 100 صفحة، قسّمه على ملفين');
  const canvases = [];
  for (let i = 0; i < pages.length; i++) {
    canvases.push(renderPageCanvas(pages[i], state.opts, scale, i));
    if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
  }
  return cb(canvases, pages);
}

async function exportPdf() {
  if (state.exporting) return;
  if (!state.text.trim()) { toast('اكتب نص الأول'); return; }
  setBusy(true, 'بيجهّز الـ PDF…');
  try {
    const scale = Number(el.quality.value) || 3;
    const blob = await withPages(scale, (canvases) => buildPdf(canvases, { pageSize: state.opts.pageSize, title: 'خطّي' }));
    downloadBlob(blob, `khatty-${timestamp()}.pdf`);
    toast('الـ PDF نزل');
  } catch (err) {
    console.error(err);
    toast(err && err.message ? err.message : 'حصلت مشكلة في تصدير الـ PDF');
  } finally {
    setBusy(false);
  }
}

async function exportPageImage(kind) {
  if (state.exporting) return;
  if (!state.text.trim()) { toast('اكتب نص الأول'); return; }
  setBusy(true, `بيجهّز صورة ${kind.toUpperCase()}…`);
  try {
    const scale = Number(el.quality.value) || 3;
    const canvas = renderPageCanvas(state.pages[state.pageIndex] || [''], state.opts, scale, state.pageIndex);
    const type = kind === 'jpg' ? 'image/jpeg' : 'image/png';
    const blob = await canvasToBlob(canvas, type, 0.94);
    downloadBlob(blob, `khatty-page-${state.pageIndex + 1}-${timestamp()}.${kind}`);
    toast(`صفحة ${state.pageIndex + 1} نزلت`);
  } catch (err) {
    console.error(err);
    toast('حصلت مشكلة في التصدير');
  } finally {
    setBusy(false);
  }
}

async function exportZip() {
  if (state.exporting) return;
  if (!state.text.trim()) { toast('اكتب نص الأول'); return; }
  setBusy(true, 'بيجهّز الـ ZIP…');
  try {
    const scale = Number(el.quality.value) || 3;
    const blob = await withPages(scale, async (canvases) => {
      const entries = [];
      for (let i = 0; i < canvases.length; i++) {
        const pageBlob = await canvasToBlob(canvases[i], 'image/png');
        entries.push({ name: `khatty-page-${String(i + 1).padStart(2, '0')}.png`, data: new Uint8Array(await pageBlob.arrayBuffer()) });
      }
      return buildZip(entries);
    });
    downloadBlob(blob, `khatty-${timestamp()}.zip`);
    toast('كل الصفحات نزلت في ملف ZIP');
  } catch (err) {
    console.error(err);
    toast('حصلت مشكلة في تصدير الـ ZIP');
  } finally {
    setBusy(false);
  }
}

/* ---------- presets ---------- */

const PRESETS = {
  school: { paper: 'spiral', ink: 'blue', fontId: 'ruqaa', realism: 1, fontSize: 24, lineSpacing: 1.9, margin: 66, bold: false, underline: false, align: 'right' },
  exam: { paper: 'exam', ink: 'black', fontId: 'ruqaa-ink', realism: 0, fontSize: 23, lineSpacing: 1.75, margin: 60, bold: false, underline: false, align: 'right' },
  elegant: { paper: 'blank', ink: 'navy', fontId: 'nastaliq', realism: 1, fontSize: 24, lineSpacing: 1.95, margin: 74, bold: false, underline: false, align: 'right' },
  rush: { paper: 'ruled', ink: 'pencil', fontId: 'marhey', realism: 2, fontSize: 23, lineSpacing: 1.62, margin: 54, bold: false, underline: false, align: 'right' },
  english: { paper: 'ruled', ink: 'blue', fontId: 'caveat', realism: 1, fontSize: 26, lineSpacing: 1.85, margin: 64, bold: false, underline: false, align: 'left' }
};

async function applyPreset(name) {
  const preset = PRESETS[name];
  if (!preset) return;
  state.opts = { ...state.opts, ...preset };
  syncControls();
  for (const btn of el.presets.children) {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset === name));
  }
  await ensureFonts();
  rerender();
  save();
}

/* ---------- events ---------- */

function bindEvents() {
  el.text.addEventListener('input', () => {
    state.text = el.text.value;
    updateCounter();
    scheduleRender();
    save();
  });

  for (const chip of document.querySelectorAll('[data-sample]')) {
    chip.addEventListener('click', () => {
      state.text = SAMPLES[chip.dataset.sample] || '';
      el.text.value = state.text;
      updateCounter();
      rerender();
      save();
    });
  }

  $('#clear-btn').addEventListener('click', () => {
    state.text = '';
    el.text.value = '';
    updateCounter();
    rerender();
    save();
  });

  el.fontSelect.addEventListener('change', async () => {
    state.opts.fontId = el.fontSelect.value;
    await ensureFonts();
    rerender();
    save();
  });

  el.fontSize.addEventListener('input', () => {
    state.opts.fontSize = Number(el.fontSize.value);
    el.fontSizeOut.textContent = state.opts.fontSize;
    scheduleRender(120);
    save();
  });

  el.lineSpacing.addEventListener('input', () => {
    state.opts.lineSpacing = Number(el.lineSpacing.value);
    el.lineSpacingOut.textContent = state.opts.lineSpacing.toFixed(2);
    scheduleRender(120);
    save();
  });

  el.margin.addEventListener('input', () => {
    state.opts.margin = Number(el.margin.value);
    el.marginOut.textContent = state.opts.margin;
    scheduleRender(120);
    save();
  });

  el.bold.addEventListener('click', () => {
    state.opts.bold = !state.opts.bold;
    el.bold.setAttribute('aria-pressed', String(state.opts.bold));
    rerender();
    save();
  });

  el.underline.addEventListener('click', () => {
    state.opts.underline = !state.opts.underline;
    el.underline.setAttribute('aria-pressed', String(state.opts.underline));
    rerender();
    save();
  });

  for (const btn of el.alignButtons) {
    btn.addEventListener('click', () => {
      state.opts.align = btn.dataset.align;
      for (const b of el.alignButtons) b.setAttribute('aria-pressed', String(b === btn));
      rerender();
      save();
    });
  }

  for (const btn of el.realism.children) {
    btn.addEventListener('click', () => {
      state.opts.realism = Number(btn.dataset.realism);
      for (const b of el.realism.children) b.setAttribute('aria-pressed', String(b === btn));
      rerender();
      save();
    });
  }

  el.pageSize.addEventListener('change', () => {
    state.opts.pageSize = el.pageSize.value;
    rerender();
    save();
  });

  for (const btn of el.presets.children) {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
  }

  el.prev.addEventListener('click', () => goToPage(state.pageIndex - 1));
  el.next.addEventListener('click', () => goToPage(state.pageIndex + 1));

  el.exportPdf.addEventListener('click', exportPdf);
  el.exportPng.addEventListener('click', () => exportPageImage('png'));
  el.exportJpg.addEventListener('click', () => exportPageImage('jpg'));
  el.exportZip.addEventListener('click', exportZip);

  document.addEventListener('keydown', (event) => {
    if (!event.altKey) return;
    if (event.key === 'ArrowLeft') { goToPage(state.pageIndex + 1); event.preventDefault(); }
    if (event.key === 'ArrowRight') { goToPage(state.pageIndex - 1); event.preventDefault(); }
  });
}

/* ---------- boot ---------- */

async function boot() {
  const restored = load();
  buildFontSelect();
  buildInks();
  buildPapers();
  syncControls();
  bindEvents();

  if (!restored || !state.text) {
    state.text = SAMPLES.arabic;
    el.text.value = state.text;
    updateCounter();
  }

  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (_) { /* ignore */ }
  }
  await ensureFonts();
  rerender();
  renderHero();
  // warm the remaining faces in the background so switching never shows a fallback
  const warm = () => { for (const font of FONTS) document.fonts.load(`400 24px ${font.family}`).catch(() => {}); };
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 2500);
}

boot();
