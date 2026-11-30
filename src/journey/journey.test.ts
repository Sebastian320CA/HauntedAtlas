import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { createPlaceFinder, DRACULA } from "@/places";
import { buildTour, readingTime, routesFor, sentenceAround, speakable } from "./index";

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
