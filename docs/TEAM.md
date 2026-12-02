# Team and module ownership

The team has two members.

| Member | GitHub | Owns | Kiro surface | Kiro feature to explore |
|---|---|---|---|---|
| Sebastian | Sebastian320CA | Integrator and submission Representative: `src/app`, `src/contracts`, `src/ui`, CI, deploy | Web / CLI | Specs, steering, submission checks |
| Daimerson | daimersonAvila | `src/capture` (photos, PDFs, OCR), `src/places` (books, matcher), `src/map` | IDE | Hooks (`guard-reading-pipeline`), property-based tests in the spec runner (IDE only), `demo-checker` agent |

The first full version was built in one Kiro Web session (see `docs/kiro-log.md`). Each owner now
takes over their module: review the spec in `.kiro/specs`, improve, and log what Kiro did.

Rules: one branch per module, small PRs into `main`, never push to `main` directly. Only the
integrator edits `src/contracts`, through a PR that everyone reviews.

## Student bonus (all members must be students)
Collect for each member: LinkedIn, student email, year and degree, school name.
