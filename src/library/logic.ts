import type { LibraryEntry } from "@/contracts";

let lastStamp = 0;
/** Like Date.now() but never repeats, so "most recent first" is always well defined. */
export const monotonicNow = () => (lastStamp = Math.max(Date.now(), lastStamp + 1));

type Meta = Omit<LibraryEntry, "lastPageIndex" | "furthestPageIndex" | "updatedAt">;

/** The entry to store when a book is saved: a new one at page 1, or the old one with its place kept. */
export function mergeSaved(old: LibraryEntry | undefined, meta: Meta, now: number): LibraryEntry {
  const max = Math.max(0, meta.pagesRead - 1);
  return {
    ...meta,
    lastPageIndex: Math.min(old?.lastPageIndex ?? 0, max),
    furthestPageIndex: Math.min(old?.furthestPageIndex ?? 0, max),
    updatedAt: now,
  };
}

/** The entry after the reader moved to `pageIndex`. Pages outside the book are ignored. */
export function applyTouch(entry: LibraryEntry, pageIndex: number, now: number): LibraryEntry {
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= entry.pagesRead) return entry;
  return {
    ...entry,
    lastPageIndex: pageIndex,
    furthestPageIndex: Math.max(entry.furthestPageIndex, pageIndex),
    updatedAt: now,
  };
}

/** 0 to 100: how far through the book the reader has been. */
export function progressPercent(entry: LibraryEntry): number {
  if (entry.totalPages <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((entry.furthestPageIndex + 1) / entry.totalPages) * 100)));
}

/** The reader reached the last page of the whole book. */
export const isFinished = (entry: LibraryEntry) => entry.totalPages > 0 && entry.furthestPageIndex + 1 >= entry.totalPages;

/** Titles that programs put in a PDF by default and that say nothing about the book. */
const JUNK_TITLE = /^(untitled|sin t[ií]tulo|document\d*|documento\d*|slide\d*|microsoft (word|powerpoint)\b|.*\.(docx?|indd|pdf|txt|odt|rtf|tex)$)/i;

/** A file name made readable: no extension, no underscores, no "(1)" copies. */
export function titleFromFileName(fileName: string): string {
  let name = fileName.replace(/^.*[\\/]/, "").replace(/\.pdf$/i, "");
  try {
    name = decodeURIComponent(name);
  } catch {
    /* not percent-encoded */
  }
  return name
    .replace(/[_]+/g, " ")
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The title to show for a PDF the reader opened: the title inside the PDF when it says something,
 * otherwise the file name made readable. It is never the name of a prepared book the app merely
 * recognized, because two different files can be the same novel.
 */
export function bookTitle(pdfTitle: string | null | undefined, fileName: string): string {
  const inside = pdfTitle?.replace(/\s+/g, " ").trim();
  if (inside && inside.length >= 2 && !JUNK_TITLE.test(inside)) return inside.slice(0, 120);
  return titleFromFileName(fileName).slice(0, 120) || "PDF";
}
