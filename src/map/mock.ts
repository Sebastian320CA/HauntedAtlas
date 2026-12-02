import type { MapController, MapMarker, Place } from "@/contracts";

export interface MockMapController extends MapController {
  /** Recorded calls, for tests and for UI development without a real map. */
  readonly calls: string[];
  readonly markers: MapMarker[];
}

export function createMockMapController(): MockMapController {
  const calls: string[] = [];
  const markers: MapMarker[] = [];
  return {
    calls,
    markers,
    async flyTo(place: Place) {
      calls.push(`flyTo:${place.id}`);
    },
    setMarkers(next) {
      markers.splice(0, markers.length, ...next);
      calls.push(`setMarkers:${next.length}`);
    },
    showRoutes(routes) {
      calls.push(`showRoutes:${routes.map((r) => r.map((p) => p.id).join(">")).join("|")}`);
    },
    fitTo(places) {
      calls.push(`fitTo:${places.length}`);
    },
    showView(view) {
      calls.push(`showView:${view.center.join(",")}@${view.zoom}`);
    },
    project() {
      return { x: 0, y: 0 };
    },
    onViewChange() {
      return () => {};
    },
    clear() {
      calls.push("clear");
    },
  };
}
