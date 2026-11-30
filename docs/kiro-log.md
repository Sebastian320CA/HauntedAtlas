# Kiro usage log

Honest, dated notes on how Kiro was used: what worked, what did not, what it changed.
Add an entry after every meaningful decision or experiment.

Entry format: **date · who · surface (IDE / CLI / Web) · feature · what happened · impact**

---

**2026-11-23 · Sebastian · Web · Vibe session + sub-agent (introspect)**
Used Kiro Web to analyze the hackathon rules and the idea against the judging criteria, then to
scaffold the project. Before writing any `.kiro/` file, asked the `introspect` sub-agent for the
current formats. It corrected two assumptions that would have shaped the build:
- Property-based testing in Kiro is IDE-only, so the PBT owner must use the IDE.
- File-save hook triggers do not run in Web. Hooks that must work everywhere use `Stop`.
Impact: the hook design and the team's Kiro-surface split were changed before any code existed.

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
own hooks did not fire during this session. The same checks were run by hand. Teammates using the
IDE or CLI on this repo get them automatically, including the new `guard-reading-pipeline` hook.

---

_Teammates: add your own entries for the IDE and CLI (hooks firing, PBT in the IDE spec runner,
the `demo-checker` agent, MCP if you try it), with what actually happened._
