"use client";

import { useEffect, useRef, useState } from "react";
import type { MapController, Place } from "@/contracts";
import { createMapLibreController } from "./maplibre";
import { buildStyle } from "./style";

interface Props {
  onReady: (controller: MapController, container: HTMLElement) => void;
  onSelect: (place: Place) => void;
  className?: string;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** The night atlas. Loads MapLibre only in the browser, from bundled data. */
export default function AtlasMap({ onReady, onSelect, className }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const callbacks = useRef({ onReady, onSelect });

  useEffect(() => {
    callbacks.current = { onReady, onSelect };
  }, [onReady, onSelect]);

  useEffect(() => {
    let cancelled = false;
    let map: import("maplibre-gl").Map | undefined;

    (async () => {
      try {
        const lib = await import("maplibre-gl");
        if (cancelled || !container.current) return;
        lib.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
        map = new lib.Map({
          container: container.current,
          style: buildStyle("/geo"),
          center: [16, 47],
          zoom: 3.3,
          minZoom: 1.5,
          maxZoom: 11,
          attributionControl: { compact: true, customAttribution: "Natural Earth" },
          dragRotate: false,
          pitchWithRotate: false,
          renderWorldCopies: false,
          fadeDuration: 0,
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new lib.NavigationControl({ showCompass: false }), "bottom-right");
        const m = map;
        map.once("load", () => {
          if (cancelled || !container.current) return;
          const controller = createMapLibreController(lib, m, {
            onSelect: (p) => callbacks.current.onSelect(p),
            reducedMotion: prefersReducedMotion,
          });
          callbacks.current.onReady(controller, container.current);
        });
      } catch (error) {
        console.error("The map could not start", error);
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      {/* MapLibre's own CSS sets position: relative on this element, so size it explicitly. */}
      <div ref={container} className="h-full w-full" aria-label="Map of the places in the book" role="region" />
      <div className="atlas-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
      {failed && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <p className="max-w-sm font-display text-lg text-parchment">
            This browser cannot draw the map (WebGL is off). The places are still listed on the page.
          </p>
        </div>
      )}
    </div>
  );
}
