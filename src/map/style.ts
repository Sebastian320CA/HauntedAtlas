import type { StyleSpecification } from "maplibre-gl";
import type { LatLng, Place, PlaceKind } from "@/contracts";

/** Colors of the night atlas. Kept in sync with .kiro/steering/design.md. */
export const MAP_COLORS = {
  ocean: "#0a0e13",
  graticule: "#16212b",
  land: "#1c1711",
  coast: "#7a6340",
  coastGlow: "#3a2e1e",
  border: "#5a4730",
  lake: "#0c1218",
  river: "#1f3140",
  thread: "#c8372d",
  threadGlow: "#7d1712",
  night: "#020409",
  day: "#d8b47a",
  cityLight: "#ffc46b",
  cityGlow: "#e0893a",
};

type Position = [number, number];

/** Graticule lines every `step` degrees, as GeoJSON. */
export function graticule(step = 5) {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (let lng = -180; lng <= 180; lng += step) {
    const coords: Position[] = [];
    for (let lat = -80; lat <= 80; lat += 2) coords.push([lng, lat]);
    features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
  }
  for (let lat = -80; lat <= 80; lat += step) {
    const coords: Position[] = [];
    for (let lng = -180; lng <= 180; lng += 2) coords.push([lng, lat]);
    features.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
  }
  return { type: "FeatureCollection" as const, features };
}

/** Longitude of b shifted by ±360 so that it is at most 180° from a (the short way round). */
export function unwrapLng(fromLng: number, lng: number): number {
  let x = lng;
  while (x - fromLng > 180) x -= 360;
  while (x - fromLng < -180) x += 360;
  return x;
}

/**
 * Bounds that frame the places the short way round the globe: [[west, south], [east, north]].
 * East may be greater than 180 when the places straddle the antimeridian (MapLibre accepts that).
 */
export function boundsFor(places: LatLng[]): [[number, number], [number, number]] | null {
  if (places.length === 0) return null;
  const lngs = [...new Set(places.map((p) => ((((p.lng + 180) % 360) + 360) % 360) - 180))].sort((a, b) => a - b);
  // The widest empty gap between neighbouring longitudes is left outside the frame.
  let gapAfter = lngs.length - 1;
  let widest = lngs[0] + 360 - lngs[lngs.length - 1];
  for (let i = 0; i < lngs.length - 1; i++) {
    const gap = lngs[i + 1] - lngs[i];
    if (gap > widest) {
      widest = gap;
      gapAfter = i;
    }
  }
  const west = lngs[(gapAfter + 1) % lngs.length];
  const east = unwrapLng(west, lngs[gapAfter]) < west ? lngs[gapAfter] + 360 : unwrapLng(west, lngs[gapAfter]);
  const lats = places.map((p) => p.lat);
  return [
    [west, Math.min(...lats)],
    [Math.max(east, west), Math.max(...lats)],
  ];
}

/**
 * A gently curved line from a to b (a sewn thread, not a ruler line), going the
 * short way round the globe. The bend is perpendicular to the segment and
 * proportional to its length.
 */
export function curvedLine(a: LatLng, bIn: LatLng, bend = 0.14, samples = 24): Position[] {
  const b = { lat: bIn.lat, lng: unwrapLng(a.lng, bIn.lng) };
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const cx = (a.lng + b.lng) / 2 - dy * bend;
  const cy = (a.lat + b.lat) / 2 + dx * bend;
  const points: Position[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    points.push([u * u * a.lng + 2 * u * t * cx + t * t * b.lng, u * u * a.lat + 2 * u * t * cy + t * t * b.lat]);
  }
  return points;
}

export function routesGeoJSON(routes: Place[][]) {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  for (const route of routes) {
    for (let i = 1; i < route.length; i++) {
      features.push({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: curvedLine(route[i - 1].location, route[i].location) },
      });
    }
  }
  return { type: "FeatureCollection" as const, features };
}

