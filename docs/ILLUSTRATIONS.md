# Illustrated page reading

For a sentence that names no place, the app shows a picture (or, until pictures exist, a card with
the sentence) instead of flying the globe. Press "Read the page with illustrations" on a page.

The pictures are made **once**, on a developer machine, and committed to `public/illustrations/<book>/`.
The app itself needs no key, no server and no internet, so the project rule "no keys" still holds.

```bash
node scripts/illustrate-book.mjs maria --dry                                   # lists scenes and prompts, calls nothing
OPENAI_API_KEY=... node scripts/illustrate-book.mjs maria --every 3 --max 5    # a cheap trial
OPENAI_API_KEY=... node scripts/illustrate-book.mjs maria --every 3 --llm      # the whole book
```

- Works with any OpenAI-compatible service (`OPENAI_BASE_URL`, `IMAGE_MODEL`, `TEXT_MODEL`).
- `scripts/illustration-bible/*.json` fixes the style and each character's look, so pictures match.
- It can resume: running again skips the pictures already made.
- If pictures are committed, credit how they were made in `docs/CREDITS.md`.
