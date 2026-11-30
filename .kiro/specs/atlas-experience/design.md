# Design: atlas experience

## Layout
- Desktop (>= 1024 px): header; page panel (parchment, 460 px) on the left; map fills the rest.
- Mobile: header; map on top (48vh, sticky); page panel below.
- A full-screen SVG layer (`pointer-events: none`) draws the thread between the active word in
  the transcript and the active marker on the map. The thread leaves through the map edge that
  faces the word, level with it, so it never covers the text of the page.

## Map (`src/map`)
- MapLibre GL with an inline style. Sources are bundled GeoJSON in `public/geo/`, built by
  `scripts/build-basemap.mjs` from Natural Earth 50m (land, countries, lakes, rivers), clipped
  to Europe and the Mediterranean, simplified. A graticule (every 5°) is generated in code.
- No symbol layers (they need a glyph server). Labels are HTML markers styled with IM Fell.
- Label decluttering (`labelsToHide`): after each move, labels that overlap a more important
  label or seal are hidden. London districts only show from zoom 7.5. Property-tested: no two
  visible labels overlap, and the most important one is always shown.
- `MapController` (contract) implemented over the MapLibre instance: `flyTo`, `setMarkers`,
  `showRoutes`, `fitTo`, `project`, `onViewChange`, `clear`.
- Routes: GeoJSON line layer, red thread, with a soft glow layer under it.

## Journey (`src/journey`)
Pure functions, unit and property tested:
- `buildTour(text, matches)`: one step per place, first occurrence, reading order, with the
  sentence around it.
- `sentenceAround(text, start, end)`: nearest sentence boundaries (`.!?` or paragraph break).
- `routesFor(journeys, foundIds, placesById)`: for each journey, the found stops in journey order;
  only routes with at least 2 stops.
- `speakable(sentence)`: removes markup characters (`_`, `--`, `*`) for the voice.

## Narration (`src/narration`)
Web Speech API. `pickVoice(voices)` prefers `en-GB`, then any `en`. Rate 0.92, pitch 0.85.
`speak` resolves on end or error, so the journey never hangs. `stop` cancels.

## Visual language
See `.kiro/steering/design.md`. Night map, parchment page, red thread, wax-seal markers,
IM Fell English for titles and labels, EB Garamond for text. All fonts bundled (OFL).

## App state (`src/app/HauntedAtlas.tsx`)
`useReducer` with phases: `idle → camera → reading → result`, plus `error`.
Data: current transcript, matches, tour steps, active step, found place ids, book id, reveal-all.
