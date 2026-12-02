# Requirements: whole books, a second book, and the globe

## Introduction
A reader should be able to give Haunted Atlas a whole book, not only one page: a PDF from a
library or a scan of their own copy. The atlas should work for more than one novel, recognize the
book on its own, and show journeys that go around the world on a globe.

## Glossary
- **Text PDF:** a PDF whose pages carry their own text layer (most e-books).
- **Scanned PDF:** a PDF whose pages are only images (scans, phone captures).
- **Reading:** the pages read in one go (a photo is a reading of one page).

## Requirements

### Requirement 1: read a whole PDF
**User story:** As a reader with a PDF of a book, I want to open the whole file and see every place
in it, so that I get the atlas of the entire book at once.

1.1 THE SYSTEM SHALL accept a PDF wherever it accepts a photo (upload button, error recovery).
1.2 FOR each page WITH a text layer of at least 25 letters, THE SYSTEM SHALL use that text without OCR.
1.3 FOR each page WITHOUT a usable text layer, THE SYSTEM SHALL render the page and read it with OCR.
1.4 WHILE a PDF is being read THE SYSTEM SHALL show the current page, the number of pages, how the
page is being read, the places found so far, and light them up on the map as they are found.
1.5 WHEN the reader presses "Stop here and explore" THE SYSTEM SHALL stop and keep every page read so far.
1.6 WHEN the PDF cannot be opened (damaged, password) THE SYSTEM SHALL say so and offer another file.
1.7 THE SYSTEM SHALL read PDFs entirely in the browser with files served by the app (no CDN).
1.8 THE SYSTEM SHALL ship the complete text of each prepared book as a PDF that anyone can open in one click.

### Requirement 2: explore a whole book
2.1 THE SYSTEM SHALL show every place of the book with the pages that mention it, in order of first mention.
2.2 THE SYSTEM SHALL let the reader turn pages (buttons, page number, arrow keys), jump to the previous
or next page with places, and see a "spine" of all pages that shows which pages name places.
2.3 THE SYSTEM SHALL offer a journey through the whole book: one stop per place, at its first mention,
turning to that page and stitching the word to the map.
2.4 THE SYSTEM SHALL still offer the journey of the current page.

### Requirement 3: a second prepared book and recognition
3.1 THE SYSTEM SHALL include *Around the World in Eighty Days* (Verne, 1872; Towle translation, 1873)
with places checked against the text and the book's journeys.
3.2 Names that are ships in a book (for example the Rangoon, the Mongolia, the Carnatic, the Henrietta)
SHALL NOT be matched as places in that book, including as world cities.
3.3 WHEN the text read clearly belongs to a prepared book (title or characters, or many of its places)
THE SYSTEM SHALL switch to that book's atlas and tell the reader.
3.4 Recognition SHALL never throw and SHALL stay silent on ordinary text.

### Requirement 4: the globe
4.1 THE SYSTEM SHALL show the map as a 3D globe when zoomed out, flattening as the reader zooms in.
4.2 Journeys SHALL go the short way round (Yokohama to San Francisco crosses the Pacific).
4.3 Places on the far side of the globe SHALL be hidden.
4.4 Framing several places SHALL work across the antimeridian.
4.5 Each prepared book SHALL have a starting view that frames it.
