# Team and module ownership

| Module | Folders | Owner (GitHub) | Kiro surface | Kiro feature to explore |
|---|---|---|---|---|
| Capture and reading | `src/capture` | _TBD_ | IDE | Hooks (`guard-reading-pipeline`), Playwright power |
| Places and map | `src/places`, `src/map` | _TBD_ | IDE | Property-based tests in the spec runner (IDE only) |
| Experience | `src/ui`, `src/journey`, `src/narration` | _TBD_ | Web | Steering (`design.md`), `demo-checker` agent |
| Integrator and submission Representative | `src/app`, `src/contracts`, CI, deploy | Sebastian320CA | Web / CLI | Specs, submission checks |

The first full version was built in one Kiro Web session (see `docs/kiro-log.md`). Each owner now
takes over their module: review the spec in `.kiro/specs`, improve, and log what Kiro did.

Rules: one branch per module, small PRs into `main`, never push to `main` directly. Only the
integrator edits `src/contracts`, through a PR that everyone reviews.

## Student bonus (all members must be students)
Collect for each member: LinkedIn, student email, year and degree, school name.
