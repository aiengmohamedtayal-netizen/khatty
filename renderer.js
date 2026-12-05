/* ==========================================================================
   renderer.js  (Khatty v3)
   Lays rich text out on a sheet and draws it as handwriting on canvas.
   Everything is procedural: paper, notebooks, desks, spirals, shadows, hands.
   The same document + settings always draw the same page (seeded), so the
   preview and the downloaded files match.
   ========================================================================== */

/* ---------- catalogues ---------- */

// k = size multiplier so different faces look the same size at the same slider value
// lhk = natural line-height ratio of the face
// r = realism rating (1..5)
const L = (id, name, r = 3, k = 1, lhk = 1.0, extra = {}) => ({
  id, name, gfont: extra.gfont || name, family: `"${extra.gfont || name}"`, script: 'lt', k, lhk, r, ...extra
});
const A = (id, name, r = 3, k = 1, lhk = 1.2, extra = {}) => ({
  id, name, gfont: extra.gfont || (Array.isArray(name) ? name[1] : name),
  family: `"${extra.gfont || (Array.isArray(name) ? name[1] : name)}"`, script: 'ar', k, lhk, r, ...extra
});
const Z = (id, name, r = 4, k = 1, lhk = 1.15, extra = {}) => ({
  id, name, gfont: extra.gfont || name, family: `"${extra.gfont || name}"`, script: 'zh', k, lhk, r, ...extra
});

// Arabic handwriting profile presets:
// clusterSplit: splits Arabic words at natural non-joining letters so ligatures stay 100% intact while sub-words bounce & tilt organically
// jitMul/wobMul/rotMul: multipliers on baseline wobble, jitter & rotation
// sltAdd: natural forward/back slant shear; sx/sy: horizontal/vertical scale; sizeVar: per-cluster size irregularity
// gapAdd: tighter/looser sub-word spacing; prsAdd: extra ink pressure variance; doubleStroke: faint pen/pencil grain
const H_CTHW = {
  clusterSplit: true, jitMul: 1.15, wobMul: 1.15, rotMul: 1.25, sltAdd: 0.06, sx: 0.98, sy: 1.0,
  sizeVar: 0.035, gapAdd: 0, prsAdd: 0.04, previewCss: 'transform:skewX(-4deg)',
  tag: ['يدوي طبيعي', 'Natural hand']
};
const H_AVG_STUDENT = {
  clusterSplit: true, jitMul: 1.5, wobMul: 1.45, rotMul: 1.6, sltAdd: 0.08, sx: 0.96, sy: 1.02,
  sizeVar: 0.055, gapAdd: 0.3, prsAdd: 0.06, previewCss: 'transform:skewX(-6deg) scaleX(0.96)',
  tag: ['خط متوسط', 'Average']
};
const H_AVG_BALLPOINT = {
  clusterSplit: true, jitMul: 1.4, wobMul: 1.35, rotMul: 1.45, sltAdd: 0.09, sx: 0.95, sy: 0.98,
  sizeVar: 0.045, gapAdd: -0.2, prsAdd: 0.07, previewCss: 'transform:skewX(-7deg) scaleX(0.95)',
  tag: ['متوسط جاف', 'Ballpoint']
};
const H_MESSY = {
  clusterSplit: true, jitMul: 2.55, wobMul: 2.35, rotMul: 2.75, sltAdd: 0.16, sx: 0.92, sy: 1.05,
  sizeVar: 0.11, gapAdd: -0.9, prsAdd: 0.13, doubleStroke: 0.16, previewCss: 'transform:skewX(-12deg) rotate(-1.6deg) scaleX(0.93)',
  tag: ['خط سيء', 'Messy']
};
const H_RUSHED_BAD = {
  clusterSplit: true, jitMul: 2.35, wobMul: 2.2, rotMul: 2.45, sltAdd: 0.15, sx: 0.89, sy: 1.03,
  sizeVar: 0.095, gapAdd: -1.1, prsAdd: 0.12, previewCss: 'transform:skewX(-11deg) rotate(1.2deg) scaleX(0.9)',
  tag: ['سيء ومستعجل', 'Rushed']
};
const H_DOCTOR = {
  clusterSplit: true, jitMul: 2.9, wobMul: 2.75, rotMul: 3.1, sltAdd: 0.25, sx: 1.18, sy: 0.82,
  sizeVar: 0.13, gapAdd: -2.2, prsAdd: 0.18, doubleStroke: 0.14, previewCss: 'transform:skewX(-18deg) scaleX(1.12) scaleY(0.84)',
  tag: ['خط دكتور', 'Doctor']
};
const H_DAILY_RUQAA = {
  clusterSplit: true, jitMul: 0.85, wobMul: 0.85, rotMul: 0.9, sltAdd: 0.04, sx: 1.0, sy: 1.0,
  sizeVar: 0.025, gapAdd: 0, prsAdd: 0.03, previewCss: 'transform:skewX(-3deg)',
  tag: ['خط جيد', 'Neat']
};
const H_PENCIL_CASUAL = {
  clusterSplit: true, jitMul: 1.55, wobMul: 1.5, rotMul: 1.65, sltAdd: 0.07, sx: 0.98, sy: 1.0,
  sizeVar: 0.055, gapAdd: 0.2, prsAdd: 0.16, doubleStroke: 0.22, previewCss: 'transform:skewX(-5deg);opacity:.85',
  tag: ['رصاص عفوي', 'Pencil']
};
const H_BEGINNER = {
  clusterSplit: true, jitMul: 1.95, wobMul: 1.85, rotMul: 2.1, sltAdd: -0.04, sx: 1.04, sy: 1.08,
  sizeVar: 0.085, gapAdd: 1.2, prsAdd: 0.09, previewCss: 'transform:rotate(1.4deg) scaleY(1.06)',
  tag: ['مبتدئ', 'Beginner']
};

