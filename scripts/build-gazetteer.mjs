// Builds the world gazetteer used to find places in books that are not prepared.
// Sources (Natural Earth, public domain):
//   ne_110m_populated_places_simple  -> "major" cities (also used inside prepared books)
//   ne_10m_populated_places          -> "extended": large cities worldwide, every Colombian
//                                       city, and cities of Spanish-speaking countries
//   ne_50m_admin_0_countries         -> countries ("extended")
// Every entry gets its English name and its Spanish name (Londres, Nueva York, Alemania).
//
// Usage:
//   base=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
//   for f in ne_110m_populated_places_simple ne_10m_populated_places ne_50m_admin_0_countries; do
//     curl -L -o /tmp/$f.geojson $base/$f.geojson
//   done
//   node scripts/build-gazetteer.mjs /tmp
//
// Output: src/places/gazetteer.json (committed).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [, , dir] = process.argv;
if (!dir) {
  console.error("Usage: node scripts/build-gazetteer.mjs <folder-with-natural-earth-geojson>");
  process.exit(1);
}
const load = (name) => JSON.parse(readFileSync(path.join(dir, `${name}.geojson`), "utf8")).features.map((f) => f.properties);

// Names that are also common words or first names in English or Spanish. Matching them in an
// arbitrary book would mostly invent places ("Reading the letter", "Victoria smiled", "Soledad").
const STOP = new Set(
  [
    // English
    "Victoria", "Kingston", "Kingstown", "Wellington", "Malé", "Male", "Hamilton", "Santiago", "Sucre", "Praia",
    "Reading", "Bath", "Nice", "Mobile", "Split", "Florence", "Lincoln", "Jackson", "Austin", "Charlotte",
    "Eugene", "Orlando", "Columbus", "Nancy", "Tours", "Orange", "Chad", "Jordan", "Georgia", "Mercedes",
    "Phoenix", "Mosul", "Tripoli", "Florida", "Natal", "Sale", "Of", "Concord", "Dover",
    // Spanish
    "Florencia", "Soledad", "Leticia", "Rosario", "Dolores", "Pilar", "Esperanza", "Trinidad", "Concepción",
    "Encarnación", "Remedios", "Belén", "Guadalupe", "Libertad", "Progreso", "Constitución", "Colón",
    "Bolívar", "Morelos", "Hidalgo", "Juárez", "Guerrero", "León", "Mendoza", "Salta", "Honda",
    "Bello", "Cartago", "Victoria de Durango", "Merced", "Paz", "Cruz", "San", "Santa", "Mayo", "Junio",
    "Julio", "Valle", "Río", "Mar", "Sierra", "Llano", "Vista",
    // Both
    "Moreno", "Morón", "Rivera", "Ramos", "Castro", "Franco", "Salvador",
  ].map((s) => s.toLowerCase()),
);

// English exonyms and historical names that appear in older books.
const EXTRA_ALIASES = {
  København: ["Copenhagen"],
  Kyiv: ["Kiev"],
  Mumbai: ["Bombay"],
  Kolkata: ["Calcutta"],
  Beijing: ["Peking"],
  Istanbul: ["Constantinople", "Constantinopla"],
  Yangon: ["Rangoon"],
  Bengaluru: ["Bangalore"],
  Chennai: ["Madras"],
  Rome: ["Roma"],
  Prague: ["Praha"],
  Lisbon: ["Lisboa"],
  Warsaw: ["Warszawa"],
  Vienna: ["Wien"],
  Ōsaka: ["Osaka"],
  Bogota: ["Santa Fe de Bogotá"],
};

// Display names with their proper accents when the source has none.
const DISPLAY = { Bogota: "Bogotá" };

const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const key = (s) => slug(s).replace(/-/g, " ");
const tidy = (s) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
const round = (x) => Math.round(x * 1e4) / 1e4;

const SPANISH = new Set([
  "Colombia", "Spain", "Mexico", "Argentina", "Peru", "Venezuela", "Chile", "Ecuador", "Guatemala", "Cuba",
  "Bolivia", "Dominican Republic", "Honduras", "Paraguay", "El Salvador", "Nicaragua", "Costa Rica", "Panama",
  "Uruguay", "Puerto Rico",
]);

