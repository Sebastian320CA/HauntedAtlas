import samples from "@/capture/samples.json";

export interface SamplePage {
  id: string;
  label: string;
  chapter: string;
  image: string;
  text: string;
}

/** Sample pages of Dracula generated from the public-domain text (scripts/make-sample-pages.mjs). */
export const SAMPLE_PAGES: SamplePage[] = samples;

export const PRINTABLE_PAGES = "/samples/dracula-sample-pages.pdf";