export const FONTS = [
  /* ===== Realism 5/5 ===== */
  L('reenie', 'Reenie Beanie', 5, 1.25, 0.95),
  A('cthw', 'CTHW Hand', 5, 1.0, 1.15, { gfont: 'Aref Ruqaa', hand: H_CTHW }),
  A('ruqaa', 'Aref Ruqaa', 5, 1.0, 1.15, { hand: { clusterSplit: true, jitMul: 0.9, wobMul: 0.9, rotMul: 0.95, sltAdd: 0.02, sx: 1, sy: 1, sizeVar: 0.02, gapAdd: 0, prsAdd: 0.02 } }),
  A('ar_avg_student', ['خط طالب متوسط', 'Average Student Hand'], 5, 0.92, 1.22, { gfont: 'Playpen Sans Arabic', hand: H_AVG_STUDENT }),
  A('ar_messy', ['خط سيء وسريع', 'Messy Fast Arabic'], 5, 1.0, 1.18, { gfont: 'Aref Ruqaa', hand: H_MESSY }),
  A('ar_doctor', ['خط دكتور (مشبك)', 'Doctor Scribble'], 5, 0.86, 1.48, { gfont: 'Noto Nastaliq Urdu', hand: H_DOCTOR }),
  A('ar_avg_ballpoint', ['خط قلم جاف عادي', 'Everyday Ballpoint'], 5, 1.22, 1.05, { gfont: 'Lateef', hand: H_AVG_BALLPOINT }),
  A('ar_bad_pen', ['خط مذاكرة مستعجل', 'Rushed Exam Messy'], 5, 0.92, 1.2, { gfont: 'Playpen Sans Arabic', hand: H_RUSHED_BAD }),
  A('ar_daily_ruqaa', ['خط رقعة يومي (جيد)', 'Daily Neat Ruqaa'], 5, 1.0, 1.15, { gfont: 'Aref Ruqaa', hand: H_DAILY_RUQAA }),
  L('nothing', 'Nothing You Could Do', 5, 0.95, 1.0),
  L('homemade', 'Homemade Apple', 5, 0.72, 1.25),
  L('belle', 'La Belle Aurore', 5, 0.9, 1.1),
  L('fuggles', 'Fuggles', 5, 0.95, 1.3),
  L('edu', 'Edu AU VIC WA NT Hand', 5, 0.95, 1.1),
  L('dawning', 'Dawning of a New Day', 5, 1.0, 1.0),
  L('zeyada', 'Zeyada', 5, 1.25, 0.95),
  L('kristi', 'Kristi', 5, 1.35, 0.95),
  L('squarepeg', 'Square Peg', 5, 1.3, 0.9),
  L('waiting', 'Waiting for the Sunrise', 5, 1.0, 1.0),
  L('annie', 'Annie Use Your Telescope', 5, 1.0, 1.0),
  L('girlnextdoor', 'The Girl Next Door', 5, 0.92, 1.05),
  L('rainbow', 'Over the Rainbow', 5, 1.05, 1.0),
  L('cedarville', 'Cedarville Cursive', 5, 0.95, 1.0),
  L('justme', 'Just Me Again Down Here', 5, 1.1, 0.95),
  L('loved', 'Loved by the King', 5, 1.05, 1.0),
  L('sue', 'Sue Ellen Francisco', 5, 1.3, 0.9),
  L('shadows', 'Shadows Into Light', 5, 1.05, 1.0),
  L('shadows2', 'Shadows Into Light Two', 5, 1.05, 1.0),
  L('ooohbaby', 'Oooh Baby', 5, 1.05, 1.0),
  L('grapenuts', 'Grape Nuts', 5, 1.0, 1.0),

  /* ===== Realism 4/5 ===== */
  L('caveat', 'Caveat', 4, 1.05, 0.95),
  L('indie', 'Indie Flower', 4, 0.95, 1.0),
  L('kalam', 'Kalam', 4, 0.95, 1.05),
  L('covered', 'Covered By Your Grace', 4, 1.1, 1.0),
  L('nanum', 'Nanum Pen Script', 4, 1.35, 0.9),
  L('giveyou', 'Give You Glory', 4, 1.0, 1.0),
  L('calligraffitti', 'Calligraffitti', 4, 0.95, 1.1),
  L('badscript', 'Bad Script', 4, 0.95, 1.05),
  L('marck', 'Marck Script', 4, 1.05, 1.0),
  L('mrsdelafield', 'Mrs Saint Delafield', 4, 1.15, 1.1),
  A('ruqaaink', 'Aref Ruqaa Ink', 4, 1.0, 1.15),
  A('ar_pencil_casual', ['خط رصاص عفوي', 'Casual Pencil'], 4, 1.15, 1.1, { gfont: 'Harmattan', hand: H_PENCIL_CASUAL }),
  A('ar_beginner', ['خط كراسة ابتدائي', 'Beginner Hand'], 4, 0.9, 1.24, { gfont: 'Playpen Sans Arabic', hand: H_BEGINNER }),
  Z('chingsung', 'Ching Sung Round', 4, 1.0, 1.15, { gfont: 'Zhi Mang Xing' }),
  Z('longcang', 'Long Cang', 4, 1.05, 1.15),

  /* ===== Realism 3/5 ===== */
  L('gloria', 'Gloria Hallelujah', 3, 0.82, 1.1),
  L('patrick', 'Patrick Hand', 3, 1.0, 1.0),
  L('architects', 'Architects Daughter', 3, 0.9, 1.0),
  L('handlee', 'Handlee', 3, 0.95, 1.0),
  L('gochi', 'Gochi Hand', 3, 0.95, 1.0),
  L('justanother', 'Just Another Hand', 3, 1.35, 0.9),
  L('coming', 'Coming Soon', 3, 0.85, 1.0),
  L('schoolbell', 'Schoolbell', 3, 0.95, 1.0),
  L('neucha', 'Neucha', 3, 0.98, 1.0),
  L('mynerve', 'Mynerve', 3, 0.92, 1.05),
  L('swanky', 'Swanky and Moo Moo', 3, 1.08, 1.0),
  L('playwritegbj', 'Playwrite GB J', 3, 0.82, 1.2),
  L('playwriteustrad', 'Playwrite US Trad', 3, 0.82, 1.2),
  L('playwriteaunsw', 'Playwrite AU NSW', 3, 0.82, 1.2),
  L('edusa', 'Edu SA Beginner', 3, 0.95, 1.1),
  L('edunsw', 'Edu NSW ACT Foundation', 3, 0.95, 1.1),
  L('eduqld', 'Edu QLD Beginner', 3, 0.95, 1.1),
  L('edutas', 'Edu TAS Beginner', 3, 0.95, 1.1),
  L('eduvic', 'Edu VIC WA NT Beginner', 3, 0.95, 1.1),
  L('sedgwick', 'Sedgwick Ave', 3, 0.95, 1.0),
  L('mansalva', 'Mansalva', 3, 0.95, 1.0),
  L('rocksalt', 'Rock Salt', 3, 0.62, 1.4),
  L('caveatbrush', 'Caveat Brush', 3, 1.02, 1.0),
  L('mrdafoe', 'Mr Dafoe', 3, 1.05, 1.05),
  L('montez', 'Montez', 3, 1.05, 1.0),
  L('comforter', 'Comforter', 3, 1.2, 1.05),
  L('kavivanar', 'Kavivanar', 3, 0.92, 1.1),
  L('charm', 'Charm', 3, 0.95, 1.1),
  L('bilbo', 'Bilbo', 3, 1.15, 0.98),
  L('sunshiney', 'Sunshiney', 3, 1.05, 1.0),
  L('rancho', 'Rancho', 3, 1.15, 0.95),
  L('allison', 'Allison', 3, 1.25, 1.0),
  A('marhey', 'Marhey', 3, 0.95, 1.2),
  A('playpenar', 'Playpen Sans Arabic', 3, 0.9, 1.2),
  A('nastaliq', 'Noto Nastaliq Urdu', 3, 0.8, 1.6),
  A('gulzar', 'Gulzar', 3, 0.95, 1.5),
  A('ruwudu', 'Ruwudu', 3, 1.0, 1.3),
  Z('wenkai', 'Wenkai Hand', 3, 0.95, 1.2, { gfont: 'LXGW WenKai TC' }),

  /* ===== Realism 2/5 ===== */
  L('satisfy', 'Satisfy', 2, 0.95, 1.05),
  L('dancing', 'Dancing Script', 2, 0.98, 1.05),
  L('yellowtail', 'Yellowtail', 2, 1.0, 1.05),
  L('cookie', 'Cookie', 2, 1.1, 1.0),
  L('damion', 'Damion', 2, 1.05, 1.0),
  L('meddon', 'Meddon', 2, 0.72, 1.35),
  L('caramel', 'Caramel', 2, 1.25, 1.0),
  L('ole', 'Ole', 2, 1.2, 1.0),
  L('marker', 'Permanent Marker', 2, 0.8, 1.1),
  L('delicious', 'Delicious Handrawn', 2, 1.2, 0.95),
  L('itim', 'Itim', 2, 0.95, 1.05),
  L('mali', 'Mali', 2, 0.9, 1.1),
  L('sriracha', 'Sriracha', 2, 0.92, 1.1),
  L('shortstack', 'Short Stack', 2, 0.85, 1.05),
  L('comicneue', 'Comic Neue', 2, 0.92, 1.05),
  L('delius', 'Delius', 2, 0.9, 1.05),
  L('playpen', 'Playpen Sans', 2, 0.9, 1.1),
  L('pangolin', 'Pangolin', 2, 0.92, 1.05),
  L('dekko', 'Dekko', 2, 0.98, 1.05),
  L('fuzzybubbles', 'Fuzzy Bubbles', 2, 0.85, 1.1),
  L('craftygirls', 'Crafty Girls', 2, 0.88, 1.15),
  L('walter', 'Walter Turncoat', 2, 0.85, 1.0),
  L('patricksc', 'Patrick Hand SC', 2, 0.98, 1.0),
  L('amatic', 'Amatic SC', 2, 1.25, 0.95),
  A('alkalami', 'Alkalami', 2, 0.98, 1.3),
  A('amiri', 'Amiri', 2, 0.95, 1.4),
  A('scheherazade', 'Scheherazade New', 2, 1.0, 1.25),
  A('lateef', 'Lateef', 2, 1.25, 1.0),
  A('harmattan', 'Harmattan', 2, 1.15, 1.1),
  A('katibeh', 'Katibeh', 2, 1.1, 1.0),
  A('mirza', 'Mirza', 2, 1.0, 1.2),

  /* ===== Realism 1/5 ===== */
  A('vibes', 'Vibes', 1, 1.1, 1.0),
  A('blakaink', 'Blaka Ink', 1, 1.0, 1.2),
  A('lemonada', 'Lemonada', 1, 0.85, 1.25),
  A('rakkas', 'Rakkas', 1, 0.95, 1.15),
  A('reemink', 'Reem Kufi Ink', 1, 0.95, 1.15),
  A('kufam', 'Kufam', 1, 0.9, 1.2),
  A('qahiri', 'Qahiri', 1, 1.0, 1.1),
  A('elmessiri', 'El Messiri', 1, 0.95, 1.15),
  A('naskh', 'Noto Naskh Arabic', 1, 0.9, 1.4)
];

