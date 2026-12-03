import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isValidLatLng } from "@/contracts";
import { placeFinderContract } from "@/contracts/contract-tests";
import {
  ANY_BOOK,
  BOOKS,
  createMockPlaceFinder,
  createPlaceFinder,
  detectBook,
  detectWholeBook,
  DRACULA,
  EIGHTY_DAYS,
  editDistance,
  GAZETTEER,
  MAJOR_CITIES,
  MARIA,
  MOCK_BOOK_ID,
  MOCK_PLACES,
  normalize,
  similarity,
  tokenize,
} from "./index";

const finder = createPlaceFinder();
const ids = (text: string, book = DRACULA.id) => finder.findPlaces(text, book).map((m) => m.place.id);

// Shared contract: P1 (never throws), P2 (well-formed ranges), P3 (unknown book).
placeFinderContract("mock", () => createMockPlaceFinder(), MOCK_BOOK_ID);
placeFinderContract("real / Dracula", () => createPlaceFinder(), DRACULA.id);
placeFinderContract("real / any book", () => createPlaceFinder(), ANY_BOOK);
placeFinderContract("real / Eighty Days", () => createPlaceFinder(), EIGHTY_DAYS.id);
placeFinderContract("real / María", () => createPlaceFinder(), MARIA.id);

describe("normalize and tokenize", () => {
  it("removes accents, hyphens and apostrophes", () => {
    expect(normalize("Buda-Pesth")).toBe("budapesth");
    expect(normalize("Robin Hood's Bay")).toBe("robin hoods bay");
    expect(normalize("Bistrița")).toBe("bistrita");
    expect(normalize("København")).toBe("kobenhavn");
  });

  it("keeps offsets that point back into the original text", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (text) => {
        for (const t of tokenize(text)) {
          expect(t.start).toBeGreaterThanOrEqual(0);
          expect(t.end).toBeLessThanOrEqual(text.length);
          expect(normalize(text.slice(t.start, t.end)).replace(/ /g, "")).toBe(t.norm);
        }
      }),
    );
  });

  it("edit distance is symmetric and zero only for equal strings", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 12 }), fc.string({ maxLength: 12 }), (a, b) => {
        expect(editDistance(a, b)).toBe(editDistance(b, a));
        expect(editDistance(a, b) === 0).toBe(a === b);
        const s = similarity(a, b);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(1);
      }),
    );
  });
});

