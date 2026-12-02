"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/i18n";
import { CloseIcon } from "./icons";

const CREDITS: [string, string, string, string][] = [
  ["Dracula, by Bram Stoker (1897)", "Project Gutenberg eBook #345", "Public domain", "https://www.gutenberg.org/ebooks/345"],
  [
    "Around the World in Eighty Days, by Jules Verne (1872), trans. G. M. Towle (1873)",
    "Project Gutenberg eBook #103",
    "Public domain",
    "https://www.gutenberg.org/ebooks/103",
  ],
  ["María, by Jorge Isaacs (1867)", "Wikisource en español", "Public domain", "https://es.wikisource.org/wiki/Mar%C3%ADa_(Isaacs)"],
  ["Map data: land, borders, lakes, rivers, cities, countries", "Natural Earth", "Public domain", "https://www.naturalearthdata.com/"],
  ["OCR engine", "Tesseract.js", "Apache-2.0", "https://github.com/naptha/tesseract.js"],
  ["English and Spanish OCR models", "tessdata (via @tesseract.js-data)", "Apache-2.0", "https://github.com/tesseract-ocr/tessdata"],
  ["Map and globe renderer", "MapLibre GL JS", "BSD-3-Clause", "https://maplibre.org/"],
  ["PDF reader", "pdf.js (Mozilla)", "Apache-2.0", "https://mozilla.github.io/pdf.js/"],
  ["IM Fell English typefaces", "Igino Marini, via Fontsource", "SIL OFL 1.1", "https://fontsource.org/fonts/im-fell-english"],
  ["EB Garamond typeface", "Georg Duffner and Octavio Pardo, via Fontsource", "SIL OFL 1.1", "https://fontsource.org/fonts/eb-garamond"],
];

const LICENSE_ES: Record<string, string> = { "Public domain": "Dominio público" };

/** About, privacy and credits. A native <dialog>, so focus and Escape work for free. */
export default function AboutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t, lang } = useI18n();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const bold = (text: string, words: string[]) => {
    // Bold the first sentence ("Private by design.") and nothing else: simple and translatable.
    const dot = text.indexOf(". ");
    const lead = words.some((w) => text.startsWith(w)) && dot > 0 ? dot + 1 : 0;
    return lead ? (
      <>
        <b>{text.slice(0, lead)}</b>
        {text.slice(lead)}
      </>
    ) : (
      text
    );
  };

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
            <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">{t("about.eyebrow")}</p>
            <h2 id="about-title" className="font-display text-3xl text-sepia">
              {t("about.title")}
            </h2>
          </div>
          <button type="button" className="btn-quill !min-h-10 !px-2.5" onClick={onClose} aria-label={t("about.close")}>
            <CloseIcon />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-[1.08rem] leading-relaxed text-sepia/90">
          <p>{t("about.p1")}</p>
          <p>{bold(t("about.p2"), ["Private", "Privado"])}</p>
          <p>{t("about.p3")}</p>
        </div>

        <div className="rule my-6" />
        <h3 className="font-display text-xl text-sepia">{t("about.credits")}</h3>
        <ul className="mt-3 divide-y divide-sepia/15 text-[0.98rem]">
          {CREDITS.map(([what, who, license, url]) => (
            <li key={what} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
              <span className="text-sepia">
                {what} ·{" "}
                <a href={url} className="underline decoration-dotted underline-offset-4 hover:text-blood" target="_blank" rel="noreferrer">
                  {who}
                </a>
              </span>
              <span className="font-caps text-xs tracking-wider text-sepia-2">{lang === "es" ? LICENSE_ES[license] ?? license : license}</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-sm text-sepia-2">{t("about.footer")}</p>
      </div>
    </dialog>
  );
}