/* ---------- custom uploaded fonts registry ---------- */
const CUSTOM_FONTS = [];

export function registerCustomFont({ id, name, family }) {
  const idx = CUSTOM_FONTS.findIndex((f) => f.id === id);
  const entry = {
    id,
    name,
    gfont: family || name,
    family: `"${family || name}"`,
    script: 'custom',
    k: 1.0,
    lhk: 1.15,
    r: 5,
    custom: true,
    hand: { clusterSplit: true, jitMul: 0.85, wobMul: 0.85, rotMul: 0.85, sltAdd: 0, sx: 1, sy: 1, sizeVar: 0.02, gapAdd: 0, prsAdd: 0.02 }
  };
  if (idx >= 0) CUSTOM_FONTS[idx] = entry;
  else CUSTOM_FONTS.unshift(entry);
  return entry;
}

export function removeCustomFont(id) {
  const idx = CUSTOM_FONTS.findIndex((f) => f.id === id);
  if (idx >= 0) CUSTOM_FONTS.splice(idx, 1);
}

export function allFonts() {
  return [...CUSTOM_FONTS, ...FONTS];
}

export const fontById = (id) => allFonts().find((f) => f.id === id) || FONTS[0];

// Chunk unique Google Font families into safe URL lengths (~24 families per stylesheet)
const UNIQUE_GFONTS = [...new Set([...FONTS.map((f) => f.gfont), 'Cairo'])];
export const GOOGLE_FONTS_URLS = [];
for (let i = 0; i < UNIQUE_GFONTS.length; i += 24) {
  const chunk = UNIQUE_GFONTS.slice(i, i + 24);
  GOOGLE_FONTS_URLS.push(
    'https://fonts.googleapis.com/css2?' +
      chunk.map((n) => 'family=' + encodeURIComponent(n).replace(/%20/g, '+')).join('&') +
      '&display=swap'
  );
}
export const GOOGLE_FONTS_URL = GOOGLE_FONTS_URLS[0];

/* ---------- 40 realistic ink colors ---------- */
export const INKS = [
  { id: 'black', name: ['أسود', 'Black'], value: '#1b1b1d' },
  { id: 'blue', name: ['أزرق', 'Blue'], value: '#1f3f9b' },
  { id: 'red', name: ['أحمر', 'Red'], value: '#9b2222' },
  { id: 'green', name: ['أخضر', 'Green'], value: '#1f5c3a' },
  { id: 'purple', name: ['بنفسجي', 'Purple'], value: '#4c2f8a' },
  { id: 'navy', name: ['كحلي', 'Navy'], value: '#14234d' },
  { id: 'royal', name: ['أزرق ملكي', 'Royal blue'], value: '#1d4ed8' },
  { id: 'bicblue', name: ['حبر جاف أزرق', 'Ballpoint blue'], value: '#173885' },
  { id: 'cobalt', name: ['كوبالت', 'Cobalt'], value: '#0f52ba' },
  { id: 'sky', name: ['سماوي داكن', 'Deep sky'], value: '#0369a1' },
  { id: 'cerulean', name: ['أزرق سماوي', 'Cerulean'], value: '#0284c7' },
  { id: 'indigo', name: ['نيلي', 'Indigo'], value: '#312e81' },
  { id: 'midnight', name: ['أزرق ليلي', 'Midnight'], value: '#0f172a' },
  { id: 'pencil', name: ['رصاص HB', 'Pencil HB'], value: '#555a62' },
  { id: 'pencil2b', name: ['رصاص 2B غامق', 'Pencil 2B'], value: '#3b3f46' },
  { id: 'charcoal', name: ['فحمي', 'Charcoal'], value: '#2b2d30' },
  { id: 'slate', name: ['رمادي أردوازي', 'Slate'], value: '#475569' },
  { id: 'gray', name: ['رمادي', 'Gray'], value: '#6b7078' },
  { id: 'crimson', name: ['قرمزي', 'Crimson'], value: '#b91c1c' },
  { id: 'burgundy', name: ['نبيتي', 'Burgundy'], value: '#7f1d1d' },
  { id: 'maroon', name: ['عنابي', 'Maroon'], value: '#6b1d2f' },
  { id: 'ruby', name: ['ياقوتي', 'Ruby'], value: '#9f1239' },
  { id: 'coral', name: ['مرجاني', 'Coral'], value: '#c2410c' },
  { id: 'rust', name: ['صدئ', 'Rust'], value: '#9a3412' },
  { id: 'orange', name: ['برتقالي', 'Orange'], value: '#c25a0c' },
  { id: 'amber', name: ['عنبري', 'Amber'], value: '#b45309' },
  { id: 'ochre', name: ['مغرة ذهبية', 'Ochre'], value: '#a16207' },
  { id: 'sepia', name: ['سيبيا قديم', 'Sepia'], value: '#5c4028' },
  { id: 'brown', name: ['بني', 'Brown'], value: '#5b3a1e' },
  { id: 'espresso', name: ['إسبريسو', 'Espresso'], value: '#3e2723' },
  { id: 'forest', name: ['أخضر غابات', 'Forest'], value: '#14532d' },
  { id: 'emerald', name: ['زمردي', 'Emerald'], value: '#047857' },
  { id: 'pine', name: ['صنوبري', 'Pine'], value: '#115e59' },
  { id: 'olive', name: ['زيتوني', 'Olive'], value: '#4d5d2b' },
  { id: 'teal', name: ['تركواز', 'Teal'], value: '#127a7a' },
  { id: 'cyan', name: ['فيروزي غامق', 'Deep cyan'], value: '#0e7490' },
  { id: 'plum', name: ['برقوقي', 'Plum'], value: '#581c87' },
  { id: 'violet', name: ['بنفسجي فاتح', 'Violet'], value: '#6d28d9' },
  { id: 'magenta', name: ['أرجواني', 'Magenta'], value: '#86198f' },
  { id: 'pink', name: ['وردي', 'Pink'], value: '#b02a6b' }
];

/* ---------- 12 flat paper styles ---------- */
export const FLAT_PAPERS = [
  { id: 'ruled', name: ['مسطّرة', 'Ruled'] },
  { id: 'school', name: ['مسطّرة بهامش يسار', 'Ruled + left margin'] },
  { id: 'school_ar', name: ['مسطّرة بهامش يمين', 'Ruled + right margin'] },
  { id: 'grid', name: ['مربعات', 'Grid'] },
  { id: 'dotted', name: ['منقّطة', 'Dotted'] },
  { id: 'blank', name: ['سادة', 'Blank'] },
  { id: 'exam', name: ['ورقة امتحان', 'Exam sheet'] },
  { id: 'cornell', name: ['ورقة كورنيل', 'Cornell notes'] },
  { id: 'legal', name: ['أصفر قانوني', 'Legal pad'] },
  { id: 'aged', name: ['ورق قديم', 'Aged'] },
  { id: 'english4', name: ['كراسة 4 سطور', '4-line copybook'] },
  { id: 'cream', name: ['ورق كريمي', 'Cream stationery'] }
];

