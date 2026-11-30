// Builds the bundled map layers from Natural Earth 1:50m (public domain).
// The app draws its own antique-style map from these files: no tile server,
// no API key, works offline.
//
// Usage:
//   for f in ne_50m_land ne_50m_admin_0_countries ne_50m_lakes ne_50m_rivers_lake_centerlines; do
//     curl -L -o /tmp/$f.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/$f.geojson
//   done
//   node scripts/build-basemap.mjs /tmp
//
// Output: public/geo/{land,borders,lakes,rivers}.json (committed).
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";

const [, , dir] = process.argv;
if (!dir) {
  console.error("Usage: node scripts/build-basemap.mjs <folder-with-natural-earth-geojson>");
  process.exit(1);
}
const out = path.resolve("public/geo");
mkdirSync(out, { recursive: true });
const mapshaper = path.resolve("node_modules/.bin/mapshaper");
const run = (args) => execFileSync(mapshaper, args, { stdio: ["ignore", "ignore", "inherit"] });
const src = (name) => path.join(dir, `${name}.geojson`);
const dest = (name) => path.join(out, `${name}.json`);
const common = ["precision=0.001", "format=geojson"];

run(["-i", src("ne_50m_land"), "-simplify", "18%", "keep-shapes", "-filter-fields", "", "-o", dest("land"), ...common]);
run([
  "-i", src("ne_50m_admin_0_countries"),
  "-simplify", "18%", "keep-shapes",
  "-innerlines",
  "-filter-fields", "",
  "-o", dest("borders"), ...common,
]);
run(["-i", src("ne_50m_lakes"), "-filter", "scalerank <= 4", "-simplify", "25%", "keep-shapes", "-filter-fields", "", "-o", dest("lakes"), ...common]);
run([
  "-i", src("ne_50m_rivers_lake_centerlines"),
  "-filter", "scalerank <= 5",
  "-simplify", "25%",
  "-filter-fields", "",
  "-o", dest("rivers"), ...common,
]);

for (const name of ["land", "borders", "lakes", "rivers"]) {
  console.log(`${name}.json  ${(statSync(dest(name)).size / 1024).toFixed(0)} KB`);
}
