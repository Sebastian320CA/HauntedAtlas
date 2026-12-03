// Makes the pictures that Haunted Atlas shows while it reads passages with no places in them.
// The pictures are made ONCE, here, and committed, so the demo needs no keys and no internet.
//
//   node scripts/illustrate-book.mjs <book id> [options]
//   node scripts/illustrate-book.mjs maria --dry            # only lists the scenes and prompts
//   OPENAI_API_KEY=sk-... node scripts/illustrate-book.mjs maria --every 3
//
// Input : public/books/<book id>.pdf  (maria, dracula, eighty-days)
// Output: public/illustrations/<book id>/index.json + one image per scene
//
// Options:
//   --every N   one scene every N pages (default 3)
//   --max N     stop after N scenes (to try it cheaply first)
//   --llm       let a chat model write each image prompt (uses the book bible if there is one)
//   --dry       call nothing, write nothing; print what would be made
//
// Environment (only this script uses it; the app never does):
//   OPENAI_API_KEY    key of an OpenAI-compatible service
//   OPENAI_BASE_URL   default https://api.openai.com/v1
//   IMAGE_MODEL       default gpt-image-1
//   TEXT_MODEL        default gpt-4o-mini (only with --llm)
//   IMAGE_SIZE        default 1024x1024
//
// Optional book bible: scripts/illustration-bible/<book id>.json
//   { "style": "...", "characters": { "Dracula": "tall old man, white moustache, black cloak", ... } }
// Keeping the same description of each character in every prompt is what makes the pictures match.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const args = process.argv.slice(2);
const bookId = args.find((a) => !a.startsWith("--"));
const flag = (name) => args.includes(`--${name}`);
const value = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
if (!bookId) {
  console.error("Usage: node scripts/illustrate-book.mjs <maria|dracula|eighty-days> [--every 3] [--max N] [--llm] [--dry]");
  process.exit(1);
}

const every = Math.max(1, Number(value("every", 3)));
const max = Number(value("max", Infinity));
const dry = flag("dry");
const useLlm = flag("llm");
const pdfPath = `public/books/${bookId}.pdf`;
const outDir = `public/illustrations/${bookId}`;
const biblePath = `scripts/illustration-bible/${bookId}.json`;
if (!existsSync(pdfPath)) {
  console.error(`${pdfPath} not found.`);
  process.exit(1);
}

const DEFAULT_STYLE =
  "moody nineteenth-century steel engraving, sepia and black ink with a touch of faded red, soft candlelight, " +
  "cinematic composition, no text, no letters, no captions, no frame";
const bible = existsSync(biblePath) ? JSON.parse(readFileSync(biblePath, "utf8")) : {};
const style = bible.style ?? DEFAULT_STYLE;

// ---------------------------------------------------------------- read the book

async function readPages(file) {
  const task = getDocument({ data: new Uint8Array(readFileSync(file)), useSystemFonts: true, verbosity: 0 });
  const pdf = await task.promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) text += (item.str ?? "") + (item.hasEOL ? "\n" : " ");
    pages.push({ number: n, text: text.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").trim() });
  }
  await task.destroy(); // pdf.js 6: destroy() is on the loading task
  return pages;
}

