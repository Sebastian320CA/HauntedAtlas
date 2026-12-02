import samples from "@/capture/samples.json";

export interface SamplePage {
  id: string;
  bookId: string;
  label: string;
  chapter: string;
  image: string;
  text: string;
}

/** Sample pages of Dracula generated from the public-domain text (scripts/make-sample-pages.mjs). */
export const SAMPLE_PAGES: SamplePage[] = samples;

export const samplesFor = (bookId: string) => SAMPLE_PAGES.filter((s) => s.bookId === bookId);

export const printablePagesFor = (bookId: string) => `/samples/${bookId}-sample-pages.pdf`;
