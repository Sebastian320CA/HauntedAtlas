import type { LatLng } from "@/contracts";

/**
 * The sun over the globe, right now: where it is overhead, where it is night, and which
 * cities have their lights on. Pure functions of a date; accurate to well under a degree,
 * which is plenty for a picture of day and night.
 */

const RAD = Math.PI / 180;
const wrap180 = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;

/** The point where the sun is straight overhead at `date` (latitude = solar declination). */
export function subsolarPoint(date: Date): LatLng {
  // Days since J2000.0 (2000-01-01 12:00 UTC).
  const n = date.getTime() / 86400000 - 10957.5;
  const meanLng = 280.46 + 0.9856474 * n;
  const anomaly = (357.528 + 0.9856003 * n) * RAD;
  const eclipticLng = (meanLng + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * RAD;
  const obliquity = (23.439 - 0.0000004 * n) * RAD;
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLng)) / RAD;
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLng), Math.cos(eclipticLng)) / RAD;
  const siderealTime = 280.46061837 + 360.98564736629 * n;
  return { lat: declination, lng: wrap180(rightAscension - siderealTime) };
}

/** Height of the sun above the horizon at `point`, in degrees (negative at night). */
export function sunAltitude(point: LatLng, sun: LatLng): number {
  const s =
    Math.sin(point.lat * RAD) * Math.sin(sun.lat * RAD) +
    Math.cos(point.lat * RAD) * Math.cos(sun.lat * RAD) * Math.cos((point.lng - sun.lng) * RAD);
  return Math.asin(Math.max(-1, Math.min(1, s))) / RAD;
}

/**
 * The region where the sun is more than `depth` degrees below the horizon, as a GeoJSON ring
 * of [lng, lat] (one point per `step` degrees of longitude, closed over the dark pole).
 * Returns null when that region does not reach a pole (only for twilight bands near an equinox),
 * because then it cannot be drawn as one band.
 */
export function nightRing(sun: LatLng, depth = 0, step = 2): [number, number][] | null {
  // Near an equinox the terminator runs through both poles; nudge the sun so one pole is dark.
  const dec = Math.abs(sun.lat) < 0.3 ? (sun.lat < 0 ? -0.3 : 0.3) : sun.lat;
  if (depth > 0 && Math.abs(dec) <= depth) return null;
  const s = { lat: dec, lng: sun.lng };
  const darkPole = dec > 0 ? -90 : 90;
  const ring: [number, number][] = [];
  for (let lng = -180; lng <= 180; lng += step) {
    // Along a meridian the altitude changes once from day to night: bisect for the edge.
    let day = -darkPole;
    let night = darkPole;
    for (let i = 0; i < 30; i++) {
      const mid = (day + night) / 2;
      if (sunAltitude({ lat: mid, lng }, s) < -depth) night = mid;
      else day = mid;
    }
    ring.push([lng, Math.round(((day + night) / 2) * 1000) / 1000]);
  }
  ring.push([180, darkPole], [-180, darkPole], ring[0]);
  return ring;
}

/** Twilight bands, lightest first: civil (0°), nautical (6°) and astronomical (12°) night. */
export const NIGHT_BANDS = [0, 6, 12] as const;

/** The sunlit side: the same edge as the night ring, closed over the other pole. */
export function dayRing(sun: LatLng, step = 2): [number, number][] {
  const night = nightRing(sun, 0, step)!;
  const edge = night.slice(0, -3);
  const dayPole = night[night.length - 2][1] > 0 ? -90 : 90;
  return [...edge, [180, dayPole], [-180, dayPole], edge[0]];
}

/** Day and night as polygons: a warm day side and stacked night bands, so the terminator fades. */
export function nightGeoJSON(date: Date) {
  const sun = subsolarPoint(date);
  const features: GeoJSON.Feature<GeoJSON.Polygon, { kind: "day" | "night"; depth: number }>[] = [
    { type: "Feature", properties: { kind: "day", depth: 0 }, geometry: { type: "Polygon", coordinates: [dayRing(sun)] } },
  ];
  for (const depth of NIGHT_BANDS) {
    const ring = nightRing(sun, depth);
    if (ring) features.push({ type: "Feature", properties: { kind: "night", depth }, geometry: { type: "Polygon", coordinates: [ring] } });
  }
  return { type: "FeatureCollection" as const, features };
}

/** City lights: brightness 0 in daylight, rising through dusk to 1 in full night. */
export function cityLightsGeoJSON(date: Date, cities: LatLng[]) {
  const sun = subsolarPoint(date);
  const features: GeoJSON.Feature<GeoJSON.Point, { glow: number }>[] = [];
  for (const c of cities) {
    const glow = Math.max(0, Math.min(1, (-sunAltitude(c, sun) + 1) / 9));
    if (glow > 0) features.push({ type: "Feature", properties: { glow: Math.round(glow * 100) / 100 }, geometry: { type: "Point", coordinates: [c.lng, c.lat] } });
  }
  return { type: "FeatureCollection" as const, features };
}

/** "22:40 UTC" for the map caption. */
export function utcClock(date: Date): string {
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")} UTC`;
}
