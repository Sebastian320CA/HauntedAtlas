"use client";

import { useEffect, useState } from "react";
import type { MapController, Place } from "@/contracts";

interface Props {
  map: MapController | null;
  mapElement: HTMLElement | null;
  place: Place | null;
}

interface Geometry {
  placeId: string;
  thread: string;
  crosses: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
}

type Pt = { x: number; y: number };

const bezier = (p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt => {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
};

type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

/**
 * Computes the thread from a word on the page to a point on the map. Pure.
 * The thread leaves through the edge of the map that faces the word, level with
 * the word, so it never covers the text of the page.
 */
export function stitchGeometry(word: Box, target: Pt, mapBox: Box): Omit<Geometry, "placeId"> {
  const center = { x: word.left + word.width / 2, y: word.top + word.height / 2 };
  let start: Pt;
  let c1: Pt;
  let c2: Pt;
  if (mapBox.left >= word.right - 1 || mapBox.right <= word.left + 1) {
    // Map beside the page (desktop).
    const edge = mapBox.left >= word.right - 1 ? mapBox.left : mapBox.right;
    start = { x: edge, y: Math.min(Math.max(center.y, mapBox.top + 4), mapBox.bottom - 4) };
    const span = target.x - start.x;
    const sag = Math.min(120, Math.abs(span) * 0.18);
    c1 = { x: start.x + span * 0.45, y: start.y + sag };
    c2 = { x: target.x - span * 0.45, y: target.y + sag };
  } else {
    // Map above or below the page (phone).
    const edge = mapBox.bottom <= word.top + 1 ? mapBox.bottom : mapBox.top;
    start = { x: Math.min(Math.max(center.x, mapBox.left + 4), mapBox.right - 4), y: edge };
    const span = target.y - start.y;
    const sway = Math.min(90, Math.abs(span) * 0.2);
    c1 = { x: start.x + sway, y: start.y + span * 0.45 };
    c2 = { x: target.x + sway, y: target.y - span * 0.45 };
  }
  const thread = `M${start.x},${start.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${target.x},${target.y}`;

  // Cross-stitches along the thread.
  const length = Math.hypot(target.x - start.x, target.y - start.y);
  const count = Math.max(2, Math.floor(length / 34));
  let crosses = "";
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const p = bezier(start, c1, c2, target, t);
    const q = bezier(start, c1, c2, target, Math.min(1, t + 0.01));
    const angle = Math.atan2(q.y - p.y, q.x - p.x);
    for (const a of [angle + Math.PI / 4, angle - Math.PI / 4]) {
      const ox = Math.cos(a) * 5;
      const oy = Math.sin(a) * 5;
      crosses += `M${(p.x - ox).toFixed(1)},${(p.y - oy).toFixed(1)} L${(p.x + ox).toFixed(1)},${(p.y + oy).toFixed(1)} `;
    }
  }
  return { thread, crosses, start, end: target };
}

/**
 * The signature element: a red thread sewn from the highlighted word on the page
 * to its place on the map. Follows scrolling, resizing and map movement.
 */
export default function StitchOverlay({ map, mapElement, place }: Props) {
  const [geometry, setGeometry] = useState<Geometry | null>(null);

  useEffect(() => {
    if (!map || !mapElement || !place) return;
    let frame = 0;
    let last = "";
    const update = () => {
      frame = requestAnimationFrame(update);
      const word = document.querySelector<HTMLElement>("[data-stitch-from]");
      const point = map.project(place.location);
      const box = mapElement.getBoundingClientRect();
      if (!word || !point) return void (last !== "none" && ((last = "none"), setGeometry(null)));
      const target = { x: box.left + point.x, y: box.top + point.y };
      const wordBox = word.getBoundingClientRect();
      const panel = word.closest("[data-panel]")?.getBoundingClientRect();
      const viewport = { top: 0, bottom: window.innerHeight };
      const top = Math.max(panel?.top ?? viewport.top, viewport.top);
      const bottom = Math.min(panel?.bottom ?? viewport.bottom, viewport.bottom);
      const visible =
        target.x >= box.left && target.x <= box.right && target.y >= box.top && target.y <= box.bottom &&
        wordBox.bottom > top && wordBox.top < bottom && wordBox.width > 0;
      if (!visible) return void (last !== "none" && ((last = "none"), setGeometry(null)));
      const g = stitchGeometry(wordBox, target, box);
      if (g.thread !== last) {
        last = g.thread;
        setGeometry({ ...g, placeId: place.id });
      }
    };
    update();
    return () => cancelAnimationFrame(frame);
  }, [map, mapElement, place]);

  // Geometry from a previous place is never drawn.
  if (!geometry || !place || !map || !mapElement || geometry.placeId !== place.id) return null;
  return (
    <svg className="pointer-events-none fixed inset-0 z-40 h-full w-full" aria-hidden="true">
      <defs>
        <filter id="thread-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <g key={place.id}>
        <path d={geometry.thread} fill="none" stroke="#7d1712" strokeWidth="6" opacity="0.55" filter="url(#thread-glow)" />
        <path d={geometry.thread} fill="none" stroke="#c8372d" strokeWidth="2.4" pathLength={1} className="stitch-draw" strokeLinecap="round" />
        <path d={geometry.thread} fill="none" stroke="#f3d3ae" strokeWidth="1" strokeDasharray="7 5" className="stitch-thread stitch-fade" opacity="0.7" />
        <path d={geometry.crosses} fill="none" stroke="#e7b48a" strokeWidth="1.5" strokeLinecap="round" className="stitch-fade" />
        <circle cx={geometry.start.x} cy={geometry.start.y} r="3.6" fill="#c8372d" stroke="#f3d3ae" strokeWidth="1" />
        <circle cx={geometry.end.x} cy={geometry.end.y} r="16" fill="none" stroke="#e0893a" strokeWidth="1.6" className="stitch-ring" />
      </g>
    </svg>
  );
}
