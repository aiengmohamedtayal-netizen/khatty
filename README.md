# خطّي — Khatty

حوّل أي نص (عربي أو إنجليزي) إلى صفحات مكتوبة بخط اليد على ورق كشكول حقيقي، في المتصفح، من غير سيرفر ولا حساب.

A text-to-handwriting web app for Arabic and English. Type or paste text, pick a handwriting face, ink, and paper, then download PNG / JPG images, a ZIP of every page, or a print-ready PDF. Everything renders locally in the browser on `<canvas>` — no backend, no tracking, no sign-in.

## Live

https://aiengmohamedtayal-netizen.github.io/khatty/

## Features

- **14 handwriting faces** — 6 Arabic (رقعة، رقعة بالحبر، نستعليق، خط مرح، خط كاتب، ركّاس) and 8 Latin (Caveat, Patrick Hand, Indie Flower, Kalam, and more).
- **Arabic done properly** — words are shaped by the browser's own text engine, so letters join correctly, and text flows right-to-left. Mixed Arabic/English lines fall back to full-line rendering to keep bidi order right.
- **6 paper styles** — ruled, spiral notebook, 5 mm grid, blank, exam sheet (name / subject / date header), aged paper.
- **7 ink colours**, font size, line spacing, margin width, bold, underline, right/centre/left alignment.
- **3 realism levels** — clean, varied letters, hurried. Adds per-letter jitter, slant, baseline wobble and ink doubling.
- **5 one-click presets** — school notebook, exam sheet, elegant note, hurried writing, English note.
- **Automatic pagination** with page navigation, A4 or A5.
- **Export** — PDF (all pages), PNG or JPG (current page), ZIP of every page at HD or 4K.
- **Works offline after first load** apart from the web fonts, and the draft autosaves to `localStorage`.

## Structure

```
index.html                 landing page + converter UI
styles.css                 all styling (RTL-first, responsive)
renderer.js                layout, paper drawing, handwriting renderer
exporters.js               PNG/JPG blobs, minimal PDF writer, store-only ZIP
app.js                     UI wiring, presets, state, persistence
```

No build step and no dependencies: plain ES modules served as static files.

No build step and no dependencies: plain ES modules served as static files.

## How it renders

1. `layoutText()` measures words with the chosen font and wraps them into lines that fit the content width, then packs lines into pages.
2. `drawPage()` paints the paper (rules, grid, spiral binding, exam header, aged texture), then draws each line word by word.
3. Randomness is seeded from the text, settings and page number, so a page looks identical in the preview and in the downloaded file.
4. `buildPdf()` writes a small PDF by hand: one JPEG per page, no library. `buildZip()` writes a store-only ZIP with a CRC32 table.

## Run locally

Any static server works:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

The site is plain static files, so GitHub Pages serves it straight from the default branch. Push to `main`, and set Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.

## Notes and limits

- Handwriting realism comes from the web fonts plus jitter. It is not a real handwriting synthesis model, so the letterforms are the font's, not a specific person's hand.
- The page is drawn on a canvas, so text inside it is not selectable or searchable.
- Intended for study notes, summaries, design and personal use. If your school requires your real handwriting, use your hand.

## Licence

MIT — see [LICENSE](LICENSE).
