# Requirements: capture and OCR

## Introduction
The user gives the app a page: live from the camera, as an uploaded photo, or by choosing a
bundled sample page. The app reads it in the browser and returns clean text.

## Requirements

### Requirement 1: get a page
**User story:** As a reader with a printed book, I want to point my phone at a page, so that I
do not have to type anything.

1.1 WHEN the user opens the camera THE SYSTEM SHALL ask for camera permission, prefer the rear
camera, and show a live preview with a page guide.
1.2 WHEN the user presses capture THE SYSTEM SHALL take the current frame and start reading it.
1.3 WHEN the camera is unavailable, denied or not found THE SYSTEM SHALL explain why in plain
words and offer the photo upload instead.
1.4 THE SYSTEM SHALL let the user upload a photo (JPEG, PNG, WebP).
1.5 THE SYSTEM SHALL offer bundled sample pages of the prepared book so anyone can try it
without a book or a camera.
1.6 WHEN the camera view is closed THE SYSTEM SHALL stop every camera track.

### Requirement 2: read the page
**User story:** As a reader, I want the page read quickly and privately, so that I can trust it.

2.1 THE SYSTEM SHALL run OCR in the browser with assets served by the app itself (worker, core,
language data). No request SHALL leave the app's origin.
2.2 WHILE reading THE SYSTEM SHALL show progress.
2.3 THE SYSTEM SHALL scale images to at most 2000 px on the long edge and convert them to
high-contrast grayscale before OCR.
2.4 THE SYSTEM SHALL reuse one OCR worker across pages.
2.5 WHEN OCR fails THE SYSTEM SHALL show an error and let the user retry.
2.6 WHEN the confidence is below 0.35 or the text is empty THE SYSTEM SHALL warn that the
photo may be blurry or dark, and still show what was read.

### Requirement 3: clean text
3.1 THE SYSTEM SHALL join lines inside a paragraph, keep paragraph breaks, remove a hyphen that
splits a word at a line end, and collapse repeated spaces.
3.2 Cleaning SHALL be idempotent and SHALL never throw.