/** The passage of a page worth drawing: 1 to 3 sentences, 140 to 380 characters, not a heading. */
function pickPassage(text) {
  // Spaced-out headings ("C A P Í T U L O XVII", "C H A P T E R VI") are not part of the story.
  const clean = text.replace(/(?:\p{Lu} ){3,}\p{Lu}(?=\s)(?: [IVXLC\d]+)?/gu, " ").replace(/\s+/g, " ");
  const sentences = clean.match(/[^.!?…]+[.!?…]+["”’)»]*/g) ?? [];
  for (let i = 0; i < sentences.length; i++) {
    let chunk = "";
    for (let j = i; j < Math.min(i + 3, sentences.length); j++) {
      if (chunk.length + sentences[j].length > 380) break;
      chunk += sentences[j];
    }
    chunk = chunk.trim();
    const letters = chunk.replace(/[^\p{L}]/gu, "");
    const upper = letters.replace(/[^\p{Lu}]/gu, "");
    if (chunk.length >= 140 && upper.length / Math.max(1, letters.length) < 0.25 && !/\d{3,}/.test(chunk)) return chunk;
  }
  return null;
}

// ---------------------------------------------------------------- services

const base = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
const headers = () => ({ "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` });

async function writePrompt(passage) {
  const characters = Object.entries(bible.characters ?? {})
    .map(([name, d]) => `${name}: ${d}`)
    .join("\n");
  if (!useLlm) {
    const who = Object.entries(bible.characters ?? {})
      .filter(([name]) => passage.includes(name))
      .map(([name, d]) => `${name} (${d})`)
      .join("; ");
    return `Illustration of this moment from a novel: ${passage}${who ? ` Characters: ${who}.` : ""} Style: ${style}.`;
  }
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      model: process.env.TEXT_MODEL ?? "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You write one image prompt (max 70 words, in English) that shows a passage of a novel as a single picture. " +
            "Describe setting, light, action and the characters' looks. Never include text or lettering in the picture. " +
            `Use these fixed descriptions for recurring characters:\n${characters || "(none)"}\nEnd with: ${style}.`,
        },
        { role: "user", content: passage },
      ],
    }),
  });
  if (!res.ok) throw new Error(`text model: ${res.status} ${await res.text()}`);
  return (await res.json()).choices[0].message.content.trim();
}

const extensionOf = (bytes) =>
  bytes[0] === 0x89 ? "png" : bytes[0] === 0xff ? "jpg" : bytes[8] === 0x57 /* "WEBP" */ ? "webp" : "png";

async function makeImage(prompt) {
  const res = await fetch(`${base}/images/generations`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      model: process.env.IMAGE_MODEL ?? "gpt-image-1",
      prompt,
      size: process.env.IMAGE_SIZE ?? "1024x1024",
      n: 1,
      ...(process.env.IMAGE_MODEL && !process.env.IMAGE_MODEL.startsWith("gpt-image") ? {} : { output_format: "webp" }),
    }),
  });
  if (!res.ok) throw new Error(`image model: ${res.status} ${await res.text()}`);
  const item = (await res.json()).data[0];
  if (item.b64_json) return Buffer.from(item.b64_json, "base64");
  if (item.url) return Buffer.from(await (await fetch(item.url)).arrayBuffer());
  throw new Error("image model returned no image");
}

// ---------------------------------------------------------------- main

const pages = await readPages(pdfPath);
const scenes = [];
for (let i = 0; i < pages.length && scenes.length < max; i += every) {
  // Look at this page and the next ones of the window until one has a passage worth drawing.
  for (let k = i; k < Math.min(i + every, pages.length); k++) {
    const passage = pickPassage(pages[k].text);
    if (passage) {
      scenes.push({ page: pages[k].number, passage });
      break;
    }
  }
}
console.log(`${bookId}: ${pages.length} pages, ${scenes.length} scenes (one every ${every} pages)`);

if (dry) {
  for (const s of scenes.slice(0, 12)) console.log(`\np.${s.page}: ${s.passage}`);
  if (scenes.length > 12) console.log(`\n… and ${scenes.length - 12} more. Nothing was called or written (--dry).`);
  process.exit(0);
}
if (!process.env.OPENAI_API_KEY) {
  console.error("Set OPENAI_API_KEY (or use --dry to only list the scenes).");
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const manifestPath = path.join(outDir, "index.json");
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { bookId, style, scenes: [] };
manifest.bookId = bookId;
manifest.style = style;
const done = new Set(manifest.scenes.map((s) => s.page));

for (const [n, s] of scenes.entries()) {
  if (done.has(s.page)) continue; // resumable: pictures already made are kept
  try {
    const prompt = await writePrompt(s.passage);
    const bytes = await makeImage(prompt);
    const file = `p${String(s.page).padStart(3, "0")}.${extensionOf(bytes)}`;
    writeFileSync(path.join(outDir, file), bytes);
    manifest.scenes.push({ page: s.page, anchor: s.passage.slice(0, 60), image: file, alt: s.passage.slice(0, 140) });
    manifest.scenes.sort((a, b) => a.page - b.page);
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    console.log(`[${n + 1}/${scenes.length}] page ${s.page} -> ${file}`);
  } catch (error) {
    console.error(`page ${s.page}: ${error.message}`);
  }
}
console.log(`Done. ${manifest.scenes.length} pictures in ${outDir}. Commit the folder.`);
