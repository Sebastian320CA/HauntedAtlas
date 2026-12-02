"use client";

import { useEffect, useRef } from "react";
import { CloseIcon } from "./icons";

const CREDITS: [string, string, string, string][] = [
  ["Dracula, by Bram Stoker (1897)", "Project Gutenberg eBook #345", "Public domain", "https://www.gutenberg.org/ebooks/345"],
  [
    "Around the World in Eighty Days, by Jules Verne (1872), trans. G. M. Towle (1873)",
    "Project Gutenberg eBook #103",
    "Public domain",
    "https://www.gutenberg.org/ebooks/103",
  ],
  ["Map data: land, borders, lakes, rivers, cities", "Natural Earth", "Public domain", "https://www.naturalearthdata.com/"],
  ["OCR engine", "Tesseract.js", "Apache-2.0", "https://github.com/naptha/tesseract.js"],
  ["English OCR model", "tessdata (via @tesseract.js-data/eng)", "Apache-2.0", "https://github.com/tesseract-ocr/tessdata"],
  ["Map and globe renderer", "MapLibre GL JS", "BSD-3-Clause", "https://maplibre.org/"],
  ["PDF reader", "pdf.js (Mozilla)", "Apache-2.0", "https://mozilla.github.io/pdf.js/"],
  ["IM Fell English typefaces", "Igino Marini, via Fontsource", "SIL OFL 1.1", "https://fontsource.org/fonts/im-fell-english"],
  ["EB Garamond typeface", "Georg Duffner and Octavio Pardo, via Fontsource", "SIL OFL 1.1", "https://fontsource.org/fonts/eb-garamond"],
];

/** About, privacy and credits. A native <dialog>, so focus and Escape work for free. */
export default function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="paper m-auto max-h-[88dvh] w-[min(42rem,92vw)] overflow-y-auto rounded-xl p-0 backdrop:bg-ink/80 backdrop:backdrop-blur-sm"
      aria-labelledby="about-title"
    >
      <div className="p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">Kiroween 2026 · Frankenstein</p>
            <h2 id="about-title" className="font-display text-3xl text-sepia">
              About Haunted Atlas
            </h2>
          </div>
          <button type="button" className="btn-quill !min-h-10 !px-2.5" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-[1.08rem] leading-relaxed text-sepia/90">
          <p>
            Haunted Atlas keeps the printed book and gives it what a screen does well. It stitches together things
            that were never meant to meet: <b>paper</b>, an <b>OCR engine compiled to WebAssembly</b>, a{" "}
            <b>PDF engine</b>, a <b>3D globe</b> and a <b>synthetic voice</b>. A photo is read with OCR; a PDF is read
            from its own text, and its scanned pages with OCR.
          </p>
          <p>
            <b>Private by design.</b> The camera image, the OCR, the PDF reader and the globe all run in your browser. No
            page, photo, PDF or text is ever sent anywhere. There are no accounts and no tracking.
          </p>
          <p>
            <b>Prepared books</b> have every place checked against the original text, with old spellings, the chapter
            of the first mention, and a note when a place is fictional or its location is approximate.{" "}
            <b>Any other book</b> is matched against major world cities, and a prepared book is recognized on its own
            from its title, characters and places.
          </p>
        </div>

        <div className="rule my-6" />
        <h3 className="font-display text-xl text-sepia">Credits</h3>
        <ul className="mt-3 divide-y divide-sepia/15 text-[0.98rem]">
          {CREDITS.map(([what, who, license, url]) => (
            <li key={what} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
              <span className="text-sepia">
                {what} ·{" "}
                <a href={url} className="underline decoration-dotted underline-offset-4 hover:text-blood" target="_blank" rel="noreferrer">
                  {who}
                </a>
              </span>
              <span className="font-caps text-xs tracking-wider text-sepia-2">{license}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-sepia-2">
          Built with Kiro for Kiroween 2026. Source code under the MIT license.
        </p>
      </div>
    </dialog>
  );
}
