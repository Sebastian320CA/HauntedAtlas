import type { Place } from "@/contracts";

const KIND: Record<Place["kind"], string> = {
  city: "City",
  town: "Town",
  district: "District of London",
  region: "Region",
  mountains: "Mountain range",
  sea: "Sea route",
  landmark: "Landmark",
};

const roman = (n: number) => {
  const table: [number, string][] = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of table) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
};

/** What the reader should know about the active place. */
export default function PlaceCard({ place, pages }: { place: Place; pages?: string }) {
  const kind = place.bookId === "any" ? place.note ?? "City" : KIND[place.kind];
  return (
    <article className="rounded-lg border border-sepia/25 border-l-4 border-l-thread/80 bg-parchment-2/70 p-5" aria-live="polite">
      <p className="font-caps text-xs tracking-[0.14em] text-sepia-2">
        {kind}
        {place.chapter ? ` · first in Chapter ${roman(place.chapter)}` : ""}
        {pages ? ` · pages ${pages}` : ""}
      </p>
      <h3 className="mt-1 font-display text-[1.7rem] leading-tight text-sepia">{place.name}</h3>
      {(place.fictional || place.approximate) && (
        <p className="mt-2 flex flex-wrap gap-2">
          {place.fictional && (
            <span className="rounded-full border border-blood/40 bg-blood/10 px-2.5 py-0.5 font-caps text-xs tracking-wider text-blood">
              Fictional place
            </span>
          )}
          {place.approximate && (
            <span className="rounded-full border border-sepia/30 px-2.5 py-0.5 font-caps text-xs tracking-wider text-sepia-2">
              Approximate location
            </span>
          )}
        </p>
      )}
      {place.note && place.bookId !== "any" && <p className="mt-3 text-[1.05rem] text-sepia/90">{place.note}</p>}
      {place.firstQuote && (
        <blockquote className="mt-3 border-l-2 border-thread/70 pl-3 font-serif text-[1.02rem] italic leading-relaxed text-sepia/85">
          “{place.firstQuote}”
        </blockquote>
      )}
    </article>
  );
}
