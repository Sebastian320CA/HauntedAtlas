# Devpost submission draft

Everything here must be reviewed and rewritten in your own words where marked. Team of two: Sebastian Cetina (Representative) and Daimerson Avila. Judges score the
social post on original thoughts, so write that one yourself.

## Basics
- **Name:** Haunted Atlas
- **Tagline:** Point your camera at a printed page, or open a whole book. The places in it come alive on a globe.
- **Category:** Frankenstein
- **Bonus categories:** Best Student Project (only if every member is a student: LinkedIn, student
  email, year and degree, school name), Blog post, Social Blitz.
- **App URL:** https://haunted-atlas.vercel.app (no login needed)
- **Repository:** https://github.com/Sebastian320CA/PATCHWORK
- **Video:** https://youtu.be/Of9ylUm_1ho (public, under 3 minutes)

## Testing instructions for judges
1. Open the app URL on a phone or a laptop. No account, no key.
2. **A page:** under "No book at hand? Try a page", pick a sample page.
3. **A whole book:** press "Read the whole novel" (Dracula, 367 pages). Places light up as pages
   are read. Then press "Journey through the book", or turn pages with the arrows or ← →.
4. **The globe:** switch the book selector to "Eighty Days", try "The wager's itinerary", then
   "Reveal the whole book" to see Fogg's journey around the world.
5. **In Spanish:** press "ES" in the header. Choose "María" (Jorge Isaacs, 1867), pick the sample
   page "Landing at Buenaventura" and follow Efraín from Panamá up the Dagua. The OCR, place names
   and voice switch to Spanish.
6. **Your own PDF:** choose "Any book" and upload any PDF. If it is one of the prepared books, the
   app recognizes it. Scanned PDFs work too (each scanned page takes about 2 seconds).
7. **A printed page:** print `/samples/dracula-sample-pages.pdf` (A5), press "Open the camera",
   allow access and press "Read this page". The camera needs HTTPS, which the app URL has.

## Description

### What it does
Haunted Atlas turns a printed page, or a whole book, into a living map. Aim your phone at a page or
open a PDF: the app reads it in the browser, finds the real places in it, sails a night-time globe
to each one while a voice reads the sentence, and sews a red thread from the word on the page to its
place on the map. The journeys of the book are stitched around the world.

### Why it is a Frankenstein
It stitches together things that were never meant to meet: paper, an OCR engine compiled to
WebAssembly, a PDF engine that falls back to that OCR for scanned pages, a 3D globe drawn from
public-domain data, and a synthetic voice. The seams are the
interface: the thread with its cross-stitches is how you see the parts joined.

### Who it is for
Students reading set books, readers of historical and travel fiction, teachers showing a class the
geography of a story, and anyone who still reads on paper.

### How we built it
- Next.js 16 static export, React 19, TypeScript, Tailwind CSS 4.
- Tesseract.js (LSTM, English and Spanish) running in the browser with every file self-hosted.
- MapLibre GL with an inline style built from Natural Earth GeoJSON: no tiles, no keys.
- A fuzzy matcher (Damerau-Levenshtein over word windows with original offsets) that survives OCR
  typos and the novel's old spellings, plus a gazetteer of about 1,000 places in English
  and Spanish for any book (world cities, countries, every Colombian city).
- Three prepared books: *Dracula* (39 places, 3 journeys), *Around the World in Eighty Days*
  (58 places, 2 journeys) and the Colombian classic *María* in Spanish (31 places, 4 journeys),
  each checked against its Project Gutenberg or Wikisource text, with chapter, first
  quote and fictional/approximate flags. Ship names are excluded. Books are recognized on their own.
- pdf.js reads the text layer of a PDF (a 367-page novel in seconds) and renders scanned pages for OCR.
- MapLibre globe projection with routes that take the short way round and far-side occlusion.
- Web Speech API narration that never hangs the journey, in the book's language.
- A bilingual interface (English and Spanish) with place names and notes translated.

### Challenges
_Write in your own words. Real ones from the log: MapLibre's CSS hiding the map, the thread
covering the text, label collisions, OCR assets that must not be gzipped twice._

### Accomplishments
_Your words. Facts: OCR + matching ~1.5 s per page in the browser at 93-95% confidence (English and
Spanish); all 11 sample pages and the 3 whole novels pass end-to-end tests; nothing is uploaded._

### What we learned / What's next
_Your words. Ideas for next: more prepared books (Frankenstein, Don Quijote), more languages
(Portuguese, French), a classroom mode that shares a class atlas._

## How Kiro was used
Base this on `docs/kiro-log.md`, which has dated, concrete entries. Structure:
- **Surfaces:** Kiro Web (Sebastian). _Daimerson: add the Kiro surface and features you used, and how they differed._
- **Spec-driven development:** five specs in `.kiro/specs`, written before the code (the fourth,
  `books-and-globe`, came from the goal of reading whole PDFs; the fifth, `spanish-colombia`,
  from the wish to read Colombian books); seven
  correctness properties in the place-matching design became property-based tests.
- **Property-based testing:** found a real contrast-stretch bug in image preprocessing.
- **Steering:** always-on product, tech, structure and workflow rules; `fileMatch` steering for
  tests and for the visual language. Lessons learned were written back into steering.
- **Hooks:** Stop hook (lint, types, tests, submission check), guard on `.gitignore`/`LICENSE`,
  and `guard-reading-pipeline`, which reruns real OCR on the sample pages when matching or data change.
- **Custom agent:** `demo-checker`, a read-only auditor of the submission requirements.
- **Sub-agents:** `introspect` to confirm `.kiro` formats before writing them.
- **Powers / MCP:** _add only what you actually used._

## Video script (target 2:40)
1. **0:00-0:15 Hook.** A printed page of *Dracula* under a lamp. "Every book is full of places.
   You just can't see them."
2. **0:15-0:45 The trick.** Phone over the page, press "Read this page". The map flies to
   Bistrița; the thread sews "Bistritz" to the map; the voice reads the sentence.
3. **0:45-1:15 It understands old books.** Show "Buda-Pesth" and "Klausenburgh" landing on Budapest
   and Cluj, and "Gibralter" on Gibraltar. Show a fictional place card (Castle Dracula).
4. **1:15-1:45 The whole book.** Press "Read the whole novel": 367 pages read in seconds, places
   lighting up across Europe. Press "Journey through the book".
5. **1:45-2:00 Around the world.** Upload the Eighty Days PDF with "Any book" selected: it is
   recognized. Reveal the whole book on the globe and spin it across the Pacific.
6. **2:00-2:15 In Spanish.** Press "ES". A page of *María* lands at Buenaventura and climbs the
   Dagua; a Colombian voice reads it. Say: everything runs on the device, nothing is uploaded.
7. **2:15-2:40 Built with Kiro.** Quick cuts: the specs, a property test catching a bug, the hook
   running the OCR test, the screenshot loop. End on the stitched map and the URL.

No copyrighted music. Record the screen on the device you show.

## Social post (write it yourselves)
Must start with `#KiroweenHackathon26`, be posted during the submission period, and say your
favorite thing about Kiro and how it changed how you work. Ideas to pick from, in your own voice:
specs before code, a property test finding a bug you would have missed, or seeing your UI through
screenshots the agent took.

## Blog post (outline)
Must mention it is written as part of the Kiroween 2026 hackathon.
1. The idea: books are losing to screens, so we made the screen serve the book.
2. The Frankenstein stack and why every part runs in the browser.
3. Spec-first with Kiro: what the specs decided before any code.
4. What testing caught: PBT, the end-to-end OCR test, the screenshot loop.
5. What we would do next.
