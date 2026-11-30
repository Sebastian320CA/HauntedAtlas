import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isValidLatLng } from "@/contracts";
import { MOCK_PLACES } from "@/places";
import { buildStyle, createMockMapController, curvedLine, graticule, routesGeoJSON, zoomFor } from "./index";

const latLng = fc.record({
  lat: fc.double({ min: -80, max: 80, noNaN: true }),
  lng: fc.double({ min: -170, max: 170, noNaN: true }),
});

describe("curvedLine", () => {
  it("starts and ends exactly at the two places", () => {
    fc.assert(
      fc.property(latLng, latLng, (a, b) => {
        const line = curvedLine(a, b);
        expect(line[0][0]).toBeCloseTo(a.lng, 9);
        expect(line[0][1]).toBeCloseTo(a.lat, 9);
        expect(line.at(-1)![0]).toBeCloseTo(b.lng, 9);
        expect(line.at(-1)![1]).toBeCloseTo(b.lat, 9);
        expect(line.length).toBe(25);
      }),
    );
  });

  it("stays near the straight segment (a gentle bend)", () => {
    fc.assert(
      fc.property(latLng, latLng, (a, b) => {
        const length = Math.hypot(b.lng - a.lng, b.lat - a.lat);
        for (const [x, y] of curvedLine(a, b)) {
          const fromA = Math.hypot(x - a.lng, y - a.lat);
          expect(fromA).toBeLessThanOrEqual(length * 1.1 + 1e-9);
        }
      }),
    );
  });
});

describe("routes and style", () => {
  it("draws one curved segment per pair of stops", () => {
    const fc1 = routesGeoJSON([MOCK_PLACES, MOCK_PLACES.slice(0, 1)]);
    expect(fc1.features).toHaveLength(2);
    for (const f of fc1.features) for (const [lng, lat] of f.geometry.coordinates) expect(isValidLatLng({ lat, lng })).toBe(true);
  });

  it("graticule lines stay inside valid coordinates", () => {
    for (const f of graticule(10).features)
      for (const [lng, lat] of f.geometry.coordinates) expect(isValidLatLng({ lat, lng })).toBe(true);
  });

  it("uses only bundled sources (no tiles, glyphs or sprites)", () => {
    const style = buildStyle("/geo");
    expect(JSON.stringify(style)).not.toMatch(/https?:\/\//);
    expect(style).not.toHaveProperty("glyphs");
    expect(style).not.toHaveProperty("sprite");
  });

  it("flies closer to a district than to a region", () => {
    expect(zoomFor("district")).toBeGreaterThan(zoomFor("city"));
    expect(zoomFor("city")).toBeGreaterThan(zoomFor("region"));
  });
});

describe("mock map", () => {
  it("records what it was asked to do", async () => {
    const map = createMockMapController();
    await map.flyTo(MOCK_PLACES[0]);
    map.showRoutes([MOCK_PLACES]);
    map.clear();
    expect(map.calls).toEqual(["flyTo:bistritz", "showRoutes:bistritz>whitby>london", "clear"]);
  });
});

describe("label decluttering", () => {
  it("never leaves two visible labels overlapping, and keeps the most important", async () => {
    const { labelsToHide } = await import("./maplibre");
    const box = fc.record({
      id: fc.uuid(),
      priority: fc.integer({ min: 0, max: 100 }),
      left: fc.integer({ min: 0, max: 400 }),
      top: fc.integer({ min: 0, max: 400 }),
      w: fc.integer({ min: 5, max: 120 }),
      h: fc.integer({ min: 5, max: 30 }),
    }).map(({ w, h, ...b }) => ({ ...b, right: b.left + w, bottom: b.top + h }));
    fc.assert(
      fc.property(fc.uniqueArray(box, { selector: (b) => b.id, maxLength: 25 }), (boxes) => {
        const hidden = labelsToHide(boxes, 0);
        const shown = boxes.filter((b) => !hidden.has(b.id));
        for (let i = 0; i < shown.length; i++)
          for (let j = i + 1; j < shown.length; j++) {
            const a = shown[i];
            const b = shown[j];
            expect(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).toBe(false);
          }
        if (boxes.length) {
          const top = Math.max(...boxes.map((b) => b.priority));
          expect(shown.some((b) => b.priority === top)).toBe(true);
        }
      }),
    );
  });
});