/** How close the map flies for each kind of place. */
export function zoomFor(kind: PlaceKind): number {
  switch (kind) {
    case "district":
      return 10;
    case "town":
    case "landmark":
      return 6.6;
    case "city":
      return 6;
    case "river":
      return 6.2;
    case "mountains":
    case "region":
      return 5.4;
    case "sea":
      return 5;
  }
}

/** Inline MapLibre style. No glyphs, sprites or tiles: everything is bundled GeoJSON. */
export function buildStyle(geoBase = "/geo"): StyleSpecification {
  const c = MAP_COLORS;
  return {
    version: 8,
    // A night globe that flattens into a map as you zoom in.
    projection: { type: "globe" },
    sky: {
      "sky-color": "#06080c",
      "horizon-color": "#3a2412",
      "fog-color": "#0a0e13",
      "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.9, 4, 0.45, 7, 0],
    },
    sources: {
      graticule: { type: "geojson", data: graticule(5) },
      land: { type: "geojson", data: `${geoBase}/land.json` },
      borders: { type: "geojson", data: `${geoBase}/borders.json` },
      lakes: { type: "geojson", data: `${geoBase}/lakes.json` },
      rivers: { type: "geojson", data: `${geoBase}/rivers.json` },
      routes: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      // Filled in by the map component from the real position of the sun (src/map/sun.ts).
      night: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      lights: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [
      { id: "ocean", type: "background", paint: { "background-color": c.ocean } },
      {
        id: "graticule",
        type: "line",
        source: "graticule",
        paint: { "line-color": c.graticule, "line-width": 0.7 },
      },
      {
        id: "coast-glow",
        type: "line",
        source: "land",
        paint: { "line-color": c.coastGlow, "line-width": ["interpolate", ["linear"], ["zoom"], 2, 3, 8, 9], "line-blur": 4 },
      },
      { id: "land", type: "fill", source: "land", paint: { "fill-color": c.land } },
      {
        id: "coast",
        type: "line",
        source: "land",
        paint: { "line-color": c.coast, "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.6, 8, 1.4] },
      },
      {
        id: "borders",
        type: "line",
        source: "borders",
        paint: { "line-color": c.border, "line-width": 0.8, "line-dasharray": [2, 2] },
      },
      { id: "lakes", type: "fill", source: "lakes", paint: { "fill-color": c.lake, "fill-outline-color": c.coast } },
      {
        id: "rivers",
        type: "line",
        source: "rivers",
        paint: { "line-color": c.river, "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.5, 8, 1.6] },
      },
      // Day and night: three stacked twilight bands, so the terminator fades.
      {
        id: "day",
        type: "fill",
        source: "night",
        filter: ["==", ["get", "kind"], "day"],
        paint: { "fill-color": c.day, "fill-opacity": 0.12, "fill-antialias": false },
      },
      {
        id: "night",
        type: "fill",
        source: "night",
        filter: ["==", ["get", "kind"], "night"],
        paint: { "fill-color": c.night, "fill-opacity": 0.22, "fill-antialias": false },
      },
      {
        id: "city-glow",
        type: "circle",
        source: "lights",
        paint: {
          "circle-color": c.cityGlow,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 3, 4, 6, 7, 10],
          "circle-blur": 1,
          "circle-opacity": ["*", 0.35, ["get", "glow"]],
          "circle-pitch-alignment": "map",
        },
      },
      {
        id: "city-light",
        type: "circle",
        source: "lights",
        paint: {
          "circle-color": c.cityLight,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, 0.9, 4, 1.6, 7, 2.4],
          "circle-blur": 0.4,
          "circle-opacity": ["*", 0.9, ["get", "glow"]],
          "circle-pitch-alignment": "map",
        },
      },
      {
        id: "route-glow",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round" },
        paint: { "line-color": c.threadGlow, "line-width": 7, "line-blur": 5, "line-opacity": 0.55 },
      },
      {
        id: "route",
        type: "line",
        source: "routes",
        layout: { "line-cap": "round" },
        paint: { "line-color": c.thread, "line-width": 2.2, "line-dasharray": [2.4, 1.6] },
      },
    ],
  };
}
