# Requirements: Spanish, Colombia and a Colombian novel

## Introduction
Half of the team reads in Spanish, and so do most readers in Colombia. Haunted Atlas should read
Spanish pages, know Colombian places, include one Colombian classic, and speak to the reader in
English or Spanish. Everything must still run in the browser with bundled data.

## Glossary
- **Interface language:** the language of the app's own text (English or Spanish).
- **Book language:** the language the OCR engine and the voice use for a book.
- **Major tier:** the 1:110m Natural Earth cities, used inside prepared books.
- **Extended tier:** countries, every Colombian city, and the cities of Spanish-speaking countries,
  used for "Any book".

## Requirements

### Requirement 1: read Spanish
1.1 THE SYSTEM SHALL read Spanish pages with OCR, with the Spanish model served by the app (no CDN).
1.2 WHEN a prepared book is in Spanish THE SYSTEM SHALL use the Spanish model for it.
1.3 WHEN "Any book" is selected THE SYSTEM SHALL read with English and Spanish together.
1.4 THE SYSTEM SHALL keep accents in names and match them with or without accents (Bogotá, Bogota).

### Requirement 2: Colombian and Spanish place names
2.1 FOR "Any book" THE SYSTEM SHALL find countries, every Colombian city in Natural Earth 1:10m,
and the main cities of Spanish-speaking countries, by their English and Spanish names.
2.2 THE SYSTEM SHALL NOT read common Spanish words or first names as places (for example "Soledad",
"Florencia", "Victoria"; "Reading" and "Nice" in English), using a stop list with tests.
2.3 Inside a prepared book THE SYSTEM SHALL keep using only the major tier and the book's own list.

### Requirement 3: María (Jorge Isaacs, 1867)
3.1 THE SYSTEM SHALL include *María* in the original Spanish, from Wikisource, with every place
checked against the text, its chapter, its first quote and fictional or approximate flags.
3.2 THE SYSTEM SHALL include the book's journeys: Efraín to school in Bogotá, to Europe, the return
by Buenaventura and the Dagua, and Nay's story from Africa to the Chocó.
3.3 THE SYSTEM SHALL ship the whole novel as a PDF, sample pages and a printable sample PDF.
3.4 THE SYSTEM SHALL recognize *María* when its PDF is opened with "Any book" selected.
3.5 Words that are places elsewhere but not in this novel (the creek "Honda") SHALL be ignored.

### Requirement 4: a bilingual interface
4.1 THE SYSTEM SHALL offer English and Spanish for every interface text, with a switch in the header.
4.2 THE SYSTEM SHALL remember the choice on the device and, the first time, follow the browser language.
4.3 WHEN the interface is in Spanish THE SYSTEM SHALL show place names and notes in Spanish where
they exist (Londres, Ciudad de Panamá, Océano Pacífico).
4.4 THE SYSTEM SHALL translate errors, reading progress and the book-recognition notice.
4.5 THE SYSTEM SHALL speak each book in its language, preferring a Colombian or Latin American voice
for Spanish, and guess the language of an unknown book from its text.
4.6 Project docs and the submission stay in English.