describe("Dracula places", () => {
  const filler = fc.array(
    fc.constantFrom("the", "and", "we", "travelled", "slowly", "night", "dark", "road", "to", "from"),
    { maxLength: 8 },
  ).map((w) => w.join(" "));
  const aliasArb = fc.constantFrom(
    ...DRACULA.places.flatMap((p) => [p.name, ...p.aliases].map((name) => ({ id: p.id, name }))),
  );

  it("P4: finds every name and alias inside random filler text", () => {
    fc.assert(
      fc.property(filler, aliasArb, filler, (before, { id, name }, after) => {
        const text = `${before} ${name}, ${after}.`;
        expect(ids(text)).toContain(id);
      }),
    );
  });

  it("P5: survives one OCR-like substitution in names of 7+ letters", () => {
    const long = DRACULA.places.flatMap((p) =>
      [p.name, ...p.aliases]
        .filter((n) => normalize(n).replace(/ /g, "").length >= 7 && !n.includes(" "))
        .map((name) => ({ id: p.id, name })),
    );
    fc.assert(
      fc.property(
        fc.constantFrom(...long),
        fc.nat(),
        fc.constantFrom("e", "o", "l", "i", "n", "c"),
        ({ id, name }, pos, letter) => {
          const i = 1 + (pos % (name.length - 1)); // keep the capital letter
          const typo = name.slice(0, i) + letter + name.slice(i + 1);
          expect(ids(`I came at last to ${typo} by night.`)).toContain(id);
        },
      ),
    );
  });

  it("P6: extra whitespace does not change what is found", () => {
    const page =
      "Left Munich at 8:35 P. M., arriving at Vienna early next morning. Buda-Pesth seems a wonderful place. We came to Klausenburgh.";
    fc.assert(
      fc.property(fc.array(fc.constantFrom(" ", "  ", "\n", " \n "), { minLength: 1, maxLength: 40 }), (spaces) => {
        let k = 0;
        const noisy = page.replace(/ /g, () => spaces[k++ % spaces.length]);
        expect(ids(noisy)).toEqual(ids(page));
      }),
    );
  });

  it("P7: matches never overlap and are sorted", () => {
    fc.assert(
      fc.property(fc.array(fc.oneof(filler, aliasArb.map((a) => a.name)), { maxLength: 12 }), (parts) => {
        const matches = finder.findPlaces(parts.join(" "), DRACULA.id);
        for (let i = 1; i < matches.length; i++) {
          expect(matches[i].start).toBeGreaterThanOrEqual(matches[i - 1].end);
        }
      }),
    );
  });

  it("reads the real first page of Chapter I", () => {
    const text =
      "3 May. Bistritz.--Left Munich at 8:35 P. M., on 1st May, arriving at Vienna early next morning; " +
      "should have arrived at 6:46, but train was an hour late. Buda-Pesth seems a wonderful place. " +
      "We left in pretty good time, and came after nightfall to Klausenburgh.";
    expect(ids(text)).toEqual(["bistrita", "munich", "vienna", "budapest", "cluj"]);
  });

  it("handles typical OCR damage", () => {
    expect(ids("we came to Bistrjtz")).toEqual(["bistrita"]);
    expect(ids("Klausen-\nburgh")).toEqual(["cluj"]);
    expect(ids("BUDA-PESTH")).toEqual(["budapest"]);
    expect(ids("the Borgo  Pass")).toEqual(["borgo-pass"]);
  });

  it("does not read the river Bistritza as the town Bistritz", () => {
    expect(ids("joined by the Bistritza which runs up round the Borgo Pass")).toEqual(["borgo-pass"]);
  });

  it("does not invent places in ordinary prose", () => {
    expect(ids("The night was cold and the wolves howled outside the window.")).toEqual([]);
  });

  it("only accepts exact matches for short names", () => {
    expect(ids("Varna")).toEqual(["varna"]);
    expect(ids("Varma")).toEqual([]);
  });
});

describe("any other book", () => {
  it("finds world cities by exact, capitalized names", () => {
    expect(ids("From Paris we went to Rome and then to Constantinople.", ANY_BOOK)).toEqual([
      "geo-paris",
      "geo-rome",
      "geo-istanbul",
    ]);
  });

  it("ignores lowercase words and stop-listed names", () => {
    expect(ids("the paris of words", ANY_BOOK)).toEqual([]);
    expect(ids("Victoria smiled at Wellington.", ANY_BOOK)).toEqual([]);
  });

  it("prefers the curated place inside a prepared book", () => {
    expect(ids("We reached London.")).toEqual(["london"]);
    expect(ids("We reached Tokyo.")).toEqual(["geo-tokyo"]);
  });
});

