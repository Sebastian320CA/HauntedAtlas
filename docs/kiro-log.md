# Kiro usage log

Honest, dated notes on how Kiro was used: what worked, what did not, what it changed.
Add an entry after every meaningful decision or experiment.

Entry format: **date · who · surface (IDE / CLI / Web) · feature · what happened · impact**

---

**2026-11-23 · Sebastian · Web · Vibe session + sub-agent (introspect)**
Used Kiro Web to analyze the hackathon rules and the idea against the judging criteria, then to
scaffold the project. Before writing any `.kiro/` file, asked the `introspect` sub-agent for the
current formats. It corrected two assumptions that would have shaped the build:
- Property-based testing in Kiro is IDE-only; in the Web session the property tests run through Vitest and fast-check.
- File-save hook triggers do not run in Web. Hooks that must work everywhere use `Stop`.
Impact: the hook design was changed before any code existed.

**2026-11-23 · Sebastian · Web · Steering, hooks, custom agent**
Created four always-on steering files (product, tech, structure, workflow) and one `fileMatch`
file for tests. Created a `Stop` hook that runs lint, typecheck, tests and the submission check,
a `PostFileSave` hook on `.gitignore` and `LICENSE`, and a read-only `demo-checker` agent.
Verified both guards by breaking things on purpose: adding `.kiro` to `.gitignore` made the
submission check fail; a failing test made the Stop hook exit 1.

**2026-11-30 · Sebastian · Web · Specs first, then implementation**
Wrote three specs in `.kiro/specs` before the feature code: `place-matching`, `capture-and-ocr`,
`atlas-experience`, with EARS requirements, a design and numbered tasks. The place-matching design
lists seven correctness properties (P1-P7) that became property-based tests one for one. Then
implemented the tasks in order and ticked them off.
Impact: the specs fixed the hard decisions early (offline OCR assets, bundled map data, how fuzzy
matching treats short names), so the implementation had no big rewrites.

**2026-11-30 · Sebastian · Web · Data checked against the source text**
Before curating places, Kiro searched the Project Gutenberg text of *Dracula* for every candidate
name and its chapters. It found that the novel spells Gibraltar "Gibralter" and that the river
"Bistritza" would be fuzzily read as the town "Bistritz". Both became data: an alias and an
ignore-list entry, each with a test. `scripts/analyze-book.mjs` now fails if any curated place is
missing from the book.

**2026-11-30 · Sebastian · Web · Property-based tests caught a real bug**
`fast-check` found that the image contrast stretch picked the wrong brightness limits: a dull page
was stretched to 6..255 instead of 0..255. Fixed in `src/capture/preprocess.ts`. The same run also
exposed two mistakes in the tests themselves (returning a Chai assertion from a property, and
`-0` vs `0`), which were fixed in the tests, not the code.

**2026-11-30 · Sebastian · Web · End-to-end OCR test**
Added `npm run test:ocr`: real Tesseract on the four sample pages, then cleaning and matching. The
first run failed on one page because the OCR found *more* places than expected: the page title
("Varna to Whitby") was not in the reference text. The OCR was right; the reference was fixed.
All four pages now match exactly. In the browser, each page takes about 1.5 s at 93-94% confidence.

**2026-11-30 · Sebastian · Web · Seeing the UI, not guessing**
Kiro drove a headless Chromium to take desktop and phone screenshots after every UI change. That
found problems that type checks and unit tests could not:
- The map was invisible: MapLibre's CSS (not in a cascade layer) overrode Tailwind's `absolute`,
  leaving the map 0 px tall. Recorded as a rule in `.kiro/steering/tech.md`.
- The atlas legend was positioned against the page, not the map.
- The red thread crossed the transcript and hid the text. Redesigned so it leaves through the
  map's edge level with the word.
- Labels collided when the whole book was revealed. Added label decluttering, with a property test
  that no two visible labels overlap.
- A race: picking a place within 1.5 s of reading was overridden by the automatic journey.

**2026-11-30 · Sebastian · Web · Lint rules as a reviewer**
The React Hooks lint rules flagged reading a ref during render and setting state inside an effect.
Both were real issues (hydration mismatch risk, extra renders) and were fixed with
`useSyncExternalStore` and by tagging overlay geometry with its place id.

**2026-11-30 · Sebastian · Web · Note on hooks in this session**
The Web session's workspace root was the parent folder, not this repository, so the repository's
own hooks did not fire during this session. The same checks were run by hand. Anyone using the
IDE or CLI on this repo gets them automatically, including the new `guard-reading-pipeline` hook.

---

**2026-12-02 · Sebastian · Web · New spec: books-and-globe**
The next goal was whole PDFs, not only photos. Wrote `.kiro/specs/books-and-globe` first: read a
whole PDF (text layer, OCR for scanned pages), explore a whole book, a second prepared book with
recognition, and a globe. Then implemented its nine tasks.

**2026-12-02 · Sebastian · Web · The source text caught a trap in the second book**
Searching the Gutenberg text of *Around the World in Eighty Days* before curating showed that
Rangoon, Mongolia, Carnatic and Henrietta are ships in this novel, not places. Worse, Rangoon is a
real city in the world gazetteer. The ignore list now also applies to world cities inside a
prepared book, with tests both ways (a ship in Verne, a city in any other book).

