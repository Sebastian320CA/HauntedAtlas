import type { Journey, Place, PlaceKind } from "../../contracts";

/**
 * Hand-curated places of Dracula (Bram Stoker, 1897).
 *
 * - Names are modern; aliases are the spellings used in the novel.
 * - Every place here is checked against the Project Gutenberg text (#345) by
 *   `scripts/analyze-book.mjs`, which writes `dracula.mentions.json`.
 * - Coordinates are WGS84. `approximate` marks regions, passes, straits and small
 *   villages; `fictional` marks places that exist only in the novel.
 */
export const DRACULA_ID = "dracula";

type CuratedPlace = Omit<Place, "bookId" | "chapter" | "firstQuote">;

const p = (
  id: string,
  name: string,
  aliases: string[],
  lat: number,
  lng: number,
  kind: PlaceKind,
  extra: Partial<CuratedPlace> = {},
): CuratedPlace => ({ id, name, aliases, location: { lat, lng }, kind, ...extra });

export const DRACULA_CURATED: CuratedPlace[] = [
  // Jonathan Harker's journey east (Chapter I)
  p("munich", "Munich", [], 48.1374, 11.5755, "city"),
  p("vienna", "Vienna", [], 48.2082, 16.3738, "city"),
  p("budapest", "Budapest", ["Buda-Pesth"], 47.4979, 19.0402, "city", {
    note: "Stoker uses the old spelling Buda-Pesth.",
  }),
  p("cluj", "Cluj-Napoca", ["Klausenburgh", "Klausenburg"], 46.7712, 23.6236, "city", {
    note: "Klausenburgh is the old German name.",
  }),
  p("medias", "Mediaș", ["Mediasch"], 46.1648, 24.3511, "town", {
    note: "Harker drinks Golden Mediasch, a wine named after the town.",
  }),
  p("bistrita", "Bistrița", ["Bistritz", "Golden Krone"], 47.1357, 24.4932, "town", {
    note: "Harker stays at the Golden Krone Hotel here.",
  }),
  p("borgo-pass", "Borgo Pass (Tihuța Pass)", ["Borgo Pass"], 47.285, 25.08, "landmark", {
    approximate: true,
    note: "Mountain pass where the Count's carriage meets Harker.",
  }),
  p("castle-dracula", "Castle Dracula", ["Castle Dracula", "Dracula's castle"], 47.33, 25.17, "landmark", {
    fictional: true,
    approximate: true,
    note: "Fictional. Placed in the mountains beyond the Borgo Pass, as in the novel.",
  }),
  p("bukovina", "Bukovina", [], 47.85, 25.9, "region", { approximate: true }),
  p("transylvania", "Transylvania", [], 46.6, 24.6, "region", { approximate: true }),
  p("carpathians", "Carpathian Mountains", ["Carpathians", "Carpathian"], 47.0, 25.3, "mountains", {
    approximate: true,
  }),
  p("sibiu", "Sibiu", ["Hermanstadt"], 45.7983, 24.1256, "city", {
    note: "Hermanstadt is the old German name. The novel mentions it in a legend.",
  }),

  // The voyage of the Demeter (Chapter VII)
  p("varna", "Varna", [], 43.2141, 27.9147, "city"),
  p("bosphorus", "Bosphorus", [], 41.12, 29.07, "sea", { approximate: true }),
  p("dardanelles", "Dardanelles", [], 40.2, 26.4, "sea", { approximate: true }),
  p("cape-matapan", "Cape Matapan", ["Matapan"], 36.386, 22.482, "landmark"),
  p("gibraltar", "Gibraltar", ["Gibralter"], 36.1408, -5.3536, "city", {
    note: "The Demeter's log spells it Gibralter.",
  }),
  p("bay-of-biscay", "Bay of Biscay", ["Biscay"], 45.5, -4.0, "sea", { approximate: true }),
  p("dover", "Dover", [], 51.1279, 1.3134, "town"),

  // England
  p("whitby", "Whitby", [], 54.4858, -0.6206, "town", {
    note: "The Demeter runs aground here with the Count aboard.",
  }),
  p("kettleness", "Kettleness", [], 54.527, -0.717, "town"),
  p("robin-hoods-bay", "Robin Hood's Bay", [], 54.434, -0.534, "town"),
  p("exeter", "Exeter", [], 50.7184, -3.5339, "city", { note: "Jonathan and Mina's home town." }),
  p("london", "London", [], 51.5072, -0.1276, "city"),
  p("purfleet", "Purfleet (Carfax)", ["Purfleet", "Carfax"], 51.4813, 0.2366, "town", {
    note: "Carfax, the Count's estate, is fictional. Purfleet is real.",
  }),
  p("hampstead", "Hampstead", [], 51.556, -0.178, "district"),
  p("piccadilly", "Piccadilly", [], 51.5098, -0.1342, "district"),
  p("westminster", "Westminster", [], 51.4994, -0.127, "district"),
  p("mile-end", "Mile End", [], 51.5246, -0.0336, "district"),
  p("bermondsey", "Bermondsey", [], 51.4979, -0.0637, "district"),
  p("walworth", "Walworth", [], 51.488, -0.092, "district"),
  p("kings-cross", "King's Cross", [], 51.5308, -0.1238, "district"),
  p("fenchurch-street", "Fenchurch Street", [], 51.5115, -0.079, "district"),
  p("amsterdam", "Amsterdam", [], 52.3676, 4.9041, "city", { note: "Home of Professor Van Helsing." }),

  // The final chase (Chapters XXV-XXVII)
  p("paris", "Paris", [], 48.8566, 2.3522, "city"),
  p("bucharest", "Bucharest", [], 44.4268, 26.1025, "city"),
  p("galati", "Galați", ["Galatz"], 45.4353, 28.008, "city"),
  p("fundu", "Fundu Moldovei", ["Fundu"], 47.533, 25.4, "town", { approximate: true }),
  p("veresti", "Verești", ["Veresti"], 47.6, 26.43, "town", { approximate: true }),
];

/** Words that look like a place but must not be matched in this book. */
export const DRACULA_IGNORE = [
  // The river Bistritza would otherwise be read as the town of Bistritz.
  "Bistritza",
];

export const DRACULA_JOURNEYS: Journey[] = [
  {
    id: "harker",
    bookId: DRACULA_ID,
    name: "Jonathan Harker travels east",
    stops: ["london", "munich", "vienna", "budapest", "cluj", "bistrita", "borgo-pass", "castle-dracula"],
  },
  {
    id: "demeter",
    bookId: DRACULA_ID,
    name: "The voyage of the Demeter",
    stops: ["varna", "bosphorus", "dardanelles", "cape-matapan", "gibraltar", "bay-of-biscay", "dover", "whitby"],
  },
  {
    id: "chase",
    bookId: DRACULA_ID,
    name: "The final chase",
    stops: ["london", "paris", "varna", "galati", "veresti", "borgo-pass", "castle-dracula"],
  },
];