describe("data quality", () => {
  it("every place has valid coordinates and a unique id", () => {
    for (const book of BOOKS) {
      const seen = new Set<string>();
      for (const p of book.places) {
        expect(isValidLatLng(p.location), p.id).toBe(true);
        expect(seen.has(p.id), p.id).toBe(false);
        seen.add(p.id);
      }
    }
    for (const p of [...GAZETTEER, ...MOCK_PLACES]) expect(isValidLatLng(p.location), p.id).toBe(true);
  });

  it("every curated place is mentioned in the book (chapter and quote recorded)", () => {
    for (const p of BOOKS.flatMap((b) => b.places)) {
      expect(p.chapter, p.id).toBeGreaterThan(0);
      expect(p.firstQuote?.length, p.id).toBeGreaterThan(10);
    }
  });

  it("every journey stop exists in its book", () => {
    for (const book of BOOKS) {
      const placeIds = new Set(book.places.map((p) => p.id));
      for (const j of book.journeys) {
        expect(j.bookId).toBe(book.id);
        for (const stop of j.stops) expect(placeIds.has(stop), `${j.id}: ${stop}`).toBe(true);
      }
    }
  });

  it("fictional places are also marked approximate", () => {
    for (const p of BOOKS.flatMap((b) => b.places).filter((x) => x.fictional)) expect(p.approximate, p.id).toBe(true);
  });
});

describe("Around the World in Eighty Days", () => {
  const eighty = (text: string) => ids(text, EIGHTY_DAYS.id);

  it("reads the Daily Telegraph's itinerary (Chapter III)", () => {
    const text =
      "From London to Suez via Mont Cenis and Brindisi, by rail and steamboats ......... 7 days " +
      "From Suez to Bombay, by steamer .... 13 From Bombay to Calcutta, by rail .... 3 " +
      "From Calcutta to Hong Kong, by steamer .... 13 From Hong Kong to Yokohama (Japan), by steamer .... 6 " +
      "From Yokohama to San Francisco, by steamer .... 22 From San Francisco to New York, by rail .... 7 " +
      "From New York to London, by steamer and rail .... 9";
    expect([...new Set(eighty(text))]).toEqual([
      "london", "suez", "mont-cenis", "brindisi", "mumbai", "kolkata", "hong-kong", "yokohama", "san-francisco", "new-york",
    ]);
  });

  it("finds every name and alias in random filler text", () => {
    const aliasArb = fc.constantFrom(
      ...EIGHTY_DAYS.places.flatMap((p) => [p.name, ...p.aliases].map((name) => ({ id: p.id, name }))),
    );
    fc.assert(
      fc.property(aliasArb, fc.constantFrom("Then", "the train went on to", "they reached"), ({ id, name }, before) => {
        expect(eighty(`${before} ${name}, at last.`)).toContain(id);
      }),
    );
  });

  it("does not read ship names as places", () => {
    expect(eighty("The Rangoon left for Hong Kong, and the Carnatic was ready.")).toEqual(["hong-kong"]);
    expect(eighty("Aboard the Mongolia, the Henrietta, the Tankadere.")).toEqual([]);
  });

  it("still knows Rangoon as a city in any other book", () => {
    expect(ids("We sailed from Rangoon.", ANY_BOOK)).toEqual(["geo-yangon"]);
  });
});

describe("detectBook", () => {
  it("recognizes a book from its characters or its places", () => {
    expect(detectBook("Phileas Fogg turned to Passepartout and said nothing more.")?.book.id).toBe(EIGHTY_DAYS.id);
    expect(detectBook("Jonathan Harker wrote to Mina Harker from the castle.")?.book.id).toBe(DRACULA.id);
    expect(
      detectBook("We left Munich, saw Vienna and Buda-Pesth, then reached Klausenburgh and Bistritz by night.")?.book.id,
    ).toBe(DRACULA.id);
  });

  it("whole books need the book's own names, not only shared places", () => {
    const europe = "We left Munich, saw Vienna and Buda-Pesth, then reached Klausenburgh and Bistritz by night.";
    expect(detectBook(europe)?.book.id).toBe(DRACULA.id);
    expect(detectWholeBook(europe)).toBeUndefined();
    expect(detectWholeBook(`${europe} Jonathan Harker wrote it all down.`)?.book.id).toBe(DRACULA.id);
    expect(detectWholeBook("Efraín volvió a la casa y Braulio lo esperaba.")?.book.id).toBe(MARIA.id);
  });

  it("stays silent on ordinary text and never throws", () => {
    expect(detectBook("It was a cold night in London and the rain did not stop.")).toBeUndefined();
    fc.assert(fc.property(fc.string({ maxLength: 300 }), (t) => void detectBook(t)));
  });
});

