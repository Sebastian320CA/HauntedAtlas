// Renders sample pages of Dracula from the public-domain Project Gutenberg text:
//   - public/samples/<id>.jpg: a page photographed on a desk (for "Try a sample page")
//   - public/samples/dracula-sample-pages.pdf: clean A5 pages to print for a live demo
//   - src/capture/samples.json: page metadata and source text (used by the app and tests)
//
// Usage (needs a local Chrome/Chromium):
//   CHROME_PATH=/path/to/chrome node scripts/make-sample-pages.mjs /tmp/dracula.txt
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import puppeteer from "puppeteer-core";

const require = createRequire(import.meta.url);
const [, , textPath] = process.argv;
const chrome = process.env.CHROME_PATH;
if (!textPath || !chrome) {
  console.error("Usage: CHROME_PATH=<chrome> node scripts/make-sample-pages.mjs <dracula.txt>");
  process.exit(1);
}

// Underscores mark italics in Gutenberg plain text; drop them.
const book = readFileSync(textPath, "utf8").replace(/\r\n/g, "\n").replace(/_/g, "");

// Line breaks in the source fall anywhere, so match any whitespace between words.
const find = (needle, from = 0) => {
  const re = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"), "g");
  re.lastIndex = from;
  const m = re.exec(book);
  if (!m) throw new Error(`Not found: ${needle}`);
  return { start: m.index, end: m.index + m[0].length };
};

/** Exact text from `start` to the end of `end`, as one paragraph. */
function excerpt(start, end) {
  const a = find(start);
  const b = find(end, a.start);
  return book
    .slice(a.start, b.end)
    .replace(/\s+/g, " ")
    .replace(/_/g, "")
    .replace(/--/g, "—")
    .trim();
}

const PAGES = [
  {
    id: "dracula-harker",
    chapter: "Chapter I",
    title: "Jonathan Harker's Journal",
    label: "Harker travels east",
    abridged: false,
    paragraphs: [
      excerpt("3 May. Bistritz.", "of Turkish\nrule."),
      excerpt("We left in pretty good time", "get on without it."),
    ],
  },
  {
    id: "dracula-bistritz",
    chapter: "Chapter I",
    title: "Jonathan Harker's Journal",
    label: "Bistritz and the Borgo Pass",
    abridged: true,
    paragraphs: [
      excerpt("It was on the dark side of twilight", "shows marks of it."),
      excerpt("Count Dracula had directed me", "ways of the country."),
      excerpt("My Friend.--Welcome", "my beautiful land."),
      "DRACULA.",
    ],
  },
  {
    id: "dracula-demeter",
    chapter: "Chapter VII",
    title: "Log of the “Demeter.” Varna to Whitby.",
    label: "The voyage of the Demeter",
    abridged: true,
    paragraphs: [
      excerpt("On 6 July we finished", "At noon set sail."),
      excerpt("On 11 July at dawn", "Under way at 4 p. m."),
      excerpt("On 12 July through Dardanelles.", "Want us off soon."),
      excerpt("On 13 July passed Cape Matapan.", "would not speak out."),
      excerpt("22 July.--Rough weather", "All well."),
      excerpt("24 July.--There seems some doom", "disappeared."),
    ],
  },
  {
    id: "dracula-chase",
    chapter: "Chapters XXV–XXVI",
    title: "Mina Harker's Journal",
    label: "The final chase",
    abridged: true,
    paragraphs: [
      excerpt("Czarina Catherine reported entering Galatz", "one o'clock to-day."),
      excerpt("My surmise is, this:", "shipped for London."),
      excerpt("Of course it may not be either the Sereth", "can be got by water."),
      excerpt("Professor Van Helsing and I are to leave", "drive to the Borgo Pass."),
    ],
  },
];

const fontDir = path.dirname(require.resolve("@fontsource/eb-garamond/package.json"));
// Embedded as data URLs: pages loaded with setContent cannot read file:// fonts.
const font = (w, style = "normal") => {
  const data = readFileSync(`${fontDir}/files/eb-garamond-latin-${w}-${style}.woff2`).toString("base64");
  return `url("data:font/woff2;base64,${data}") format("woff2")`;
};

