import type { Journey, Place } from "@/contracts";
import { DRACULA_CURATED, DRACULA_ID, DRACULA_IGNORE, DRACULA_JOURNEYS } from "./dracula";
import draculaMentions from "./dracula.mentions.json";
import { EIGHTY_DAYS_CURATED, EIGHTY_DAYS_ID, EIGHTY_DAYS_IGNORE, EIGHTY_DAYS_JOURNEYS } from "./eighty-days";
import eightyMentions from "./eighty-days.mentions.json";
import { MARIA_CURATED, MARIA_ID, MARIA_IGNORE, MARIA_JOURNEYS } from "./maria";
import mariaMentions from "./maria.mentions.json";
import { PLACES_ES } from "./es";

export interface Book {
  id: string;
  title: string;
  /** Short title for tight spaces (the book selector on phones). */
  shortTitle: string;
  author: string;
  year: number;
  /** Language of the text: decides the OCR model and the narrator's voice. */
  language: "en" | "es";
  /** Translator, for books not written in English. */
  translator?: string;
  /** Where the public-domain text comes from. */
  source: { name: string; url: string };
  /** Words that identify the book when it is read (title, main characters). */
  signature: string[];
  /** Map view that frames the whole book: [lng, lat] and zoom. */
  view: { center: [number, number]; zoom: number };
  places: Place[];
  journeys: Journey[];
  /** Words that must never be matched as places in this book (ship names, rivers). */
  ignore: string[];
  /** A full public-domain copy of the book as a PDF, bundled with the app. */
  pdf: string;
}

type Mentions = Record<string, { chapter: number; mentions: number; firstQuote: string }>;
type Curated = Omit<Place, "bookId" | "chapter" | "firstQuote">;

const withMentions = (bookId: string, curated: Curated[], mentions: Mentions): Place[] =>
  curated.map((place) => {
    const es = PLACES_ES[bookId]?.[place.id];
    return {
      ...place,
      bookId,
      nameEs: es?.name,
      noteEs: es?.note,
      chapter: mentions[place.id]?.chapter,
      firstQuote: mentions[place.id]?.firstQuote,
    };
  });

export const DRACULA: Book = {
  id: DRACULA_ID,
  title: "Dracula",
  shortTitle: "Dracula",
  author: "Bram Stoker",
  year: 1897,
  language: "en",
  source: { name: "Project Gutenberg eBook #345", url: "https://www.gutenberg.org/ebooks/345" },
  signature: ["Dracula", "Jonathan Harker", "Van Helsing", "Mina Harker", "Lucy Westenra"],
  view: { center: [14, 47.5], zoom: 3.2 },
  places: withMentions(DRACULA_ID, DRACULA_CURATED, draculaMentions as Mentions),
  journeys: DRACULA_JOURNEYS,
  ignore: DRACULA_IGNORE,
  pdf: "/books/dracula.pdf",
};

export const EIGHTY_DAYS: Book = {
  id: EIGHTY_DAYS_ID,
  title: "Around the World in Eighty Days",
  shortTitle: "Eighty Days",
  author: "Jules Verne",
  year: 1872,
  language: "en",
  translator: "George Makepeace Towle (1873)",
  source: { name: "Project Gutenberg eBook #103", url: "https://www.gutenberg.org/ebooks/103" },
  signature: ["Phileas Fogg", "Passepartout", "Eighty Days", "Reform Club", "Aouda"],
  view: { center: [62, 26], zoom: 1.85 },
  places: withMentions(EIGHTY_DAYS_ID, EIGHTY_DAYS_CURATED, eightyMentions as Mentions),
  journeys: EIGHTY_DAYS_JOURNEYS,
  ignore: EIGHTY_DAYS_IGNORE,
  pdf: "/books/eighty-days.pdf",
};

export const MARIA: Book = {
  id: MARIA_ID,
  title: "María",
  shortTitle: "María",
  author: "Jorge Isaacs",
  year: 1867,
  language: "es",
  source: { name: "Wikisource en español", url: "https://es.wikisource.org/wiki/Mar%C3%ADa_(Isaacs)" },
  signature: ["Efraín", "Jorge Isaacs", "Braulio", "Tránsito", "Salomón", "Feliciana"],
  view: { center: [-45, 16], zoom: 1.85 },
  places: withMentions(MARIA_ID, MARIA_CURATED, mariaMentions as Mentions),
  journeys: MARIA_JOURNEYS,
  ignore: MARIA_IGNORE,
  pdf: "/books/maria.pdf",
};

export const BOOKS: Book[] = [DRACULA, EIGHTY_DAYS, MARIA];

export function getBook(id: string): Book | undefined {
  return BOOKS.find((b) => b.id === id);
}
