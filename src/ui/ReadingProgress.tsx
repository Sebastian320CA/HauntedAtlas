import type { OcrProgress, Place } from "@/contracts";
import { StopIcon } from "./icons";

export interface BookProgress {
  name: string;
  page: number;
  pages: number;
  method: "text" | "ocr";
  /** Pages read with OCR so far (scanned pages). */
  scanned: number;
  /** Places found so far, newest last. */
  found: Place[];
}

interface Props {
  preview: string | null;
  progress: OcrProgress | null;
  book?: BookProgress | null;
  onStop?: () => void;
}

/** The page (or book) being read, with a candle-light scan line and the current step. */
export default function ReadingProgress({ preview, progress, book, onStop }: Props) {
  const pct = book
    ? Math.round(((book.page - 1 + (book.method === "ocr" ? progress?.progress ?? 0 : 1)) / Math.max(1, book.pages)) * 100)
    : Math.round((progress?.progress ?? 0) * 100);
  const latest = book ? book.found.slice(-8).reverse() : [];

  return (
    <div className="flex flex-col gap-5">
      <div role="status" aria-live="polite">
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">{book ? `Reading ${book.name}` : "Reading"}</p>
        <h2 className="font-display text-[1.75rem] leading-tight text-sepia">
          {book ? (
            <>
              Page <span className="font-serif [font-variant-numeric:lining-nums]">{book.page}</span> of{" "}
              <span className="font-serif [font-variant-numeric:lining-nums]">{book.pages}</span>
            </>
          ) : (
            `${progress?.stage ?? "Opening the book"}…`
          )}
        </h2>
        {book && (
          <p className="mt-1 text-sepia/85">
            {book.method === "text" ? "Reading the text printed in the PDF." : `A scanned page: reading it with OCR (${progress?.stage?.toLowerCase() ?? "starting"}).`}
          </p>
        )}
      </div>

      <div className="flex items-start gap-4">
        <div className="relative w-full max-w-[13rem] shrink-0 overflow-hidden rounded-lg border border-sepia/30 bg-ink shadow-xl sm:max-w-[15rem]">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="The page being read" className="block max-h-[46vh] w-full object-contain opacity-80" />
          ) : (
            <div className="aspect-[3/4]" />
          )}
          <div className="scan-line pointer-events-none absolute inset-x-0 top-0" aria-hidden="true" />
        </div>
        {book && (
          <div className="min-w-0 flex-1">
            <p className="font-display text-4xl leading-none text-blood [font-variant-numeric:lining-nums]">{book.found.length}</p>
            <p className="font-caps text-xs tracking-wider text-sepia-2">places so far</p>
            <ul className="mt-3 space-y-1" aria-label="Latest places found">
              {latest.map((p, i) => (
                <li key={p.id} className="truncate font-display text-[1.02rem] text-sepia" style={{ opacity: 1 - i * 0.1 }}>
                  {p.name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div>
        <div className="h-2 overflow-hidden rounded-full bg-sepia/15">
          <div
            className="candle h-full rounded-full bg-gradient-to-r from-blood via-thread to-ember transition-[width] duration-300"
            style={{ width: `${Math.max(3, Math.min(100, pct))}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-sepia-2">
          {pct}%
          {book
            ? book.scanned > 0 || book.method === "ocr"
              ? ` · Scanned pages are read with OCR, about 2 seconds each${book.scanned ? ` (${book.scanned} so far)` : ""}.`
              : " · Text pages take a few milliseconds each."
            : " · The first page takes a few seconds while the reading engine loads. Later pages are faster."}
        </p>
      </div>

      {book && onStop && (
        <button type="button" className="btn-quill self-start" onClick={onStop}>
          <StopIcon size={16} /> Stop here and explore
        </button>
      )}
    </div>
  );
}
