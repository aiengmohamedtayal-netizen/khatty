# خطّي (Khatty)

Turn typed Arabic and English text into pages of handwriting, on a flat sheet or a drawn notebook, and download them as PNG, JPG, ZIP, PDF or a layers pack.

Live: https://aiengmohamedtayal-netizen.github.io/khatty/

Everything runs in the browser. No build step, no dependencies, no server. Text and documents stay on the device (localStorage).

## Features

- Rich editor: paragraph or heading, bold, italic, underline, strikethrough, bulleted and numbered lists, alignment, equations (LaTeX-lite), tables, images, text file import.
- 64 open-source handwriting fonts (Google Fonts, OFL/Apache): Latin and Arabic, search, language filter, favorites. Pick one of each and mixed lines use both.
- Paper: 8 flat sheets (ruled, ruled with margin, grid, dotted, blank, exam sheet with name and subject, legal pad, aged) and 6 notebooks drawn in code (spiral, stitched, graph, café, night desk, green school) with left or right page, three camera distances and a different notebook per page.
- Realism: tidy, natural or spontaneous, plus fine control (line wobble, pen pressure, letter irregularity, slant), paper texture, shadows and camera blur.
- Size and spacing: auto size, size presets, line height, letter, word and paragraph spacing, write on the lines, long word breaking.
- Margins in millimetres: linked or per side, mirrored on even pages, on-page guide.
- Draw on a page with a pen; strokes are exported with the page.
- Documents drawer, autosave, Arabic and English interface, keyboard shortcuts, mobile layout.
- Export at standard, HD or 4K: PNG and JPG (current page), ZIP of all pages, PDF, and a layers pack (paper, transparent ink, preview).

## Files

```
index.html     landing page
app.html       the editor
app.js         editor, panels, preview, documents, downloads
renderer.js    layout, paper and notebook drawing, handwriting engine
exporters.js   PDF and ZIP writers (hand written, no libraries)
styles.css     styles for both pages
```

Run locally with any static server, for example `python3 -m http.server`, then open `app.html`. ES modules need http, not file://.

## License

MIT. Fonts keep their own open-source licenses.
