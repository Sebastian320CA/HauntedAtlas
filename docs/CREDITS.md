# Credits

Every third-party asset, dataset, font and library with an attribution duty is listed here.
Add a line when you add something. `npm run check:submission` checks the main ones.

| Item | Source | License | Used for |
|---|---|---|---|
| *Dracula* by Bram Stoker (1897) | [Project Gutenberg eBook #345](https://www.gutenberg.org/ebooks/345) (text checked via the [GITenberg mirror](https://github.com/GITenberg/Dracula_345)) | Public domain | Place list, quotes, sample pages |
| Land, borders, lakes, rivers (1:50m) | [Natural Earth](https://www.naturalearthdata.com/) | Public domain | The map (`public/geo`) |
| Populated places (1:110m) | [Natural Earth](https://www.naturalearthdata.com/) | Public domain | World-city gazetteer |
| Tesseract.js, tesseract.js-core | [naptha/tesseract.js](https://github.com/naptha/tesseract.js) | Apache-2.0 | In-browser OCR |
| English LSTM model (`best_int`) | [tesseract-ocr/tessdata](https://github.com/tesseract-ocr/tessdata) via `@tesseract.js-data/eng` | Apache-2.0 | OCR language data |
| MapLibre GL JS | [maplibre/maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js) | BSD-3-Clause | Map rendering |
| IM Fell English, IM Fell English SC | Igino Marini, via [Fontsource](https://fontsource.org/fonts/im-fell-english) | SIL OFL 1.1 | Titles, labels |
| EB Garamond | Georg Duffner and Octavio Pardo, via [Fontsource](https://fontsource.org/fonts/eb-garamond) | SIL OFL 1.1 | Body text, sample pages |
| Next.js, React, Tailwind CSS | Vercel, Meta, Tailwind Labs | MIT | App framework and styling |
| fast-check, Vitest | dubzzz, Vitest team | MIT | Property-based and unit tests |
| mapshaper | Matthew Bloch | MPL-2.0 | Building the basemap (dev only) |

The place coordinates in `src/places/books/dracula.ts` are our own curation. Places that exist
only in the novel (Castle Dracula, Carfax) are marked as fictional.
