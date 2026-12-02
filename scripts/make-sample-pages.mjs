// Renders sample pages of the prepared books from their public-domain texts:
//   - public/samples/<id>.jpg: a page photographed on a desk (for "Try a sample page")
//   - public/samples/<book>-sample-pages.pdf: clean A5 pages to print for a live demo
//   - src/capture/samples.json: page metadata and source text (used by the app and tests)
//
// Usage (needs a local Chrome/Chromium):
//   CHROME_PATH=/path/to/chrome node scripts/make-sample-pages.mjs /tmp/dracula.txt /tmp/eighty.txt /tmp/maria.txt
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import puppeteer from "puppeteer-core";

const require = createRequire(import.meta.url);
const [, , draculaPath, eightyPath, mariaPath] = process.argv;
const chrome = process.env.CHROME_PATH;
if (!draculaPath || !eightyPath || !mariaPath || !chrome) {
  console.error("Usage: CHROME_PATH=<chrome> node scripts/make-sample-pages.mjs <dracula.txt> <eighty.txt> <maria.txt>");
  process.exit(1);
}

// Underscores mark italics in Gutenberg plain text; drop them.
const load = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n").replace(/_/g, "");
const TEXTS = { dracula: load(draculaPath), "eighty-days": load(eightyPath), maria: load(mariaPath) };
let book = "";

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

const BOOK_META = {
  dracula: { title: "Dracula", author: "Bram Stoker", credit: "Public domain · Bram Stoker, 1897" },
  "eighty-days": {
    title: "Around the World in Eighty Days",
    author: "Jules Verne",
    credit: "Public domain · Jules Verne, 1872 · trans. G. M. Towle, 1873",
  },
  maria: { title: "María", author: "Jorge Isaacs", credit: "Dominio público · Jorge Isaacs, 1867 · Wikisource", lang: "es" },
};

