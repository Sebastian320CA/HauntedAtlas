import type { Place } from "@/contracts";

/** The place as the reader should see it: Spanish name and note when the interface is in Spanish. Pure. */
export function localizePlace(place: Place, lang: "en" | "es"): Place {
  if (lang !== "es") return place;
  const note = place.noteEs ?? (place.note ? localizeGazetteerNote(place.note) : undefined);
  if (!place.nameEs && note === place.note) return place;
  return { ...place, name: place.nameEs ?? place.name, note };
}

/** "Capital · Colombia" / "City · Peru" / "Country" in Spanish. Pure. */
export function localizeGazetteerNote(note: string): string {
  return note.replace(/^City · /, "Ciudad · ").replace(/^Country$/, "País");
}
