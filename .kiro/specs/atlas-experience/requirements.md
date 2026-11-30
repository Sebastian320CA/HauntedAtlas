# Requirements: atlas experience

## Introduction
After a page is read, the found places come alive: the map flies to each one, a red thread
stitches the word on the page to its place, a voice reads the sentence, and the journey of the
book is drawn as the reader goes.

## Requirements

### Requirement 1: the map
1.1 THE SYSTEM SHALL show a dark antique-atlas map of Europe drawn from bundled data, with no
tile server and no API key.
1.2 THE SYSTEM SHALL show every place of the prepared book as a faint "ghost" mark, and found
places as lit seals with their name.
1.3 WHEN a place becomes active THE SYSTEM SHALL fly the map to it (or jump, if the user prefers
reduced motion) and highlight it.
1.4 WHEN two or more stops of a journey have been found THE SYSTEM SHALL draw the journey
between them, in the journey's order.
1.5 WHEN WebGL is not available THE SYSTEM SHALL say so and keep the rest of the app working.

### Requirement 2: the journey through a page
2.1 WHEN a page is read and places are found THE SYSTEM SHALL start a guided journey through
them in reading order, one place at a time.
2.2 FOR each step THE SYSTEM SHALL fly to the place, draw a thread from the word in the
transcript to the place on the map, and read the sentence that contains it.
2.3 THE SYSTEM SHALL let the user stop the journey, and jump to any found place by selecting it
in the transcript or the list.
2.4 WHEN speech is not supported THE SYSTEM SHALL continue the journey with timed pauses and
say that voice is not available.
2.5 Found places SHALL accumulate across pages until the user resets the atlas.

### Requirement 3: the page panel
3.1 THE SYSTEM SHALL show the transcript with found places highlighted and selectable.
3.2 THE SYSTEM SHALL show, for the active place, its name, kind, chapter of first mention, the
first quote, and whether the location is fictional or approximate.
3.3 WHEN no places are found THE SYSTEM SHALL say so and suggest another page.
3.4 THE SYSTEM SHALL let the user reveal the whole book's journeys without scanning.

### Requirement 4: quality
4.1 THE SYSTEM SHALL work on phones (map on top, page below) and desktops (page left, map right).
4.2 THE SYSTEM SHALL be usable by keyboard, announce status changes to screen readers, and keep
text contrast at WCAG AA.
4.3 THE SYSTEM SHALL credit every data source and state that scanned pages never leave the device.
