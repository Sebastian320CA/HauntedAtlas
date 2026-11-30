# Devpost submission draft

Everything here must be reviewed and rewritten in your own words where marked. Judges score the
social post on original thoughts, so write that one yourselves.

## Basics
- **Name:** Haunted Atlas
- **Tagline:** Point your camera at a printed page. The places in it come alive on a map.
- **Category:** Frankenstein
- **Bonus categories:** Best Student Project (only if every member is a student: LinkedIn, student
  email, year and degree, school name), Blog post, Social Blitz.
- **App URL:** _Vercel URL_ (no login needed)
- **Repository:** https://github.com/Sebastian320CA/PATCHWORK
- **Video:** _YouTube URL, public, under 3 minutes_

## Testing instructions for judges
1. Open the app URL on a phone or a laptop. No account, no key.
2. Without a book: under "No book at hand? Try a page", pick any of the four pages of *Dracula*.
3. With a book: print `/samples/dracula-sample-pages.pdf` (A5), press "Open the camera", allow
   access and press "Read this page". The camera needs HTTPS, which the app URL has.
4. Press "Reveal the whole book" on the map to see all three journeys of the novel.
5. Switch the book selector to "Any book" to read pages of any book (major world cities).

## Description

### What it does
Haunted Atlas turns a printed page into a living map. Aim your phone at a page: the app reads it
in the browser, finds the real places in it, flies a night-time map to each one while a voice
reads the sentence, and sews a red thread from the word on the page to its place on the map. As
you read more pages, the book's journeys are stitched across Europe.

### Why it is a Frankenstein
It stitches together four things that were never meant to meet: paper, an OCR engine compiled to
WebAssembly, a world map drawn from public-domain data, and a synthetic voice. The seams are the
interface: the thread with its cross-stitches is how you see the parts joined.

### Who it is for
Students reading set books, readers of historical and travel fiction, teachers showing a class the
geography of a story, and anyone who still reads on paper.

### How we built it
- Next.js 16 static export, React 19, TypeScript, Tailwind CSS 4.
- Tesseract.js (LSTM, English) running in the browser with every file self-hosted.
- MapLibre GL with an inline style built from Natural Earth GeoJSON: no tiles, no keys.
- A fuzzy matcher (Damerau-Levenshtein over word windows with original offsets) that survives OCR
  typos and the novel's old spellings, plus a 235-city gazetteer for any book.
- 39 places of *Dracula* curated and checked against the Project Gutenberg text, with chapter,
  first quote and fictional/approximate flags; three journeys (Harker, the Demeter, the chase).
- Web Speech API narration that never hangs the journey.

### Challenges
_Write in your own words. Real ones from the log: MapLibre's CSS hiding the map, the thread
covering the text, label collisions, OCR assets that must not be gzipped twice._

### Accomplishments
_Your words. Facts: OCR + matching ~1.5 s per page in the browser at 93-94% confidence; all four
sample pages pass an end-to-end OCR test in CI; nothing is uploaded._

### What we learned / What's next
_Your words. Ideas for next: more prepared books (Around the World in Eighty Days, Frankenstein),
PDF input, a classroom mode that shares a class atlas._

## How Kiro was used
Base this on `docs/kiro-log.md`, which has dated, concrete entries. Structure:
- **Surfaces:** Kiro Web (this build). _Teammates: IDE and CLI, and how they differed._
- **Spec-driven development:** three specs in `.kiro/specs`, written before the code; seven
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
4. **1:15-1:45 The book grows.** Read the Demeter page: the voyage is stitched from Varna to
   Whitby. Press "Reveal the whole book".
5. **1:45-2:10 Any book, and private.** Switch to "Any book". Say: everything runs on the phone,
   nothing is uploaded, no account.
6. **2:10-2:40 Built with Kiro.** Quick cuts: the specs, a property test catching a bug, the hook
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