describe("María (Spanish)", () => {
  const maria = (text: string) => ids(text, MARIA.id);

  it("reads the first page of Chapter I", () => {
    const text =
      "Era yo niño aún cuando me alejaron de la casa paterna para que diera principio a mis estudios en el colegio del doctor Lorenzo María Lleras, establecido en Bogotá hacía pocos años. El rumor del Sabaletas, cuyas vegas quedaban a nuestra derecha, se aminoraba por instantes.";
    expect(maria(text)).toEqual(["bogota", "sabaletas"]);
  });

  it("follows the return home (Chapter LVI)", () => {
    expect(
      maria("La Emilia López, a bordo de la cual venía yo de Panamá, fondeó en la bahía de Buenaventura. Diecisiete meses antes, impulsado por las corrientes tumultuosas del Dagua..."),
    ).toEqual(["panama", "buenaventura", "dagua"]);
  });

  it("survives OCR damage on accented names", () => {
    expect(maria("llegamos a Buenaventnra al anochecer")).toEqual(["buenaventura"]);
    expect(maria("las montañas de Mulalo")).toEqual(["mulalo"]);
    expect(maria("BOGOTA")).toEqual(["bogota"]);
  });

  it("does not read the creek 'la Honda' as the town of Honda", () => {
    expect(maria("Juan Ángel queda apostado dentro de la quebrada de la Honda con dos perros.")).toEqual([]);
  });

  it("finds every name and alias in random Spanish filler", () => {
    const aliasArb = fc.constantFrom(...MARIA.places.flatMap((p) => [p.name, ...p.aliases].map((name) => ({ id: p.id, name }))));
    fc.assert(
      fc.property(aliasArb, fc.constantFrom("Llegamos a", "y luego", "desde el"), ({ id, name }, before) => {
        expect(maria(`${before} ${name}, al fin.`)).toContain(id);
      }),
    );
  });

  it("is recognized from its characters", () => {
    expect(detectBook("Efraín volvió a la casa y Braulio lo esperaba con Tránsito en la puerta.")?.book.id).toBe(MARIA.id);
  });
});

describe("any book, in English or Spanish", () => {
  it("finds Colombian cities and Spanish names of world cities", () => {
    expect(ids("Salimos de Bogotá hacia Medellín y luego a Cartagena; después volamos a Londres y a Nueva York.", ANY_BOOK)).toEqual([
      "geo-bogota",
      "geo-medellin-col",
      "geo-cartagena-col",
      "geo-london",
      "geo-new-york",
    ]);
  });

  it("finds countries in either language", () => {
    expect(ids("He travelled from Colombia to Germany, and she from Japón a Alemania.", ANY_BOOK)).toEqual([
      "country-colombia",
      "country-germany",
      "country-japan",
      "country-germany",
    ]);
  });

  it("ignores names that are common words or first names", () => {
    expect(ids("Soledad y Florencia hablaron con Victoria. Reading the letter, Nice to meet you.", ANY_BOOK)).toEqual([]);
  });

  it("keeps prepared books on their own places plus major cities only", () => {
    expect(ids("We reached Germany and then Medellín.")).toEqual([]);
  });
});

describe("gazetteer data", () => {
  it("has unique ids, valid coordinates and Colombian coverage", () => {
    const seen = new Set<string>();
    for (const p of GAZETTEER) {
      expect(seen.has(p.id), p.id).toBe(false);
      seen.add(p.id);
      expect(isValidLatLng(p.location), p.id).toBe(true);
    }
    expect(MAJOR_CITIES.length).toBeGreaterThan(200);
    expect(GAZETTEER.filter((p) => p.note?.endsWith("Colombia")).length).toBeGreaterThan(50);
  });
});
