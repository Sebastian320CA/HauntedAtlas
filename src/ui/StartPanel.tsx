"use client";

import { useRef } from "react";
import type { Book } from "@/places";
import { BookIcon, CameraIcon, LockIcon, UploadIcon } from "./icons";
import { printablePagesFor, samplesFor, type SamplePage } from "./samples";

interface Props {
  book: Book | undefined;
  cityCount: number;
  onOpenCamera: () => void;
  onUpload: (file: File) => void;
  onSample: (sample: SamplePage) => void;
  onWholeBook: (book: Book) => void;
}

/** First screen of the page panel: what this is, and the ways to give it a page or a book. */
export default function StartPanel({ book, cityCount, onOpenCamera, onUpload, onSample, onWholeBook }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const samples = book ? samplesFor(book.id) : [];

  return (
    <div className="flex flex-col gap-7">
      <div>
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">
          {book ? `${book.title} · ${book.author} · ${book.year}` : "Any printed book"}
        </p>
        <h1 className="mt-2 font-display text-[2.15rem] leading-[1.05] text-sepia">Hold a page up to the light.</h1>
        <p className="mt-4 text-[1.13rem] leading-relaxed text-sepia/90">
          Point your camera at a printed page, or open a whole book as a PDF. Haunted Atlas reads it, finds the real
          places in it, and sails the globe there while a voice reads you the passage.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-wax" onClick={onOpenCamera}>
          <CameraIcon /> Open the camera
        </button>
        <button type="button" className="btn-quill" onClick={() => fileInput.current?.click()}>
          <UploadIcon /> Photo or PDF
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*,application/pdf,.pdf"
          className="sr-only"
          aria-label="Upload a photo of a page, or a PDF of a book"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onUpload(file);
          }}
        />
      </div>

      {book && (
        <button
          type="button"
          onClick={() => onWholeBook(book)}
          className="group flex items-center gap-4 rounded-xl border border-blood/30 bg-gradient-to-br from-parchment-2/90 to-parchment-3/60 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blood/70 hover:shadow-lg"
        >
          <span className="grid h-14 w-11 shrink-0 place-items-center rounded-sm bg-gradient-to-b from-blood to-[#4e0c0c] text-parchment shadow-md ring-1 ring-gold/60">
            <BookIcon size={22} />
          </span>
          <span>
            <span className="block font-display text-[1.25rem] leading-tight text-sepia">Read the whole novel</span>
            <span className="block text-[0.98rem] text-sepia-2">
              Open the complete {book.title} as a PDF and watch all {book.places.length} places light up, page by page.
            </span>
          </span>
        </button>
      )}

      {samples.length > 0 && book && (
        <section aria-labelledby="samples-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="samples-title" className="font-display text-xl text-sepia">
              No book at hand? Try a page.
            </h2>
            <a
              href={printablePagesFor(book.id)}
              className="text-sm text-sepia-2 underline decoration-dotted underline-offset-4 hover:text-blood"
              download
            >
              Print them (PDF)
            </a>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {samples.map((s) => (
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
                    <span className="block font-display text-[1.02rem] leading-tight text-sepia">{s.label}</span>
                    <span className="font-caps text-xs tracking-wider text-sepia-2">{s.chapter}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="How it works" className="paper-inset rounded-lg p-4">
        <ol className="grid gap-3 text-[1.02rem] text-sepia/90">
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">I.</span>
            <span>
              <b className="font-semibold">Read.</b> Photos are read by an OCR engine inside your browser. PDFs are read
              from their own text, and scanned PDFs page by page with OCR.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">II.</span>
            <span>
              <b className="font-semibold">Find.</b>{" "}
              {book
                ? `${book.places.length} places of ${book.title}, even in old spellings and with OCR typos, plus ${cityCount} world cities.`
                : `${cityCount} major world cities, by name. Prepared books are recognized on their own.`}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">III.</span>
            <span>
              <b className="font-semibold">Travel.</b> A red thread stitches each word to its place, and the journeys of
              the book are sewn across the globe.
            </span>
          </li>
        </ol>
      </section>

      <p className="flex items-start gap-2 text-sm text-sepia-2">
        <LockIcon size={16} className="mt-0.5 shrink-0" />
        Everything happens on your device. Pages and books are never uploaded.
      </p>
    </div>
  );
}
