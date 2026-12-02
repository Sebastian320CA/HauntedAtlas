import samples from "@/capture/samples.json";

export interface SamplePage {
  id: string;
  bookId: string;
  label: string;
  chapter: string;
  image: string;
  text: string;
}

/** Sample pages generated from the public-domain texts (scripts/make-sample-pages.mjs). */
export const SAMPLE_PAGES: SamplePage[] = samples;

export const samplesFor = (bookId: string) => SAMPLE_PAGES.filter((s) => s.bookId === bookId);

export const printablePagesFor = (bookId: string) => `/samples/${bookId}-sample-pages.pdf`;

const LABELS_ES: Record<string, string> = {
  "dracula-harker": "Harker viaja al este",
  "dracula-bistritz": "Bistritz y el Paso de Borgo",
  "dracula-demeter": "El viaje del Demeter",
  "dracula-chase": "La persecución final",
  "eighty-wager": "El itinerario de la apuesta",
  "eighty-railroad": "América en tren",
  "eighty-queenstown": "Carrera a Liverpool",
  "maria-home": "Efraín deja su casa",
  "maria-jamaica": "La infancia de María en Jamaica",
  "maria-nay": "La historia de Nay: Urabá y el Chocó",
  "maria-return": "Llegada a Buenaventura",
};

/** Label and chapter of a sample page in the interface language. Pure. */
export function sampleText(sample: SamplePage, lang: "en" | "es") {
  const chapter =
    lang === "es"
      ? sample.chapter.replace(/^Chapters /, "Capítulos ").replace(/^Chapter /, "Capítulo ")
      : sample.chapter.replace(/^Capítulos /, "Chapters ").replace(/^Capítulo /, "Chapter ");
  return { label: lang === "es" ? LABELS_ES[sample.id] ?? sample.label : sample.label, chapter };
}
