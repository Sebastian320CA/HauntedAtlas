# Haunted Atlas

> Point your camera at a printed page, or open a whole book. The places in it come alive on a globe.

**Kiroween 2026 · Category: Frankenstein** · Built with [Kiro](https://kiro.dev) · [MIT](LICENSE)

**Live demo:** https://haunted-atlas.vercel.app (no login, no keys) · **Demo video:** https://youtu.be/Of9ylUm_1ho

Haunted Atlas keeps the book and gives it what a screen does well. Aim your phone at a page, or
open a PDF of the whole novel: the app reads it, finds the real places in it, sails a night-time
globe to each one while a voice reads the sentence, and sews a red thread from the word on the page
to its place on the map. The journeys of the book are stitched around the world.

It is a chimera of parts that were never meant to meet: **paper**, an **OCR engine compiled to
WebAssembly**, a **PDF engine**, a **3D globe drawn from public-domain data**, and a **synthetic
voice**. All of it runs in the browser. Nothing you scan or open leaves your device.

## Features

- **Camera, photo, PDF or sample.** Live camera with a page guide, photo upload, a PDF of any size,
  sample pages of every book, printable sample PDFs, and the complete novels as PDFs.
- **Whole books.** A PDF is read page by page: from its own text when it has one (367 pages of
  *Dracula* in a few seconds), and with OCR when a page is a scan. Places light up on the globe as
  the pages are read; you can stop at any page and explore.
- **Three prepared books, in two languages.**
  - *Dracula* (Stoker, 1897): 39 places, 3 journeys.
  - *Around the World in Eighty Days* (Verne, 1872; Towle translation, 1873): 58 places, the
    wager's itinerary and Fogg's real route around the world.
  - *María* (Jorge Isaacs, 1867), the Colombian classic, read in the original Spanish: 31 places,
    4 journeys (Efraín to school in Bogotá, to Europe, home by Buenaventura and the Dagua, and Nay's
    story from Africa to the Chocó).
  Every place is checked against the source text, with the novel's spellings (Buda-Pesth, Gibralter,
  Bombay, Calcutta), the chapter of the first mention, a quote, and flags for fictional or
  approximate places. Ship names (the Rangoon, the Mongolia) are never read as places.
- **English and Spanish.** The whole interface switches between English and Spanish (EN/ES in the
  header, remembered on the device). Spanish pages are read with a Spanish OCR model, place names
  and notes appear in Spanish (Londres, Ciudad de Panamá), and the voice speaks each book in its
  language, preferring a Colombian or Latin American voice.
- **It recognizes the book.** Open *Eighty Days* while "Any book" is selected and the app notices,
  and switches to that book's atlas.
- **Any other book.** About 1,000 places from Natural Earth, in English and Spanish: world cities,
  232 countries, every Colombian city (63) and the cities of Spanish-speaking countries. A stop
  list keeps names like "Soledad" or "Reading" from being read as places.
- **A 3D night globe.** It flattens into a map as you zoom in, routes take the short way round (the
  Pacific crossing goes east), and places on the far side are hidden.
- **Guided journeys.** For a page, or for the whole book: one stop per place at its first mention,
  turning to that page, stitching the word to the globe and reading the sentence aloud.
- **A voice for each sentence.** The narrator picks a voice by the language of every sentence (a
  Colombian or Latin American Spanish voice first) and lets the reader choose another one.
- **Page reading with pictures.** Sentences that name no place show a picture or a card instead of
  flying the globe (see [docs/ILLUSTRATIONS.md](docs/ILLUSTRATIONS.md)).
- **Book navigation.** Pager, arrow keys, "next page with places", a spine that shows every page,
  and the index of places with their pages.
- **Built for real use.** Phones and desktops, keyboard and screen readers, reduced motion, and clear
  messages for every failure (no camera, blurry photo, damaged PDF, no places).

## Run it

Requires Node.js 22.

```bash
npm install
npm run dev          # then open http://localhost:3000 (the camera needs localhost or HTTPS)
npm run build        # static site in ./out
```

If the page shows but nothing responds, check the address: open `http://localhost:3000`. The app
explains it on screen if its scripts do not start, and explains a blank globe if WebGL is off.

## Test it

```bash
npm run check             # lint + typecheck + unit and property-based tests
npm run test:ocr          # end to end: real OCR (English and Spanish) on 11 photographed pages, and the 3 whole novels as PDFs
npm run check:submission  # hackathon requirements (license, .kiro, specs, credits, no CDNs)
```

## Deploy

The app is a static site (`output: "export"`). On Vercel, import the repository and keep the
defaults (framework: Next.js). The build copies the OCR, PDF and map workers into `public/` first.
No environment variables, keys or servers are needed.

## How it is built

```
camera / photo ──▶ OCR ─────────────┐
PDF ──▶ text layer (or OCR per scan) ┴─▶ cleaned text per page ──▶ src/places ──▶ matches
                                                                   (fuzzy, 3 books, gazetteer,
                                                                    book recognition)
              src/journey (page and book tours, index, routes) ◀────────┘
                     │
        ┌────────────┼──────────────┐
   src/map (globe) src/narration  src/ui (page panel, book navigator, stitch overlay)
```

| Path | What it is |
|---|---|
| `src/contracts` | Shared types and contract tests. Modules only talk through these. |
| `src/capture` | Camera, image preparation, OCR, PDF reading, sample pages |
| `src/places` | Prepared books (places, journeys), fuzzy matcher, gazetteer, book recognition |
| `src/map` | MapLibre globe, night style, markers, occlusion, label decluttering, routes |
| `src/journey` | Page and book tours, place index, routes (pure functions) |
| `src/narration` | Web Speech narrator |
| `src/scenes` | Page reading with pictures for sentences that name no place (see [docs/ILLUSTRATIONS.md](docs/ILLUSTRATIONS.md)) |
| `src/ui` | Components, book navigator and the stitch overlay |
| `src/i18n` | English and Spanish interface strings and the language switch |
| `src/app` | The app state machine and layout |
| `scripts/` | Data builders (book analysis, gazetteer, basemap, sample pages, whole-book PDFs) and checks |
| `.kiro/` | Specs, steering, hooks and a custom agent |
| `docs/` | Concept, credits, Kiro usage log, submission draft |

### Regenerating data

All generated data is committed. See the header of each script for its inputs:
`analyze-book.mjs <book> <text>`, `build-gazetteer.mjs`, `build-basemap.mjs`,
`make-sample-pages.mjs` and `make-book-pdf.mjs` (both need a local Chrome).

## How Kiro was used

Five specs, steering, hooks and a custom agent are in [`.kiro/`](.kiro). An honest, dated log of
what worked and what did not is in [docs/kiro-log.md](docs/kiro-log.md).

## License and credits

Code: [MIT](LICENSE). Books, data, fonts and libraries: see [docs/CREDITS.md](docs/CREDITS.md).

Built by [Sebastian Cetina](https://github.com/Sebastian320CA) and [Daimerson Avila](https://github.com/daimersonAvila).
