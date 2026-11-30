import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import type { LatLng, MapController, MapMarker, Place } from "@/contracts";
import { routesGeoJSON, zoomFor } from "./style";

type MapLib = typeof import("maplibre-gl");

const KIND_RANK: Record<Place["kind"], number> = {
  city: 6,
  town: 5,
  landmark: 5,
  sea: 4,
  mountains: 3,
  region: 2,
  district: 1,
};

interface LabelBox {
  id: string;
  priority: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Ids of labels to hide so that no two visible labels overlap. Higher priority wins. Pure. */
export function labelsToHide(boxes: LabelBox[], gap = 3): Set<string> {
  const hidden = new Set<string>();
  const kept: LabelBox[] = [];
  for (const b of [...boxes].sort((a, c) => c.priority - a.priority)) {
    const clash = kept.some(
      (k) => b.left < k.right + gap && k.left < b.right + gap && b.top < k.bottom + gap && k.top < b.bottom + gap,
    );
    if (clash) hidden.add(b.id);
    else kept.push(b);
  }
  return hidden;
}

export interface ControllerOptions {
  /** Called when the user selects a found place on the map. */
  onSelect?: (place: Place) => void;
  reducedMotion?: () => boolean;
}

/** MapController over a MapLibre map, with HTML markers (no glyph server needed). */
export function createMapLibreController(
  lib: MapLib,
  map: MapLibreMap,
  options: ControllerOptions = {},
): MapController {
  const markers = new Map<string, { marker: Marker; el: HTMLButtonElement; place: Place }>();
  const reduced = () => options.reducedMotion?.() ?? false;

  // Hide labels that would overlap a more important one at the current zoom.
  let declutterFrame = 0;
  const declutter = () => {
    cancelAnimationFrame(declutterFrame);
    declutterFrame = requestAnimationFrame(() => {
      const boxes: LabelBox[] = [];
      const zoom = map.getZoom();
      for (const { el, place } of markers.values()) {
        const state = el.dataset.state;
        // London districts only make sense once you are close to London.
        el.dataset.far = place.kind === "district" && state !== "active" && zoom < 7.5 ? "1" : "0";
        if (state === "ghost" || el.dataset.far === "1") continue;
        const label = el.querySelector<HTMLElement>(".atlas-label");
        const seal = el.querySelector<HTMLElement>(".atlas-seal");
        if (!label || !seal) continue;
        for (const part of [label, seal]) {
          const r = part.getBoundingClientRect();
          boxes.push({
            id: part === label ? place.id : `${place.id}#seal`,
            // A place's seal beats its own label; a town's label beats a region's seal.
            // The active place wins over everything.
            priority: (state === "active" ? 100 : 0) + KIND_RANK[place.kind] * 10 + (part === seal ? 5 : 0),
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
          });
        }
      }
      const hide = labelsToHide(boxes);
      for (const { el, place } of markers.values()) el.dataset.label = hide.has(place.id) ? "hidden" : "shown";
    });
  };
  map.on("moveend", declutter);
  map.on("zoomend", declutter);

  const makeElement = (place: Place) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "atlas-marker";
    el.innerHTML = `<span class="atlas-seal" aria-hidden="true"></span><span class="atlas-label"></span>`;
    (el.querySelector(".atlas-label") as HTMLElement).textContent = place.name;
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (el.dataset.state !== "ghost") options.onSelect?.(place);
    });
    return el;
  };

  return {
    flyTo(place: Place) {
      return new Promise<void>((resolve) => {
        const target = {
          center: [place.location.lng, place.location.lat] as [number, number],
          zoom: zoomFor(place.kind),
        };
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          resolve();
        };
        map.once("moveend", finish);
        // Never hang the journey if the event is lost.
        setTimeout(finish, 4500);
        if (reduced()) map.jumpTo(target);
        else map.flyTo({ ...target, duration: 2400, curve: 1.5, essential: true });
      });
    },

    setMarkers(next: MapMarker[]) {
      const wanted = new Set(next.map((m) => m.place.id));
      for (const [id, entry] of markers) {
        if (!wanted.has(id)) {
          entry.marker.remove();
          markers.delete(id);
        }
      }
      for (const { place, state } of next) {
        let entry = markers.get(place.id);
        if (!entry) {
          const el = makeElement(place);
          const marker = new lib.Marker({ element: el, anchor: "center" })
            .setLngLat([place.location.lng, place.location.lat])
            .addTo(map);
          entry = { marker, el, place };
          markers.set(place.id, entry);
        }
        const { el } = entry;
        el.dataset.state = state;
        el.tabIndex = state === "ghost" ? -1 : 0;
        el.setAttribute("aria-hidden", state === "ghost" ? "true" : "false");
        el.setAttribute("aria-label", state === "ghost" ? "" : `Show ${place.name}`);
        el.style.zIndex = state === "active" ? "3" : state === "found" ? "2" : "1";
      }
      declutter();
    },

    showRoutes(routes: Place[][]) {
      const source = map.getSource("routes") as { setData?: (d: unknown) => void } | undefined;
      source?.setData?.(routesGeoJSON(routes));
    },

    fitTo(places: Place[]) {
      if (places.length === 0) return;
      if (places.length === 1) {
        map.jumpTo({ center: [places[0].location.lng, places[0].location.lat], zoom: zoomFor(places[0].kind) - 1 });
        return;
      }
      const bounds = new lib.LngLatBounds();
      for (const p of places) bounds.extend([p.location.lng, p.location.lat]);
      map.fitBounds(bounds, { padding: 70, maxZoom: 6.5, duration: reduced() ? 0 : 1400 });
    },

    project(location: LatLng) {
      const p = map.project([location.lng, location.lat]);
      return Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: p.x, y: p.y } : null;
    },

    onViewChange(listener: () => void) {
      map.on("move", listener);
      map.on("resize", listener);
      return () => {
        map.off("move", listener);
        map.off("resize", listener);
      };
    },

    clear() {
      for (const { marker } of markers.values()) marker.remove();
      markers.clear();
      this.showRoutes([]);
    },
  };
}
