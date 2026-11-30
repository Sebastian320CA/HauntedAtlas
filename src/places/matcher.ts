import type { Place, PlaceMatch } from "@/contracts";
import { editDistance, nameTokens, tokenize, type Token } from "./normalize";

export interface MatcherOptions {
  /** Allow small spelling differences for long names (OCR mistakes). */
  fuzzy: boolean;
  /** Require the first word in the text to start with a capital letter, even for exact matches. */
  requireCapital: boolean;
  /** Minimum similarity for a fuzzy match. */
  threshold?: number;
  /** Names with fewer letters than this only match exactly. */
  minFuzzyLength?: number;
  /** Words that must never be matched (normalized internally). */
  ignore?: string[];
}

interface Entry {
  place: Place;
  /** Normalized words of one name or alias. */
  words: string[];
  joined: string;
  letters: number;
}

const DEFAULTS = { threshold: 0.8, minFuzzyLength: 6 };

/**
 * Builds a function that finds `places` inside text.
 * See .kiro/specs/place-matching for the rules it follows.
 */
export function createMatcher(places: Place[], options: MatcherOptions) {
  const threshold = options.threshold ?? DEFAULTS.threshold;
  const minFuzzyLength = options.minFuzzyLength ?? DEFAULTS.minFuzzyLength;
  const ignore = new Set((options.ignore ?? []).map((w) => nameTokens(w).join(" ")));

  const entries: Entry[] = [];
  const exact = new Map<string, Entry>();
  let maxWords = 1;

  for (const place of places) {
    const seen = new Set<string>();
    for (const name of [place.name, ...place.aliases]) {
      const words = nameTokens(name);
      if (words.length === 0) continue;
      const joined = words.join(" ");
      if (seen.has(joined)) continue;
      seen.add(joined);
      const entry: Entry = { place, words, joined, letters: joined.replace(/ /g, "").length };
      entries.push(entry);
      if (!exact.has(joined)) exact.set(joined, entry);
      maxWords = Math.max(maxWords, words.length);
    }
  }
  const fuzzyEntries = entries.filter((e) => e.letters >= minFuzzyLength);

  return function match(text: string): PlaceMatch[] {
    if (typeof text !== "string" || text.length === 0 || entries.length === 0) return [];
    const tokens = tokenize(text);
    const candidates: PlaceMatch[] = [];

    for (let i = 0; i < tokens.length; i++) {
      for (let size = 1; size <= maxWords && i + size <= tokens.length; size++) {
        const window = tokens.slice(i, i + size);
        const joined = window.map((t) => t.norm).join(" ");
        if (ignore.has(joined)) continue;
        const first = window[0];
        const last = window[size - 1];

        const hit = exact.get(joined);
        if (hit && (!options.requireCapital || first.capitalized)) {
          candidates.push(toMatch(text, hit.place, first, last, 1));
          continue;
        }

        if (!options.fuzzy || !first.capitalized) continue;
        let best: { entry: Entry; score: number } | null = null;
        for (const entry of fuzzyEntries) {
          if (entry.words.length !== size) continue;
          const maxLen = Math.max(entry.joined.length, joined.length);
          const limit = Math.floor((1 - threshold) * maxLen);
          const d = editDistance(entry.joined, joined, limit);
          if (d > limit || d === 0) continue;
          const score = 1 - d / maxLen;
          if (score >= threshold && (!best || score > best.score)) best = { entry, score };
        }
        if (best) candidates.push(toMatch(text, best.entry.place, first, last, best.score));
      }
    }
    return resolveOverlaps(candidates);
  };
}

function toMatch(text: string, place: Place, first: Token, last: Token, score: number): PlaceMatch {
  return {
    place,
    matchedText: text.slice(first.start, last.end),
    score: Math.min(1, Math.max(0, score)),
    start: first.start,
    end: last.end,
  };
}

/** Keeps the best non-overlapping matches and sorts them by position. */
export function resolveOverlaps(candidates: PlaceMatch[]): PlaceMatch[] {
  const ranked = [...candidates].sort(
    (a, b) =>
      b.score - a.score || b.end - b.start - (a.end - a.start) || a.start - b.start,
  );
  const taken: PlaceMatch[] = [];
  for (const c of ranked) {
    if (taken.some((t) => c.start < t.end && t.start < c.end)) continue;
    taken.push(c);
  }
  return taken.sort((a, b) => a.start - b.start);
}