/* ---------- 12 notebook photo scenes (true left & right pages) ---------- */
export const SCENES = [
  { id: 'spiral_lap_r', group: 'spiral_lap', side: 'right', name: ['كشكول سلك على الرجل · صفحة يمين', 'Spiral on lap · right page'], desk: 'lap', bind: 'spiral', rule: 'ruled', paper: '#f5f2e9', line: 'rgba(84,114,172,0.55)', cover: '#2d3a4b' },
  { id: 'spiral_lap_l', group: 'spiral_lap', side: 'left', name: ['كشكول سلك على الرجل · صفحة شمال', 'Spiral on lap · left page'], desk: 'lap', bind: 'spiral', rule: 'ruled', paper: '#f5f2e9', line: 'rgba(84,114,172,0.55)', cover: '#2d3a4b' },
  { id: 'stitched_desk_l', group: 'stitched_desk', side: 'left', name: ['كشكول مخيط على المكتب · صفحة شمال', 'Stitched on desk · left page'], desk: 'wood', bind: 'stitch', rule: 'ruled', paper: '#f7f3e6', line: 'rgba(112,128,150,0.5)', cover: '#3f3024' },
  { id: 'stitched_desk_r', group: 'stitched_desk', side: 'right', name: ['كشكول مخيط على المكتب · صفحة يمين', 'Stitched on desk · right page'], desk: 'wood', bind: 'stitch', rule: 'ruled', paper: '#f7f3e6', line: 'rgba(112,128,150,0.5)', cover: '#3f3024' },
  { id: 'grid_class_l', group: 'grid_class', side: 'left', name: ['كشكول مربعات في الفصل · صفحة شمال', 'Graph in classroom · left page'], desk: 'classroom', bind: 'spiral', rule: 'grid', paper: '#f5f5ef', line: 'rgba(66,128,150,0.45)', cover: '#2f5d4a' },
  { id: 'grid_class_r', group: 'grid_class', side: 'right', name: ['كشكول مربعات في الفصل · صفحة يمين', 'Graph in classroom · right page'], desk: 'classroom', bind: 'spiral', rule: 'grid', paper: '#f5f5ef', line: 'rgba(66,128,150,0.45)', cover: '#2f5d4a' },
  { id: 'cafe_l', group: 'cafe', side: 'left', name: ['نوتة في كافيه · صفحة شمال', 'Café notebook · left page'], desk: 'marble', bind: 'stitch', rule: 'dotted', paper: '#f8f1e0', line: 'rgba(120,100,80,0.5)', cover: '#5b3c27' },
  { id: 'cafe_r', group: 'cafe', side: 'right', name: ['نوتة في كافيه · صفحة يمين', 'Café notebook · right page'], desk: 'marble', bind: 'stitch', rule: 'dotted', paper: '#f8f1e0', line: 'rgba(120,100,80,0.5)', cover: '#5b3c27' },
  { id: 'night_l', group: 'night', side: 'left', name: ['كشكول على المكتب بالليل · صفحة شمال', 'Night desk · left page'], desk: 'night', bind: 'spiral', rule: 'ruled', paper: '#efe9d9', line: 'rgba(90,110,150,0.5)', cover: '#1a2334' },
  { id: 'night_r', group: 'night', side: 'right', name: ['كشكول على المكتب بالليل · صفحة يمين', 'Night desk · right page'], desk: 'night', bind: 'spiral', rule: 'ruled', paper: '#efe9d9', line: 'rgba(90,110,150,0.5)', cover: '#1a2334' },
  { id: 'green_school_l', group: 'green_school', side: 'left', name: ['كشكول مدرسة أخضر · صفحة شمال', 'Green school · left page'], desk: 'green', bind: 'spiral', rule: 'ruled', paper: '#f3f5ea', line: 'rgba(70,130,110,0.55)', cover: '#214c36' },
  { id: 'green_school_r', group: 'green_school', side: 'right', name: ['كشكول مدرسة أخضر · صفحة يمين', 'Green school · right page'], desk: 'green', bind: 'spiral', rule: 'ruled', paper: '#f3f5ea', line: 'rgba(70,130,110,0.55)', cover: '#214c36' }
];

const SCENE_ALIASES = {
  spiral: 'spiral_lap_r',
  stitched: 'stitched_desk_r',
  grid: 'grid_class_r',
  cafe: 'cafe_r',
  night: 'night_r',
  green: 'green_school_r'
};

export function sceneById(id) {
  const realId = SCENE_ALIASES[id] || id;
  return SCENES.find((s) => s.id === realId) || SCENES[0];
}

export function pairedSceneId(id, side) {
  const sc = sceneById(id);
  const match = SCENES.find((s) => s.group === sc.group && s.side === side);
  return match ? match.id : sc.id;
}

export const ZOOMS = {
  wide: { name: ['واسعة', 'Wide'], r: [0.075, 0.05, 0.85, 0.9], rot: 1.3 },
  close: { name: ['أقرب', 'Closer'], r: [0.025, 0.012, 0.95, 0.976], rot: 0.9 },
  closest: { name: ['الأقرب', 'Closest'], r: [-0.04, -0.03, 1.08, 1.06], rot: 0.6 }
};

export const PRESETS = [
  { id: 'school', name: ['كشكول مدرسة', 'School notebook'], dot: '#1f3f9b',
    set: { mode: 'scene', scene: 'spiral_lap_r', side: 'right', zoom: 'wide', ink: 'blue', arabicFont: 'cthw', realism: 1, autoSize: true, followLines: true, texture: true, shadow: true, blur: false } },
  { id: 'avgstudent', name: ['خط طالب متوسط', 'Average student'], dot: '#173885',
    set: { mode: 'scene', scene: 'green_school_r', side: 'right', zoom: 'wide', ink: 'bicblue', arabicFont: 'ar_avg_student', realism: 1, autoSize: true, followLines: true, texture: true, shadow: true, blur: false } },
  { id: 'messy', name: ['خط سيء وسريع', 'Messy fast'], dot: '#14234d',
    set: { mode: 'scene', scene: 'stitched_desk_r', side: 'right', zoom: 'close', ink: 'navy', arabicFont: 'ar_messy', realism: 2, autoSize: true, followLines: true, texture: true, shadow: true, blur: false } },
  { id: 'exam', name: ['ورقة امتحان', 'Exam paper'], dot: '#1b1b1d',
    set: { mode: 'flat', paper: 'exam', ink: 'black', arabicFont: 'ar_avg_ballpoint', realism: 0, autoSize: true, followLines: true, texture: false, shadow: false, blur: false } },
  { id: 'memo', name: ['مذكرة أنيقة', 'Neat notes'], dot: '#14234d',
    set: { mode: 'flat', paper: 'school_ar', ink: 'navy', arabicFont: 'ar_daily_ruqaa', realism: 0, autoSize: true, followLines: true, texture: true, shadow: false, blur: false } },
  { id: 'quick', name: ['كتابة مستعجلة', 'Quick scribble'], dot: '#555a62',
    set: { mode: 'scene', scene: 'night_r', side: 'right', zoom: 'close', ink: 'pencil', arabicFont: 'ar_bad_pen', realism: 2, autoSize: true, followLines: true, texture: true, shadow: true, blur: true } }
];

export const DEFAULTS = {
  latinFont: 'reenie',
  arabicFont: 'cthw',
  cjkFont: 'chingsung',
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
  scene: 'spiral_lap_r',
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
const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const LAT_RE = /[A-Za-z\u00C0-\u024F0-9]/;
export const hasArabic = (s) => AR_RE.test(s);
export const hasCjk = (s) => CJK_RE.test(s);
const MM = 96 / 25.4;

// Split an Arabic word into connected cursive clusters (rasm) after non-left-joining letters.
// Preserves 100% of Arabic cursive shaping & diacritics while enabling realistic per-cluster jitter!
const AR_BREAK_RE = /^[\u0622\u0623\u0624\u0625\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0649\u0671]$/;
const AR_MARK_RE = /^[\u064B-\u065F\u0670\u06D6-\u06ED]$/;

export function splitArabicClusters(word) {
  const s = String(word || '');
  if (!s || !hasArabic(s)) return [s];
  const chars = [...s];
  const clusters = [];
  let cur = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    cur += ch;
    if (AR_BREAK_RE.test(ch)) {
      // keep any trailing diacritic marks attached to this letter
      while (i + 1 < chars.length && AR_MARK_RE.test(chars[i + 1])) {
        cur += chars[++i];
      }
      // keep trailing punctuation attached if it's the final char
      if (i + 1 === chars.length - 1 && !AR_RE.test(chars[i + 1])) {
        cur += chars[++i];
      }
      clusters.push(cur);
      cur = '';
    }
  }
  if (cur) {
    if (clusters.length && !AR_RE.test(cur)) clusters[clusters.length - 1] += cur;
    else clusters.push(cur);
  }
  return clusters.length ? clusters : [s];
}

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

