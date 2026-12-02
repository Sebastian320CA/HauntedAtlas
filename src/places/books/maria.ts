import type { Journey, Place, PlaceKind } from "../../contracts";

/**
 * Hand-curated places of María (Jorge Isaacs, 1867), read in the original Spanish.
 *
 * - Names are modern; aliases are the spellings used in the novel.
 * - Every place is checked against the Wikisource text by `scripts/analyze-book.mjs`,
 *   which writes `maria.mentions.json`.
 * - Coordinates are WGS84. `approximate` marks rivers, regions and small places whose
 *   exact spot the novel does not give.
 */
export const MARIA_ID = "maria";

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

export const MARIA_CURATED: CuratedPlace[] = [
  // The valley and the sierra: the family's home
  p("sabaletas", "Sabaletas River", ["Sabaletas"], 3.66, -76.27, "river", {
    approximate: true,
    note: "Runs below the family's house in the sierra, near El Cerrito.",
  }),
  p("amaime", "Amaime River", ["Amaime"], 3.62, -76.21, "river", { approximate: true }),
  p("nima", "Nima River", ["Nima"], 3.55, -76.24, "river", { approximate: true }),
  p("santa-elena", "Santa Elena", [], 3.69, -76.26, "town", { approximate: true }),
  p("cauca", "Cauca Valley", ["Cauca"], 3.95, -76.35, "region", {
    approximate: true,
    note: "The novel's valley: the old State of Cauca, today mostly Valle del Cauca.",
  }),
  p("buga", "Buga", [], 3.9009, -76.2978, "town"),
  p("cali", "Cali", [], 3.4516, -76.532, "city"),
  p("yumbo", "Yumbo", [], 3.585, -76.4958, "town"),
  p("vijes", "Vijes", [], 3.6986, -76.4411, "town"),
  p("mulalo", "Mulaló", [], 3.62, -76.47, "town", { approximate: true }),
  p("quilichao", "Santander de Quilichao", ["Quilichao"], 3.0094, -76.4849, "town"),
  p("bogota", "Bogotá", [], 4.711, -74.0721, "city", { note: "Efraín studies here for six years before the novel begins." }),

  // Down the Dagua to the Pacific
  p("tocota", "Tocotá", [], 3.6, -76.62, "town", { approximate: true }),
  p("juntas", "Juntas", [], 3.79, -76.73, "town", {
    approximate: true,
    note: "River settlement on the Dagua where travellers changed canoes.",
  }),
  p("san-cipriano", "San Cipriano", [], 3.832, -76.893, "town", { approximate: true }),
  p("dagua", "Dagua River", ["Dagua"], 3.82, -76.83, "river", {
    approximate: true,
    note: "The river route between Cali and the Pacific port, in canoes poled by bogas.",
  }),
  p("buenaventura", "Buenaventura", [], 3.8801, -77.0312, "city", { note: "The Pacific port where Efraín sails for Europe and lands on his return." }),
  p("pacific", "Pacific Ocean", ["Pacífico"], 3.6, -79.5, "sea", { approximate: true }),
  p("panama", "Panama City", ["Panamá"], 8.9824, -79.5199, "city", { note: "Efraín crosses the isthmus here on his way home." }),

  // The Caribbean and the story of Nay
  p("choco", "Chocó", [], 5.69, -76.65, "region", { approximate: true }),
  p("atrato", "Atrato River", ["Atrato"], 6.6, -76.9, "river", { approximate: true }),
  p("turbo", "Turbo", [], 8.0926, -76.7282, "town"),
  p("uraba", "Gulf of Urabá", ["Urabá"], 8.3, -76.85, "sea", { approximate: true }),
  p("cartagena", "Cartagena", [], 10.391, -75.4794, "city"),
  p("majagual", "Majagual", [], 8.5408, -74.6292, "town", { note: "Where María's grandfather was executed in 1820." }),
  p("gambia", "Gambia", [], 13.45, -15.4, "region", {
    approximate: true,
    note: "Nay's homeland, in the story of Nay and Sinar told in Chapters XL–XLIII.",
  }),

  // Jamaica, where María was born
  p("jamaica", "Jamaica", [], 18.11, -77.3, "region", { approximate: true, note: "María's birthplace. She was born Ester." }),
  p("kingston", "Kingston", [], 17.9712, -76.7936, "city"),
  p("montego", "Montego Bay", ["Montego"], 18.4762, -77.8939, "town", {
    note: "Efraín's father sails from here with the child Ester, soon to be María.",
  }),

  // Europe
  p("london", "London", ["Londres"], 51.5072, -0.1276, "city", { note: "Efraín studies medicine here, far from María." }),
  p("paris", "Paris", ["París"], 48.8566, 2.3522, "city"),
];

/** Words that look like places but are not, in this novel. */
export const MARIA_IGNORE = [
  // "la quebrada de la Honda" is a creek near the house, not the town of Honda.
  "Honda",
];

export const MARIA_JOURNEYS: Journey[] = [
  {
    id: "school",
    bookId: MARIA_ID,
    name: "Efraín goes to school in Bogotá",
    stops: ["sabaletas", "bogota"],
  },
  {
    id: "to-europe",
    bookId: MARIA_ID,
    name: "Efraín leaves for Europe",
    stops: ["sabaletas", "cali", "dagua", "buenaventura", "london"],
  },
  {
    id: "return",
    bookId: MARIA_ID,
    name: "The race home to María",
    stops: ["london", "panama", "buenaventura", "san-cipriano", "juntas", "tocota", "cali", "sabaletas"],
  },
  {
    id: "nay",
    bookId: MARIA_ID,
    name: "Nay's crossing from Africa",
    stops: ["gambia", "uraba", "turbo", "atrato", "choco", "cauca"],
  },
];
