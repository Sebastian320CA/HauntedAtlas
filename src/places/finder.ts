import type { Place, PlaceFinder, PlaceMatch } from "@/contracts";
import { BOOKS, type Book } from "./books";
import gazetteerData from "./gazetteer.json";
import { createMatcher, resolveOverlaps } from "./matcher";
import { normalize } from "./normalize";

/** Book id for "any other book": only world cities are matched. */
export const ANY_BOOK = "any";

interface GazetteerEntry {
  id: string;
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
  kind: "city" | "region";
  /** Spanish name, when it differs. */
  es?: string;
  /** "major": big world cities, also used inside prepared books. "extended": the rest. */
  tier: "major" | "extended";
  note?: string;
}

const toPlace = (g: GazetteerEntry): Place => ({
  id: g.id,
  name: g.name,
  aliases: g.aliases,
  location: { lat: g.lat, lng: g.lng },
  bookId: ANY_BOOK,
  kind: g.kind,
  note: g.note,
  nameEs: g.es,
});

const ENTRIES = gazetteerData as GazetteerEntry[];

/**
 * Every place for books that are not prepared: world cities, countries, every Colombian
 * city in Natural Earth, and cities of Spanish-speaking countries, in English and Spanish.
 */
export const GAZETTEER: Place[] = ENTRIES.map(toPlace);

/** Only the major world cities: used alongside a prepared book's own places. */
export const MAJOR_CITIES: Place[] = ENTRIES.filter((g) => g.tier === "major").map(toPlace);

/**
 * The real PlaceFinder.
 * - Prepared books: curated places (fuzzy, old spellings) plus world cities that
 *   do not overlap them. The book's ignore list applies to both.
 * - "any": world cities only, exact and capitalized.
 * - Unknown book ids: nothing.
 */
export function createPlaceFinder(
  books: Book[] = BOOKS,
  gazetteer: Place[] = GAZETTEER,
  majorCities: Place[] = MAJOR_CITIES,
): PlaceFinder {
  const anyWorld = createMatcher(gazetteer, { fuzzy: false, requireCapital: true });
  const matchers = new Map(
    books.map((book) => [
      book.id,
      {
        curated: createMatcher(book.places, { fuzzy: true, requireCapital: false, ignore: book.ignore }),
        world: createMatcher(majorCities, { fuzzy: false, requireCapital: true, ignore: book.ignore }),
      },
    ]),
  );

  return {
    findPlaces(text: string, bookId: string): PlaceMatch[] {
      if (typeof text !== "string" || !text) return [];
      if (bookId === ANY_BOOK) return anyWorld(text);
      const m = matchers.get(bookId);
      if (!m) return [];
      const fromBook = m.curated(text);
      const fromWorld = m.world(text).filter((w) => !fromBook.some((b) => w.start < b.end && b.start < w.end));
      return resolveOverlaps([...fromBook, ...fromWorld]);
    },
  };
}

export interface BookGuess {
  book: Book;
  /** Distinct curated places of the book found exactly in the text. */
  places: number;
  /** Signature words (title, characters) found in the text. */
  signatures: number;
}

/**
 * Recognizes a prepared book from its text: its title and characters, or enough
 * of its own places. Returns the best guess, or undefined when nothing is clear.
 */
const exactMatchers = new WeakMap<Book, ReturnType<typeof createMatcher>>();
const exactMatcherFor = (book: Book) => {
  let m = exactMatchers.get(book);
  if (!m) {
    m = createMatcher(book.places, { fuzzy: false, requireCapital: true, ignore: book.ignore });
    exactMatchers.set(book, m);
  }
  return m;
};

/**
 * For a whole book (a PDF): a prepared book only when its own names (title, characters) appear.
 * Shared places alone are not enough: a history of Europe names London, Vienna and Varna too.
 */
export function detectWholeBook(text: string, books: Book[] = BOOKS): BookGuess | undefined {
  const guess = detectBook(text, books);
  return guess && guess.signatures >= 1 ? guess : undefined;
}

export function detectBook(text: string, books: Book[] = BOOKS): BookGuess | undefined {
  if (typeof text !== "string" || text.length < 40) return undefined;
  const norm = ` ${normalize(text)} `;
  let best: BookGuess | undefined;
  let bestScore = 0;
  for (const book of books) {
    const signatures = book.signature.filter((w) => norm.includes(` ${normalize(w)} `)).length;
    const places = new Set(exactMatcherFor(book)(text).map((m) => m.place.id)).size;
    const score = signatures * 3 + places;
    const confident = signatures >= 2 || (signatures >= 1 && places >= 2) || places >= 5;
    if (confident && score > bestScore) {
      best = { book, places, signatures };
      bestScore = score;
    }
  }
  return best;
}
