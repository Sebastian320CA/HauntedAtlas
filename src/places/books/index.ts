import type { Journey, Place } from "@/contracts";
import { DRACULA_CURATED, DRACULA_ID, DRACULA_IGNORE, DRACULA_JOURNEYS } from "./dracula";
import draculaMentions from "./dracula.mentions.json";

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number;
  /** Where the public-domain text comes from. */
  source: { name: string; url: string };
  places: Place[];
  journeys: Journey[];
  /** Words that must never be matched as places in this book. */
  ignore: string[];
}

type Mentions = Record<string, { chapter: number; mentions: number; firstQuote: string }>;

const mentions = draculaMentions as Mentions;

export const DRACULA: Book = {
  id: DRACULA_ID,
  title: "Dracula",
  author: "Bram Stoker",
  year: 1897,
  source: {
    name: "Project Gutenberg eBook #345",
    url: "https://www.gutenberg.org/ebooks/345",
  },
  places: DRACULA_CURATED.map((place) => ({
    ...place,
    bookId: DRACULA_ID,
    chapter: mentions[place.id]?.chapter,
    firstQuote: mentions[place.id]?.firstQuote,
  })),
  journeys: DRACULA_JOURNEYS,
  ignore: DRACULA_IGNORE,
};

export const BOOKS: Book[] = [DRACULA];

export function getBook(id: string): Book | undefined {
  return BOOKS.find((b) => b.id === id);
}
