# Design: Spanish, Colombia and a Colombian novel

## OCR (`src/capture/ocr.ts`)
- `OcrLanguage = "eng" | "spa" | "eng+spa"` in `src/contracts`. Each book has a `language`.
- One worker. When the language changes it calls `worker.reinitialize(lang)`; `languageKey` keeps
  the cache key stable. The Spanish LSTM model comes from `@tesseract.js-data/spa` and is copied,
  ungzipped, to `public/ocr` by `scripts/copy-vendor-assets.mjs` (loaded with `gzip: false`).
- `pdf.ts` passes the book's languages to OCR for scanned pages.

## Gazetteer (`scripts/build-gazetteer.mjs` → `src/places/gazetteer.json`)
Entries gain `kind` (city or region), `tier` (major or extended) and an optional Spanish name `es`.

| Tier | Source | Count |
|---|---|---|
| major | Natural Earth 1:110m populated places | 234 cities |
| extended | 1:50m countries | 232 regions |
| extended | 1:10m: every Colombian city, scalerank ≤ 3 worldwide, scalerank ≤ 6 in Spanish-speaking countries | 545 cities |

A stop list removes names that are usually common words or first names. `MAJOR_CITIES` is exported
for prepared books; "Any book" uses all entries. Display names are fixed where Natural Earth differs
from common use (Bogotá).

## María (`src/places/books/maria.ts`)
- Text: Wikisource, converted to plain text with "Capítulo" headings. `analyze-book.mjs` now
  understands Spanish headings and uses Unicode word edges (so "Cali" does not match inside "cálido").
- 31 places, 4 journeys (school, to-europe, return, nay). `MARIA_IGNORE = ["Honda"]`.
- View `[-45, 16]` at zoom 1.85: the Americas, the Atlantic and Europe in one frame.

## Interface language (`src/i18n`)
- `STRINGS` in `strings.ts`, one object per language with the same keys (a test checks it).
- A tiny store on `useSyncExternalStore`: `useI18n()` → `{ lang, t, format }`, `setLang`, and
  `translate` for non-React code. The prerender uses English; the client switches after hydration.
- Stored in `localStorage` under `haunted-atlas:lang`; first visit follows `navigator.language`.
- Modules return keys, not sentences: problems carry `StringKey`s, camera errors a `code`, OCR
  progress a stage id (prepare, wake, alphabet, open, read, done). The UI turns them into text.
- Place names: `localizePlace(place, lang)` uses `nameEs`/`noteEs` from `PLACES_ES`
  (`src/places/books/es.ts`) or the gazetteer's `es`.

## Voice (`src/narration/speech.ts`)
- `speak(text, lang)`. `pickVoice(voices, lang)` prefers es-CO, then es-419, es-MX, es-US, then any
  Spanish voice; en-GB, then any English voice.
- For "Any book", `guessLanguage(text)` in `src/journey` counts common Spanish and English words.
  Sentence splitting knows Spanish abbreviations (Sr., Sra., Dr.).

## Correctness properties
- P1: every key exists in both languages and no value is empty.
- P2: matching a name is the same with and without accents.
- P3: stop-listed names are never returned as places (example tests in both languages).
- P4: every curated place of each book is found in its whole-novel PDF (end to end).
