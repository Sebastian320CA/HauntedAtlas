---
inclusion: always
---
# Project structure and ownership

```
src/contracts   Shared types + contract tests. Only the integrator edits, via PR.
src/capture     Camera, image prep, OCR, text cleaning, sample pages.  -> owner A
src/places      Book place lists, fuzzy matcher, world gazetteer.      -> owner B
src/map         MapLibre map, style, markers, routes.                  -> owner B
src/journey     Guided tour logic (pure functions).                    -> owner C
src/narration   Text-to-speech.                                        -> owner C
src/ui          Components, stitch overlay, dialogs.                   -> owner C
src/app         Next.js pages and the app state machine.               -> integrator
scripts/        Data builders and checks.
docs/           Concept, team, credits, Kiro usage log, submission draft.
.kiro/          Steering, specs, hooks, agents. Never git-ignore this folder.
```

## Rules
1. **Contracts first.** Modules talk only through `src/contracts`. Every module ships a real factory and a mock factory with the same interface (`createMockXxx`).
2. **Touch only your own folder.** Need a contract change? Open a PR on `src/contracts` and tag the others.
3. **One branch per module, small PRs into `main`.** Never push to `main` directly.
4. **A real implementation must pass the same contract tests as the mock** (see `src/contracts/contract-tests.ts`).
5. Use the `@/` alias for imports from `src/`.
