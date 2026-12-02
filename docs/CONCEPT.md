# Concept

## Problem
Readers of history, travel and fiction rarely see where the story happens, and looking up each
city in another app breaks the reading. The physical book is being left behind as everything
becomes digital, and digital tools rarely meet a paper book halfway.

**Who it is for:** students reading set books, readers of travel and historical fiction, teachers
who want a class to see a story's geography, and anyone who still reads on paper.

## Solution
Haunted Atlas turns a printed page into a living map.

1. Point the camera at a page, upload a photo, or pick a sample page.
2. The page is read in the browser (OCR).
3. Known places in the text are found, tolerating OCR mistakes and old spellings.
4. The map flies to each place, the sentence is read aloud, and a red thread stitches the word on
   the page to its place on the map.
5. As more pages are read, the book's journeys are sewn across the map.

## Why Frankenstein
Paper, WebAssembly OCR, public-domain geography and speech synthesis are stitched into one app,
and the seams are visible on screen: the thread with its cross-stitches is the main visual element.

## Demo (under 3 minutes)
See `docs/SUBMISSION.md` for the full video script.

## Scope (as built)
- Camera, photo upload, PDF upload (text and scanned), sample pages, printable PDFs, whole novels.
- OCR and PDF reading in the browser, offline.
- Two prepared books with recognition; 235 world cities for any other book.
- Globe, routes, page and book journeys with voice, stitch overlay, place cards, book navigator.
- Out of scope: servers, accounts, languages other than English.

## Principles
- Runs entirely in the browser: free to host, private by design.
- Public-domain content and open licenses only, all credited.
- Works without internet once loaded, and never depends on a paid service.
- Fails gracefully: no camera, no voice, bad OCR or no WebGL never leaves a blank screen.
