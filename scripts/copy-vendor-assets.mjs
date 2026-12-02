// Copies runtime files that the bundler does not emit from node_modules into
// public/, so the app never downloads anything from a CDN:
//   public/ocr:      Tesseract.js worker, LSTM engines, English language data
//   public/maplibre: MapLibre GL web worker
//   public/pdf:      pdf.js worker, standard fonts, CMaps and image decoders
// Runs automatically before `dev` and `build`. Both folders are git-ignored.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const pkgDir = (name) => path.dirname(require.resolve(`${name}/package.json`));

const ocr = path.resolve("public/ocr");
const maplibre = path.resolve("public/maplibre");
const pdf = path.resolve("public/pdf");
mkdirSync(ocr, { recursive: true });
mkdirSync(maplibre, { recursive: true });
mkdirSync(pdf, { recursive: true });

const files = [
  [path.join(pkgDir("tesseract.js"), "dist/worker.min.js"), path.join(ocr, "worker.min.js")],
  // LSTM-only engines (the app uses OEM.LSTM_ONLY). Tesseract.js picks one at runtime.
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"].map(
    (f) => [path.join(pkgDir("tesseract.js-core"), f), path.join(ocr, f)],
  ),
  [path.join(pkgDir("maplibre-gl"), "dist/maplibre-gl-worker.mjs"), path.join(maplibre, "maplibre-gl-worker.mjs")],
  [path.join(pkgDir("pdfjs-dist"), "build/pdf.worker.min.mjs"), path.join(pdf, "pdf.worker.min.mjs")],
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
// The language models (English, Spanish) are stored uncompressed: hosts then compress the
// transfer themselves, and nothing can gunzip them twice (see src/capture/ocr.ts, gzip: false).
for (const lang of ["eng", "spa"]) {
  const model = path.join(pkgDir(`@tesseract.js-data/${lang}`), `4.0.0_best_int/${lang}.traineddata.gz`);
  const modelOut = path.join(ocr, `${lang}.traineddata`);
  if (!existsSync(model)) {
    console.error(`Missing OCR asset: ${model}. Run npm install.`);
    process.exit(1);
  }
  if (!existsSync(modelOut)) {
    writeFileSync(modelOut, gunzipSync(readFileSync(model)));
    copied++;
  }
  rmSync(path.join(ocr, `${lang}.traineddata.gz`), { force: true });
}

// pdf.js data folders (loaded on demand: fonts for non-embedded fonts, CMaps for
// CJK text, wasm decoders for JPEG 2000 and JBIG2 scans).
for (const dir of ["standard_fonts", "cmaps", "wasm"]) {
  const to = path.join(pdf, dir);
  if (!existsSync(to)) {
    cpSync(path.join(pkgDir("pdfjs-dist"), dir), to, { recursive: true });
    copied++;
  }
}

console.log(`Vendor assets ready in public/ocr, public/maplibre and public/pdf (${copied} copied, ${files.length + 5 - copied} up to date).`);
