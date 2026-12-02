"use client";

import type { OcrProgress, Place } from "@/contracts";
import { useI18n, type StringKey } from "@/i18n";
import { StopIcon } from "./icons";

export interface BookProgress {
  name: string;
  page: number;
  pages: number;
  method: "text" | "ocr";
  /** Pages read with OCR so far (scanned pages). */
  scanned: number;
  /** Places found so far, newest last (already localized). */
  found: Place[];
}

interface Props {
  preview: string | null;
  progress: OcrProgress | null;
  book?: BookProgress | null;
  onStop?: () => void;
}

const STAGE_IDS = new Set(["prepare", "wake", "alphabet", "open", "read", "done"]);

/** The page (or book) being read, with a candle-light scan line and the current step. */
export default function ReadingProgress({ preview, progress, book, onStop }: Props) {
  const { t } = useI18n();
  const stage = progress?.stage && STAGE_IDS.has(progress.stage) ? t(`stage.${progress.stage}` as StringKey) : t("stage.open");
  const pct = book
    ? Math.round(((book.page - 1 + (book.method === "ocr" ? progress?.progress ?? 0 : 1)) / Math.max(1, book.pages)) * 100)
    : Math.round((progress?.progress ?? 0) * 100);
  const latest = book ? book.found.slice(-8).reverse() : [];
  const num = (n: number) => <span className="font-serif [font-variant-numeric:lining-nums]">{n}</span>;

  return (
    <div className="flex flex-col gap-5">
      <div role="status" aria-live="polite">
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">
          {book ? t("reading.of", { name: book.name }) : t("reading.eyebrow")}
        </p>
        <h2 className="font-display text-[1.75rem] leading-tight text-sepia">
          {book ? (
            <>
              {t("reading.page", { page: "\u0000", pages: "\u0001" })
                .split(/(\u0000|\u0001)/)
                .map((part, i) => (part === "\u0000" ? <span key={i}>{num(book.page)}</span> : part === "\u0001" ? <span key={i}>{num(book.pages)}</span> : part))}
            </>
          ) : (
            `${stage}…`
          )}
        </h2>
        {book && (
          <p className="mt-1 text-sepia/85">
            {book.method === "text" ? t("reading.textLayer") : t("reading.scanned", { stage: stage.toLowerCase() })}
          </p>
        )}
      </div>

      <div className="flex items-start gap-4">
        <div className="relative w-full max-w-[13rem] shrink-0 overflow-hidden rounded-lg border border-sepia/30 bg-ink shadow-xl sm:max-w-[15rem]">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={t("reading.preview")} className="block max-h-[46vh] w-full object-contain opacity-80" />
          ) : (
            <div className="aspect-[3/4]" />
          )}
          <div className="scan-line pointer-events-none absolute inset-x-0 top-0" aria-hidden="true" />
        </div>
        {book && (
          <div className="min-w-0 flex-1">
            <p className="font-display text-4xl leading-none text-blood [font-variant-numeric:lining-nums]">{book.found.length}</p>
            <p className="font-caps text-xs tracking-wider text-sepia-2">{t("reading.soFar")}</p>
            <ul className="mt-3 space-y-1" aria-label={t("reading.latest")}>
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
          {pct}% ·{" "}
          {book
            ? book.scanned > 0 || book.method === "ocr"
              ? t("reading.scanHint", { count: book.scanned ? t("reading.scanCount", { n: book.scanned }) : "" })
              : t("reading.textHint")
            : t("reading.photoHint")}
        </p>
      </div>

      {book && onStop && (
        <button type="button" className="btn-quill self-start" onClick={onStop}>
          <StopIcon size={16} /> {t("reading.stop")}
        </button>
      )}
    </div>
  );
}
