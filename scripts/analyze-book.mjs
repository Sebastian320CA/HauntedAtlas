// Checks the curated places of a book against its Project Gutenberg text and
// records, for each place, the chapter of its first mention, how many times it
// is mentioned, and the first sentence that mentions it.
//
// Usage:
//   curl -L -o /tmp/dracula.txt https://www.gutenberg.org/cache/epub/345/pg345.txt
//   (mirror: https://raw.githubusercontent.com/GITenberg/Dracula_345/master/345.txt)
//   node scripts/analyze-book.mjs /tmp/dracula.txt
//
// Output: src/places/books/dracula.mentions.json (committed).
// Fails if any curated place is not mentioned in the text.
import { readFileSync, writeFileSync } from "node:fs";
import { DRACULA_CURATED } from "../src/places/books/dracula.ts";

const [, , textPath] = process.argv;
if (!textPath) {
  console.error("Usage: node scripts/analyze-book.mjs <path-to-gutenberg-txt>");
  process.exit(1);
}

const raw = readFileSync(textPath, "utf8").replace(/\r\n/g, "\n");
const startMarker = raw.indexOf("*** START OF");
const endMarker = raw.indexOf("*** END OF");
let body = raw.slice(startMarker, endMarker);
// Skip the table of contents: the story starts at the second "CHAPTER I".
const chapterOne = [...body.matchAll(/^CHAPTER I\s*$/gm)];
body = body.slice(chapterOne[chapterOne.length - 1].index);

const roman = (r) => {
  const v = { I: 1, V: 5, X: 10, L: 50 };
  let n = 0;
  for (let i = 0; i < r.length; i++) {
    const cur = v[r[i]];
    n += i + 1 < r.length && cur < v[r[i + 1]] ? -cur : cur;
  }
  return n;
};
const chapters = [...body.matchAll(/^CHAPTER ([IVXL]+)\s*$/gm)].map((m) => ({
  at: m.index,
  n: roman(m[1]),
}));
const chapterAt = (pos) => chapters.filter((c) => c.at <= pos).at(-1)?.n ?? null;

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A period ends a sentence unless it follows an abbreviation or a single capital (P. M.).
const isSentenceEnd = (i) => {
  const ch = body[i];
  if (ch === "\n" && body[i + 1] === "\n") return true;
  if (!".!?".includes(ch)) return false;
  const next = body[i + 1];
  if (next !== undefined && !/[\s"_)]/.test(next)) return false;
  if (ch !== ".") return true;
  const word = body.slice(Math.max(0, i - 4), i).split(/\s/).pop();
  return !/^(Mr|Mrs|Dr|St|Mem|[A-Z])$/.test(word.replace(/[^A-Za-z]/g, ""));
};
const sentenceAt = (pos) => {
  let start = pos;
  while (start > 0 && !isSentenceEnd(start - 1)) start--;
  let end = pos;
  while (end < body.length && !isSentenceEnd(end)) end++;
  let s = body
    .slice(start, end + 1)
    .replace(/\s+/g, " ")
    .replace(/_/g, "")
    .replace(/--/g, " — ")
    .replace(/^[\s"—)]+/, "")
    .trim();
  if (s.length > 220) {
    // Keep the mention near the middle, and cut only at spaces.
    const rel = Math.max(0, pos - start - 90);
    let cut = s.slice(rel, rel + 200);
    if (rel > 0) cut = cut.slice(cut.indexOf(" ") + 1);
    cut = cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\s]+$/, "");
    s = (rel > 0 ? "…" : "") + cut + "…";
  }
  return s;
};

const out = {};
const missing = [];
for (const place of DRACULA_CURATED) {
  const names = place.aliases.length ? place.aliases : [place.name];
  const positions = new Set();
  for (const name of names) {
    // Names may be broken across lines in the source text.
    const re = new RegExp("\\b" + escape(name).replace(/ /g, "\\s+").replace(/'/g, "['’]") + "\\b", "g");
    for (const m of body.matchAll(re)) positions.add(m.index);
  }
  if (positions.size === 0) {
    missing.push(place.id);
    continue;
  }
  const sorted = [...positions].sort((a, b) => a - b);
  // Use the first mention that sits in a real sentence (not a date heading).
  const quotePos = sorted.find((pos) => sentenceAt(pos).split(" ").length >= 8) ?? sorted[0];
  out[place.id] = {
    chapter: chapterAt(sorted[0]),
    mentions: positions.size,
    firstQuote: sentenceAt(quotePos),
  };
}

if (missing.length) {
  console.error(`Not mentioned in the text: ${missing.join(", ")}`);
  process.exit(1);
}
writeFileSync(
  new URL("../src/places/books/dracula.mentions.json", import.meta.url),
  JSON.stringify(out, null, 2) + "\n",
);
console.log(`OK: ${Object.keys(out).length} places checked against the text.`);
