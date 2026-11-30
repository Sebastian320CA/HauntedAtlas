import type { Place } from "@/contracts";

/**
 * MOCK DATA ONLY. Three well-known places so every module can be developed
 * and tested against a small, stable list. The real data is in ./books.
 */
export const MOCK_BOOK_ID = "mock-book";

export const MOCK_PLACES: Place[] = [
  {
    id: "bistritz",
    name: "Bistrița",
    aliases: ["Bistritz"],
    location: { lat: 47.1357, lng: 24.4932 },
    bookId: MOCK_BOOK_ID,
    kind: "town",
    chapter: 1,
    note: "Mock data.",
  },
  {
    id: "whitby",
    name: "Whitby",
    aliases: [],
    location: { lat: 54.4858, lng: -0.6206 },
    bookId: MOCK_BOOK_ID,
    kind: "town",
    chapter: 6,
    note: "Mock data.",
  },
  {
    id: "london",
    name: "London",
    aliases: [],
    location: { lat: 51.5072, lng: -0.1276 },
    bookId: MOCK_BOOK_ID,
    kind: "city",
    chapter: 12,
    note: "Mock data.",
  },
];
