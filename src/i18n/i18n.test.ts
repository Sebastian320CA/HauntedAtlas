import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { format, translate } from "./index";
import { STRINGS, type StringKey } from "./strings";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("interface strings", () => {
  it("every string exists in English and Spanish, with the same placeholders", () => {
    for (const [key, v] of Object.entries(STRINGS)) {
      expect(v.en.trim().length, key).toBeGreaterThan(0);
      expect(v.es.trim().length, key).toBeGreaterThan(0);
      expect(placeholders(v.es), key).toEqual(placeholders(v.en));
    }
  });

  it("translate fills placeholders in both languages", () => {
    expect(translate("en", "atlas.found", { found: 3, total: 39 })).toBe("3 of 39 places found");
    expect(translate("es", "atlas.found", { found: 3, total: 39 })).toBe("3 de 39 lugares hallados");
  });

  it("format leaves unknown placeholders and never throws", () => {
    expect(format("{a} and {b}", { a: 1 })).toBe("1 and {b}");
    fc.assert(
      fc.property(fc.string(), fc.dictionary(fc.string({ minLength: 1, maxLength: 5 }), fc.string()), (t, vars) => {
        expect(typeof format(t, vars)).toBe("string");
      }),
    );
    const keys = Object.keys(STRINGS) as StringKey[];
    fc.assert(fc.property(fc.constantFrom(...keys), fc.constantFrom("en" as const, "es" as const), (k, l) => void translate(l, k)));
  });
});
