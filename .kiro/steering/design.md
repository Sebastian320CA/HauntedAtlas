---
inclusion: fileMatch
fileMatchPattern: ["src/ui/**", "src/app/**", "src/map/**", "**/*.css"]
---
# Visual language: the haunted atlas

The app looks like an old atlas opened at night: a dark map lit by candlelight, a parchment
page beside it, and red thread stitching the two together.

## Palette (Tailwind tokens in `src/app/globals.css`)
| Token | Hex | Use |
|---|---|---|
| `ink` | #0d0b09 | App background, header |
| `ink-2` / `ink-3` | #15110d / #1f1913 | Raised dark surfaces |
| `parchment` | #ecdfc2 | Page panel, light text on dark |
| `parchment-2` / `-3` | #e2d2ae / #d6c296 | Paper shading, borders on paper |
| `sepia` / `sepia-2` | #2a1d13 / #5a4430 | Text on paper, muted text on paper |
| `blood` | #8e1c1c | Primary buttons (wax seal) |
| `thread` | #c8372d | Stitches, routes, active place |
| `ember` | #e0893a | Focus ring, candle glow, progress |
| `gold` | #b08d57 | Fine rules, seal rims |
| `mist` | #a9977c | Muted text on dark |

Contrast: body text must meet WCAG AA. `sepia` on `parchment` and `parchment` on `ink` both pass.

## Type
- **IM Fell English** (`font-display`): titles, place names, map labels.
- **IM Fell English SC** (`font-caps`): small labels, eyebrows.
- **EB Garamond** (`font-serif`): all body text and the transcript.
- All fonts are bundled from Fontsource (SIL OFL). Never load fonts from a CDN.

## Components
- Primary action = red wax button (`btn-wax`). Secondary = ink outline on paper (`btn-quill`).
- Map markers: ghost (dim dot), found (wax seal + label), active (seal + ember halo, pulsing).
- The stitch overlay is the signature element. Keep it legible: thread + cross-stitches + knots.

## Motion
- Map flights about 2.4 s. Stitches draw in about 0.6 s.
- Respect `prefers-reduced-motion`: no flights (jump), no pulsing, no marching thread.

## Tone of copy
Short, plain English with a light gothic flavor ("Hold a page up to the light"). Never vague:
every message says what happened and what to do next.
