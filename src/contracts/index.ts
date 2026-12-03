/**
 * SHARED CONTRACTS. Every module builds against these types.
 *
 * Rules:
 *  - Only the integrator changes this file, through a PR everyone reviews.
 *  - Each module exports a real factory and a mock factory with the same
 *    interface, so nobody waits for anybody else.
 */

export interface LatLng {
  /** Degrees, -90 to 90. */
  lat: number;
  /** Degrees, -180 to 180. */
  lng: number;
}

export function isValidLatLng(p: LatLng): boolean {
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= -90 &&
    p.lat <= 90 &&
    p.lng >= -180 &&
    p.lng <= 180
  );
}

export type PlaceKind =
  | "city"
  | "town"
  | "district"
  | "region"
  | "mountains"
  | "sea"
  | "river"
  | "landmark";

/** A real-world place mentioned in a book. */
export interface Place {
  /** Stable slug, e.g. "bistritz". */
  id: string;
  /** Name shown to the user (modern name), in English. */
  name: string;
  /** Spanish name, when it differs (Londres, Río Dagua). */
  nameEs?: string;
  /** Spellings found in the book text (old names, variants). */
  aliases: string[];
  location: LatLng;
  /** Book this place belongs to, or "any" for the world gazetteer. */
  bookId: string;
  kind: PlaceKind;
  /** The place exists only in the novel. Its location is a best guess. */
  fictional?: boolean;
  /** The coordinates are approximate (regions, passes, small villages). */
  approximate?: boolean;
  /** Chapter of the first mention in the book. */
  chapter?: number;
  /** First sentence of the book that mentions the place. */
  firstQuote?: string;
  /** Short context shown with the place, in English. */
  note?: string;
  /** The same note in Spanish. */
  noteEs?: string;
}

/** An ordered trip through places of one book, e.g. "The voyage of the Demeter". */
export interface Journey {
  id: string;
  bookId: string;
  name: string;
  /** Place ids, in travel order. */
  stops: string[];
}

export interface OcrProgress {
  /** Step id: "prepare" | "wake" | "alphabet" | "open" | "read" | "done". The UI translates it. */
  stage: string;
  /** 0 to 1. */
  progress: number;
}

/** Output of the capture module (camera or upload, then OCR). */
export interface OcrResult {
  /** Cleaned text, ready for matching and display. */
  text: string;
  /** 0 (garbage) to 1 (perfect). */
  confidence: number;
  source: "camera" | "upload" | "sample";
}

/** One place found inside a piece of text. */
export interface PlaceMatch {
  place: Place;
  /** Exact text that matched, as it appears in the input. */
  matchedText: string;
  /** 0 to 1. 1 means an exact match. */
  score: number;
  /** Character range in the input text: start inclusive, end exclusive. */
  start: number;
  end: number;
}

/** An image to read: a file or photo, or a canvas (for example a rendered PDF page). */
export type ImageSource = Blob | HTMLCanvasElement;

/** Tesseract language codes the app ships: English and Spanish. */
export type OcrLanguage = "eng" | "spa";

/** Owner: capture module. Turns an image into text. */
export interface CaptureService {
  recognize(
    image: ImageSource,
    source: OcrResult["source"],
    onProgress?: (p: OcrProgress) => void,
    /** Languages of the page. Default: English. Several can be combined. */
    languages?: OcrLanguage[],
  ): Promise<OcrResult>;
  /** Starts loading the OCR engine in the background (for example when the camera opens). */
  warmUp(): void;
  /** Releases the OCR worker. */
  dispose(): Promise<void>;
}

/** Owner: places module. Finds known places inside text. */
export interface PlaceFinder {
  findPlaces(text: string, bookId: string): PlaceMatch[];
}

export type MarkerState = "ghost" | "found" | "active";

export interface MapMarker {
  place: Place;
  state: MarkerState;
}

/** Pixel position relative to the map container. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Owner: map module. Controls the map the user sees. */
export interface MapController {
  flyTo(place: Place): Promise<void>;
  setMarkers(markers: MapMarker[]): void;
  /** Each route is an ordered list of places drawn as one line. */
  showRoutes(routes: Place[][]): void;
  fitTo(places: Place[]): void;
  /** Moves to a fixed view, e.g. the view that frames a whole book. */
  showView(view: { center: [number, number]; zoom: number }): void;
  project(location: LatLng): ScreenPoint | null;
  /** Called whenever the view moves. Returns an unsubscribe function. */
  onViewChange(listener: () => void): () => void;
  clear(): void;
}

/** Owner: narration module. Reads text aloud. */
export interface Narrator {
  /** False when the browser has no speech synthesis. The UI must degrade gracefully. */
  readonly supported: boolean;
  /** Resolves when speaking ends, fails or is stopped. Never rejects. `lang` is a BCP 47 tag ("en", "es"). */
  speak(text: string, lang?: string): Promise<void>;
  stop(): void;
  /** Voices of the browser for a language ("en", "es"). Optional: only the real narrator has them. */
  voices?(lang: string): NarratorVoice[];
  /** Id of the voice the user chose for the language, or null for the automatic choice. */
  selectedVoice?(lang: string): string | null;
  /** Remembers the user's voice for the language. `null` goes back to the automatic choice. */
  setVoice?(lang: string, id: string | null): void;
}

export interface NarratorVoice {
  id: string;
  name: string;
  /** BCP 47 tag, e.g. "es-CO". */
  lang: string;
}

/** A book the reader has opened, kept in the library on this device. */
export interface LibraryEntry {
  /** Stable id: file name and size, so opening the same file again finds the same entry. */
  id: string;
  title: string;
  /** Prepared book id, or "any". */
  bookId: string;
  totalPages: number;
  /** Pages whose text was read and saved (less than totalPages when the reading was stopped). */
  pagesRead: number;
  partial: boolean;
  /** Where the reader was last, as an index into the saved pages (0-based). */
  lastPageIndex: number;
  /** The furthest page the reader reached (0-based). The reading bar shows this. */
  furthestPageIndex: number;
  /** Milliseconds since 1970. The shelf shows the most recent first. */
  updatedAt: number;
}

/** The text of one page, as read from the PDF (the matches are found again when it is opened). */
export interface StoredPage {
  number: number;
  text: string;
  confidence: number;
  method: "text" | "ocr";
}

/** Owner: library module. Remembers books and where the reader stopped, on this device only. */
export interface LibraryStore {
  /** False when the browser would not let the library be saved, so it lasts only for this visit. */
  readonly persistent: boolean;
  /** Most recently read first. */
  list(): Promise<LibraryEntry[]>;
  /** Adds a book, or replaces its text but keeps the reader's place if it is already there. */
  save(entry: Omit<LibraryEntry, "lastPageIndex" | "furthestPageIndex" | "updatedAt">, pages: StoredPage[]): Promise<void>;
  load(id: string): Promise<{ entry: LibraryEntry; pages: StoredPage[] } | null>;
  /** Records that the reader is on this page (0-based). Unknown ids are ignored. */
  touch(id: string, pageIndex: number): Promise<void>;
  remove(id: string): Promise<void>;
}
