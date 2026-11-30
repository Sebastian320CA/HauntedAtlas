# Requirements: place matching

## Introduction
The place matcher turns the text read from a page into a list of real places. OCR text is noisy
(wrong letters, broken lines, stray hyphens), and old books use old spellings (Buda-Pesth,
Klausenburgh, Gibralter). The matcher must find places despite this, without inventing places
that are not there.

## Glossary
- **Prepared book:** a book with a hand-curated place list and journeys (Dracula).
- **Gazetteer:** a bundled list of ~240 major world cities (Natural Earth), used for any book.
- **Match:** a place plus the exact character range in the input text where it was found.

## Requirements

### Requirement 1: find prepared-book places
**User story:** As a reader of a prepared book, I want every place mentioned on the page to be
found, even with old spellings or small OCR mistakes, so that the map shows the whole page.

1.1 WHEN the text contains a place name or alias exactly (ignoring case, accents and hyphens)
THE SYSTEM SHALL return a match for that place with score 1.
1.2 WHEN a capitalized word sequence in the text differs from a name or alias of at least 6
letters by a small edit distance (similarity >= 0.8) THE SYSTEM SHALL return a match with a
score below 1.
1.3 WHEN a name or alias has fewer than 6 letters THE SYSTEM SHALL only accept exact matches.
1.4 WHEN two candidate matches overlap THE SYSTEM SHALL keep the one with the higher score,
and on a tie the longer one.
1.5 THE SYSTEM SHALL return matches sorted by their position in the text.

### Requirement 2: any book
**User story:** As a reader of any other book, I want well-known cities to be found, so that the
app is useful beyond the prepared book.

2.1 WHEN the book is "any" THE SYSTEM SHALL match gazetteer cities by exact, capitalized names.
2.2 WHEN the book is a prepared book THE SYSTEM SHALL also match gazetteer cities that do not
overlap a prepared-book match.
2.3 THE SYSTEM SHALL NOT match gazetteer names that are common words or first names
(for example Victoria, Kingston, Wellington, Male).

### Requirement 3: safety of results
3.1 THE SYSTEM SHALL never throw for any input string.
3.2 THE SYSTEM SHALL return, for every match, a range inside the input with
`text.slice(start, end) === matchedText`, a score in [0, 1] and valid coordinates.
3.3 WHEN the book id is unknown THE SYSTEM SHALL return no matches.
3.4 WHEN extra whitespace is inserted between words THE SYSTEM SHALL find the same places.

### Requirement 4: data quality
4.1 THE SYSTEM SHALL only include prepared-book places that are mentioned in the source text of
the book, and record the chapter of their first mention.
4.2 THE SYSTEM SHALL mark fictional and approximate locations, and show that to the user.
4.3 Every journey stop SHALL reference an existing place of the same book.
