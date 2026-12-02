/**
 * End-to-end check of the reading pipeline on the bundled sample pages:
 * real Tesseract OCR (Node, offline language data) → cleanOcrText → place finder.
 * The places found in the OCR text must be the places found in the source text.
 *
 * Slow (about 5-10 s per page), so it runs with `npm run test:ocr`, not `npm test`.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import path from "node:path";
import { createWorker, OEM } from "tesseract.js";
import { createPlaceFinder } from "@/places";
import { cleanOcrText } from "./clean";
import samples from "./samples.json";

const require = createRequire(import.meta.url);
const langPath = path.join(path.dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");
const finder = createPlaceFinder();
const placeIds = (text: string, bookId: string) =>
  [...new Set(finder.findPlaces(text, bookId).map((m) => m.place.id))].sort();

let worker: Awaited<ReturnType<typeof createWorker>>;

beforeAll(async () => {
  worker = await createWorker("eng", OEM.LSTM_ONLY, { langPath, gzip: true, cachePath: path.resolve("node_modules/.cache/ocr") });
}, 120_000);

afterAll(async () => {
  await worker?.terminate();
});

describe("sample pages: OCR finds the same places as the source text", () => {
  for (const sample of samples) {
    it(sample.label, async () => {
      const { data } = await worker.recognize(path.resolve("public", sample.image.slice(1)));
      const text = cleanOcrText(data.text);
      const expected = placeIds(sample.text, sample.bookId);
      expect(expected.length).toBeGreaterThan(2);
      expect(data.confidence).toBeGreaterThan(70);
      expect(placeIds(text, sample.bookId)).toEqual(expected);
    }, 120_000);
  }
});
