import type { PlaceMatch } from "@/contracts";
import { sentenceAround } from "@/journey";

/** One sentence of a page, with the matches (indexes into the page's match list) inside it. */
export interface PageSentence {
  start: number;
  end: number;
  text: string;
  matchIndexes: number[];
}

/** Splits a page into sentences in reading order. Pure; safe for any input. */
export function pageSentences(text: string, matches: readonly PlaceMatch[]): PageSentence[] {
  const out: PageSentence[] = [];
  let pos = 0;
  while (pos < text.length) {
    if (/\s/.test(text[pos])) {
      pos++;
      continue;
    }
    const s = sentenceAround(text, pos, pos + 1);
    const end = Math.max(s.end, pos + 1);
    const start = Math.min(s.start, pos);
    const body = text.slice(start, end).trim();
    if (body) {
      const matchIndexes: number[] = [];
      matches.forEach((m, i) => {
        if (m.start >= start && m.start < end) matchIndexes.push(i);
      });
      out.push({ start, end, text: body, matchIndexes });
    }
    pos = end;
  }
  return out;
}

/** One illustration: made before (by `scripts/illustrate-book.mjs`) and saved next to the book. */
export interface Illustration {
  /** Printed page number (1-based, as the page list of the reading). */
  page: number;
  /** Start of the passage the picture shows, to pick the right picture when a page has several. */
  anchor?: string;
  /** File name inside `public/illustrations/<book id>/`. */
  image: string;
  /** Short description, used as the picture's alternative text. */
  alt?: string;
}

export interface IllustrationManifest {
  bookId: string;
  style?: string;
  scenes: Illustration[];
}

/** Validates the JSON of a manifest. Returns null for anything that is not one. */
export function parseManifest(json: unknown): IllustrationManifest | null {
  if (!json || typeof json !== "object") return null;
  const raw = json as { bookId?: unknown; style?: unknown; scenes?: unknown };
  if (typeof raw.bookId !== "string" || !Array.isArray(raw.scenes)) return null;
  const scenes: Illustration[] = [];
  for (const s of raw.scenes) {
    if (!s || typeof s !== "object") continue;
    const { page, anchor, image, alt } = s as Record<string, unknown>;
    if (typeof page !== "number" || !Number.isFinite(page) || typeof image !== "string" || !/^[\w.-]+$/.test(image)) continue;
    scenes.push({
      page,
      image,
      anchor: typeof anchor === "string" ? anchor : undefined,
      alt: typeof alt === "string" ? alt : undefined,
    });
  }
  return { bookId: raw.bookId, style: typeof raw.style === "string" ? raw.style : undefined, scenes };
}

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, " ");

/**
 * The picture for a sentence: among the pictures of that page, the last one whose passage starts
 * at or before the sentence; the first one if none does. Null when the page has no picture.
 */
export function pickIllustration(
  manifest: IllustrationManifest | null,
  pageNumber: number,
  pageText: string,
  sentenceStart: number,
): Illustration | null {
  if (!manifest) return null;
  const onPage = manifest.scenes.filter((s) => s.page === pageNumber);
  if (onPage.length === 0) return null;
  const flat = squash(pageText);
  // Not trimmed on purpose: the prefix must have the same length as the same stretch of `flat`.
  const here = squash(pageText.slice(0, Math.max(0, sentenceStart))).length;
  let best: Illustration | null = null;
  let bestAt = -1;
  for (const s of onPage) {
    const at = s.anchor ? flat.indexOf(squash(s.anchor).trim()) : -1;
    if (at >= 0 && at <= here && at > bestAt) {
      best = s;
      bestAt = at;
    }
  }
  return best ?? onPage[0];
}

export const illustrationUrl = (bookId: string, image: string) => `/illustrations/${bookId}/${image}`;

/** Loads the manifest of a book. Null when the book has no pictures (the normal case for "any book"). */
export async function loadManifest(bookId: string, fetcher: typeof fetch = fetch): Promise<IllustrationManifest | null> {
  try {
    const res = await fetcher(`/illustrations/${bookId}/index.json`);
    if (!res.ok) return null;
    return parseManifest(await res.json());
  } catch {
    return null;
  }
}

/** A sentence is worth a picture when it is not a heading or a page number and has no place in it. */
export const isIllustratable = (sentence: PageSentence) => sentence.matchIndexes.length === 0 && sentence.text.length >= 40;