const entries = [];
const taken = new Map(); // normalized name -> entry (first wins: major, then countries, then by population)
const add = (e) => {
  const names = [e.name, ...e.aliases].filter((n) => n && !STOP.has(n.toLowerCase()));
  if (names.length === 0 || STOP.has(e.name.toLowerCase())) return;
  const free = names.filter((n) => !taken.has(key(n)));
  if (free.length === 0) return;
  e.aliases = [...new Set(free.filter((n) => n !== e.name))];
  if (!free.includes(e.name)) {
    // The main name is taken by a more important place: keep this one under its free names only.
    e.name = free[0];
    e.aliases = e.aliases.filter((n) => n !== e.name);
  }
  for (const n of [e.name, ...e.aliases]) taken.set(key(n), e);
  if (e.es && ![e.name, ...e.aliases].includes(e.es)) delete e.es;
  if (!e.es) delete e.es;
  entries.push(e);
};

// 1. Major cities (the original list), with Spanish names from the 10m data.
const tenM = load("ne_10m_populated_places");
const spanishName = new Map();
for (const p of tenM) {
  const es = tidy(p.NAME_ES);
  if (es) spanishName.set(`${key(tidy(p.NAME))}|${p.ADM0NAME}`, es);
}
for (const p of load("ne_110m_populated_places_simple")) {
  const raw = tidy(p.name);
  const name = DISPLAY[raw] ?? raw;
  const aliases = [...(EXTRA_ALIASES[raw] ?? [])];
  if (raw !== name) aliases.push(raw);
  if (p.nameascii && tidy(p.nameascii) !== name) aliases.push(tidy(p.nameascii));
  const es = spanishName.get(`${key(raw)}|${p.adm0name}`);
  if (es && es !== name) aliases.push(es);
  add({
    es: es && es !== name ? es : undefined,
    id: `geo-${slug(raw)}`,
    name,
    aliases,
    lat: round(p.latitude),
    lng: round(p.longitude),
    kind: "city",
    tier: "major",
    note: p.adm0name ? `${p.adm0cap ? "Capital" : "City"} · ${p.adm0name}` : undefined,
  });
}

// 2. Countries.
for (const c of load("ne_50m_admin_0_countries")) {
  if (!Number.isFinite(c.LABEL_X) || !Number.isFinite(c.LABEL_Y)) continue;
  const name = tidy(c.NAME_EN) || tidy(c.NAME);
  const aliases = [tidy(c.NAME), tidy(c.ADMIN), tidy(c.NAME_ES)].filter((n) => n && n !== name);
  const es = tidy(c.NAME_ES);
  add({
    es: es && es !== name ? es : undefined,
    id: `country-${slug(name)}`,
    name,
    aliases,
    lat: round(c.LABEL_Y),
    lng: round(c.LABEL_X),
    kind: "region",
    tier: "extended",
    note: "Country",
  });
}

// 3. More cities: large ones everywhere, every Colombian one, and Spanish-speaking countries.
const extra = tenM
  .filter((p) => p.ADM0NAME === "Colombia" || p.SCALERANK <= 3 || (SPANISH.has(p.ADM0NAME) && p.SCALERANK <= 6))
  .sort((a, b) => (b.POP_MAX ?? 0) - (a.POP_MAX ?? 0));
for (const p of extra) {
  const name = tidy(p.NAME);
  const aliases = [tidy(p.NAME_EN), tidy(p.NAMEASCII), tidy(p.NAME_ES), ...(EXTRA_ALIASES[name] ?? [])].filter(
    (n) => n && n !== name,
  );
  const es = tidy(p.NAME_ES);
  add({
    es: es && es !== name ? es : undefined,
    id: `geo-${slug(name)}-${slug(p.ADM0_A3 ?? p.ADM0NAME ?? "")}`,
    name,
    aliases,
    lat: round(p.LATITUDE),
    lng: round(p.LONGITUDE),
    kind: "city",
    tier: "extended",
    note: p.ADM0NAME ? `${p.ADM0CAP ? "Capital" : "City"} · ${p.ADM0NAME}` : undefined,
  });
}

// Everyday names for countries whose official name is long.
const COUNTRY_SHORT = { "People's Republic of China": "China", "United States of America": "United States" };
for (const e of entries) {
  const short = COUNTRY_SHORT[e.name];
  if (short && e.kind === "region") {
    e.aliases = [...new Set([e.name, ...e.aliases.filter((n) => n !== short)])];
    e.name = short;
  }
}
entries.sort((a, b) => a.name.localeCompare(b.name));
writeFileSync(new URL("../src/places/gazetteer.json", import.meta.url), JSON.stringify(entries) + "\n");
const count = (t) => entries.filter((e) => e.tier === t).length;
console.log(
  `OK: ${entries.length} places (${count("major")} major cities, ${count("extended")} extended: ` +
    `${entries.filter((e) => e.kind === "region").length} countries, ` +
    `${entries.filter((e) => e.note?.endsWith("Colombia")).length} in Colombia).`,
);
