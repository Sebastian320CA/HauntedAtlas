import type { Place, PlaceFinder, PlaceMatch } from "@/contracts";
import { BOOKS, type Book } from "./books";
import gazetteerData from "./gazetteer.json";
import { createMatcher, resolveOverlaps } from "./matcher";

/** Book id for "any other book": only world cities are matched. */
export const ANY_BOOK = "any";

interface GazetteerEntry {
  id: string;
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
  note?: string;
}

export const GAZETTEER: Place[] = (gazetteerData as GazetteerEntry[]).map((g) => ({
  id: g.id,
  name: g.name,
  aliases: g.aliases,
  location: { lat: g.lat, lng: g.lng },
  bookId: ANY_BOOK,
  kind: "city",
  note: g.note,
}));

/**
 * The real PlaceFinder.
 * - Prepared books: curated places (fuzzy, old spellings) plus world cities that
 *   do not overlap them.
 * - "any": world cities only, exact and capitalized.
 * - Unknown book ids: nothing.
 */
export function createPlaceFinder(
  books: Book[] = BOOKS,
  gazetteer: Place[] = GAZETTEER,
): PlaceFinder {
  const world = createMatcher(gazetteer, { fuzzy: false, requireCapital: true });
  const curated = new Map(
    books.map((book) => [
      book.id,
      createMatcher(book.places, { fuzzy: true, requireCapital: false, ignore: book.ignore }),
    ]),
  );

  return {
    findPlaces(text: string, bookId: string): PlaceMatch[] {
      if (typeof text !== "string" || !text) return [];
      if (bookId === ANY_BOOK) return world(text);
      const matchBook = curated.get(bookId);
      if (!matchBook) return [];
      const fromBook = matchBook(text);
      const fromWorld = world(text).filter(
        (w) => !fromBook.some((b) => w.start < b.end && b.start < w.end),
      );
      return resolveOverlaps([...fromBook, ...fromWorld]);
    },
  };
}