export function fontStack(opts, script = null) {
  const l = fontById(opts.latinFont);
  const a = fontById(opts.arabicFont);
  const z = fontById(opts.cjkFont || 'chingsung');
  if (script === 'ar') return `${a.family}, ${l.family}, "Cairo", sans-serif`;
  if (script === 'zh') return `${z.family}, ${l.family}, sans-serif`;
  return `${l.family}, ${a.family}, ${z.family}, "Cairo", sans-serif`;
}

function activeFonts(opts) {
  return {
    l: fontById(opts.latinFont),
    a: fontById(opts.arabicFont),
    z: fontById(opts.cjkFont || 'chingsung')
  };
}

/* ---------- metrics ---------- */

export function pageSize(opts) {
  return opts.mode === 'scene' ? { W: 794, H: 1058 } : { W: 794, H: 1123 };
}

function effectiveSceneSide(opts, sc) {
  if (sc && sc.side) return sc.side;
  return opts.side || 'right';
}

export function computeMetrics(opts, pageIndex = 0) {
  const { W, H } = pageSize(opts);
  const f = activeFonts(opts);
  const kAvg = (f.l.k + f.a.k) / 2;
  const kUse = opts.arabicPrimary ? f.a.k : kAvg;
  const lhk = (f.l.lhk + f.a.lhk) / 2;
  let rect = { x: 0, y: 0, w: W, h: H };
  if (opts.mode === 'scene') {
    const z = ZOOMS[opts.zoom] || ZOOMS.wide;
    rect = { x: z.r[0] * W, y: z.r[1] * H, w: z.r[2] * W, h: z.r[3] * H };
  }
  const pitch = opts.mode === 'scene' ? Math.round(rect.w / 25.5) : 33;
  let size, lh;
  if (opts.autoSize) {
    size = Math.round(pitch * (opts.mode === 'scene' ? 1.08 : 0.95) * kUse);
  } else size = opts.size;
  const baseLh = size * (opts.lineHeight || 1.1) * (lhk / 1.0) / Math.max(0.8, kUse) * 0.95;
  if (opts.followLines) {
    lh = pitch * Math.max(1, Math.round(baseLh / pitch));
  } else lh = Math.max(10, Math.round(baseLh));
  const examHead = opts.mode === 'flat' && opts.paper === 'exam' ? lh * 3 : 0;
  let mar;
  const mm = (v) => v * MM;
  const even = pageIndex % 2 === 1;
  if (opts.marginsCustom) {
    mar = { t: mm(opts.mt), r: mm(opts.mr), b: mm(opts.mb), l: mm(opts.ml) };
    if (opts.marginsEven && even) mar = { t: mar.t, b: mar.b, l: mar.r, r: mar.l };
  } else if (opts.mode === 'scene') {
    const sc = sceneById(opts.scene);
    const side = effectiveSceneSide(opts, sc);
    const bindLeft = side === 'right';
    const inner = rect.w * 0.1, outer = rect.w * 0.048;
    mar = { t: rect.h * 0.075, b: rect.h * 0.075, l: bindLeft ? inner : outer, r: bindLeft ? outer : inner };
  } else {
    mar = { t: mm(18), r: mm(16), b: mm(16), l: mm(16) };
    if (opts.paper === 'school') { mar.l = mm(24); mar.r = mm(14); }
    else if (opts.paper === 'school_ar') { mar.r = mm(24); mar.l = mm(14); }
    else if (opts.paper === 'cornell') { mar.t = mm(26); mar.b = mm(32); mar.r = mm(14); mar.l = mm(48); }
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
  const sc = st && st.sc;
  ctx.font = `${w} ${size}px ${fontStack(opts, sc)}`;
}

function wordScript(t) {
  if (hasArabic(t)) return 'ar';
  if (hasCjk(t)) return 'zh';
  if (LAT_RE.test(t)) return 'lt';
  return 'n';
}

function measureWord(ctx, word, opts, m) {
  setFont(ctx, opts, word.size || m.size, word);
  let base = ctx.measureText(word.t).width;
  if (word.sc === 'ar') {
    const af = fontById(opts.arabicFont);
    if (af.hand && af.hand.sx && af.hand.sx !== 1) base *= af.hand.sx;
  }
  const ls = word.sc === 'ar' ? 0 : (opts.letterSpacing || 0) * word.t.length;
  return base + ls;
}

/* ---------- document layout ---------- */

export function layoutDocument(blocks, opts) {
  const ctx = measureCtx();
  const m0 = computeMetrics(opts, 0);
  const lines = [];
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
      if ((w.sc === 'lt' && /[A-Za-z\u00C0-\u024F]/.test(w.t)) || w.sc === 'zh') return 'ltr';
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
        h: m0.lh, size: m0.size * head
      });
    });
    if (opts.paraSpacing) lines.push({ kind: 'gap', h: opts.paraSpacing });
  }

  const pages = [];
  let cur = { items: [] }, y = 0, idx = 0, m = computeMetrics(opts, 0);
  const flush = () => { pages.push(cur); cur = { items: [] }; y = 0; idx++; m = computeMetrics(opts, idx); };
  for (const ln of lines) {
    const h = ln.h || m.lh;
    if (ln.kind === 'gap') { if (y + h < m.capacityPx) y += h; continue; }
    if (y + h > m.capacityPx + 1 && cur.items.length) flush();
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

function drawDesk(ctx, W, H, kind, rnd, strength, bindLeft) {
  ctx.save();
  if (kind === 'lap') {
    // Denim / casual trouser fabric resting on lap
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#2a374b'); g.addColorStop(0.5, '#34465e'); g.addColorStop(1, '#202b3c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Diagonal denim twill weave
    ctx.strokeStyle = 'rgba(210,225,245,0.06)'; ctx.lineWidth = 1;
    for (let x = -H; x < W + H; x += 7) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H * 0.45, H); ctx.stroke();
    }
    // Subtle lap thigh fold shadow
    const leg = ctx.createRadialGradient(W * 0.5, H * 0.52, W * 0.15, W * 0.5, H * 0.52, W * 0.8);
    leg.addColorStop(0, 'rgba(255,255,255,0.06)'); leg.addColorStop(1, 'rgba(5,10,20,0.42)');
    ctx.fillStyle = leg; ctx.fillRect(0, 0, W, H);
    noiseDots(ctx, 0, 0, W, H, 3600, rnd, (a) => `rgba(220,232,248,${a * 0.08})`);
  } else if (kind === 'wood') {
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
  } else if (kind === 'classroom') {
    // Pale birch/laminate classroom desk
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#d8c8a8'); g.addColorStop(0.55, '#cbb894'); g.addColorStop(1, '#baa682');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 65; i++) {
      const y = rnd() * H;
      ctx.strokeStyle = `rgba(120,95,60,${0.04 + rnd() * 0.06})`;
      ctx.lineWidth = 0.8 + rnd() * 1.4;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + (rnd() - 0.5) * 14); ctx.stroke();
    }
    noiseDots(ctx, 0, 0, W, H, 2800, rnd, (a) => `rgba(90,75,55,${a * 0.08})`);
  } else if (kind === 'marble') {
    ctx.fillStyle = '#ebe8e3'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = `rgba(110,110,120,${0.05 + rnd() * 0.08})`; ctx.lineWidth = 1 + rnd() * 2.5;
      ctx.beginPath(); let x = rnd() * W, y = 0; ctx.moveTo(x, y);
      while (y < H) { x += (rnd() - 0.5) * 70; y += 30 + rnd() * 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // Soft café espresso saucer rim peeking near top outer corner
    const cx = bindLeft ? W * 0.94 : W * 0.06, cy = H * 0.06;
    ctx.save();
    ctx.fillStyle = 'rgba(70,50,35,0.14)'; ctx.beginPath(); ctx.arc(cx + 4, cy + 8, 92, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#f8f6f2'; ctx.beginPath(); ctx.arc(cx, cy, 86, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(130,115,100,0.28)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 56, 0, 6.3); ctx.stroke();
    ctx.fillStyle = '#5c3822'; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, 6.3); ctx.fill();
    ctx.restore();
  } else if (kind === 'night') {
    ctx.fillStyle = '#181c25'; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * (bindLeft ? 0.65 : 0.35), H * 0.25, 35, W * 0.5, H * 0.45, W * 1.05);
    g.addColorStop(0, 'rgba(255,212,138,0.34)'); g.addColorStop(0.55, 'rgba(255,180,100,0.09)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (kind === 'green') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#365e46'); g.addColorStop(1, '#264733');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    noiseDots(ctx, 0, 0, W, H, 4600, rnd, (a) => `rgba(15,35,22,${a * 0.18})`);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d9d6d0'); g.addColorStop(1, '#c4c0b8');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    noiseDots(ctx, 0, 0, W, H, 3800, rnd, (a) => `rgba(90,80,70,${a * 0.1})`);
  }
  ctx.restore();
}