const DRACULA_PAGES = () => [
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

// A table row of the wager's itinerary: label, dotted leader, value.
const row = (label, value) => ({ row: [label, value] });

const EIGHTY_PAGES = () => [
  {
    id: "eighty-wager",
    chapter: "Chapter III",
    title: "The Wager at the Reform Club",
    label: "The wager's itinerary",
    abridged: true,
    paragraphs: [
      excerpt('"That is true, gentlemen," added John Sullivan.', "Here is the estimate made by the Daily Telegraph:"),
      row("From London to Suez via Mont Cenis and Brindisi, by rail and steamboats", "7 days"),
      row("From Suez to Bombay, by steamer", "13"),
      row("From Bombay to Calcutta, by rail", "3"),
      row("From Calcutta to Hong Kong, by steamer", "13"),
      row("From Hong Kong to Yokohama (Japan), by steamer", "6"),
      row("From Yokohama to San Francisco, by steamer", "22"),
      row("From San Francisco to New York, by rail", "7"),
      row("From New York to London, by steamer and rail", "9"),
      row("Total", "80 days"),
      excerpt('"Yes, in eighty days!" exclaimed Stuart', "railway accidents, and so on."),
      excerpt('"All included," returned Phileas Fogg', "despite the discussion."),
    ],
  },
  {
    id: "eighty-railroad",
    chapter: "Chapter XXVI",
    title: "The Pacific Railroad",
    label: "Across America by rail",
    abridged: true,
    paragraphs: [
      excerpt("The Pacific Railroad is, however, really divided", "Five main lines connect Omaha with New York."),
      excerpt("New York and San Francisco are thus united", "began to colonise."),
      excerpt("The Pacific Railroad is joined by several branches", "one hundred and twelve feet to the mile."),
      excerpt("Such was the road to be traversed in seven days", "New York on the 11th for Liverpool."),
    ],
  },
  {
    id: "eighty-queenstown",
    chapter: "Chapter XXXIII",
    title: "The Henrietta Burns Her Own Timbers",
    label: "Racing home to Liverpool",
    abridged: true,
    paragraphs: [
      excerpt("The railings, fittings, the greater part of the deck", "about to give out altogether!"),
      excerpt('"Sir," said Captain Speedy', "We are only opposite Queenstown.\""),
      excerpt('"Ah," said Mr. Fogg, "is that place', 'see the lights Queenstown?"'),
    ],
  },
];

const MARIA_PAGES = () => [
  {
    id: "maria-home",
    chapter: "Capítulo I",
    title: "La casa paterna",
    label: "Efraín leaves home",
    abridged: true,
    paragraphs: [
      excerpt("Era yo niño aún cuando me alejaron", "famoso en toda la República por aquel tiempo."),
      excerpt("A la mañana siguiente mi padre desató", "primera sensación de dolor."),
      excerpt("Pocos momentos después seguí a mi padre", "las ventanas del aposento de mi madre."),
    ],
  },
  {
    id: "maria-jamaica",
    chapter: "Capítulo VII",
    title: "Ester, la hija de Salomón",
    label: "María's childhood in Jamaica",
    abridged: true,
    paragraphs: [
      excerpt("Cuando hizo mi padre el último viaje a las Antillas", "el veinte de mayo de 1820."),
      excerpt("A pocos días se daba a la vela en la bahía de Montego", "las costas de Nueva Granada."),
      excerpt("Habrían corrido unos seis años.", "daba la nueva de la muerte de Salomón."),
    ],
  },
  {
    id: "maria-nay",
    chapter: "Capítulos XLII–XLIII",
    title: "Nay y Sinar",
    label: "Nay's story: Urabá and the Chocó",
    abridged: true,
    paragraphs: [
      excerpt("Era el dueño de casa un irlandés llamado William Sardick", "una mestiza cartagenera de nacimiento."),
      excerpt("Explotábanse en aquel tiempo muchas minas de oro en el Chocó", "Existía en Turbo una bodega."),
    ],
  },
  {
    id: "maria-return",
    chapter: "Capítulo LVI",
    title: "El regreso",
    label: "Landing at Buenaventura",
    abridged: true,
    paragraphs: [
      excerpt("Hundíase en los confines nebulosos del Pacífico", "acariciada por las brisas del litoral."),
      excerpt("Reclinado sobre el barandaje de cubierta", "habían armonizado con mi dolor."),
    ],
  },
];

const PAGES = [];
for (const [bookId, make] of [["dracula", DRACULA_PAGES], ["eighty-days", EIGHTY_PAGES], ["maria", MARIA_PAGES]]) {
  book = TEXTS[bookId];
  for (const pg of make()) PAGES.push({ ...pg, bookId });
}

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
.row { display: flex; align-items: baseline; gap: 10px; font-size: 25px; line-height: 1.3; margin: 0 0 6px 1.2em; }
.row .lead { flex: 1; border-bottom: 2px dotted #7a6a55; transform: translateY(-6px); min-width: 20px; }
.row.total { margin-top: 10px; font-weight: 600; }
.foot { margin-top: auto; display: flex; justify-content: space-between; font-size: 16px; color: #6d5b45; padding-top: 18px; }
`;

const block = (t) =>
  typeof t === "object"
    ? `<div class="row${t.row[0] === "Total" ? " total" : ""}"><span>${t.row[0]}</span><span class="lead"></span><span>${t.row[1]}</span></div>`
    : `<p${t === "DRACULA." ? ' class="sign"' : ""}>${t}</p>`;

const pageHtml = (pg, n, total) => {
  const meta = BOOK_META[pg.bookId];
  return `
<div class="page">
  <div class="head"><span>${meta.title}</span><span>${meta.author}</span></div>
  <div class="chapter">${pg.chapter}</div>
  <div class="title">${pg.title}</div>
  ${pg.paragraphs.map(block).join("\n")}
  <div class="foot"><span>${meta.lang === "es" ? (pg.abridged ? "Fragmento abreviado" : "Fragmento") : pg.abridged ? "Excerpt, abridged" : "Excerpt"} · ${meta.credit}</span><span>${n} / ${total}</span></div>
</div>`;
};
const textOf = (t) => (typeof t === "object" ? `${t.row[0]} ... ${t.row[1]}` : t);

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

const printHtml = (pages) => `<!doctype html><html><head><style>${css}
@page { size: A5; margin: 0; }
.page { width: 148mm; height: 210mm; padding: 14mm 14mm 10mm; page-break-after: always; zoom: 0.62; width: calc(148mm / 0.62); height: calc(210mm / 0.62); }
</style></head><body>${pages.map((pg, i) => pageHtml(pg, i + 1, pages.length)).join("\n")}</body></html>`;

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
for (const pg of PAGES) {
  const ofBook = PAGES.filter((x) => x.bookId === pg.bookId);
  const i = ofBook.indexOf(pg);
  await page.setContent(photoHtml(pg, i + 1, ofBook.length), { waitUntil: "load" });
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
    bookId: pg.bookId,
    label: pg.label,
    chapter: pg.chapter,
    image: `/samples/${pg.id}.jpg`,
    // Everything printed on the page that can contain a place.
    text: [pg.title, ...pg.paragraphs.map(textOf)].join("\n\n"),
  });
  console.log(`wrote ${file}`);
}

for (const bookId of Object.keys(BOOK_META)) {
  const file = `public/samples/${bookId}-sample-pages.pdf`;
  await page.setContent(printHtml(PAGES.filter((x) => x.bookId === bookId)), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: file, format: "A5", printBackground: true });
  console.log(`wrote ${file}`);
}

writeFileSync("src/capture/samples.json", JSON.stringify(meta, null, 2) + "\n");
console.log("wrote src/capture/samples.json");
await browser.close();
