import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { createPlaceFinder } from "@/places";
import { illustrationUrl, isIllustratable, pageSentences, parseManifest, pickIllustration } from "./index";

const TEXT = "The night was dark and the wind cold over the hills. We reached Bistritz at noon. Nobody spoke for a long while after that.";

describe("pageSentences", () => {
  it("splits a page in order and tells which sentences hold a place", () => {
    const matches = createPlaceFinder().findPlaces(TEXT, "dracula");
    const sentences = pageSentences(TEXT, matches);
    expect(sentences.map((s) => s.text)).toEqual([
      "The night was dark and the wind cold over the hills.",
      "We reached Bistritz at noon.",
      "Nobody spoke for a long while after that.",
    ]);
    expect(sentences.map((s) => s.matchIndexes.length > 0)).toEqual([false, true, false]);
    expect(sentences.map(isIllustratable)).toEqual([true, false, true]);
  });

  it("never throws and always moves forward", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 600 }), (t) => {
        const s = pageSentences(t, []);
        for (let i = 1; i < s.length; i++) expect(s[i].start).toBeGreaterThanOrEqual(s[i - 1].start);
      }),
    );
  });
});

describe("illustrations", () => {
  const manifest = parseManifest({
    bookId: "dracula",
    scenes: [
      { page: 3, anchor: "The night was dark", image: "a.webp", alt: "Night" },
      { page: 3, anchor: "Nobody spoke", image: "b.webp" },
      { page: 4, image: "c.webp" },
      { page: "x", image: "bad.webp" },
      { page: 5, image: "../evil.webp" },
    ],
  });

  it("keeps only valid scenes", () => {
    expect(manifest?.scenes.map((s) => s.image)).toEqual(["a.webp", "b.webp", "c.webp"]);
    expect(parseManifest(null)).toBeNull();
    expect(parseManifest({ bookId: 1 })).toBeNull();
  });

  it("picks the picture of the passage the sentence belongs to", () => {
    expect(pickIllustration(manifest, 3, TEXT, 0)?.image).toBe("a.webp");
    expect(pickIllustration(manifest, 3, TEXT, TEXT.indexOf("Nobody"))?.image).toBe("b.webp");
    expect(pickIllustration(manifest, 4, "anything", 0)?.image).toBe("c.webp");
    expect(pickIllustration(manifest, 9, TEXT, 0)).toBeNull();
    expect(pickIllustration(null, 3, TEXT, 0)).toBeNull();
  });

  it("builds the file url", () => {
    expect(illustrationUrl("maria", "p001.webp")).toBe("/illustrations/maria/p001.webp");
  });
});
