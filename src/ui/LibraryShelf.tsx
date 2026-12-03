"use client";

import type { LibraryEntry } from "@/contracts";
import { useI18n } from "@/i18n";
import { isFinished, progressPercent } from "@/library";
import { BookIcon } from "./icons";

interface Props {
  entries: LibraryEntry[];
  /** False when the browser could not save the library (it lasts only for this visit). */
  persistent: boolean;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}

/** The books already opened, each with a bar showing how far the reader got. Hidden when empty. */
export default function LibraryShelf({ entries, persistent, onOpen, onRemove }: Props) {
  const { t } = useI18n();
  if (entries.length === 0) return null;

  return (
    <section aria-labelledby="library-title">
      <h2 id="library-title" className="font-display text-xl text-sepia">
        {t("library.title")}
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {entries.map((e) => {
          const pct = progressPercent(e);
          const done = isFinished(e);
          return (
            <li key={e.id} className="relative">
              <button
                type="button"
                onClick={() => onOpen(e.id)}
                aria-label={t("library.open", { title: e.title })}
                className="group flex w-full items-center gap-4 rounded-xl border border-sepia/25 bg-parchment-2/70 p-3 pr-12 text-left transition hover:-translate-y-0.5 hover:border-blood/60 hover:shadow-lg"
              >
                <span className="grid h-12 w-9 shrink-0 place-items-center rounded-sm bg-gradient-to-b from-blood to-[#4e0c0c] text-parchment shadow-md ring-1 ring-gold/60">
                  <BookIcon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[1.15rem] leading-tight text-sepia">{e.title}</span>
                  <span className="mt-0.5 flex items-baseline justify-between gap-2 font-caps text-xs tracking-wider text-sepia-2">
                    <span>{done ? t("library.done") : t("library.page", { n: e.lastPageIndex + 1, total: e.totalPages })}</span>
                    <span>{t("library.percent", { pct })}</span>
                  </span>
                  <span
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    aria-valuetext={t("library.percent", { pct })}
                    className="mt-1.5 block h-2 overflow-hidden rounded-full bg-sepia/15"
                  >
                    <span
                      className={`block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${done ? "bg-gold" : "bg-thread"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                </span>
              </button>
              <button
                type="button"
                className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-sepia-2 transition hover:bg-blood/10 hover:text-blood"
                aria-label={t("library.remove", { title: e.title })}
                title={t("library.remove", { title: e.title })}
                onClick={() => {
                  if (window.confirm(t("library.confirmRemove", { title: e.title }))) onRemove(e.id);
                }}
              >
                <span aria-hidden="true" className="text-xl leading-none">
                  ×
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-sepia-2">{persistent ? t("library.saved") : t("library.memoryOnly")}</p>
    </section>
  );
}
