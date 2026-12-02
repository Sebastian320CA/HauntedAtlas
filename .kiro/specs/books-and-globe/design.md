# Design: whole books, a second book, and the globe

## Reading model
One model for photos and PDFs (`src/app/HauntedAtlas.tsx`):

```
Reading { name, kind: "page" | "book", pages: PageRead[], partial, totalPages, ms }
PageRead { number, text, matches, confidence, method: "text" | "ocr" }   (src/journey)
TourStep { pageIndex, place, matchIndex, start, end, sentence }
```
A photo is a reading of one page. The state holds the current `pageIndex` and the active `tour`
(page tour or book tour). Selecting a step of a book tour turns to its page.

## PDF reading (`src/capture/pdf.ts`)
- pdf.js 6 loaded on demand; worker, standard fonts, CMaps and wasm decoders copied to `public/pdf`
  by `scripts/copy-vendor-assets.mjs`. Main-thread rendering (no renderer worker needed).
- `openPdf(data)` → `{ pages, title, thumbnail(), read({ capture, signal, onProgress }), close() }`.
- `read` is an async generator: for each page, `getTextContent()` → `joinTextItems` (pure) →
  `cleanOcrText`. If fewer than 25 letters remain, the page is rendered at 1700 px width and passed
  to the same OCR service as photos (the contract now accepts a canvas).
- The app matches pages as they arrive, throttles UI updates to every 60 ms, yields to the browser
  every 4 text pages, and decides the book after the first 8 pages (`detectBook`), then rematches
  those pages for the recognized book.

## Book data
- `src/places/books/eighty-days.ts`: 58 places, ship-name ignore list, two journeys (the Daily
  Telegraph's estimate and Fogg's actual route).
- `Book` gains `shortTitle`, `signature`, `view` and `pdf`.
- The world-city matcher inside a prepared book uses the book's ignore list (Rangoon is a ship in
  Verne but a city elsewhere).
- `detectBook(text)`: signatures × 3 + distinct exact places; confident when ≥ 2 signatures, or
  1 signature and ≥ 2 places, or ≥ 5 places.

## Whole-book helpers (`src/journey`)
`buildBookTour(pages)`, `indexPlaces(pages)`, `pageRanges(numbers)`. Property-tested.

## Globe (`src/map`)
- Style `projection: { type: "globe" }` with a warm `sky` atmosphere that fades out by zoom 7, over
  a CSS starfield.
- `unwrapLng` / `curvedLine` take the short way; `boundsFor` leaves the widest longitude gap
  outside the frame (east may exceed 180, which MapLibre accepts).
- HTML markers are not occluded by WebGL: `angularDistance(center, place)` hides markers beyond a
  visible cap (84° at zoom 1, shrinking with zoom; none hidden from zoom 6).

## Demo assets (`scripts/make-book-pdf.mjs`, `scripts/make-sample-pages.mjs`)
- Whole novels typeset as A5 PDFs with a real text layer: Dracula 367 pages (2.0 MB), Eighty Days
  187 pages (1.1 MB). Gutenberg header and trademark removed, as its license allows.
- Three photographed sample pages and a printable PDF for Eighty Days.

## Correctness properties
- `joinTextItems` never drops or invents characters (only line breaks are added).
- `buildBookTour` visits each place once, at its first page; its ranges point into that page.
- `pageRanges` loses no page. `unwrapLng` keeps the same place within 180°. `boundsFor` contains
  every place and spans at most 360°. `angularDistance` is symmetric and within [0, 180].
- End to end (`npm run test:ocr`): reading each bundled novel finds every curated place and
  recognizes the book from its first 8 pages; each printable sample page finds the same places as
  its source text; OCR on all 7 photographed pages matches the source text.