const css = `
@font-face { font-family: Garamond; font-weight: 400; src: ${font(400)}; }
@font-face { font-family: Garamond; font-weight: 400; font-style: italic; src: ${font(400, "italic")}; }
@font-face { font-family: Garamond; font-weight: 600; src: ${font(600)}; }
* { box-sizing: border-box; margin: 0; }
.page {
  font-family: Garamond, serif; color: #1f1913; background: #f4ecd9;
  padding: 72px 78px 60px; display: flex; flex-direction: column;
}
.head { display: flex; justify-content: space-between; font-size: 18px; letter-spacing: .18em;
  text-transform: uppercase; color: #5b4a37; border-bottom: 1px solid #b9a582; padding-bottom: 10px; }
.chapter { margin-top: 34px; text-align: center; font-size: 22px; letter-spacing: .25em; text-transform: uppercase; }
.title { text-align: center; font-size: 30px; font-style: italic; margin: 10px 0 26px; }
p { font-size: 30px; line-height: 1.42; text-align: justify; hyphens: none; margin-bottom: 14px; text-indent: 1.6em; }
p.sign { text-align: right; text-indent: 0; letter-spacing: .12em; }
.foot { margin-top: auto; display: flex; justify-content: space-between; font-size: 16px; color: #6d5b45; padding-top: 18px; }
`;

const pageHtml = (pg, n, total) => `
<div class="page">
  <div class="head"><span>Dracula</span><span>Bram Stoker</span></div>
  <div class="chapter">${pg.chapter}</div>
  <div class="title">${pg.title}</div>
  ${pg.paragraphs.map((t) => `<p${t === "DRACULA." ? ' class="sign"' : ""}>${t}</p>`).join("\n")}
  <div class="foot"><span>${pg.abridged ? "Excerpt, abridged" : "Excerpt"} · Public domain (Project Gutenberg #345)</span><span>${n} / ${total}</span></div>
</div>`;

// "Photo" version: the page lies on a dark desk, slightly rotated, with a soft light.
const photoHtml = (pg, n, total) => `<!doctype html><html><head><style>${css}
html, body { width: 1200px; height: 1600px; }
body { background: radial-gradient(ellipse at 40% 30%, #4a3424 0%, #24170f 60%, #120b07 100%);
  display: grid; place-items: center; overflow: hidden; }
.page { width: 1010px; height: 1440px; transform: rotate(-0.7deg);
  box-shadow: 0 30px 60px rgba(0,0,0,.55), 0 4px 12px rgba(0,0,0,.4);
  background:
    radial-gradient(ellipse at 30% 20%, rgba(255,250,235,.55), transparent 60%),
    radial-gradient(ellipse at 90% 100%, rgba(120,90,50,.18), transparent 55%),
    #efe4cb; }
</style></head><body>${pageHtml(pg, n, total)}</body></html>`;

const printHtml = `<!doctype html><html><head><style>${css}
@page { size: A5; margin: 0; }
.page { width: 148mm; height: 210mm; padding: 14mm 14mm 10mm; page-break-after: always; zoom: 0.62; width: calc(148mm / 0.62); height: calc(210mm / 0.62); }
</style></head><body>${PAGES.map((pg, i) => pageHtml(pg, i + 1, PAGES.length)).join("\n")}</body></html>`;

mkdirSync("public/samples", { recursive: true });
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "shell",
  pipe: true,
  args: ["--no-sandbox", "--allow-file-access-from-files", "--font-render-hinting=none"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 1600, deviceScaleFactor: 1 });

const meta = [];
for (const [i, pg] of PAGES.entries()) {
  await page.setContent(photoHtml(pg, i + 1, PAGES.length), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const fontOk = await page.evaluate(() => document.fonts.check('28px Garamond'));
  if (!fontOk) throw new Error("EB Garamond did not load");
  const overflow = await page.evaluate(() => {
    const el = document.querySelector(".page");
    return el.scrollHeight > el.clientHeight + 2;
  });
  if (overflow) throw new Error(`Text does not fit on page ${pg.id}`);
  const file = `public/samples/${pg.id}.jpg`;
  await page.screenshot({ path: file, type: "jpeg", quality: 86 });
  meta.push({
    id: pg.id,
    label: pg.label,
    chapter: pg.chapter,
    image: `/samples/${pg.id}.jpg`,
    // Everything printed on the page that can contain a place.
    text: [pg.title, ...pg.paragraphs].join("\n\n"),
  });
  console.log(`wrote ${file}`);
}

await page.setContent(printHtml, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: "public/samples/dracula-sample-pages.pdf", format: "A5", printBackground: true });
console.log("wrote public/samples/dracula-sample-pages.pdf");

writeFileSync("src/capture/samples.json", JSON.stringify(meta, null, 2) + "\n");
console.log("wrote src/capture/samples.json");
await browser.close();
