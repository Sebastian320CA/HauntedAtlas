import type { Journey, Place, PlaceKind } from "../../contracts";

/**
 * Hand-curated places of Around the World in Eighty Days (Jules Verne, 1872;
 * English translation by George Makepeace Towle, 1873).
 *
 * - Names are modern; aliases are the spellings used in the translation.
 * - Every place is checked against the Project Gutenberg text (#103) by
 *   `scripts/analyze-book.mjs`, which writes `eighty-days.mentions.json`.
 * - Coordinates are WGS84. `approximate` marks regions, seas, passes and places
 *   whose exact spot is not given; `fictional` marks places invented by Verne.
 */
export const EIGHTY_DAYS_ID = "eighty-days";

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

export const EIGHTY_DAYS_CURATED: CuratedPlace[] = [
  // London and the wager
  p("london", "London", [], 51.5072, -0.1276, "city", { note: "Fogg leaves and must return by 8:45 p.m., 21 December." }),
  p("reform-club", "Reform Club", [], 51.5066, -0.1325, "landmark", { note: "Where the wager of £20,000 is made." }),
  p("savile-row", "Savile Row", ["Saville Row"], 51.5108, -0.1414, "district", { note: "Fogg's house, No. 7 Saville Row." }),
  p("dover", "Dover", [], 51.1279, 1.3134, "town"),
  p("paris", "Paris", [], 48.8566, 2.3522, "city"),
  p("mont-cenis", "Mont Cenis", [], 45.236, 6.9, "landmark", { approximate: true, note: "The Alpine pass and rail tunnel between France and Italy." }),
  p("turin", "Turin", [], 45.0703, 7.6869, "city"),
  p("brindisi", "Brindisi", [], 40.6327, 17.9418, "city"),

  // Suez to Bombay
  p("suez", "Suez", [], 29.9668, 32.5498, "city", { note: "Detective Fix waits here for the thief." }),
  p("red-sea", "Red Sea", [], 20.3, 38.5, "sea", { approximate: true }),
  p("aden", "Aden", [], 12.7855, 45.0187, "city"),
  p("indian-ocean", "Indian Ocean", [], 10.0, 66.0, "sea", { approximate: true }),

  // Across India
  p("mumbai", "Mumbai", ["Bombay"], 18.94, 72.835, "city", { note: "Called Bombay in the novel." }),
  p("malabar-hill", "Malabar Hill", [], 18.9555, 72.8035, "district", { note: "Passepartout loses his shoes at a temple here." }),
  p("elephanta", "Elephanta Island", ["Elephanta"], 18.9633, 72.9315, "landmark"),
  p("khandala", "Khandala", ["Kandallah"], 18.7557, 73.3742, "town"),
  p("burhanpur", "Burhanpur", ["Burhampoor"], 21.3094, 76.2297, "city"),
  p("bundelkhand", "Bundelkhand", ["Bundelcund"], 25.3, 79.6, "region", { approximate: true }),
  p("kholby", "Kholby", [], 25.15, 80.95, "town", {
    fictional: true,
    approximate: true,
    note: "Fictional hamlet where the unfinished railway stops, fifty miles before Allahabad.",
  }),
  p("pillaji", "Pagoda of Pillaji", ["Pillaji"], 25.25, 81.3, "landmark", {
    fictional: true,
    approximate: true,
    note: "Fictional temple where Fogg and Passepartout rescue Aouda.",
  }),
  p("prayagraj", "Prayagraj", ["Allahabad"], 25.4358, 81.8463, "city", { note: "Called Allahabad in the novel." }),
  p("varanasi", "Varanasi", ["Benares"], 25.3176, 82.9739, "city", { note: "Called Benares in the novel." }),
  p("patna", "Patna", [], 25.5941, 85.1376, "city"),
  p("munger", "Munger", ["Monghir"], 25.3748, 86.4735, "town"),
  p("chandannagar", "Chandannagar", ["Chandernagor"], 22.8671, 88.3674, "town", { note: "A French colony in the novel's time." }),
  p("kolkata", "Kolkata", ["Calcutta"], 22.5726, 88.3639, "city", { note: "Called Calcutta in the novel." }),
  p("sri-lanka", "Sri Lanka", ["Ceylon"], 7.87, 80.77, "region", { approximate: true }),

  // To China and Japan
  p("strait-of-malacca", "Strait of Malacca", ["Straits of Malacca", "Malacca"], 3.0, 100.8, "sea", { approximate: true }),
  p("sumatra", "Sumatra", [], 0.5, 101.5, "region", { approximate: true }),
  p("singapore", "Singapore", [], 1.2903, 103.8519, "city"),
  p("hong-kong", "Hong Kong", [], 22.2783, 114.1747, "city", { note: "Passepartout misses the boat here, drugged by Fix." }),
  p("shanghai", "Shanghai", [], 31.2304, 121.4737, "city"),
  p("taiwan", "Taiwan", ["Formosa"], 23.7, 121.0, "region", { approximate: true }),
  p("nagasaki", "Nagasaki", [], 32.7503, 129.8779, "city"),
  p("yokohama", "Yokohama", [], 35.4437, 139.638, "city"),

  // Across America
  p("san-francisco", "San Francisco", [], 37.7749, -122.4194, "city"),
  p("montgomery-street", "Montgomery Street", [], 37.7915, -122.4021, "district"),
  p("oakland", "Oakland", [], 37.8044, -122.2712, "city"),
  p("sacramento", "Sacramento", [], 38.5816, -121.4944, "city"),
  p("sierra-nevada", "Sierra Nevada", [], 39.2, -120.3, "mountains", { approximate: true }),
  p("reno", "Reno", [], 39.5296, -119.8138, "town"),
  p("elko", "Elko", [], 40.8324, -115.7631, "town"),
  p("salt-lake-city", "Salt Lake City", ["Salt Lake City", "Salt Lake"], 40.7608, -111.891, "city", {
    note: "The Mormon capital, where Passepartout hears a sermon.",
  }),
  p("ogden", "Ogden", [], 41.223, -111.9738, "city"),
  p("fort-bridger", "Fort Bridger", [], 41.3197, -110.3871, "town"),
  p("green-river", "Green River", [], 41.5286, -109.4662, "town"),
  p("rocky-mountains", "Rocky Mountains", [], 40.5, -105.9, "mountains", { approximate: true }),
  p("laramie", "Laramie", [], 41.3114, -105.5911, "town"),
  p("medicine-bow", "Medicine Bow", [], 41.8961, -106.2017, "town", { note: "A shaky bridge: the train jumps it at full speed." }),
  p("julesburg", "Julesburg", [], 40.9886, -102.2649, "town"),
  p("fort-kearny", "Fort Kearny", ["Fort Kearney"], 40.6436, -99.0063, "landmark", { note: "Fogg rescues Passepartout from the Sioux near here." }),
  p("omaha", "Omaha", [], 41.2565, -95.9345, "city", { note: "Reached by a sledge with sails, over the frozen prairie." }),
  p("chicago", "Chicago", [], 41.8781, -87.6298, "city"),
  p("new-york", "New York", [], 40.7128, -74.006, "city", { note: "The Liverpool steamer leaves 45 minutes before they arrive." }),

  // Home across the Atlantic
  p("cobh", "Cobh", ["Queenstown"], 51.8503, -8.2967, "town", { note: "Called Queenstown in the novel." }),
  p("dublin", "Dublin", [], 53.3498, -6.2603, "city"),
  p("liverpool", "Liverpool", [], 53.4084, -2.9916, "city", { note: "Fix arrests Fogg here." }),
  p("bordeaux", "Bordeaux", [], 44.8378, -0.5792, "city", { note: "Where the Henrietta was bound before Fogg took her over." }),
];

/** Ship names (and one city that is a ship here) that must not become places. */
export const EIGHTY_DAYS_IGNORE = ["Rangoon", "Mongolia", "Carnatic", "Henrietta", "Tankadere", "General Grant", "Victoria"];

export const EIGHTY_DAYS_JOURNEYS: Journey[] = [
  {
    id: "estimate",
    bookId: EIGHTY_DAYS_ID,
    name: "The Daily Telegraph's estimate",
    stops: ["london", "mont-cenis", "brindisi", "suez", "mumbai", "kolkata", "hong-kong", "yokohama", "san-francisco", "new-york", "london"],
  },
  {
    id: "fogg",
    bookId: EIGHTY_DAYS_ID,
    name: "Phileas Fogg's journey",
    stops: [
      "london", "paris", "mont-cenis", "turin", "brindisi", "suez", "aden", "mumbai", "kholby", "pillaji",
      "prayagraj", "varanasi", "kolkata", "singapore", "hong-kong", "shanghai", "yokohama", "san-francisco",
      "sacramento", "reno", "ogden", "medicine-bow", "fort-kearny", "omaha", "chicago", "new-york",
      "cobh", "dublin", "liverpool", "london",
    ],
  },
];
