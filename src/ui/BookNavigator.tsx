"use client";

import { useState } from "react";
import type { Place } from "@/contracts";
import { pageRanges, type PageRead, type PlaceInBook } from "@/journey";
import { ChevronIcon } from "./icons";

interface Props {
  /** "pager" = page controls and spine; "index" = the list of places. */
  part: "pager" | "index";
  pages: PageRead[];
  pageIndex: number;
  index: PlaceInBook[];
  activePlaceId: string | null;
  onGo: (pageIndex: number) => void;
  onPlace: (place: Place, pageIndex: number) => void;
}

/** Page index of the next (dir 1) or previous (dir -1) page that names a place. */
export function nextPageWithPlaces(
  pages: PageRead[],
  from: number,
  dir: 1 | -1,
): number | null {
  for (let i = from + dir; i >= 0 && i < pages.length; i += dir)
    if (pages[i].matches.length > 0) return i;
  return null;
}

/** Pager, page spine and the index of places of a whole-book reading. */
export default function BookNavigator({
  part,
  pages,
  pageIndex,
  index,
  activePlaceId,
  onGo,
  onPlace,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const page = pages[pageIndex];
  const maxPlaces = Math.max(
    1,
    ...pages.map((p) => new Set(p.matches.map((m) => m.place.id)).size),
  );
  const prevWith = nextPageWithPlaces(pages, pageIndex, -1);
  const nextWith = nextPageWithPlaces(pages, pageIndex, 1);

  const go = (i: number) => onGo(Math.max(0, Math.min(pages.length - 1, i)));

  if (part === "pager") {
    return (
      <div className="flex flex-col gap-3">
        {/* Pager */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-quill !min-h-10 !px-2.5"
            onClick={() => go(pageIndex - 1)}
            disabled={pageIndex === 0}
            aria-label="Previous page"
          >
            <ChevronIcon dir="left" />
          </button>
          <label className="flex items-center gap-2 font-display text-lg text-sepia">
            Page
            <input
              type="text"
              inputMode="numeric"
              className="w-16 rounded-md border border-sepia/30 bg-parchment/70 px-2 py-1 text-center font-serif text-lg [font-variant-numeric:lining-nums] focus:border-blood focus:outline-none"
              value={draft ?? String(page?.number ?? 1)}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
              onBlur={() => {
                if (draft)
                  go(
                    pages.findIndex((p) => p.number >= Number(draft)) === -1
                      ? pages.length - 1
                      : pages.findIndex((p) => p.number >= Number(draft)),
                  );
                setDraft(null);
              }}
              onKeyDown={(e) =>
                e.key === "Enter" && (e.target as HTMLInputElement).blur()
              }
              aria-label="Go to page"
            />
            <span className="font-serif text-base text-sepia-2 [font-variant-numeric:lining-nums]">
              of {pages.length}
            </span>
          </label>
          <button
            type="button"
            className="btn-quill !min-h-10 !px-2.5"
            onClick={() => go(pageIndex + 1)}
            disabled={pageIndex >= pages.length - 1}
            aria-label="Next page"
          >
            <ChevronIcon />
          </button>
          <span className="ml-auto hidden items-center gap-1 text-sm text-sepia-2 lg:flex">
            <kbd className="rounded border border-sepia/30 px-1 py-0.5" aria-label="Left arrow">
              <ChevronIcon dir="left" size={12} />
            </kbd>
            <kbd className="rounded border border-sepia/30 px-1 py-0.5" aria-label="Right arrow">
              <ChevronIcon size={12} />
            </kbd>
            turn pages
          </span>
        </div>

        {/* Spine: one bar per page; taller and redder with more places. Flanked by "previous/next page with places". */}
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            className="btn-quill !min-h-12 !px-2"
            onClick={() => prevWith !== null && go(prevWith)}
            disabled={prevWith === null}
            aria-label="Previous page with places"
            title="Previous page with places"
          >
            <ChevronIcon dir="left" size={18} />
          </button>
          <div
            className="relative h-12 flex-1 cursor-pointer select-none rounded-md border border-sepia/20 bg-sepia/5 px-1"
            aria-hidden="true"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              go(Math.floor(((e.clientX - r.left) / r.width) * pages.length));
            }}
            title="Every page of the book. Click to open a page."
          >
            <div className="flex h-full items-end gap-px">
              {pages.map((p, i) => {
                const n = new Set(p.matches.map((m) => m.place.id)).size;
                const active = i === pageIndex;
                return (
                  <span
                    key={p.number}
                    className={`min-w-0 flex-1 rounded-t-[1px] ${active ? "bg-ember" : n ? "bg-thread" : "bg-sepia/15"}`}
                    style={{
                      height: active
                        ? "100%"
                        : n
                          ? `${30 + (70 * n) / maxPlaces}%`
                          : "14%",
                      opacity: n || active ? 1 : 0.8,
                    }}
                  />
                );
              })}
            </div>
          </div>
          <button
            type="button"
            className="btn-quill !min-h-12 !px-2"
            onClick={() => nextWith !== null && go(nextWith)}
            disabled={nextWith === null}
            aria-label="Next page with places"
            title="Next page with places"
          >
            <ChevronIcon size={18} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Index of places */}
      <details
        className="group rounded-lg border border-sepia/20 bg-parchment-2/50 p-3 open:bg-parchment-2/70"
        open
      >
        <summary className="cursor-pointer list-none font-display text-lg text-sepia">
          Places in this book{" "}
          <span className="font-serif text-base text-sepia-2 [font-variant-numeric:lining-nums]">
            ({index.length})
          </span>
          <span className="float-right font-caps text-xs tracking-wider text-sepia-2 group-open:hidden">
            Show
          </span>
        </summary>
        <ul className="mt-3 grid max-h-64 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
          {index.map((e) => {
            const active = e.place.id === activePlaceId;
            const here = e.pageIndexes.includes(pageIndex);
            return (
              <li key={e.place.id}>
                <button
                  type="button"
                  onClick={() =>
                    onPlace(e.place, here ? pageIndex : e.pageIndexes[0])
                  }
                  aria-pressed={active}
                  className={`flex w-full items-baseline justify-between gap-2 rounded-md px-2 py-1 text-left transition ${
                    active
                      ? "bg-thread text-[#fff4e6]"
                      : here
                        ? "bg-blood/10 text-sepia hover:bg-blood/15"
                        : "text-sepia hover:bg-sepia/10"
                  }`}
                >
                  <span className="truncate font-display text-[1.02rem]">
                    {e.place.name}
                  </span>
                  <span
                    className={`shrink-0 font-serif text-sm [font-variant-numeric:lining-nums] ${active ? "text-[#fff4e6]/85" : "text-sepia-2"}`}
                  >
                    p.{" "}
                    {pageRanges(
                      e.pageIndexes.map((i) => pages[i].number),
                      3,
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
