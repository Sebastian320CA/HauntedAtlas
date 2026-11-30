// Builds the world-city gazetteer used for books that are not prepared.
// Source: Natural Earth 1:110m populated places (public domain).
//
// Usage:
//   curl -L -o /tmp/ne_110m_populated_places_simple.geojson \
//     https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_populated_places_simple.geojson
//   node scripts/build-gazetteer.mjs /tmp/ne_110m_populated_places_simple.geojson
//
// Output: src/places/gazetteer.json (committed).
import { readFileSync, writeFileSync } from "node:fs";

const [, , input] = process.argv;
if (!input) {
  console.error("Usage: node scripts/build-gazetteer.mjs <ne_110m_populated_places_simple.geojson>");
  process.exit(1);
}

// Names that are common English words, first names or surnames. Matching them
// in an arbitrary book would mostly produce false places.
const STOP = new Set([
  "Victoria", "Kingston", "Kingstown", "Wellington", "Malé", "Male", "Hamilton",
  "Santiago", "Sucre", "Praia",
]);

// English exonyms and historical names that appear in older books.
const EXTRA_ALIASES = {
  København: ["Copenhagen"],
  Kyiv: ["Kiev"],
  Mumbai: ["Bombay"],
  Kolkata: ["Calcutta"],
  Beijing: ["Peking"],
  Istanbul: ["Constantinople"],
  Yangon: ["Rangoon"],
  Bengaluru: ["Bangalore"],
  Chennai: ["Madras"],
  Rome: ["Roma"],
  Prague: ["Praha"],
  Lisbon: ["Lisboa"],
  Warsaw: ["Warszawa"],
  Vienna: ["Wien"],
  "Ōsaka": ["Osaka"],
};

const data = JSON.parse(readFileSync(input, "utf8"));
const slug = (s) =>
  s.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/ø/g, "o").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const places = [];
for (const f of data.features) {
  const pr = f.properties;
  const name = pr.name.replace(/\s+/g, " ");
  if (STOP.has(name)) continue;
  const aliases = new Set(EXTRA_ALIASES[name] ?? []);
  if (pr.nameascii && pr.nameascii !== name) aliases.add(pr.nameascii);
  for (const a of aliases) if (STOP.has(a) || a === name) aliases.delete(a);
  places.push({
    id: `geo-${slug(name)}`,
    name,
    aliases: [...aliases],
    lat: Math.round(pr.latitude * 1e4) / 1e4,
    lng: Math.round(pr.longitude * 1e4) / 1e4,
    note: pr.adm0name ? `${pr.adm0cap ? "Capital" : "City"} · ${pr.adm0name}` : undefined,
  });
}
places.sort((a, b) => a.name.localeCompare(b.name));
writeFileSync(
  new URL("../src/places/gazetteer.json", import.meta.url),
  JSON.stringify(places) + "\n",
);
console.log(`OK: ${places.length} cities written.`);
