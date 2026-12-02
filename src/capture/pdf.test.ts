import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { joinTextItems } from "./pdf";

const item = (str: string, y: number, hasEOL = false, height = 12) => ({ str, transform: [1, 0, 0, 1, 40, y], hasEOL, height });

describe("joinTextItems", () => {
  it("keeps lines and marks paragraph gaps", () => {
    const text = joinTextItems([
      item("CHAPTER I", 700, true, 14),
      item("3 May. Bistritz.—Left Munich at 8:35 P. M., on 1st May,", 660, true),
      item("arriving at Vienna early next morning.", 646, true),
      item("We left in pretty good time.", 610, true),
    ]);
    expect(text).toBe(
      "CHAPTER I\n\n3 May. Bistritz.—Left Munich at 8:35 P. M., on 1st May,\narriving at Vienna early next morning.\n\nWe left in pretty good time.\n",
    );
  });

  it("joins fragments on the same line and breaks when the line changes without a marker", () => {
    expect(joinTextItems([item("Buda-", 500), item("Pesth", 500), item("next line", 486)])).toBe("Buda-Pesth\nnext line");
  });

  it("never throws, never drops text, and never invents characters", () => {
    const arbItem = fc.record({
      str: fc.option(fc.string({ maxLength: 20 }), { nil: undefined }),
      hasEOL: fc.option(fc.boolean(), { nil: undefined }),
      transform: fc.option(fc.array(fc.double({ min: -1000, max: 1000, noNaN: true }), { minLength: 6, maxLength: 6 }), { nil: undefined }),
      height: fc.option(fc.double({ min: 0, max: 40, noNaN: true }), { nil: undefined }),
    });
    fc.assert(
      fc.property(fc.array(arbItem, { maxLength: 30 }), (items) => {
        const out = joinTextItems(items);
        expect(out.replace(/\n/g, "")).toBe(items.map((i) => i.str ?? "").join("").replace(/\n/g, ""));
      }),
    );
  });
});
