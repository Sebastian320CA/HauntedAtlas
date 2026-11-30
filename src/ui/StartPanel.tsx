"use client";

import { useRef } from "react";
import { CameraIcon, LockIcon, UploadIcon } from "./icons";
import { PRINTABLE_PAGES, SAMPLE_PAGES, type SamplePage } from "./samples";

interface Props {
  bookTitle: string;
  prepared: boolean;
  placeCount: number;
  cityCount: number;
  onOpenCamera: () => void;
  onUpload: (file: File) => void;
  onSample: (sample: SamplePage) => void;
}

/** First screen of the page panel: what this is, and three ways to give it a page. */
export default function StartPanel({ bookTitle, prepared, placeCount, cityCount, onOpenCamera, onUpload, onSample }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-7">
      <div>
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">
          {prepared ? `${bookTitle} · Bram Stoker · 1897` : "Any printed book"}
        </p>
        <h1 className="mt-2 font-display text-[2.15rem] leading-[1.05] text-sepia">Hold a page up to the light.</h1>
        <p className="mt-4 text-[1.13rem] leading-relaxed text-sepia/90">
          Point your camera at a printed page. Haunted Atlas reads it, finds the real places in it, and flies the
          map there while a voice reads you the passage.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-wax" onClick={onOpenCamera}>
          <CameraIcon /> Open the camera
        </button>
        <button type="button" className="btn-quill" onClick={() => fileInput.current?.click()}>
          <UploadIcon /> Upload a photo
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload a photo of a page"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onUpload(file);
          }}
        />
      </div>

      {prepared && (
        <section aria-labelledby="samples-title">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="samples-title" className="font-display text-xl text-sepia">
              No book at hand? Try a page.
            </h2>
            <a href={PRINTABLE_PAGES} className="text-sm text-sepia-2 underline decoration-dotted underline-offset-4 hover:text-blood" download>
              Print them (PDF)
            </a>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-3">
            {SAMPLE_PAGES.map((s) => (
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
              <b className="font-semibold">Read.</b> The page is read by an OCR engine that runs inside your browser.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">II.</span>
            <span>
              <b className="font-semibold">Find.</b>{" "}
              {prepared
                ? `${placeCount} places of ${bookTitle}, even in old spellings and with OCR typos, plus ${cityCount} world cities.`
                : `${cityCount} major world cities, by name.`}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-display text-xl text-blood">III.</span>
            <span>
              <b className="font-semibold">Travel.</b> A red thread stitches each word to its place, and the journey
              of the book grows with every page.
            </span>
          </li>
        </ol>
      </section>

      <p className="flex items-start gap-2 text-sm text-sepia-2">
        <LockIcon size={16} className="mt-0.5 shrink-0" />
        Everything happens on your device. Pages are never uploaded.
      </p>
    </div>
  );
}
