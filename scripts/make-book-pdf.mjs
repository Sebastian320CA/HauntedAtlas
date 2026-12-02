// Typesets the whole public-domain text of each prepared book as an A5 PDF with a
// real text layer, chapters and page numbers: public/books/<book>.pdf.
// These are the "read a whole novel" demo files. The Project Gutenberg header,
// license and trademark are removed, as the Gutenberg license allows.
//
// Usage (needs a local Chrome/Chromium):
//   CHROME_PATH=/path/to/chrome node scripts/make-book-pdf.mjs /tmp/dracula.txt /tmp/eighty.txt /tmp/maria.txt
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import puppeteer from "puppeteer-core";

const require = createRequire(import.meta.url);
const [, , draculaPath, eightyPath, mariaPath] = process.argv;
const chrome = process.env.CHROME_PATH;
if (!draculaPath || !eightyPath || !mariaPath || !chrome) {
  console.error("Usage: CHROME_PATH=<chrome> node scripts/make-book-pdf.mjs <dracula.txt> <eighty.txt> <maria.txt>");
  process.exit(1);
}

const BOOKS = [
  { id: "dracula", file: draculaPath, title: "Dracula", author: "Bram Stoker", line: "First published 1897" },
  {
    id: "eighty-days",
    file: eightyPath,
    title: "Around the World in Eighty Days",
    author: "Jules Verne",
    line: "First published 1872 · English translation by George Makepeace Towle, 1873",
  },
  {
    id: "maria",
    file: mariaPath,
    title: "María",
    author: "Jorge Isaacs",
    line: "Primera edición, 1867 · Texto de Wikisource en español",
    lang: "es",
    chapterWord: "Capítulo",
    note: "Texto de dominio público, compuesto para Haunted Atlas.",
  },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tidy = (s) =>
  s
    .replace(/_/g, "")
    .replace(/--/g, "—")
    .replace(/\s+/g, " ")
    .trim();
const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with"]);
const titleCase = (s) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.replace(/^(["'(]?)(\p{L})/u, (_, q, c) => q + c.toUpperCase())))
    .join(" ");
const isTitle = (p) => p.length < 160 && p === p.toUpperCase() && /[A-Z]/.test(p);

function chapters(raw) {
  let body = raw.replace(/\r\n/g, "\n");
  body = body.slice(body.indexOf("*** START OF"), body.indexOf("*** END OF"));
  const heads = [...body.matchAll(/^(?:chapter|capítulo) ([ivxlc]+)\s*$/gimu)];
  const firstStory = heads.findLastIndex((m) => m[1].toLowerCase() === "i");
  const story = heads.slice(firstStory);
  return story.map((m, i) => {
    const end = i + 1 < story.length ? story[i + 1].index : body.length;
    const paragraphs = body
      .slice(m.index + m[0].length, end)
      .split(/\n\s*\n/)
      .map(tidy)
      .filter(Boolean)
      // Drop the end-of-book line left after the last chapter.
      .filter((p) => !/^(THE END|End of (the )?Project Gutenberg)/i.test(p));
    let title = "";
    while (paragraphs.length && isTitle(paragraphs[0]) && title.length < 160) title += (title ? " " : "") + paragraphs.shift();
    return { number: m[1].toUpperCase(), title, paragraphs };
  });
}

const fontDir = path.dirname(require.resolve("@fontsource/eb-garamond/package.json"));
const font = (w, style = "normal") =>
  `url("data:font/woff2;base64,${readFileSync(`${fontDir}/files/eb-garamond-latin-${w}-${style}.woff2`).toString("base64")}") format("woff2")`;

const css = `
@font-face { font-family: Garamond; font-weight: 400; src: ${font(400)}; }
@font-face { font-family: Garamond; font-weight: 400; font-style: italic; src: ${font(400, "italic")}; }
@font-face { font-family: Garamond; font-weight: 600; src: ${font(600)}; }
@page { size: A5; margin: 17mm 15mm 18mm; }
* { box-sizing: border-box; }
body { font-family: Garamond, serif; font-size: 10.6pt; line-height: 1.38; color: #1d1712; margin: 0; }
.cover { height: 170mm; display: flex; flex-direction: column; justify-content: center; text-align: center; page-break-after: always; }
.cover h1 { font-size: 30pt; font-weight: 400; margin: 0 0 6mm; letter-spacing: .02em; }
.cover .author { font-size: 15pt; font-variant: small-caps; }
.cover .line { margin-top: 18mm; font-size: 9.5pt; font-style: italic; color: #5b4a37; }
.cover .note { margin-top: 4mm; font-size: 8.5pt; color: #7a6a55; }
.chapter { page-break-before: always; }
.chapter h2 { text-align: center; font-weight: 400; font-size: 11pt; font-variant: small-caps; margin: 10mm 0 2mm; }
.chapter h3 { text-align: center; font-weight: 400; font-style: italic; font-size: 12pt; margin: 0 6mm 8mm; line-height: 1.25; }
p { margin: 0; text-align: justify; text-indent: 1.4em; orphans: 2; widows: 2; }
h3 + p { text-indent: 0; }
`;

const html = (book, chs) => `<!doctype html><html lang="${book.lang ?? "en"}"><head><meta charset="utf-8"><title>${esc(book.title)}</title><style>${css}</style></head><body>
<section class="cover"><h1>${esc(book.title)}</h1><div class="author">${esc(book.author)}</div>
<div class="line">${esc(book.line)}</div><div class="note">${esc(book.note ?? "Public-domain text, typeset for Haunted Atlas.")}</div></section>
${chs
  .map(
    (c) => `<section class="chapter"><h2>${book.chapterWord ?? "Chapter"} ${c.number}</h2>${c.title ? `<h3>${esc(titleCase(c.title))}</h3>` : ""}
${c.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("\n")}</section>`,
  )
  .join("\n")}
</body></html>`;

mkdirSync("public/books", { recursive: true });
const browser = await puppeteer.launch({ executablePath: chrome, headless: "shell", pipe: true, args: ["--no-sandbox"] });
const page = await browser.newPage();
for (const book of BOOKS) {
  const chs = chapters(readFileSync(book.file, "utf8"));
  await page.setContent(html(book, chs), { waitUntil: "load", timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  const out = `public/books/${book.id}.pdf`;
  await page.pdf({
    path: out,
    format: "A5",
    displayHeaderFooter: true,
    headerTemplate: `<div style="width:100%;font-family:serif;font-size:7pt;font-style:italic;color:#7a6a55;text-align:center;">${esc(book.title)}</div>`,
    footerTemplate: `<div style="width:100%;font-family:serif;font-size:8pt;color:#5b4a37;text-align:center;"><span class="pageNumber"></span></div>`,
    timeout: 240000,
  });
  console.log(`wrote ${out}: ${chs.length} chapters, ${(statSync(out).size / 1024 / 1024).toFixed(1)} MB`);
}
await browser.close();
