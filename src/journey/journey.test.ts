import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { createPlaceFinder, DRACULA } from "@/places";
import { buildBookTour, buildTour, guessLanguage, indexPlaces, pageRanges, readingTime, routesFor, sentenceAround, speakable } from "./index";

const finder = createPlaceFinder();
const byId = new Map(DRACULA.places.map((p) => [p.id, p]));

describe("sentenceAround", () => {
  it("always contains the matched range and stays inside the text", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 300 }), fc.nat(), fc.nat(), (text, x, y) => {
        const start = text.length ? x % text.length : 0;
        const end = Math.min(text.length, start + (y % 20));
        const s = sentenceAround(text, start, end);
        expect(s.start).toBeGreaterThanOrEqual(0);
        expect(s.end).toBeLessThanOrEqual(text.length);
        expect(s.start).toBeLessThanOrEqual(start);
        expect(s.end).toBeGreaterThanOrEqual(end);
        expect(s.text).toBe(text.slice(s.start, s.end));
      }),
    );
  });

  it("does not split on abbreviations like P. M.", () => {
    const text = "Rain all day. Left Munich at 8:35 P. M., arriving at Vienna early next morning. Then sleep.";
    const i = text.indexOf("Vienna");
    expect(sentenceAround(text, i, i + 6).text).toBe("Left Munich at 8:35 P. M., arriving at Vienna early next morning.");
  });
});

describe("buildTour", () => {
  it("has one step per place, in reading order, each sentence containing its word", () => {
    const text =
      "We came to Bistritz at dusk. The Borgo Pass leads from Bistritz into Bukovina. At the Borgo Pass my carriage will await you.";
    const steps = buildTour(text, finder.findPlaces(text, DRACULA.id));
    expect(steps.map((s) => s.place.id)).toEqual(["bistrita", "borgo-pass", "bukovina"]);
    for (const s of steps) expect(s.sentence).toContain(s.matchedText);
  });
});

describe("routesFor", () => {
  it("draws only journeys with at least two found stops, in travel order", () => {
    const found = new Set(["vienna", "munich", "whitby", "varna", "gibraltar"]);
    const routes = routesFor(DRACULA.journeys, found, byId).map((r) => r.map((p) => p.id));
    expect(routes).toEqual([
      ["munich", "vienna"],
      ["varna", "gibraltar", "whitby"],
    ]);
  });

  it("every route only uses found places of the right journey order", () => {
    const allIds = DRACULA.places.map((p) => p.id);
    fc.assert(
      fc.property(fc.subarray(allIds), (subset) => {
        const found = new Set(subset);
        for (const route of routesFor(DRACULA.journeys, found, byId)) {
          expect(route.length).toBeGreaterThanOrEqual(2);
          for (const p of route) expect(found.has(p.id)).toBe(true);
        }
      }),
    );
  });
});

describe("voice helpers", () => {
  it("cleans text for speech", () => {
    expect(speakable("3 May. Bistritz.—Left _Munich_ at 8:35")).toBe("3 May. Bistritz. Left Munich at 8:35");
    expect(speakable("lost—disappeared")).toBe("lost, disappeared");
  });

  it("pauses between 2.5 and 7 seconds without a voice", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const t = readingTime(s);
        expect(t).toBeGreaterThanOrEqual(2500);
        expect(t).toBeLessThanOrEqual(7000);
      }),
    );
  });
});

describe("whole-book helpers", () => {
  const page = (number: number, text: string) => ({
    number,
    text,
    matches: finder.findPlaces(text, DRACULA.id),
    confidence: 1,
    method: "text" as const,
  });
  const pages = [
    page(1, "Left Munich at night, arriving at Vienna."),
    page(2, "Nothing happens on this page."),
    page(3, "Back to Vienna, then Buda-Pesth. Vienna again."),
    page(4, "Buda-Pesth and Munich once more."),
  ];

  it("buildBookTour visits each place once, at its first page, in page order", () => {
    const tour = buildBookTour(pages);
    expect(tour.map((s) => [s.place.id, s.pageIndex])).toEqual([
      ["munich", 0],
      ["vienna", 0],
      ["budapest", 2],
    ]);
    for (const s of tour) expect(pages[s.pageIndex].text.slice(s.start, s.end)).toBe(s.matchedText);
  });

  it("indexPlaces lists pages and mentions", () => {
    const index = indexPlaces(pages);
    expect(index.map((e) => [e.place.id, e.pageIndexes, e.mentions])).toEqual([
      ["munich", [0, 3], 2],
      ["vienna", [0, 2], 3],
      ["budapest", [2, 3], 2],
    ]);
  });

  it("pageRanges compresses runs and never loses a page", () => {
    expect(pageRanges([1, 2, 3, 7, 9, 10])).toBe("1-3, 7, 9-10");
    expect(pageRanges([5, 1, 5])).toBe("1, 5");
    expect(pageRanges([1, 3, 5, 7, 9, 11, 13, 15], 3)).toBe("1, 3, 5…");
    fc.assert(
      fc.property(fc.uniqueArray(fc.integer({ min: 1, max: 60 }), { maxLength: 25 }), (nums) => {
        const text = pageRanges(nums, Infinity);
        const expanded = text
          ? text.split(", ").flatMap((r) => {
              const [a, b] = r.split("-").map(Number);
              return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, k) => a + k);
            })
          : [];
        expect(expanded).toEqual([...nums].sort((x, y) => x - y));
      }),
    );
  });
});

describe("guessLanguage", () => {
  it("tells Spanish from English", () => {
    expect(guessLanguage("Era yo niño aún cuando me alejaron de la casa paterna para que diera principio a mis estudios.")).toBe("es");
    expect(guessLanguage("Left Munich at 8:35 P. M., on 1st May, arriving at Vienna early next morning.")).toBe("en");
    expect(guessLanguage("")).toBe("en");
  });

  it("never throws", () => {
    fc.assert(fc.property(fc.string({ maxLength: 500 }), (t) => void guessLanguage(t)));
  });
});
