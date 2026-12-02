import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { cityLightsGeoJSON, nightGeoJSON, nightRing, subsolarPoint, sunAltitude, utcClock } from "./sun";

describe("the sun", () => {
  it("is overhead near the tropics at the solstices and near the equator at the equinoxes", () => {
    expect(subsolarPoint(new Date("2026-06-21T12:00:00Z")).lat).toBeCloseTo(23.44, 0);
    expect(subsolarPoint(new Date("2026-12-21T12:00:00Z")).lat).toBeCloseTo(-23.44, 0);
    expect(Math.abs(subsolarPoint(new Date("2026-03-20T12:00:00Z")).lat)).toBeLessThan(0.6);
  });

  it("is over Greenwich at about noon UTC (within the equation of time)", () => {
    for (const day of ["2026-01-15", "2026-04-15", "2026-07-15", "2026-10-15"]) {
      expect(Math.abs(subsolarPoint(new Date(`${day}T12:00:00Z`)).lng)).toBeLessThan(4.5);
    }
  });

  it("is up at noon in Bogotá and down at midnight", () => {
    const bogota = { lat: 4.71, lng: -74.07 };
    expect(sunAltitude(bogota, subsolarPoint(new Date("2026-12-02T17:00:00Z")))).toBeGreaterThan(50);
    expect(sunAltitude(bogota, subsolarPoint(new Date("2026-12-03T05:00:00Z")))).toBeLessThan(-50);
  });

  it("night ring: every edge point has the sun at the horizon, and the ring covers the dark pole", () => {
    fc.assert(
      fc.property(fc.date({ min: new Date("2026-01-01"), max: new Date("2028-01-01"), noInvalidDate: true }), (date) => {
        const sun = subsolarPoint(date);
        const ring = nightRing(sun, 0)!;
        expect(ring.length).toBeGreaterThan(180);
        expect(ring[0]).toEqual(ring[ring.length - 1]);
        const dark = sun.lat > 0 ? -90 : 90;
        expect(ring.some(([, lat]) => lat === dark)).toBe(true);
        if (Math.abs(sun.lat) > 1) {
          for (const [lng, lat] of ring.slice(0, -3)) expect(Math.abs(sunAltitude({ lat, lng }, sun))).toBeLessThan(0.5);
        }
      }),
      { numRuns: 40 },
    );
  });

  it("draws three twilight bands except where a band cannot reach a pole", () => {
    expect(nightGeoJSON(new Date("2026-12-02T22:00:00Z")).features.filter((f) => f.properties.kind === "night")).toHaveLength(3);
    expect(nightRing({ lat: 2, lng: 0 }, 6)).toBeNull();
  });

  it("lights only the cities where the sun has set", () => {
    const date = new Date("2026-12-02T13:00:00Z"); // 22:00 in Tokyo, 08:00 in Quito
    const tokyo = { lat: 35.68, lng: 139.69 };
    const quito = { lat: -0.18, lng: -78.47 };
    const lit = cityLightsGeoJSON(date, [tokyo, quito]).features.map((f) => f.geometry.coordinates[0]);
    expect(lit).toEqual([tokyo.lng]);
  });

  it("formats the clock in UTC", () => {
    expect(utcClock(new Date("2026-12-02T07:05:00Z"))).toBe("07:05 UTC");
  });
});
