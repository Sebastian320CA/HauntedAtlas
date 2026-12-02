"use client";

import { useEffect, useRef, useState } from "react";
import type { LatLng, MapController, Place } from "@/contracts";
import { useI18n } from "@/i18n";
import { createMapLibreController } from "./maplibre";
import { buildStyle } from "./style";
import { cityLightsGeoJSON, nightGeoJSON, utcClock } from "./sun";

interface Props {
  onReady: (controller: MapController, container: HTMLElement) => void;
  onSelect: (place: Place) => void;
  /** Cities that light up on the night side. */
  cityLights?: LatLng[];
  className?: string;
}

/** How often day and night are redrawn. The terminator moves about 0.25° a minute. */
const SUN_REFRESH_MS = 60000;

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
export default function AtlasMap({ onReady, onSelect, cityLights, className }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<Failure>(null);
  const [clock, setClock] = useState<string | null>(null);
  const { t } = useI18n();
  const callbacks = useRef({ onReady, onSelect });
  const lights = useRef(cityLights ?? []);

  useEffect(() => {
    callbacks.current = { onReady, onSelect };
  }, [onReady, onSelect]);

  useEffect(() => {
    let cancelled = false;
    let map: import("maplibre-gl").Map | undefined;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let sunTimer: ReturnType<typeof setInterval> | undefined;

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
          // Day and night as they are right now, redrawn every minute.
          const drawSun = () => {
            if (cancelled) return;
            const now = new Date();
            (m.getSource("night") as { setData?: (d: unknown) => void } | undefined)?.setData?.(nightGeoJSON(now));
            (m.getSource("lights") as { setData?: (d: unknown) => void } | undefined)?.setData?.(cityLightsGeoJSON(now, lights.current));
            setClock(utcClock(now));
          };
          drawSun();
          sunTimer = setInterval(drawSun, SUN_REFRESH_MS);
        });
      } catch (error) {
        console.error("The map could not start", error);
        if (!cancelled) setFailed(/webgl/i.test(String((error as Error)?.message)) ? "webgl" : "load");
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(sunTimer);
      map?.remove();
    };
  }, []);

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      {/* MapLibre's own CSS sets position: relative on this element, so size it explicitly. */}
      <div ref={container} className="h-full w-full" aria-label={t("atlas.mapLabel")} role="region" />
      <div className="atlas-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
      {clock && !failed && (
        <p className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-1.5 font-caps text-[0.78rem] tracking-[0.1em] text-mist/90" aria-hidden="true">
          <span className="inline-block h-2 w-2 rounded-full bg-gradient-to-r from-[#e0893a] from-50% to-[#1c2530] to-50% ring-1 ring-gold/50" />
          {t("atlas.dayNight", { time: clock })}
        </p>
      )}
      {failed && (
        <div className="absolute inset-0 z-10 grid place-items-center bg-ink/70 p-6 text-center" role="alert">
          <div className="max-w-md">
            <p className="font-display text-2xl text-parchment">
              {failed === "webgl" ? t("atlas.noWebglTitle") : t("atlas.loadFailTitle")}
            </p>
            <p className="mt-2 text-[1.02rem] leading-relaxed text-mist">
              {failed === "webgl" ? t("atlas.noWebglText") : t("atlas.loadFailText")}
            </p>
            <button type="button" className="btn-night mt-4" onClick={() => window.location.reload()}>
              {t("atlas.reload")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
