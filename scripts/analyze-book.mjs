// Checks the curated places of a prepared book against its Project Gutenberg
// text and records, for each place, the chapter of its first mention, how many
// times it is mentioned, and the first sentence that mentions it.
//
// Usage:
//   node scripts/analyze-book.mjs dracula /tmp/dracula.txt
//   node scripts/analyze-book.mjs eighty-days /tmp/eighty.txt
//
// Sources (plain text):
//   dracula:     https://www.gutenberg.org/ebooks/345   (mirror: github.com/GITenberg/Dracula_345, 345.txt)
//   eighty-days: https://www.gutenberg.org/ebooks/103   (mirror: github.com/GITenberg/Around-the-World-in-80-Days_103, 103.txt)
//   maria:       https://es.wikisource.org/wiki/María_(Isaacs), as plain text with "Capítulo I" headings
//                between "*** START OF" and "*** END OF" lines (see scripts/README-data.md)
//
// Output: src/places/books/<book>.mentions.json (committed).
// Fails if any curated place is not mentioned in the text.
import { readFileSync, writeFileSync } from "node:fs";
import { DRACULA_CURATED } from "../src/places/books/dracula.ts";
import { EIGHTY_DAYS_CURATED } from "../src/places/books/eighty-days.ts";
import { MARIA_CURATED } from "../src/places/books/maria.ts";

const BOOKS = {
  dracula: DRACULA_CURATED,
  "eighty-days": EIGHTY_DAYS_CURATED,
  maria: MARIA_CURATED,
};

const [, , bookId, textPath] = process.argv;
const curated = BOOKS[bookId];
if (!curated || !textPath) {
  console.error(`Usage: node scripts/analyze-book.mjs <${Object.keys(BOOKS).join("|")}> <path-to-gutenberg-txt>`);
  process.exit(1);
}

const raw = readFileSync(textPath, "utf8").replace(/\r\n/g, "\n");
let body = raw.slice(raw.indexOf("*** START OF"), raw.indexOf("*** END OF"));
// Skip the table of contents: the story starts at the last "Chapter I" heading.
const HEADING = /^(?:chapter|capítulo) ([ivxlc]+)\s*$/gimu;
const chapterOne = [...body.matchAll(/^(?:chapter|capítulo) i\s*$/gimu)];
body = body.slice(chapterOne[chapterOne.length - 1].index);

const roman = (r) => {
  const v = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  const s = r.toUpperCase();
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = v[s[i]];
    n += i + 1 < s.length && cur < v[s[i + 1]] ? -cur : cur;
  }
  return n;
};
const chapters = [...body.matchAll(HEADING)].map((m) => ({ at: m.index, n: roman(m[1]) }));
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
  return !/^(Mr|Mrs|Dr|St|Mem|Sir|Sr|Sra|Dn|[A-Z])$/.test(word.replace(/[^A-Za-z]/g, ""));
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
    .replace(/^[\s"—)\-«»]+/, "")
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
for (const place of curated) {
  const names = place.aliases.length ? place.aliases : [place.name];
  const positions = new Set();
  for (const name of names) {
    // Names may be broken across lines in the source text. Word edges are Unicode-aware,
    // so accented names (Bogotá, Mulaló) match too.
    const re = new RegExp(
      "(?<![\\p{L}\\p{M}])" + escape(name).replace(/ /g, "\\s+").replace(/'/g, "['’]") + "(?![\\p{L}\\p{M}])",
      "gu",
    );
    for (const m of body.matchAll(re)) positions.add(m.index);
  }
  if (positions.size === 0) {
    missing.push(place.id);
    continue;
  }
  const sorted = [...positions].sort((a, b) => a - b);
  // Use the first mention that sits in a real sentence (not a heading or a table row).
  const isProse = (q) => q.split(" ").length >= 8 && !/\.{4,}/.test(q);
  const quotePos = sorted.find((pos) => isProse(sentenceAt(pos))) ?? sorted[0];
  out[place.id] = { chapter: chapterAt(sorted[0]), mentions: positions.size, firstQuote: sentenceAt(quotePos) };
}

if (missing.length) {
  console.error(`Not mentioned in the text: ${missing.join(", ")}`);
  process.exit(1);
}
writeFileSync(
  new URL(`../src/places/books/${bookId}.mentions.json`, import.meta.url),
  JSON.stringify(out, null, 2) + "\n",
);
console.log(`OK: ${Object.keys(out).length} places of ${bookId} checked against the text.`);
