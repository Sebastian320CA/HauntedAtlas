// Copies runtime files that the bundler does not emit from node_modules into
// public/, so the app never downloads anything from a CDN:
//   public/ocr:      Tesseract.js worker, LSTM engines, English language data
//   public/maplibre: MapLibre GL web worker
// Runs automatically before `dev` and `build`. Both folders are git-ignored.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const pkgDir = (name) => path.dirname(require.resolve(`${name}/package.json`));

const ocr = path.resolve("public/ocr");
const maplibre = path.resolve("public/maplibre");
mkdirSync(ocr, { recursive: true });
mkdirSync(maplibre, { recursive: true });

const files = [
  [path.join(pkgDir("tesseract.js"), "dist/worker.min.js"), path.join(ocr, "worker.min.js")],
  // LSTM-only engines (the app uses OEM.LSTM_ONLY). Tesseract.js picks one at runtime.
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"].map(
    (f) => [path.join(pkgDir("tesseract.js-core"), f), path.join(ocr, f)],
  ),
  [path.join(pkgDir("maplibre-gl"), "dist/maplibre-gl-worker.mjs"), path.join(maplibre, "maplibre-gl-worker.mjs")],
];

let copied = 0;
for (const [from, to] of files) {
  if (!existsSync(from)) {
    console.error(`Missing OCR asset: ${from}. Run npm install.`);
    process.exit(1);
  }
  if (existsSync(to) && statSync(to).size === statSync(from).size) continue;
  copyFileSync(from, to);
  copied++;
}
// The language model is stored uncompressed: hosts then compress the transfer
// themselves, and nothing can gunzip it twice (see src/capture/ocr.ts, gzip: false).
const model = path.join(pkgDir("@tesseract.js-data/eng"), "4.0.0_best_int/eng.traineddata.gz");
const modelOut = path.join(ocr, "eng.traineddata");
if (!existsSync(model)) {
  console.error(`Missing OCR asset: ${model}. Run npm install.`);
  process.exit(1);
}
if (!existsSync(modelOut)) {
  writeFileSync(modelOut, gunzipSync(readFileSync(model)));
  copied++;
}
rmSync(path.join(ocr, "eng.traineddata.gz"), { force: true });

console.log(`Vendor assets ready in public/ocr and public/maplibre (${copied} copied, ${files.length + 1 - copied} up to date).`);
