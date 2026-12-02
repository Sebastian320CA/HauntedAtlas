import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isValidLatLng } from "@/contracts";
import { MOCK_PLACES } from "@/places";
import { boundsFor, buildStyle, createMockMapController, curvedLine, graticule, routesGeoJSON, unwrapLng, zoomFor } from "./index";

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
        expect(line.at(-1)![0]).toBeCloseTo(unwrapLng(a.lng, b.lng), 9);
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

describe("the short way round", () => {
  it("unwrapLng keeps the difference within 180 degrees and the same place", () => {
    fc.assert(
      fc.property(fc.double({ min: -180, max: 180, noNaN: true }), fc.double({ min: -180, max: 180, noNaN: true }), (a, b) => {
        const u = unwrapLng(a, b);
        expect(Math.abs(u - a)).toBeLessThanOrEqual(180 + 1e-9);
        const d = (((u - b) % 360) + 360) % 360;
        expect(Math.min(d, 360 - d)).toBeLessThan(1e-6);
      }),
    );
  });

  it("crosses the Pacific from Yokohama to San Francisco, not Asia", () => {
    const line = curvedLine({ lat: 35.44, lng: 139.64 }, { lat: 37.77, lng: -122.42 });
    expect(line.at(-1)![0]).toBeCloseTo(237.58, 1);
    for (const [lng] of line) expect(lng).toBeGreaterThan(130);
  });

  it("boundsFor frames places across the antimeridian tightly", () => {
    const b = boundsFor([
      { lat: 35.44, lng: 139.64 },
      { lat: 37.77, lng: -122.42 },
    ])!;
    expect(b[0][0]).toBeCloseTo(139.64, 2);
    expect(b[1][0]).toBeCloseTo(237.58, 2);
  });

  it("boundsFor always contains every place and spans at most 360 degrees", () => {
    fc.assert(
      fc.property(fc.array(latLng, { minLength: 1, maxLength: 12 }), (places) => {
        const [[w, s], [e, n]] = boundsFor(places)!;
        expect(e - w).toBeLessThanOrEqual(360);
        expect(e).toBeGreaterThanOrEqual(w);
        for (const p of places) {
          expect(p.lat).toBeGreaterThanOrEqual(s);
          expect(p.lat).toBeLessThanOrEqual(n);
          const x = unwrapLng((w + e) / 2, p.lng);
          expect(x).toBeGreaterThanOrEqual(w - 1e-9);
          expect(x).toBeLessThanOrEqual(e + 1e-9);
        }
      }),
    );
  });
});

describe("routes and style", () => {
  it("draws one curved segment per pair of stops", () => {
    const fc1 = routesGeoJSON([MOCK_PLACES, MOCK_PLACES.slice(0, 1)]);
    expect(fc1.features).toHaveLength(2);
    for (const f of fc1.features)
      for (const [lng, lat] of f.geometry.coordinates) expect(isValidLatLng({ lat, lng: ((lng + 540) % 360) - 180 })).toBe(true);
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

describe("globe occlusion", () => {
  it("angularDistance is a metric on the sphere, between 0 and 180 degrees", async () => {
    const { angularDistance } = await import("./maplibre");
    fc.assert(
      fc.property(latLng, latLng, (a, b) => {
        const d = angularDistance(a, b);
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(180);
        expect(d).toBeCloseTo(angularDistance(b, a), 9);
        expect(angularDistance(a, a)).toBeCloseTo(0, 5);
      }),
    );
    // London to San Francisco is about 77 degrees; London to Yokohama about 86.
    expect(angularDistance({ lat: 51.5, lng: -0.13 }, { lat: 37.77, lng: -122.42 })).toBeCloseTo(77, 0);
  });
});
