---
inclusion: always
---
# Haunted Atlas: product rules

Kiroween 2026 entry, category **Frankenstein**. Deadline: 4 Dec 2026, 2:00 pm Pacific.

**What it is:** point a phone camera at a printed page, or open a whole book as a PDF. The app
reads it in the browser (OCR for photos and scanned pages, the text layer for text PDFs), finds the
real places in it, sails a globe to them, and narrates the passage. Threads ("stitches") connect
words on the page to their place on the map.

**Prepared books:** *Dracula* (Stoker, 1897), *Around the World in Eighty Days* (Verne, 1872,
Towle translation 1873) and *María* (Isaacs, 1867, in Spanish). Public-domain texts only. Any other
book uses the gazetteer: world cities, countries, Colombian cities and Spanish-speaking countries.

## Non-negotiable rules
- **The demo path must not depend on the internet or on paid services.** Judges test for free until 29 Jan 2027. Use bundled data (place list, city list) instead of live APIs.
- **Public-domain or openly licensed content only** (books, images, fonts, map data). Credit every source in `docs/CREDITS.md`.
- **Everything runs in the browser.** No server, no accounts, no API keys. User pages never leave their device.
- **The interface is bilingual (English and Spanish); project docs and the submission are in English.** Every interface text lives in `src/i18n/strings.ts` in both languages; never hard-code a sentence in a component. English is the default when the browser is not in Spanish.
- **Degrade gracefully:** no camera, no speech support, or bad OCR must never leave a blank screen. Offer upload and show the text.
- **Keep scope small.** Core: camera, photo or PDF, reading, place detection, globe, voice, three prepared books, two languages. Anything else is optional and must not risk the demo.
- **Team of two.** See `docs/TEAM.md`. A script may use an API key on a developer machine (for example to make illustrations); the app never does.
