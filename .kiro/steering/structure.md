---
inclusion: always
---
# Project structure

```
src/contracts   Shared types + contract tests. Changes go through a PR.
src/capture     Camera, image prep, OCR, PDF reading, text cleaning, sample pages.
src/places      Book place lists, fuzzy matcher, gazetteer.
src/map         MapLibre globe, style, markers, routes.
src/journey     Guided tour logic (pure functions).
src/narration   Text-to-speech.
src/scenes       Page reading with pictures for sentences without places.
src/ui          Components, stitch overlay, dialogs.
src/i18n        English and Spanish interface strings.
src/app         Next.js page and the app state machine.
scripts/        Data builders and checks.
docs/           Concept, credits, Kiro usage log, submission draft.
.kiro/          Steering, specs, hooks, agents. Never git-ignore this folder.
```

## Rules
1. **Contracts first.** Modules talk only through `src/contracts`. Every module ships a real factory and a mock factory with the same interface (`createMockXxx`).
2. **Keep modules apart.** A module changes only its own folder. Need a contract change? Change `src/contracts` in its own small PR.
3. **One branch per change, small PRs into `main`.** Never push to `main` directly.
4. **A real implementation must pass the same contract tests as the mock** (see `src/contracts/contract-tests.ts`).
5. Use the `@/` alias for imports from `src/`.
