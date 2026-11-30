import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isValidLatLng } from "@/contracts";
import { placeFinderContract } from "@/contracts/contract-tests";
import {
  ANY_BOOK,
  BOOKS,
  createMockPlaceFinder,
  createPlaceFinder,
  DRACULA,
  editDistance,
  GAZETTEER,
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
    for (const p of DRACULA.places) {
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
    for (const p of DRACULA.places.filter((x) => x.fictional)) expect(p.approximate, p.id).toBe(true);
  });
});
