# Haunted Atlas

> Point your camera at a printed page. The places in it come alive on a map.

**Kiroween 2026 · Category: Frankenstein** · Built with [Kiro](https://kiro.dev) · [MIT](LICENSE)

**Live demo:** _add the Vercel URL here_ · **Demo video:** _add the YouTube URL here_

Haunted Atlas keeps the paper book and gives it what a screen does well. You open the app, aim
your phone at a page, and it reads the page, finds the real places in it, flies a night-time map
to each one while a voice reads the sentence, and sews a red thread from the word on the page to
its place on the map. Page after page, the journeys of the book are stitched across the map.

It is a chimera of parts that were never meant to meet: **paper**, an **OCR engine compiled to
WebAssembly**, a **map of the world drawn from public-domain data**, and a **synthetic voice**.
All of it runs in the browser. Nothing you scan leaves your device.

## Features

- **Camera, photo or sample page.** Live camera with a page guide, photo upload, or four bundled
  sample pages of *Dracula* (plus a printable PDF of them for a live demo).
- **In-browser OCR** (Tesseract.js, LSTM, English). About 1.5 s per page on a laptop after the
  first load. No CDN: every OCR file is served by the app.
- **A prepared book: *Dracula*.** 39 places checked against the Project Gutenberg text, with the
  novel's spellings (Buda-Pesth, Klausenburgh, Gibralter), the chapter of the first mention, the
  first quote, and flags for fictional or approximate places. Fuzzy matching survives OCR typos.
- **Any other book.** 235 major world cities from Natural Earth, matched by exact name.
- **Guided journey.** The map flies to each place in reading order, a thread links the word to
  the place, the place card shows the book's own words, and the voice reads the sentence.
- **The book's journeys.** Harker's trip east, the voyage of the *Demeter* and the final chase are
  drawn as stitched routes as you find their stops. "Reveal the whole book" shows all of them.
- **Built for real use.** Works on phones and desktops, keyboard and screen-reader friendly,
  respects reduced motion, and explains every failure (no camera, blurry photo, no places).

## Run it

Requires Node.js 22.

```bash
npm install
npm run dev          # http://localhost:3000 (the camera needs localhost or HTTPS)
npm run build        # static site in ./out
```

## Test it

```bash
npm run check             # lint + typecheck + unit and property-based tests
npm run test:ocr          # real OCR on the 4 sample pages, end to end
npm run check:submission  # hackathon requirements (license, .kiro, credits, no CDNs)
```

`npm run test:ocr` reads the sample page images with the real OCR engine and checks that it finds
exactly the places found in the source text of each page.

## Deploy

The app is a static site (`output: "export"`). On Vercel, import the repository and keep the
defaults (framework: Next.js). The build copies the OCR and map workers into `public/` first.
No environment variables, keys or servers are needed.

## How it is built

```
camera / photo / sample ──▶ src/capture ──▶ cleaned text ──▶ src/places ──▶ matches
                            (prep + OCR)                     (fuzzy + gazetteer)
                                                                  │
            src/journey (tour, routes) ◀──────────────────────────┘
                  │
     ┌────────────┼──────────────┐
src/map       src/narration    src/ui (page panel, place card, stitch overlay)
```

| Path | What it is |
|---|---|
| `src/contracts` | Shared types and contract tests. Modules only talk through these. |
| `src/capture` | Camera, image preparation, OCR, text cleaning, sample pages |
| `src/places` | *Dracula* places and journeys, fuzzy matcher, world gazetteer |
| `src/map` | MapLibre map, night style, markers, label decluttering, routes |
| `src/journey` | Tour steps, sentences, routes (pure functions) |
| `src/narration` | Web Speech narrator |
| `src/ui` | Components and the stitch overlay |
| `src/app` | The app state machine and layout |
| `scripts/` | Data builders (book analysis, gazetteer, basemap, sample pages) and checks |
| `.kiro/` | Steering, specs, hooks and a custom agent |
| `docs/` | Concept, team, credits, Kiro usage log, submission draft |

### Regenerating data

All generated data is committed. To rebuild it, see the header of each script:
`analyze-book.mjs` (needs the Gutenberg text), `build-gazetteer.mjs` and `build-basemap.mjs`
(need Natural Earth GeoJSON), `make-sample-pages.mjs` (needs a local Chrome).

## How Kiro was used

Specs, steering, hooks and a custom agent are in [`.kiro/`](.kiro). An honest, dated log of what
worked and what did not is in [docs/kiro-log.md](docs/kiro-log.md).

## License and credits

Code: [MIT](LICENSE). Data, fonts and libraries: see [docs/CREDITS.md](docs/CREDITS.md).
