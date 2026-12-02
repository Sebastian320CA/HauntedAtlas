import type { Journey, Place, PlaceMatch } from "@/contracts";

/** One page of a reading (a photo is a reading of one page; a PDF has many). */
export interface PageRead {
  /** 1-based page number as printed in the PDF viewer. */
  number: number;
  text: string;
  matches: PlaceMatch[];
  /** 0 to 1. 1 for text taken from the PDF's own text layer. */
  confidence: number;
  /** How the text was obtained. */
  method: "text" | "ocr";
}

export interface TourStep {
  /** Index of the page (in the reading) where this step happens. */
  pageIndex: number;
  place: Place;
  /** Index of the match in the page's match list (used to find the highlighted word). */
  matchIndex: number;
  matchedText: string;
  start: number;
  end: number;
  /** The sentence that contains the place, ready to be read aloud. */
  sentence: string;
}

const isBoundary = (text: string, i: number) => {
  const ch = text[i];
  if (ch === "\n" && text[i + 1] === "\n") return true;
  if (ch !== "." && ch !== "!" && ch !== "?") return false;
  const next = text[i + 1];
  if (next !== undefined && !/[\s"'”’)]/.test(next)) return false;
  if (ch !== ".") return true;
  // "P. M.", "Mr.", "St." are not the end of a sentence.
  const word = text.slice(Math.max(0, i - 4), i).split(/\s/).pop() ?? "";
  return !/^(Mr|Mrs|Dr|St|Mem|[A-Z])$/.test(word.replace(/[^A-Za-z]/g, ""));
};

/** The sentence around text[start, end), trimmed. Always contains the range. */
export function sentenceAround(text: string, start: number, end: number): { start: number; end: number; text: string } {
  const s0 = Math.max(0, Math.min(start, text.length));
  const e0 = Math.max(s0, Math.min(end, text.length));
  let a = s0;
  while (a > 0 && !isBoundary(text, a - 1)) a--;
  let b = e0;
  while (b < text.length && !isBoundary(text, b)) b++;
  b = Math.min(text.length, b + 1);
  // Do not run wild on text without punctuation.
  if (s0 - a > 400) a = Math.max(0, text.lastIndexOf(" ", s0 - 300) + 1);
  if (b - e0 > 400) b = Math.min(text.length, Math.max(e0, text.indexOf(" ", e0 + 300)));
  while (a < s0 && /\s/.test(text[a])) a++;
  while (b > e0 && /\s/.test(text[b - 1])) b--;
  return { start: a, end: b, text: text.slice(a, b) };
}

/** One step per place, in reading order, at its first mention on the page. */
export function buildTour(text: string, matches: PlaceMatch[], pageIndex = 0): TourStep[] {
  const seen = new Set<string>();
  const steps: TourStep[] = [];
  matches.forEach((m, matchIndex) => {
    if (seen.has(m.place.id)) return;
    seen.add(m.place.id);
    steps.push({
      pageIndex,
      place: m.place,
      matchIndex,
      matchedText: m.matchedText,
      start: m.start,
      end: m.end,
      sentence: sentenceAround(text, m.start, m.end).text,
    });
  });
  return steps;
}

/** One step per place across a whole book, at its first mention, in page order. */
export function buildBookTour(pages: PageRead[]): TourStep[] {
  const seen = new Set<string>();
  const steps: TourStep[] = [];
  pages.forEach((page, pageIndex) => {
    for (const step of buildTour(page.text, page.matches, pageIndex)) {
      if (seen.has(step.place.id)) continue;
      seen.add(step.place.id);
      steps.push(step);
    }
  });
  return steps;
}

export interface PlaceInBook {
  place: Place;
  /** Page indexes (into the reading) that mention the place, in order, without repeats. */
  pageIndexes: number[];
  mentions: number;
}

/** Every place of a reading with the pages that mention it, in order of first mention. */
export function indexPlaces(pages: PageRead[]): PlaceInBook[] {
  const byId = new Map<string, PlaceInBook>();
  pages.forEach((page, pageIndex) => {
    for (const m of page.matches) {
      let entry = byId.get(m.place.id);
      if (!entry) {
        entry = { place: m.place, pageIndexes: [], mentions: 0 };
        byId.set(m.place.id, entry);
      }
      entry.mentions++;
      if (entry.pageIndexes.at(-1) !== pageIndex) entry.pageIndexes.push(pageIndex);
    }
  });
  return [...byId.values()];
}

/** Compact page list for display: [1,2,3,7,9,10] -> "1-3, 7, 9-10". Uses printed page numbers. */
export function pageRanges(numbers: number[], limit = 6): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const ranges: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    ranges.push(i === j ? `${sorted[i]}` : `${sorted[i]}-${sorted[j]}`);
    i = j;
  }
  return ranges.length > limit ? `${ranges.slice(0, limit).join(", ")}…` : ranges.join(", ");
}

/** For each journey, the found stops in travel order. Only routes with 2+ stops. */
export function routesFor(journeys: Journey[], foundIds: ReadonlySet<string>, placesById: ReadonlyMap<string, Place>): Place[][] {
  const routes: Place[][] = [];
  for (const j of journeys) {
    const stops = j.stops.filter((id) => foundIds.has(id)).map((id) => placesById.get(id)).filter((p): p is Place => !!p);
    if (stops.length >= 2) routes.push(stops);
  }
  return routes;
}

/** Text for the voice: no italics markers, dashes as pauses, tidy spaces. */
export function speakable(sentence: string): string {
  return sentence
    .replace(/[_*]/g, "")
    .replace(/([.!?;:,])\s*(—|--)\s*/g, "$1 ")
    .replace(/\s*(—|--)\s*/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/^[,\s]+/, "")
    .trim();
}

/** How long to pause on a step when there is no voice: about 3.6 words per second. */
export function readingTime(sentence: string): number {
  const words = sentence.split(/\s+/).filter(Boolean).length;
  return Math.min(7000, Math.max(2500, words * 280));
}
