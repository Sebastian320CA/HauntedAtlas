/**
 * Reusable contract tests. Both the mock and the real implementation of a
 * module must pass the same suite. Import this only from *.test.ts files.
 */
import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isValidLatLng, type LibraryStore, type PlaceFinder, type StoredPage } from "./index";

export function placeFinderContract(
  name: string,
  createFinder: () => PlaceFinder,
  bookId: string,
) {
  describe(`${name}: PlaceFinder contract`, () => {
    it("never throws and returns well-formed matches for any text", () => {
      const finder = createFinder();
      fc.assert(
        fc.property(fc.string({ maxLength: 400 }), (text) => {
          const matches = finder.findPlaces(text, bookId);
          for (const m of matches) {
            expect(m.start).toBeGreaterThanOrEqual(0);
            expect(m.end).toBeGreaterThan(m.start);
            expect(m.end).toBeLessThanOrEqual(text.length);
            expect(m.score).toBeGreaterThanOrEqual(0);
            expect(m.score).toBeLessThanOrEqual(1);
            expect(text.slice(m.start, m.end)).toBe(m.matchedText);
            expect(isValidLatLng(m.place.location)).toBe(true);
          }
        }),
      );
    });

    it("returns nothing for an unknown book", () => {
      const finder = createFinder();
      expect(finder.findPlaces("Anything at all", "no-such-book")).toEqual([]);
    });
  });
}

const pagesOf = (n: number): StoredPage[] =>
  Array.from({ length: n }, (_, i) => ({ number: i + 1, text: `Page ${i + 1}`, confidence: 1, method: "text" as const }));

const meta = (id: string, n: number) => ({ id, title: id, bookId: "any", totalPages: n, pagesRead: n, partial: false });

export function libraryContract(name: string, createLibrary: () => LibraryStore) {
  describe(`${name}: LibraryStore contract`, () => {
    it("starts empty and loads nothing for an unknown id", async () => {
      const lib = createLibrary();
      expect(await lib.list()).toEqual([]);
      expect(await lib.load("nope")).toBeNull();
    });

    it("saves a book at its first page and loads its text back", async () => {
      const lib = createLibrary();
      await lib.save(meta("a", 5), pagesOf(5));
      const loaded = await lib.load("a");
      expect(loaded?.pages).toHaveLength(5);
      expect(loaded?.entry).toMatchObject({ id: "a", lastPageIndex: 0, furthestPageIndex: 0, totalPages: 5 });
    });

    it("remembers the last page and the furthest page separately", async () => {
      const lib = createLibrary();
      await lib.save(meta("a", 10), pagesOf(10));
      await lib.touch("a", 6);
      await lib.touch("a", 2);
      const { entry } = (await lib.load("a"))!;
      expect(entry.lastPageIndex).toBe(2);
      expect(entry.furthestPageIndex).toBe(6);
    });

    it("keeps the reader's place when the same book is saved again", async () => {
      const lib = createLibrary();
      await lib.save(meta("a", 10), pagesOf(10));
      await lib.touch("a", 4);
      await lib.save(meta("a", 10), pagesOf(10));
      expect((await lib.load("a"))?.entry).toMatchObject({ lastPageIndex: 4, furthestPageIndex: 4 });
    });

    it("never accepts a page outside the book, and ignores unknown ids", async () => {
      const lib = createLibrary();
      await lib.save(meta("a", 3), pagesOf(3));
      await lib.touch("a", 2);
      await lib.touch("a", 99);
      await lib.touch("a", -5);
      await lib.touch("ghost", 1);
      const { entry } = (await lib.load("a"))!;
      expect(entry.lastPageIndex).toBe(2);
      expect(entry.furthestPageIndex).toBe(2);
      expect(await lib.load("ghost")).toBeNull();
    });

    it("lists the most recently read first, and removes books", async () => {
      const lib = createLibrary();
      await lib.save(meta("a", 3), pagesOf(3));
      await lib.save(meta("b", 3), pagesOf(3));
      await lib.touch("a", 1);
      expect((await lib.list()).map((e) => e.id)).toEqual(["a", "b"]);
      await lib.remove("a");
      expect((await lib.list()).map((e) => e.id)).toEqual(["b"]);
      expect(await lib.load("a")).toBeNull();
    });
  });
}
