import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { libraryContract } from "@/contracts/contract-tests";
import type { LibraryEntry } from "@/contracts";
import { bookTitle, createLibrary, createMemoryLibrary, isFinished, progressPercent } from "./index";
import { applyTouch } from "./logic";

libraryContract("memory library", createMemoryLibrary);
// Outside a browser there is no IndexedDB, so createLibrary gives the memory library: same contract.
libraryContract("createLibrary without IndexedDB", createLibrary);

const entry = (over: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id: "a",
  title: "A",
  bookId: "any",
  totalPages: 200,
  pagesRead: 200,
  partial: false,
  lastPageIndex: 0,
  furthestPageIndex: 0,
  updatedAt: 1,
  ...over,
});

describe("reading level", () => {
  it("counts the furthest page, not the last one", () => {
    expect(progressPercent(entry({ furthestPageIndex: 49 }))).toBe(25);
    expect(progressPercent(entry({ furthestPageIndex: 49, lastPageIndex: 3 }))).toBe(25);
    expect(isFinished(entry({ furthestPageIndex: 199 }))).toBe(true);
    expect(isFinished(entry({ furthestPageIndex: 198 }))).toBe(false);
  });

  it("is always between 0 and 100 and never throws", () => {
    fc.assert(
      fc.property(fc.integer({ min: -5, max: 1000 }), fc.integer({ min: -5, max: 1000 }), (furthest, total) => {
        const p = progressPercent(entry({ furthestPageIndex: furthest, totalPages: total }));
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(100);
      }),
    );
  });

  it("the furthest page never goes back", () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: -3, max: 250 }), { maxLength: 30 }), (moves) => {
        let e = entry();
        let best = 0;
        for (const m of moves) {
          e = applyTouch(e, m, 2);
          best = Math.max(best, e.furthestPageIndex);
          expect(e.furthestPageIndex).toBe(best);
          expect(e.lastPageIndex).toBeLessThan(e.pagesRead);
        }
      }),
    );
  });
});

describe("bookTitle", () => {
  it("uses the title inside the PDF when it says something", () => {
    expect(bookTitle("Drácula de Bram Stoker", "scan_final (1).pdf")).toBe("Drácula de Bram Stoker");
    expect(bookTitle("  Around   the World ", "x.pdf")).toBe("Around the World");
  });

  it("falls back to a readable file name when the PDF title is empty or junk", () => {
    expect(bookTitle(null, "La_Voragine.pdf")).toBe("La Voragine");
    expect(bookTitle("Microsoft Word - cap1.docx", "Cien_años_de_soledad (2).pdf")).toBe("Cien años de soledad");
    expect(bookTitle("Untitled", "Mi%20libro.pdf")).toBe("Mi libro");
    expect(bookTitle("", "")).toBe("PDF");
  });

  it("is never the name of a recognized book unless the file says so, and never throws", () => {
    expect(bookTitle(null, "Frankenstein.pdf")).toBe("Frankenstein");
    fc.assert(fc.property(fc.string(), fc.string(), (a, b) => typeof bookTitle(a, b) === "string"));
  });
});