function ruling(ctx, r, m, kind, color, opts, rnd, wobbly) {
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
  } else if (kind === 'english4') {
    for (let y = r.y + off; y < r.y + r.h; y += p) {
      ctx.strokeStyle = 'rgba(195,90,90,0.5)'; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
      ctx.strokeStyle = 'rgba(95,140,205,0.45)'; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(r.x, y - p * 0.34); ctx.lineTo(r.x + r.w, y - p * 0.34); ctx.stroke();
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(r.x, y - p * 0.68); ctx.lineTo(r.x + r.w, y - p * 0.68); ctx.stroke();
      ctx.setLineDash([]);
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
  ctx.fillStyle = id === 'aged' ? '#f2e6c9' : id === 'legal' ? '#fbf3a8' : id === 'cream' ? '#faf5e8' : '#fffefa';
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
  if (id === 'ruled' || id === 'school' || id === 'school_ar' || id === 'legal' || id === 'aged' || id === 'cream') {
    const lc = id === 'legal' ? 'rgba(90,120,170,0.6)' : id === 'cream' ? 'rgba(155,140,115,0.35)' : 'rgba(110,150,205,0.6)';
    ruling(ctx, r, m, 'ruled', lc, opts, rnd, false);
  }
  if (id === 'english4') ruling(ctx, r, m, 'english4', 'rgba(110,150,205,0.55)', opts, rnd, false);
  if (id === 'grid') ruling(ctx, r, m, 'grid', 'rgba(120,160,200,0.45)', opts, rnd, false);
  if (id === 'dotted') ruling(ctx, r, m, 'dotted', 'rgba(120,130,150,0.55)', opts, rnd, false);
  if (id === 'school' || id === 'legal') {
    ctx.save(); ctx.strokeStyle = 'rgba(220,100,100,0.65)'; ctx.lineWidth = 1.5;
    const x1 = m.left - 12; ctx.beginPath(); ctx.moveTo(x1, 0); ctx.lineTo(x1, H); ctx.stroke();
    if (id === 'school') { ctx.beginPath(); ctx.moveTo(x1 - 4, 0); ctx.lineTo(x1 - 4, H); ctx.stroke(); }
    if (id === 'legal') { ctx.beginPath(); ctx.moveTo(0, m.top - 8); ctx.lineTo(W, m.top - 8); ctx.stroke(); }
    ctx.restore();
  }
  if (id === 'school_ar') {
    ctx.save(); ctx.strokeStyle = 'rgba(220,100,100,0.65)'; ctx.lineWidth = 1.5;
    const x1 = m.left + m.contentW + 12;
    ctx.beginPath(); ctx.moveTo(x1, 0); ctx.lineTo(x1, H); ctx.moveTo(x1 + 4, 0); ctx.lineTo(x1 + 4, H); ctx.stroke();
    ctx.restore();
  }
  if (id === 'cornell') {
    ruling(ctx, { x: m.left - 10, y: m.top - 6, w: W - (m.left - 10), h: m.bottomEdge - (m.top - 6) }, m, 'ruled', 'rgba(110,150,205,0.5)', opts, rnd, false);
    ctx.save(); ctx.strokeStyle = 'rgba(70,95,135,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, m.top - 10); ctx.lineTo(W, m.top - 10);
    ctx.moveTo(m.left - 10, m.top - 10); ctx.lineTo(m.left - 10, m.bottomEdge + 6);
    ctx.moveTo(0, m.bottomEdge + 6); ctx.lineTo(W, m.bottomEdge + 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,120,0.75)'; ctx.font = '700 13px "Cairo", sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('Cues / الأفكار', 18, m.top + 14);
    ctx.fillText('Summary / الملخص', 18, m.bottomEdge + 26);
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
  const sc = sceneById(opts.scene);
  const side = effectiveSceneSide(opts, sc);
  const bindLeft = side === 'right';
  drawDesk(ctx, W, H, sc.desk, rnd, strength, bindLeft);

  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate(rot);
  ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2));

  // Notebook cardboard cover & opposite spread page peek
  ctx.save();
  if (opts.shadow) {
    ctx.shadowColor = `rgba(0,0,0,${0.28 + strength * 0.34})`;
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = bindLeft ? 8 : -8;
    ctx.shadowOffsetY = 12;
  }
  const padCover = 9;
  ctx.fillStyle = sc.cover || '#2d3a4b';
  ctx.beginPath();
  ctx.roundRect(rect.x - (bindLeft ? 28 : padCover), rect.y - padCover, rect.w + padCover + 28, rect.h + padCover * 2, 10);
  ctx.fill();
  ctx.restore();

  // Opposite page sliver next to the binding (sells authentic open spread!)
  ctx.save();
  const oppX = bindLeft ? rect.x - 24 : rect.x + rect.w;
  ctx.fillStyle = '#e7e1d1';
  ctx.fillRect(oppX, rect.y + 3, 24, rect.h - 6);
  ctx.strokeStyle = 'rgba(110,115,130,0.28)'; ctx.lineWidth = 1;
  for (let y = rect.y + 28; y < rect.y + rect.h - 10; y += m.pitch) {
    ctx.beginPath(); ctx.moveTo(oppX + 2, y); ctx.lineTo(oppX + 22, y); ctx.stroke();
  }
  ctx.restore();

  // Stacked paper edges on the outer edge
  ctx.save();
  const stackX = bindLeft ? rect.x + rect.w : rect.x - 5;
  ctx.fillStyle = '#e2dccb';
  ctx.fillRect(stackX, rect.y + 4, 5, rect.h - 8);
  ctx.restore();

  // Main paper sheet
  ctx.save();
  ctx.fillStyle = sc.paper;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 5);
  ctx.fill();
  ctx.restore();

  // Page curvature lighting
  if (opts.shadow) {
    const lg = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w, 0);
    lg.addColorStop(bindLeft ? 0 : 1, `rgba(55,40,20,${0.12 + strength * 0.22})`);
    lg.addColorStop(bindLeft ? 0.13 : 0.87, 'rgba(55,40,20,0)');
    lg.addColorStop(bindLeft ? 1 : 0, `rgba(55,40,20,${0.03 + strength * 0.06})`);
    ctx.fillStyle = lg; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }

  ruling(ctx, rect, m, sc.rule, sc.line, opts, rnd, true);

  // Red vertical margin rule on the appropriate side
  if (sc.rule === 'ruled' && sc.bind === 'spiral') {
    ctx.save(); ctx.strokeStyle = 'rgba(205,90,90,0.52)'; ctx.lineWidth = 1.4;
    const x = rect.x + (bindLeft ? m.mar.l - 10 : rect.w - m.mar.r + 10);
    ctx.beginPath(); ctx.moveTo(x, rect.y); ctx.lineTo(x, rect.y + rect.h); ctx.stroke(); ctx.restore();
  }

  if (opts.texture) noiseDots(ctx, rect.x, rect.y, rect.w, rect.h, Math.round(3000 * strength), rnd, (a) => `rgba(100,85,60,${a * 0.14})`);

  // Binding (metal spiral or stitched spine)
  const bx = bindLeft ? rect.x : rect.x + rect.w;
  if (sc.bind === 'spiral') {
    const step = 27;
    for (let y = rect.y + 24; y < rect.y + rect.h - 10; y += step) {
      ctx.fillStyle = 'rgba(20,16,10,0.58)';
      ctx.beginPath(); ctx.ellipse(bx + (bindLeft ? 13 : -13), y, 6, 4.2, 0, 0, 6.3); ctx.fill();
      const rg = ctx.createLinearGradient(bx - 18, y - 6, bx + 18, y + 6);
      rg.addColorStop(0, '#f4f4f6'); rg.addColorStop(0.5, '#7e838c'); rg.addColorStop(1, '#d8dbe2');
      ctx.strokeStyle = rg; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + (bindLeft ? -20 : 20), y + 5);
      ctx.quadraticCurveTo(bx + (bindLeft ? -2 : 2), y - 11, bx + (bindLeft ? 20 : -20), y + 2);
      ctx.stroke();
    }
  } else {
    const gx = bindLeft ? rect.x : rect.x + rect.w - 34;
    const g = ctx.createLinearGradient(bindLeft ? gx : gx + 34, 0, bindLeft ? gx + 34 : gx, 0);
    g.addColorStop(0, 'rgba(38,28,14,0.4)'); g.addColorStop(1, 'rgba(38,28,14,0)');
    ctx.fillStyle = g; ctx.fillRect(gx, rect.y, 34, rect.h);
    ctx.save(); ctx.strokeStyle = 'rgba(70,60,50,0.58)'; ctx.lineWidth = 1.6; ctx.setLineDash([9, 7]);
    const sx = bindLeft ? rect.x + 8 : rect.x + rect.w - 8;
    ctx.beginPath(); ctx.moveTo(sx, rect.y); ctx.lineTo(sx, rect.y + rect.h); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

// Realistic resting thumb/hand holding the bottom outer corner of the notebook OVER the writing layer
function drawForegroundHand(ctx, opts, m, rot, strength) {
  const sc = sceneById(opts.scene);
  const side = effectiveSceneSide(opts, sc);
  const bindLeft = side === 'right';
  const { rect } = m;

  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate(rot);
  ctx.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2));

  // Position hand subtly holding the lower outer corner (opposite the binding)
  const dir = bindLeft ? 1 : -1;
  const ax = bindLeft ? rect.x + rect.w - 8 : rect.x + 8;
  const ay = rect.y + rect.h - 24;

  ctx.translate(ax, ay);
  ctx.scale(dir, 1);

  // Soft cast shadow onto the paper & ink beneath the thumb
  ctx.save();
  ctx.fillStyle = `rgba(25,18,10,${0.18 + strength * 0.16})`;
  ctx.filter = 'blur(8px)';
  ctx.beginPath();
  ctx.ellipse(-28, 12, 54, 20, -0.32, 0, 6.3);
  ctx.fill();
  ctx.restore();

  // Warm natural skin gradient (adjusted slightly for night lamp scene)
  const night = sc.desk === 'night';
  const skin = ctx.createLinearGradient(-72, -16, 48, 36);
  skin.addColorStop(0, night ? '#caa07e' : '#e6bda0');
  skin.addColorStop(0.55, night ? '#ae8160' : '#d6a483');
  skin.addColorStop(1, night ? '#7f583e' : '#b78262');

  // Thumb resting naturally across the bottom corner margin
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(46, 52);
  ctx.bezierCurveTo(18, 38, -22, 22, -62, 10);
  ctx.bezierCurveTo(-76, 5, -76, -12, -56, -16);
  ctx.bezierCurveTo(-24, -22, 14, -12, 56, 4);
  ctx.lineTo(74, 48);
  ctx.closePath();
  ctx.fill();

  // Subtle thumbnail highlight
  ctx.fillStyle = night ? 'rgba(235,205,180,0.42)' : 'rgba(255,238,225,0.58)';
  ctx.beginPath();
  ctx.ellipse(-56, -4, 13, 8.5, -0.25, 0, 6.3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(130,85,60,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Subtle knuckle crease
  ctx.strokeStyle = 'rgba(120,75,50,0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-18, -11); ctx.quadraticCurveTo(-14, 0, -20, 12);
  ctx.stroke();

  ctx.restore();
}

function finishLook(ctx, opts, m, strength) {
  if (opts.shadow) {
    const g = ctx.createRadialGradient(m.W / 2, m.H / 2, Math.min(m.W, m.H) * 0.42, m.W / 2, m.H / 2, Math.max(m.W, m.H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.12 + strength * 0.28})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, m.W, m.H);
  }
}

