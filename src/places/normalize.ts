/**
 * Text normalization for matching place names in noisy OCR text.
 * Pure functions, safe for any input.
 */

const SPECIAL_LETTERS: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ı: "i",
};

/**
 * Lowercase, strip accents, drop apostrophes and hyphens, and turn every other
 * non-letter into a single space.
 *   "Buda-Pesth"      -> "budapesth"
 *   "Robin Hood's Bay" -> "robin hoods bay"
 *   "Bistrița"        -> "bistrita"
 */
export function normalize(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[ßæœøłđðþı]/g, (c) => SPECIAL_LETTERS[c] ?? c)
    .replace(/['’‘`´\-‐‑‒–]/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim();
}

export interface Token {
  /** Normalized form, without spaces. */
  norm: string;
  /** Offsets in the original text: start inclusive, end exclusive. */
  start: number;
  end: number;
  /** First letter of the original token is uppercase. */
  capitalized: boolean;
}

// A token is a run of letters/marks with inner apostrophes or hyphens. A hyphen
// at a line end joins the next line ("Klausen-\nburgh"), as in printed books.
const TOKEN_RE = /[\p{L}\p{M}]+(?:['’\-‐‑](?:[ \t]*\r?\n[ \t]*)?[\p{L}\p{M}]+)*/gu;

/** Splits text into word tokens that keep their offsets in the original string. */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  for (const m of text.matchAll(TOKEN_RE)) {
    const raw = m[0];
    const norm = normalize(raw).replace(/ /g, "");
    if (!norm) continue;
    const start = m.index ?? 0;
    tokens.push({
      norm,
      start,
      end: start + raw.length,
      capitalized: /^\p{Lu}/u.test(raw),
    });
  }
  return tokens;
}

/** Splits a place name into normalized words: "Borgo Pass" -> ["borgo", "pass"]. */
export function nameTokens(name: string): string[] {
  return tokenize(name).map((t) => t.norm);
}

/**
 * Optimal string alignment distance (Damerau-Levenshtein with adjacent
 * transpositions). Returns early with `limit + 1` once the distance must exceed `limit`.
 */
export function editDistance(a: string, b: string, limit = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prevPrev = new Array<number>(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let cur = new Array<number>(b.length + 1).fill(0);

  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > limit) return limit + 1;
    [prevPrev, prev, cur] = [prev, cur, prevPrev];
  }
  return prev[b.length];
}

/** 1 means identical, 0 means completely different. */
export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  return 1 - editDistance(a, b) / max;
}
