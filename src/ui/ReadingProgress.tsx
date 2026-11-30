import type { OcrProgress } from "@/contracts";

/** The page being read, with a candle-light scan line and the current step. */
export default function ReadingProgress({ preview, progress }: { preview: string | null; progress: OcrProgress | null }) {
  const pct = Math.round((progress?.progress ?? 0) * 100);
  return (
    <div className="flex flex-col gap-5" role="status" aria-live="polite">
      <div>
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">Reading</p>
        <h2 className="font-display text-[1.75rem] leading-tight text-sepia">{progress?.stage ?? "Opening the book"}…</h2>
      </div>
      <div className="relative mx-auto w-full max-w-[22rem] overflow-hidden rounded-lg border border-sepia/30 bg-ink shadow-xl">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="The page being read" className="block max-h-[52vh] w-full object-contain opacity-80" />
        ) : (
          <div className="aspect-[3/4]" />
        )}
        <div className="scan-line pointer-events-none absolute inset-x-0 top-0" aria-hidden="true" />
      </div>
      <div>
        <div className="h-2 overflow-hidden rounded-full bg-sepia/15">
          <div className="candle h-full rounded-full bg-gradient-to-r from-blood via-thread to-ember transition-[width] duration-300" style={{ width: `${Math.max(4, pct)}%` }} />
        </div>
        <p className="mt-2 text-sm text-sepia-2">
          {pct}% · The first page takes a few seconds while the reading engine loads. Later pages are faster.
        </p>
      </div>
    </div>
  );
}