/* ---------- handwriting ---------- */

export function realismParams(opts) {
  const base = [
    { jit: 0.15, wob: 0.15, prs: 0.04, slt: 0.004, rot: 0.1, adv: 0.0 },
    { jit: 0.9, wob: 0.9, prs: 0.14, slt: 0.03, rot: 0.8, adv: 0.6 },
    { jit: 1.9, wob: 1.8, prs: 0.24, slt: 0.06, rot: 1.8, adv: 1.3 }
  ][opts.realism] || { jit: 0.9, wob: 0.9, prs: 0.14, slt: 0.03, rot: 0.8, adv: 0.6 };
  if (!opts.fine) return base;
  return {
    jit: 1.9 * (opts.jitter / 100),
    wob: 1.8 * (opts.wobble / 100),
    prs: 0.26 * (opts.pressure / 100),
    slt: 0.065 * (opts.slant / 100),
    rot: 1.8 * (opts.jitter / 100),
    adv: 1.3 * (opts.jitter / 100)
  };
}

export function effectiveRealism(baseR, hand) {
  if (!hand) return baseR;
  return {
    jit: Math.max(0.25, baseR.jit * (hand.jitMul || 1)),
    wob: Math.max(0.25, baseR.wob * (hand.wobMul || 1)),
    prs: Math.min(0.42, baseR.prs + (hand.prsAdd || 0)),
    slt: baseR.slt + (hand.sltAdd || 0) * 0.45,
    sltBias: hand.sltAdd || 0,
    rot: Math.max(0.25, baseR.rot * (hand.rotMul || 1)),
    adv: baseR.adv * (hand.jitMul || 1),
    sx: hand.sx || 1,
    sy: hand.sy || 1,
    sizeVar: hand.sizeVar || 0,
    gapAdd: hand.gapAdd || 0,
    doubleStroke: hand.doubleStroke || 0
  };
}

function drawGlyphs(ctx, text, x, y, size, st, opts, R, rnd, ink, rtl) {
  const jx = (rnd() * 2 - 1) * R.jit;
  const jy = (rnd() * 2 - 1) * R.jit;
  const rot = ((rnd() * 2 - 1) * R.rot * Math.PI) / 180;
  const alpha = Math.max(0.55, 1 - rnd() * R.prs);
  const sVar = R.sizeVar ? 1 + (rnd() * 2 - 1) * R.sizeVar : 1;
  const sx = (R.sx || 1) * sVar;
  const sy = (R.sy || 1) * sVar;

  ctx.save();
  ctx.translate(x + jx, y + jy);
  if (rot) ctx.rotate(rot);
  const sk = (st.i ? 0.22 : 0) + (R.sltBias || 0) + (rnd() * 2 - 1) * R.slt;
  if (sk || sx !== 1 || sy !== 1) ctx.transform(sx, 0, -sk, sy, 0, 0);
  ctx.fillStyle = ink; ctx.strokeStyle = ink;
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'left';
  ctx.globalAlpha = alpha;
  if (st.b) { ctx.lineWidth = Math.max(0.7, size * 0.035); ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0); }
  ctx.fillText(text, 0, 0);
  // Optional subtle dry-pen / pencil double grain stroke for messy/pencil Arabic styles
  if (R.doubleStroke) {
    ctx.globalAlpha = alpha * R.doubleStroke;
    ctx.fillText(text, (rnd() - 0.5) * 1.1, (rnd() - 0.5) * 0.9);
  }
  ctx.restore();
}

