import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FONTS, INKS, FLAT_PAPERS, SCENES, GOOGLE_FONTS_URLS,
  splitArabicClusters, realismParams, effectiveRealism,
  sceneById, pairedSceneId, fontById, registerCustomFont, removeCustomFont, allFonts
} from './renderer.js';

test('INKS provides exactly 40 valid hex colors with Arabic and English labels', () => {
  assert.equal(INKS.length, 40);
  const ids = new Set(INKS.map((i) => i.id));
  assert.equal(ids.size, 40);
  for (const ink of INKS) {
    assert.match(ink.value, /^#[0-9a-f]{6}$/i);
    assert.equal(ink.name.length, 2);
  }
});

test('FONTS includes 106+ fonts across Latin, Arabic (neat/average/messy/doctor), and CJK with realism 1..5', () => {
  assert.ok(FONTS.length >= 106, `Expected >= 106 fonts, got ${FONTS.length}`);
  const ids = new Set(FONTS.map((f) => f.id));
  assert.equal(ids.size, FONTS.length, 'Font IDs must be unique');
  for (const f of FONTS) {
    assert.ok(f.r >= 1 && f.r <= 5, `Invalid realism rating for ${f.id}`);
    assert.ok(f.gfont && f.family);
  }
  for (const required of ['reenie', 'cthw', 'ruqaa', 'ar_avg_student', 'ar_messy', 'ar_doctor', 'ar_bad_pen', 'chingsung', 'longcang', 'wenkai', 'alkalami', 'vibes']) {
    assert.ok(ids.has(required), `Missing required font ${required}`);
  }
  assert.ok(GOOGLE_FONTS_URLS.length >= 2);
  for (const url of GOOGLE_FONTS_URLS) {
    assert.ok(url.length < 1600, `Google Fonts URL too long: ${url.length}`);
  }
});

test('splitArabicClusters preserves Arabic cursive clusters and diacritics', () => {
  assert.deepEqual(splitArabicClusters('ملاحظاتي'), ['ملا', 'حظا', 'تي']);
  assert.deepEqual(splitArabicClusters('كتب'), ['كتب']);
  assert.deepEqual(splitArabicClusters('كِتَابٌ'), ['كِتَا', 'بٌ']);
  assert.deepEqual(splitArabicClusters('hello'), ['hello']);
});

test('Arabic messy and doctor handwriting profiles amplify jitter/wobble/slant over neat Ruqaa', () => {
  const base = realismParams({ realism: 1, fine: false });
  const neat = effectiveRealism(base, fontById('ar_daily_ruqaa').hand);
  const avg = effectiveRealism(base, fontById('ar_avg_student').hand);
  const messy = effectiveRealism(base, fontById('ar_messy').hand);
  const doc = effectiveRealism(base, fontById('ar_doctor').hand);
  assert.ok(avg.jit > neat.jit);
  assert.ok(messy.jit > avg.jit);
  assert.ok(doc.sltBias > messy.sltBias);
});

test('SCENES provides 12 left/right notebook variants with legacy aliases and side pairing', () => {
  assert.equal(SCENES.length, 12);
  assert.equal(FLAT_PAPERS.length, 12);
  assert.equal(sceneById('spiral').id, 'spiral_lap_r');
  assert.equal(pairedSceneId('spiral_lap_r', 'left'), 'spiral_lap_l');
  assert.equal(pairedSceneId('cafe_l', 'right'), 'cafe_r');
});

test('Custom uploaded fonts register and remove cleanly', () => {
  const before = allFonts().length;
  registerCustomFont({ id: 'custom_test_1', name: 'My Hand', family: 'KhattyUser_test_1' });
  assert.equal(allFonts().length, before + 1);
  assert.equal(fontById('custom_test_1').custom, true);
  removeCustomFont('custom_test_1');
  assert.equal(allFonts().length, before);
});
