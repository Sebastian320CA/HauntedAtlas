"use client";

import { useRef, type ReactNode } from "react";
import { useI18n } from "@/i18n";
import type { Book } from "@/places";
import { BookIcon, CameraIcon, LockIcon, UploadIcon } from "./icons";
import { printablePagesFor, sampleText, samplesFor, type SamplePage } from "./samples";

interface Props {
  book: Book | undefined;
  placeCount: number;
  onOpenCamera: () => void;
  onUpload: (file: File) => void;
  onSample: (sample: SamplePage) => void;
  onWholeBook: (book: Book) => void;
  /** Books already read, shown above the ways to start (the library shelf). */
  shelf?: ReactNode;
  /** Set when this book was opened before: the book card then continues where the reader left off. */
  resume?: { page: number; total: number; pct: number; onResume: () => void };
}

/** First screen of the page panel: what this is, and the ways to give it a page or a book. */
export default function StartPanel({ book, placeCount, onOpenCamera, onUpload, onSample, onWholeBook, shelf, resume }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const { t, lang } = useI18n();
  const samples = book ? samplesFor(book.id) : [];

  return (
    <div className="flex flex-col gap-7">
      <div>
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">
          {book ? t("start.bookLine", { title: book.title, author: book.author, year: book.year }) : t("start.anyBook")}
          {book?.language === "es" && lang === "en" && (
            <span className="ml-2 rounded-full border border-sepia/30 px-2 py-0.5 text-[0.7rem]">{t("start.inSpanish")}</span>
          )}
        </p>
        <h1 className="mt-2 font-display text-[2.15rem] leading-[1.05] text-sepia">{t("start.title")}</h1>
        <p className="mt-4 text-[1.13rem] leading-relaxed text-sepia/90">{t("start.intro")}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-wax" onClick={onOpenCamera}>
          <CameraIcon /> {t("start.camera")}
        </button>
        <button type="button" className="btn-quill" onClick={() => fileInput.current?.click()}>
          <UploadIcon /> {t("start.upload")}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*,application/pdf,.pdf"
          className="sr-only"
          aria-label={t("start.uploadLabel")}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onUpload(file);
          }}
        />
      </div>

      {shelf}

      {book && (
        <button
          type="button"
          onClick={() => (resume ? resume.onResume() : onWholeBook(book))}
          className="group flex items-center gap-4 rounded-xl border border-blood/30 bg-gradient-to-br from-parchment-2/90 to-parchment-3/60 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blood/70 hover:shadow-lg"
        >
          <span className="grid h-14 w-11 shrink-0 place-items-center rounded-sm bg-gradient-to-b from-blood to-[#4e0c0c] text-parchment shadow-md ring-1 ring-gold/60">
            <BookIcon size={22} />
          </span>
          <span>
            <span className="block font-display text-[1.25rem] leading-tight text-sepia">
              {resume ? t("start.continueTitle") : t("start.wholeTitle")}
            </span>
            <span className="block text-[0.98rem] text-sepia-2">
              {resume
                ? t("start.continueText", { title: book.title, n: resume.page, total: resume.total, pct: resume.pct })
                : t("start.wholeText", { title: book.title, n: book.places.length })}
            </span>
            {resume && (
              <span
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={resume.pct}
                className="mt-2 block h-1.5 overflow-hidden rounded-full bg-sepia/15"
              >
                <span className="block h-full rounded-full bg-thread" style={{ width: `${resume.pct}%` }} />
              </span>
            )}
          </span>
        </button>
      )}

      {samples.length > 0 && book && (
        <section aria-labelledby="samples-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="samples-title" className="font-display text-xl text-sepia">
              {t("start.samplesTitle")}
            </h2>
            <a
              href={printablePagesFor(book.id)}
              className="text-sm text-sepia-2 underline decoration-dotted underline-offset-4 hover:text-blood"
              download
            >
              {t("start.print")}
            </a>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {samples.map((s) => {
              const { label, chapter } = sampleText(s, lang);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSample(s)}
                    className="group block w-full overflow-hidden rounded-lg border border-sepia/20 bg-parchment-2/60 text-left transition hover:-translate-y-0.5 hover:border-blood/60 hover:shadow-lg"
                  >
                    <span className="block aspect-[4/3] overflow-hidden bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={s.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover object-top opacity-90 transition group-hover:scale-105 group-hover:opacity-100"
                      />
                    </span>
                    <span className="block px-3 py-2">
                      <span className="block font-display text-[1.02rem] leading-tight text-sepia">{label}</span>
                      <span className="font-caps text-xs tracking-wider text-sepia-2">{chapter}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-label={t("start.how")} className="paper-inset rounded-lg p-4">
        <ol className="grid gap-3 text-[1.02rem] text-sepia/90">
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">I.</span>
            <span>
              <b className="font-semibold">{t("start.read")}</b> {t("start.readText")}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">II.</span>
            <span>
              <b className="font-semibold">{t("start.find")}</b>{" "}
              {book ? t("start.findBook", { n: book.places.length, title: book.title }) : t("start.findAny", { n: placeCount })}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">III.</span>
            <span>
              <b className="font-semibold">{t("start.travel")}</b> {t("start.travelText")}
            </span>
          </li>
        </ol>
      </section>

      <p className="flex items-start gap-2 text-sm text-sepia-2">
        <LockIcon size={16} className="mt-0.5 shrink-0" />
        {t("start.privacy")}
      </p>
    </div>
  );
}
