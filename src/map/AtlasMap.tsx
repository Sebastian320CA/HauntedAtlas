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

/** True when the browser can create a WebGL context (MapLibre needs WebGL 2 or 1). */
function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    const ok = !!gl;
    (gl as WebGLRenderingContext | null)?.getExtension("WEBGL_lose_context")?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

type Failure = "webgl" | "load" | null;

/** How long the map may take to load its data before we explain what is wrong. */
const LOAD_TIMEOUT_MS = 15000;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** The night atlas. Loads MapLibre only in the browser, from bundled data. */
export default function AtlasMap({ onReady, onSelect, className }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<Failure>(null);
  const callbacks = useRef({ onReady, onSelect });

  useEffect(() => {
    callbacks.current = { onReady, onSelect };
  }, [onReady, onSelect]);

  useEffect(() => {
    let cancelled = false;
    let map: import("maplibre-gl").Map | undefined;

    let timer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      try {
        if (!webglAvailable()) {
          if (!cancelled) setFailed("webgl");
          return;
        }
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
        let loaded = false;
        timer = setTimeout(() => {
          if (!loaded && !cancelled) setFailed("load");
        }, LOAD_TIMEOUT_MS);
        // WebGL problems after creation (lost or refused context) arrive as events, not exceptions.
        m.on("webglcontextlost", () => {
          if (!cancelled) setFailed("webgl");
        });
        m.on("error", (e) => {
          console.error("Map error", e?.error ?? e);
          if (!cancelled && /webgl/i.test(String(e?.error?.message ?? ""))) setFailed("webgl");
        });
        map.once("load", () => {
          loaded = true;
          clearTimeout(timer);
          if (cancelled || !container.current) return;
          const controller = createMapLibreController(lib, m, {
            onSelect: (p) => callbacks.current.onSelect(p),
            reducedMotion: prefersReducedMotion,
          });
          callbacks.current.onReady(controller, container.current);
        });
      } catch (error) {
        console.error("The map could not start", error);
        if (!cancelled) setFailed(/webgl/i.test(String((error as Error)?.message)) ? "webgl" : "load");
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      map?.remove();
    };
  }, []);

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      {/* MapLibre's own CSS sets position: relative on this element, so size it explicitly. */}
      <div ref={container} className="h-full w-full" aria-label="Map of the places in the book" role="region" />
      <div className="atlas-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
      {failed && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-ink/70 p-6 text-center" role="alert">
          <div className="max-w-md">
            <p className="font-display text-2xl text-parchment">
              {failed === "webgl" ? "This browser cannot draw the globe" : "The globe did not load"}
            </p>
            <p className="mt-2 text-[1.02rem] leading-relaxed text-mist">
              {failed === "webgl"
                ? "The globe needs WebGL, which is turned off or blocked in this browser. Turn on hardware acceleration in the browser settings (in Chrome: Settings, System, Use graphics acceleration when available), then reload. Reading pages still works, and the places are listed on the page."
                : "Its map data or worker could not be loaded. Reload the page. When running the app locally, start it with the npm dev or build script, which copies the files the map needs."}
            </p>
            <button type="button" className="btn-night mt-4" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
