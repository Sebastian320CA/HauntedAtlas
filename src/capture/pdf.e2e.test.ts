/**
 * End-to-end check of whole-book PDF reading: pdf.js text layer → joinTextItems →
 * cleanOcrText → place finder, on the bundled full novels and the printable
 * sample pages. Runs with `npm run test:ocr`.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildBookTour, indexPlaces, type PageRead } from "@/journey";
import { BOOKS, createPlaceFinder, detectBook } from "@/places";
import { cleanOcrText } from "./clean";
import { joinTextItems } from "./pdf";
import samples from "./samples.json";

const finder = createPlaceFinder();

async function readPdf(file: string, bookId: string): Promise<PageRead[]> {
  const task = getDocument({ data: new Uint8Array(readFileSync(path.resolve(file))) });
  const doc = await task.promise;
  const pages: PageRead[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const text = cleanOcrText(joinTextItems(content.items as never));
    pages.push({ number: n, text, matches: finder.findPlaces(text, bookId), confidence: 1, method: "text" });
  }
  await task.destroy();
  return pages;
}

describe("whole novels as PDF", () => {
  for (const book of BOOKS) {
    it(`${book.title}: every curated place is found, and the book is recognized`, async () => {
      const pages = await readPdf(`public${book.pdf}`, book.id);
      expect(pages.length).toBeGreaterThan(150);
      const found = new Set(indexPlaces(pages).map((e) => e.place.id));
      const missing = book.places.filter((p) => !found.has(p.id)).map((p) => p.id);
      expect(missing).toEqual([]);
      // The first pages are enough to recognize the book.
      expect(detectBook(pages.slice(0, 8).map((p) => p.text).join("\n"))?.book.id).toBe(book.id);
      const tour = buildBookTour(pages);
      expect(tour.length).toBe(found.size);
      for (const step of tour) expect(pages[step.pageIndex].text.slice(step.start, step.end)).toBe(step.matchedText);
    }, 120_000);
  }
});

describe("printable sample pages", () => {
  for (const book of BOOKS) {
    it(`${book.title}: each printed page finds the same places as its source text`, async () => {
      const ofBook = samples.filter((s) => s.bookId === book.id);
      const pages = await readPdf(`public/samples/${book.id}-sample-pages.pdf`, book.id);
      expect(pages).toHaveLength(ofBook.length);
      pages.forEach((page, i) => {
        const ids = (t: string) => [...new Set(finder.findPlaces(t, book.id).map((m) => m.place.id))].sort();
        expect(ids(page.text)).toEqual(ids(ofBook[i].text));
      });
    }, 60_000);
  }
});
