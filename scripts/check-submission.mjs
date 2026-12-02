// Verifies the hackathon requirements that can disqualify a submission, plus
// the project rules that keep the demo working for judges.
// Run: npm run check:submission
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

const failures = [];
const fail = (msg) => failures.push(msg);
const read = (f) => (existsSync(f) ? readFileSync(f, "utf8") : "");

// 1. Open-source license.
if (!["LICENSE", "LICENSE.md", "LICENSE.txt"].some(existsSync)) {
  fail("No LICENSE file found. An open-source license is required.");
}

// 2. .kiro exists, has steering and specs, and is not git-ignored.
if (!existsSync(".kiro")) {
  fail(".kiro/ directory is missing. It is required at the repo root.");
} else {
  if (!existsSync(".kiro/steering") || readdirSync(".kiro/steering").length === 0) fail(".kiro/steering has no files.");
  const specs = existsSync(".kiro/specs") ? readdirSync(".kiro/specs").filter((d) => !d.startsWith(".")) : [];
  if (specs.length === 0) fail(".kiro/specs has no specs.");
  for (const s of specs) {
    for (const f of ["requirements.md", "design.md", "tasks.md"]) {
      if (!existsSync(`.kiro/specs/${s}/${f}`)) fail(`.kiro/specs/${s}/${f} is missing.`);
    }
  }
}
if (existsSync(".git")) {
  const ignored = spawnSync("git", ["check-ignore", "-q", ".kiro/steering/product.md"]);
  if (ignored.status === 0) fail(".kiro is git-ignored. Remove it from .gitignore (disqualification risk).");
}
const ignoreLines = read(".gitignore")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));
if (ignoreLines.some((l) => /^\/?\.kiro(\/.*)?$/.test(l))) fail(".gitignore contains a .kiro rule. Remove it.");

// 3. README.
if (!existsSync("README.md")) fail("README.md is missing.");

// 4. Bundled data the demo needs (no live services).
for (const f of [
  "public/geo/land.json",
  "public/geo/borders.json",
  "src/places/gazetteer.json",
  "src/places/books/dracula.mentions.json",
  "src/places/books/eighty-days.mentions.json",
  "src/capture/samples.json",
  "public/books/dracula.pdf",
  "public/books/eighty-days.pdf",
]) {
  if (!existsSync(f)) fail(`${f} is missing. The demo needs bundled data.`);
}

// 5. No remote fonts, tiles or CDNs in the app code.
const scan = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? scan(`${dir}/${e.name}`) : /\.(tsx?|css)$/.test(e.name) && !/\.test\.ts$/.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
for (const f of scan("src")) {
  const text = read(f);
  if (/next\/font\/google/.test(text)) fail(`${f} uses next/font/google (needs network at build time).`);
  if (/(cdn\.jsdelivr|unpkg\.com|fonts\.googleapis|tile\.openstreetmap|api\.maptiler)/.test(text)) fail(`${f} loads something from a CDN or tile server.`);
}

// 6. Credits mention the main third-party sources.
const credits = read("docs/CREDITS.md");
for (const name of ["Natural Earth", "Project Gutenberg", "Tesseract.js", "MapLibre", "pdf.js", "IM Fell", "EB Garamond", "Eighty Days", "María", "Wikisource"]) {
  if (!credits.includes(name)) fail(`docs/CREDITS.md does not credit ${name}.`);
}

if (failures.length > 0) {
  console.error("Submission check FAILED:");
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log("Submission check passed.");