function drawWordSeeded(ctx, w, x, y, opts, R, rnd, ink, m) {
  const size = w.size || m.size;
  setFont(ctx, opts, size, w);
  const rtl = w.sc === 'ar';
  if (rtl) {
    const af = fontById(opts.arabicFont);
    const hand = af && af.hand;
    const Ra = effectiveRealism(R, hand);
    // Split Arabic words at natural non-joining break letters so cursive shaping stays 100% intact
    // while sub-words gain authentic organic bounce, slant, and pen pressure!
    const useClusters = (hand && hand.clusterSplit) || R.jit > 0.5;
    if (useClusters) {
      const clusters = splitArabicClusters(w.t);
      if (clusters.length > 1) {
        const sx = Ra.sx || 1;
        const widths = clusters.map((cl) => ctx.measureText(cl).width * sx);
        const sumW = widths.reduce((a, b) => a + b, 0);
        let cx = x + Math.max(w.w || sumW, sumW);
        let driftY = 0;
        for (let i = 0; i < clusters.length; i++) {
          const cw = widths[i];
          cx -= cw;
          driftY += (rnd() * 2 - 1) * Ra.wob * 0.65;
          drawGlyphs(ctx, clusters[i], cx, y + driftY, size, w, opts, Ra, rnd, ink, true);
          cx -= (Ra.gapAdd || 0) + (Ra.adv ? (rnd() * 2 - 1) * Ra.adv * 0.25 : 0);
        }
        return;
      }
    }
    drawGlyphs(ctx, w.t, x, y, size, w, opts, Ra, rnd, ink, true);
    return;
  }

  const perChar = w.sc !== 'zh' && R.jit > 0.25 && w.t.length > 1;
  if (!perChar) {
    if (opts.letterSpacing && 'letterSpacing' in ctx) ctx.letterSpacing = opts.letterSpacing + 'px';
    drawGlyphs(ctx, w.t, x, y, size, w, opts, R, rnd, ink, false);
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

  const af = fontById(opts.arabicFont);
  const lineWobMul = item.dir === 'rtl' && af && af.hand ? (af.hand.wobMul || 1) : 1;
  const drift = (rnd() * 2 - 1) * R.wob * 0.9 * lineWobMul;
  ctx.save();
  ctx.translate(0, y + drift);
  ctx.rotate(((rnd() * 2 - 1) * 0.0035 * (opts.realism + 0.4) * Math.min(2.2, lineWobMul)) * (opts.fine ? opts.wobble / 50 : 1));
  if (item.label) {
    const lw = { t: item.label, sc: 'lt', size: item.size, b: false };
    setFont(ctx, opts, item.size, lw);
    const w0 = ctx.measureText(item.label).width;
    drawWordSeeded(ctx, lw, item.dir === 'rtl' ? m.left + m.contentW - w0 : m.left, 0, opts, R, rnd, ink, m);
  }
  let waveY = 0;
  ordered.forEach((w) => {
    const jitterAdv = R.adv ? (rnd() * 2 - 1) * R.adv * (w.sc === 'ar' ? lineWobMul * 0.7 : 1) : 0;
    if (w.sc === 'ar' && lineWobMul > 1.3) waveY += (rnd() * 2 - 1) * 1.1 * (lineWobMul - 1);
    drawWordSeeded(ctx, w, x, waveY, opts, R, rnd, ink, m);
    if (w.u) wobbleLine(ctx, x, x + w.w, item.size * 0.14 + waveY, R, rnd, ink, 1.2);
    if (w.s) wobbleLine(ctx, x, x + w.w, -item.size * 0.28 + waveY, R, rnd, ink, 1.3);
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
    const cellLeft = m.left + (cell.dir === 'rtl' ? (item.cols - 1 - ci) : ci) * item.cellW;
    cell.lines.forEach((ws, li) => {
      const fake = { words: ws, dir: cell.dir, align: 'start', indent: 0, size: m.size };
      const mm = { ...m, left: cellLeft + 8, contentW: item.cellW - 16 };
      drawTextLine(ctx, fake, y + li * m.lh, opts, R, rnd, ink, mm);
    });
  });
}

function drawStrokes(ctx, strokes) {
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
  let sceneId = sceneById(opts.scene).id;
  const docSeed = extra.docSeed || 1;
  if (opts.mode === 'scene' && opts.randomScenes) {
    const startSide = opts.side || 'right';
    const altSide = pageIndex % 2 === 0 ? startSide : (startSide === 'right' ? 'left' : 'right');
    const pool = SCENES.filter((s) => s.side === altSide);
    sceneId = (pool[(pageIndex + docSeed) % pool.length] || SCENES[0]).id;
  }
  const o = sceneId === opts.scene ? opts : { ...opts, scene: sceneId };
  const m = computeMetrics(o, pageIndex);
  const strength = (o.effectStrength ?? 40) / 100;
  const seed = hashString(`${o.latinFont}|${o.arabicFont}|${o.cjkFont || ''}|${o.mode}|${o.paper}|${o.scene}|${pageIndex}|${docSeed}`);
  const R = realismParams(o);
  const ink = inkColor(o);
  const z = ZOOMS[o.zoom] || ZOOMS.wide;
  const rot = o.mode === 'scene' ? (((seed % 2000) / 1000 - 1) * z.rot * Math.PI) / 180 : 0;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  if (layers !== 'ink') {
    if (o.mode === 'scene') drawSceneBackground(ctx, o, m, mulberry32(seed ^ 77), strength, rot);
    else drawFlatPaper(ctx, o, m, mulberry32(seed ^ 77), strength);
  } else ctx.clearRect(0, 0, m.W, m.H);

  if (layers !== 'paper') {
    ctx.save();
    if (o.mode === 'scene') {
      ctx.translate(m.rect.x + m.rect.w / 2, m.rect.y + m.rect.h / 2); ctx.rotate(rot); ctx.translate(-(m.rect.x + m.rect.w / 2), -(m.rect.y + m.rect.h / 2));
    }
    ctx.textBaseline = 'alphabetic';
    const wr = mulberry32(seed ^ 0x51ed);
    if (o.mode === 'flat' && o.paper === 'exam' && (o.examName || o.examSubject)) {
      const fy = Math.round(m.mar.t * 0.7);
      const bh = Math.round(m.top - fy - m.lh * 0.5);
      const fake = (t, dir, mx, mw, yy) => drawTextLine(ctx, { words: String(t).split(/\s+/).filter(Boolean).map((t2) => ({ t: t2, sc: wordScript(t2), size: m.size * 0.8, w: 0 })).map((w) => ({ ...w, w: measureWord(ctx, w, o, m) })), dir, align: 'start', indent: 0, size: m.size * 0.8 }, yy, o, R, wr, ink, { ...m, left: mx, contentW: mw });
      if (o.examName) fake(o.examName, hasArabic(o.examName) ? 'rtl' : 'ltr', m.left + m.contentW * 0.46, m.contentW * 0.54 - m.lh * 3.2, fy + bh * 0.32);
      if (o.examSubject) fake(o.examSubject, hasArabic(o.examSubject) ? 'rtl' : 'ltr', m.left + m.contentW * 0.46, m.contentW * 0.54 - m.lh * 3.2, fy + bh * 0.82);
    }
    for (const item of page.items) {
      const y = m.firstBaseline + item.y;
      if (item.kind === 'text') drawTextLine(ctx, item, y, o, R, wr, ink, m);
      else if (item.kind === 'row') drawRow(ctx, item, y, o, R, wr, ink, m);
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
    // Draw user strokes, then foreground hand on top of the page corner, then soft vignette
    drawStrokes(ctx, extra.strokes);
    if (o.mode === 'scene' && !extra.hideHand) drawForegroundHand(ctx, o, m, rot, strength);
    if (o.mode === 'scene') finishLook(ctx, o, m, strength);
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