**2026-12-02 · Sebastian · Web · Reading the API before trusting memory**
pdf.js 6 moved `destroy()` from the document to the loading task and added a renderer worker.
Reading `node_modules/pdfjs-dist/types` first (and a quick Node experiment on our own PDF) avoided
guessing; the remaining `destroy()` slip was caught by the end-to-end test, not by users.

**2026-12-02 · Sebastian · Web · End-to-end tests on whole novels**
`npm run test:ocr` now also reads both bundled novels as PDFs (367 and 187 pages) and checks that
every curated place is found and that the book is recognized from its first 8 pages. It also checks
that each printable sample page finds the same places as its source text, and runs OCR on 7 photos.

**2026-12-02 · Sebastian · Web · Property tests for the globe**
New properties: routes take the short way (`unwrapLng`), frames contain every place across the
antimeridian (`boundsFor`), and `angularDistance` stays a metric. fast-check found two edge cases
in the tests themselves (a point exactly 180° away, and `-0`), which were fixed in the tests.

**2026-12-02 · Sebastian · Web · Screenshots found what tests could not**
- On the globe, places on the far side (San Francisco) showed through Europe: HTML markers are not
  occluded by WebGL. Added far-side occlusion.
- While a PDF was read, seals did not animate: the reading loop kept the main thread busy. It now
  yields every 4 pages.
- The arrow hint "← →" rendered as empty boxes: the display typeface has no arrows.
- Letter-spaced chapter headings in the generated PDFs came back from pdf.js as "CHAPTERI".
- A scanned PDF (a PDF made only of photos) was tested end to end in the browser: both pages went
  through OCR, and the book was recognized.

**2026-12-02 · Sebastian · Web · A bug only a second computer could show**
On a second computer the page looked right but nothing responded: the book selector changed
while the page stayed on Dracula, About did not open, the globe stayed black. That pattern means
React never started. Reproduced it: Next.js 16 blocks its own development scripts when the page is
opened from `127.0.0.1` instead of `localhost` (the server log said so, the browser said nothing).
Fixes: allow loopback and private-network addresses in development (`allowedDevOrigins`), copy the
vendor files from `next.config.ts` too, and a startup guard that appears only if the scripts never
start. Every earlier test had used `localhost` or the static build, so none could catch it; the
new check (`devcheck.mjs`) tests the selector, About and the globe on both addresses.

**2026-12-02 · Sebastian · Web · Spanish, Colombia and *María***
Sebastian asked for the app to work in Spanish and with Colombian books. Wrote
`.kiro/specs/spanish-colombia` first, then built it in order: a Spanish OCR model (switched per book
with `worker.reinitialize`, `eng+spa` for any book), a two-tier gazetteer (the 110m cities inside
prepared books; countries, every Colombian city and Spanish-speaking cities for any book, with
Spanish names and a stop list), *María* by Jorge Isaacs with 31 places and 4 journeys, a bilingual
interface, and a voice that prefers es-CO.
- **Choosing the book.** *La vorágine* (1924) was considered and dropped: its copyright status is
  not clear everywhere. *María* (1867) is safely public domain. Its text came from Wikisource.
- **The source text caught traps again.** "Honda" in *María* is a creek, not the town on the
  Magdalena; it is in the book's ignore list. Common first names that are also towns (Soledad,
  Florencia) are in the gazetteer's stop list, with tests.
- **A bug in our own tool.** `analyze-book.mjs` used `\b` word edges, which are ASCII-only in
  JavaScript: an accented letter does not count as part of a word, so names ending in one
  ("Bogotá", "Panamá") were never found, and names could match inside longer accented words. It
  now uses Unicode letter classes, and it understands "Capítulo" headings.
- **A test that was too strict.** A sample page of *María* names only two curated places, fewer than
  the end-to-end test expected. The minimum is now two; the test still requires OCR to find the
  same places as the source text.
- **Modules return keys, not sentences.** To translate errors and progress, capture and matching
  now return codes and stage ids; only the UI turns them into English or Spanish. A test checks
  that every string exists in both languages with the same placeholders.
- **Screenshots in both languages** found the Spanish header pushing the title under the book
  selector on a 390 px phone; the title now hides below 460 px and the sigil stays.

**2026-12-02 · Sebastian · Web · Day and night on the globe**
The empty globe on the start screen looked unreal. Added day and night as they are right now: the
sun's position is computed in the browser (`src/map/sun.ts`), night is drawn as three twilight
bands so the edge fades, the sunlit side is slightly warmer, and the gazetteer's cities glow where
the sun has set. It redraws every minute. A property test checks that the sun is at the horizon
along the whole edge for any date; a hand-written test was wrong at first (23:00 UTC is already
morning in Tokyo), which the test run caught.

**2026-12-03 · Daimerson · PR #11 · Voice per sentence and illustrated reading**
Daimerson added a narrator that picks the voice for each sentence by its language (es-CO first),
a voice picker, and a "read the page with illustrations" mode (`src/scenes`) for sentences with no
place, with a script that makes the pictures once on a developer machine. 8 new tests (105 in all).
_Daimerson: add which Kiro surface and features you used for this, and what happened._
