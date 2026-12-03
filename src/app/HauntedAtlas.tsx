"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { CaptureService, LibraryEntry, LibraryStore, MapController, MapMarker, Narrator, OcrLanguage, OcrProgress, OcrResult, Place } from "@/contracts";
import { createTesseractCaptureService, isPdf, openPdf, type CameraProblem } from "@/capture";
import {
  buildBookTour,
  buildTour,
  guessLanguage,
  indexPlaces,
  pageRanges,
  readingTime,
  routesFor,
  speakable,
  type PageRead,
  type TourStep,
} from "@/journey";
import { translate, useI18n, type Lang, type StringKey } from "@/i18n";
import { bookTitle, createLibrary, progressPercent } from "@/library";
import { createSpeechNarrator } from "@/narration";
import { illustrationUrl, isIllustratable, loadManifest, pageSentences, pickIllustration, type IllustrationManifest } from "@/scenes";
import { ANY_BOOK, BOOKS, createPlaceFinder, detectBook, detectWholeBook, GAZETTEER, getBook, localizePlace, type Book } from "@/places";
import AboutDialog from "@/ui/AboutDialog";
import BookNavigator, { nextPageWithPlaces } from "@/ui/BookNavigator";
import CameraView from "@/ui/CameraView";
import LibraryShelf from "@/ui/LibraryShelf";
import NativeCameraInput from "@/ui/NativeCameraInput";
import { BookIcon, CameraIcon, EyeIcon, PauseIcon, SkipIcon, InfoIcon, MuteIcon, PlayIcon, ResetIcon, Sigil, UploadIcon, VoiceIcon } from "@/ui/icons";
import PlaceCard from "@/ui/PlaceCard";
import SceneOverlay, { type SceneView } from "@/ui/SceneOverlay";
import ReadingProgress, { type BookProgress } from "@/ui/ReadingProgress";
import type { SamplePage } from "@/ui/samples";
import StartPanel from "@/ui/StartPanel";
import StartupGuard from "@/ui/StartupGuard";
import StitchOverlay from "@/ui/StitchOverlay";
import VoicePicker from "@/ui/VoicePicker";
import Transcript from "@/ui/Transcript";

const AtlasMap = dynamic(() => import("@/map/AtlasMap"), { ssr: false });

/** Every city in the gazetteer glows when it is night there. */
const CITY_LIGHTS = GAZETTEER.filter((p) => p.kind === "city").map((p) => p.location);

const WORLD_VIEW = { center: [15, 25] as [number, number], zoom: 1.7 };
/** Pages read before deciding which prepared book a PDF is. */
const DETECT_AFTER_PAGES = 8;

/** Id of a prepared book's own full-novel file in the library ("<title>.pdf|<size>"). */
const fullNovelOf = (libraryId: string) => BOOKS.find((b) => libraryId.startsWith(`${b.title}.pdf|`));

/** Value of a saved book in the book selector. */
const SAVED = "saved:";

// ---------------------------------------------------------------- state

type Phase = "idle" | "camera" | "reading" | "result";

interface Problem {
  title: StringKey;
  detail: StringKey;
}

interface Reading {
  name: string;
  kind: "page" | "book";
  pages: PageRead[];
  /** The reader stopped a PDF before its last page. */
  partial: boolean;
  totalPages: number;
  ms: number;
  /** Id in the library, for books (PDFs). Their page is saved as the reader turns pages. */
  libraryId?: string;
}

interface State {
  bookId: string;
  phase: Phase;
  progress: OcrProgress | null;
  preview: string | null;
  bookProgress: BookProgress | null;
  reading: Reading | null;
  pageIndex: number;
  tour: TourStep[];
  tourKind: "page" | "book";
  active: number | null;
  playing: boolean;
  found: Place[];
  revealAll: boolean;
  problem: Problem | null;
  notice: string | null;
}

type Action =
  | { type: "book"; bookId: string }
  | { type: "camera" }
  | { type: "home" }
  | { type: "reading"; preview: string | null; bookProgress: BookProgress | null }
  | { type: "progress"; progress: OcrProgress }
  | { type: "bookProgress"; bookProgress: BookProgress }
  | { type: "preview"; preview: string }
  | { type: "read"; reading: Reading; bookId: string; notice: string | null }
  | { type: "page"; index: number }
  | { type: "tour"; kind: "page" | "book"; tour: TourStep[] }
  | { type: "problem"; problem: Problem | null }
  | { type: "active"; index: number | null }
  | { type: "playing"; playing: boolean }
  | { type: "reveal" }
  | { type: "reset" };

const initial: State = {
  bookId: BOOKS[0].id,
  phase: "idle",
  progress: null,
  preview: null,
  bookProgress: null,
  reading: null,
  pageIndex: 0,
  tour: [],
  tourKind: "page",
  active: null,
  playing: false,
  found: [],
  revealAll: false,
  problem: null,
  notice: null,
};

const pageTour = (reading: Reading | null, index: number) => {
  const page = reading?.pages[index];
  return page ? buildTour(page.text, page.matches, index) : [];
};

function mergeFound(found: Place[], pages: PageRead[]): Place[] {
  const known = new Set(found.map((p) => p.id));
  const out = [...found];
  for (const page of pages)
    for (const m of page.matches)
      if (!known.has(m.place.id)) {
        known.add(m.place.id);
        out.push(m.place);
      }
  return out;
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "book":
      return { ...initial, bookId: action.bookId };
    case "camera":
      return { ...state, phase: "camera", problem: null, notice: null, active: null, playing: false };
    case "home":
      return { ...state, phase: "idle", active: null, playing: false, progress: null, bookProgress: null };
    case "reading":
      return {
        ...state,
        phase: "reading",
        preview: action.preview,
        bookProgress: action.bookProgress,
        progress: null,
        problem: null,
        notice: null,
        active: null,
        playing: false,
      };
    case "progress":
      return { ...state, progress: action.progress };
    case "bookProgress":
      return { ...state, bookProgress: action.bookProgress };
    case "preview":
      return { ...state, preview: action.preview };
    case "read": {
      const sameBook = action.bookId === state.bookId;
      // The first page of a book that has places, so the reader lands somewhere interesting.
      const first = action.reading.kind === "book" ? Math.max(0, nextPageWithPlaces(action.reading.pages, -1, 1) ?? 0) : 0;
      return {
        ...state,
        bookId: action.bookId,
        phase: "result",
        reading: action.reading,
        bookProgress: null,
        pageIndex: first,
        tour: action.reading.kind === "book" ? buildBookTour(action.reading.pages) : pageTour(action.reading, 0),
        tourKind: action.reading.kind === "book" ? "book" : "page",
        active: null,
        found: mergeFound(sameBook ? state.found : [], action.reading.pages),
        revealAll: sameBook ? state.revealAll : false,
        notice: action.notice,
      };
    }
    case "page": {
      if (!state.reading) return state;
      const index = Math.max(0, Math.min(state.reading.pages.length - 1, action.index));
      return { ...state, pageIndex: index, tour: pageTour(state.reading, index), tourKind: "page", active: null, playing: false };
    }
    case "tour":
      return { ...state, tour: action.tour, tourKind: action.kind, active: null };
    case "problem":
      return { ...state, problem: action.problem, phase: action.problem && state.phase !== "result" ? "idle" : state.phase };
    case "active": {
      const step = action.index !== null ? state.tour[action.index] : null;
      return { ...state, active: action.index, pageIndex: step ? step.pageIndex : state.pageIndex };
    }
    case "playing":
      return { ...state, playing: action.playing };
    case "reveal":
      return { ...state, revealAll: !state.revealAll };
    case "reset":
      return { ...initial, bookId: state.bookId };
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Resolves at once when the page is visible, or when it becomes visible again. */
const whenVisible = () =>
  typeof document === "undefined" || !document.hidden
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        const on = () => {
          if (document.hidden) return;
          document.removeEventListener("visibilitychange", on);
          resolve();
        };
        document.addEventListener("visibilitychange", on);
      });

const noSubscribe = () => () => {};
/** True in browsers with speech synthesis. False while prerendering, so hydration matches. */
const useVoiceSupported = () =>
  useSyncExternalStore(
    noSubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false,
  );

const READ_FAILED: Problem = { title: "problem.readTitle", detail: "problem.readDetail" };
const PDF_FAILED: Problem = { title: "problem.pdfTitle", detail: "problem.pdfDetail" };
const SAMPLE_FAILED: Problem = { title: "problem.sampleTitle", detail: "problem.connection" };
const LIBRARY_FAILED: Problem = { title: "problem.libraryTitle", detail: "problem.libraryDetail" };
const BOOK_FAILED: Problem = { title: "problem.bookTitle", detail: "problem.connection" };

/** The notice shown when a prepared book is recognized: the book's title. */
const recognizedNotice = (book: Book) => book.title;

/** OCR languages for a book: its own language, or English and Spanish together for any book. */
const ocrLanguagesFor = (bookId: string): OcrLanguage[] => {
  const lang = getBook(bookId)?.language;
  return lang === "es" ? ["spa"] : lang === "en" ? ["eng"] : ["eng", "spa"];
};

// ---------------------------------------------------------------- component

export default function HauntedAtlas() {
  const [state, dispatch] = useReducer(reducer, initial);
  const [map, setMap] = useState<MapController | null>(null);
  const [mapElement, setMapElement] = useState<HTMLElement | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [aboutOpen, setAboutOpen] = useState(false);
  /** "book" while the whole book is read aloud (or paused in it): previous/next then turn pages. */
  const [aloud, setAloud] = useState<"book" | null>(null);
  /** Where the reading aloud is, to continue from the same sentence after a pause. */
  const aloudAt = useRef<{ page: number; sentence: number } | null>(null);
  /** Counts the times the page was hidden (screen off, other app), to repeat a cut sentence. */
  const hiddenTimes = useRef(0);
  /** Bumped when the reader leaves a reading: a photo or PDF still being read is then dropped. */
  const leaves = useRef(0);
  const aboutRef = useRef(aboutOpen);
  useEffect(() => {
    aboutRef.current = aboutOpen;
  }, [aboutOpen]);
  const [announce, setAnnounce] = useState("");
  const [scene, setScene] = useState<SceneView | null>(null);
  const [manifest, setManifest] = useState<IllustrationManifest | null>(null);
  const { t, lang, setLang } = useI18n();
  const langRef = useRef<Lang>(lang);
  /** Translation for messages produced inside async callbacks (uses the current language). */
  /** Translation for messages produced inside async callbacks: always the current language. */
  const tr = useCallback(
    (key: StringKey, vars?: Record<string, string | number>) => translate(langRef.current, key, vars),
    [],
  );
  const voiceSupported = useVoiceSupported();

  const finder = useMemo(() => createPlaceFinder(), []);
  const capture = useRef<CaptureService | null>(null);
  const narrator = useRef<Narrator | null>(null);
  const library = useRef<LibraryStore | null>(null);
  const [shelf, setShelf] = useState<{ entries: LibraryEntry[]; persistent: boolean }>({ entries: [], persistent: true });
  const run = useRef(0);
  const readingAbort = useRef<AbortController | null>(null);
  const latest = useRef(state);
  const voice = useRef(voiceOn);
  const manifestRef = useRef<IllustrationManifest | null>(null);
  const mapRef = useRef<MapController | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const nativeCamera = useRef<HTMLInputElement>(null);

  useEffect(() => {
    latest.current = state;
    voice.current = voiceOn;
    mapRef.current = map;
    langRef.current = lang;
    manifestRef.current = manifest;
  });

  useEffect(() => {
    capture.current = createTesseractCaptureService();
    narrator.current = createSpeechNarrator();
    library.current = createLibrary();
    const journeys = run; // a counter, not a DOM node: bumping it cancels the running journey
    const reading = readingAbort;
    return () => {
      journeys.current++;
      reading.current?.abort();
      narrator.current?.stop();
      void capture.current?.dispose();
    };
  }, []);

  const refreshShelf = useCallback(async () => {
    const store = library.current;
    if (!store) return;
    try {
      const entries = await store.list();
      setShelf({ entries, persistent: store.persistent });
    } catch {
      /* the shelf just stays as it was */
    }
  }, []);

  // The shelf is fresh every time the reader comes back to the start screen.
  useEffect(() => {
    if (state.phase === "idle") void refreshShelf();
  }, [state.phase, refreshShelf]);

  // Remember the page the reader is on, so the book opens there next time.
  const libraryId = state.reading?.libraryId;
  useEffect(() => {
    if (state.phase !== "result" || !libraryId) return;
    void library.current?.touch(libraryId, state.pageIndex).catch(() => {});
  }, [state.phase, libraryId, state.pageIndex]);

  const book = getBook(state.bookId);
  const prepared = !!book;

  // Pictures made beforehand for this book (public/illustrations/<book>/index.json), if any.
  useEffect(() => {
    let cancelled = false;
    const loading = state.bookId === ANY_BOOK ? Promise.resolve(null) : loadManifest(state.bookId);
    void loading.then((m) => !cancelled && setManifest(m));
    return () => {
      cancelled = true;
    };
  }, [state.bookId]);
  const reading = state.reading;
  const isBook = reading?.kind === "book";

  const bookIndex = useMemo(() => (reading && reading.kind === "book" ? indexPlaces(reading.pages) : []), [reading]);
  const bookTour = useMemo(() => (reading && reading.kind === "book" ? buildBookTour(reading.pages) : []), [reading]);

  // ------------------------------------------------ map sync

  const liveFound = state.bookProgress?.found;
  const L = useCallback((p: Place) => localizePlace(p, lang), [lang]);

  const markers = useMemo<MapMarker[]>(() => {
    const active = state.active !== null ? state.tour[state.active]?.place.id : null;
    const foundList = liveFound ?? state.found;
    const found = new Set(foundList.map((p) => p.id));
    const list: MapMarker[] = [];
    const seen = new Set<string>();
    for (const p of book?.places ?? []) {
      seen.add(p.id);
      list.push({ place: L(p), state: p.id === active ? "active" : found.has(p.id) || state.revealAll ? "found" : "ghost" });
    }
    for (const p of foundList) if (!seen.has(p.id)) list.push({ place: L(p), state: p.id === active ? "active" : "found" });
    return list;
  }, [book, state.found, liveFound, state.active, state.tour, state.revealAll, L]);

  const routes = useMemo(() => {
    if (!book) return [];
    const byId = new Map(book.places.map((p) => [p.id, p]));
    const ids = state.revealAll ? new Set(byId.keys()) : new Set((liveFound ?? state.found).map((p) => p.id));
    return routesFor(book.journeys, ids, byId);
  }, [book, state.found, liveFound, state.revealAll]);

  useEffect(() => {
    map?.setMarkers(markers);
  }, [map, markers]);

  useEffect(() => {
    map?.showRoutes(routes);
  }, [map, routes]);

  // Frame the whole book (or the world) when the map opens, the book changes, or "reveal" turns on.
  useEffect(() => {
    if (!map) return;
    if (state.revealAll || latest.current.found.length === 0) map.showView(book?.view ?? WORLD_VIEW);
  }, [map, state.revealAll, book]);

  // ------------------------------------------------ journey

  const stop = useCallback(() => {
    run.current++;
    narrator.current?.stop();
    setScene(null);
    dispatch({ type: "playing", playing: false });
  }, []);

  /** Language of the voice: the book's own, or guessed from the page for any other book. */
  const voiceLanguage = useCallback((sentence: string) => {
    const s = latest.current;
    const own = getBook(s.bookId)?.language;
    if (own) return own;
    const page = s.reading?.pages[s.pageIndex]?.text;
    return guessLanguage(page && page.length > sentence.length ? page : sentence);
  }, []);

  const say = useCallback(async (sentence: string, token: number) => {
    // Phones stop the browser's voice when the screen goes off or another app opens. Wait until the
    // page is back, then say the sentence again, so nothing is skipped.
    for (let tries = 0; tries < 5; tries++) {
      await whenVisible();
      if (token !== run.current) return false;
      const before = hiddenTimes.current;
      const n = narrator.current;
      const t0 = Date.now();
      try {
        if (voice.current && n?.supported) await n.speak(speakable(sentence), voiceLanguage(sentence));
        else await sleep(readingTime(sentence));
      } catch {
        // A voice that fails must not stop the book: give the sentence its reading time instead.
        await sleep(Math.max(0, readingTime(sentence) - (Date.now() - t0)));
      }
      if (token !== run.current) return false;
      if (hiddenTimes.current === before && !document.hidden) return true;
    }
    return token === run.current;
  }, [voiceLanguage]);

  // While something is read aloud: keep the screen on (Screen Wake Lock), and note when it is hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) hiddenTimes.current++;
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  useEffect(() => {
    if (!state.playing) return;
    type Lock = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<Lock> } };
    if (!nav.wakeLock) return;
    let lock: Lock | null = null;
    let gone = false;
    const take = () => {
      if (gone || document.hidden) return;
      nav.wakeLock!.request("screen").then((l) => (gone ? void l.release() : (lock = l)), () => {});
    };
    // The browser drops the lock when the page is hidden; take it again when the reader comes back.
    const onVisibility = () => !document.hidden && take();
    take();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void lock?.release().catch(() => {});
    };
  }, [state.playing]);

  const play = useCallback(
    async (from = 0) => {
      const token = ++run.current;
      narrator.current?.stop();
      setScene(null);
      setAloud(null);
      const steps = latest.current.tour;
      if (steps.length === 0) return;
      dispatch({ type: "playing", playing: true });
      for (let i = from; i < steps.length; i++) {
        if (token !== run.current) return;
        dispatch({ type: "active", index: i });
        const pageNo = latest.current.reading?.pages[steps[i].pageIndex]?.number;
        const inBook = latest.current.reading?.kind === "book";
        setAnnounce(
          tr("say.step", {
            place: localizePlace(steps[i].place, langRef.current).name,
            page: inBook && pageNo ? tr("say.onPage", { n: pageNo }) : "",
            i: i + 1,
            n: steps.length,
          }),
        );
        await mapRef.current?.flyTo(steps[i].place);
        if (token !== run.current) return;
        if (!(await say(steps[i].sentence, token))) return;
        await sleep(450);
      }
      if (token === run.current) dispatch({ type: "playing", playing: false });
    },
    [say, tr],
  );

  /**
   * Reads one page aloud, sentence by sentence, from `fromSentence`: places fly the globe; the other
   * sentences show their picture (or, with `cards`, the sentence as a card). False if it was stopped.
   */
  const readPageAloud = useCallback(
    async (pageIndex: number, token: number, fromSentence = 0, cards = true) => {
      const s0 = latest.current;
      const pg = s0.reading?.pages[pageIndex];
      if (!s0.reading || !pg) return token === run.current;
      const steps = pageTour(s0.reading, pageIndex);
      dispatch({ type: "tour", kind: "page", tour: steps });
      latest.current = { ...latest.current, tour: steps, tourKind: "page", active: null };
      dispatch({ type: "playing", playing: true });
      const own = getBook(s0.bookId)?.language;
      const sentences = pageSentences(pg.text, pg.matches);
      for (let k = Math.max(0, fromSentence); k < sentences.length; k++) {
        const sentence = sentences[k];
        if (token !== run.current) return false;
        aloudAt.current = { page: pageIndex, sentence: k };
        const stepIndex = steps.findIndex((st) => sentence.matchIndexes.includes(st.matchIndex));
        if (stepIndex >= 0) {
          setScene(null);
          dispatch({ type: "active", index: stepIndex });
          await mapRef.current?.flyTo(steps[stepIndex].place);
          if (token !== run.current) return false;
        } else if (isIllustratable(sentence)) {
          const mine = manifestRef.current?.bookId === s0.bookId ? manifestRef.current : null;
          const found = pickIllustration(mine, pg.number, pg.text, sentence.start);
          if (found || cards)
            setScene({
              image: found ? illustrationUrl(s0.bookId, found.image) : undefined,
              alt: found?.alt,
              sentence: sentence.text,
              lang: own ?? guessLanguage(sentence.text),
            });
          else setScene(null);
        } else {
          setScene(null);
        }
        if (!(await say(sentence.text, token))) return false;
        await sleep(250);
      }
      return token === run.current;
    },
    [say],
  );

  /** "Read the page, illustrated": this page only. */
  const playPage = useCallback(async () => {
    const token = ++run.current;
    narrator.current?.stop();
    setAloud(null);
    const done = await readPageAloud(latest.current.pageIndex, token);
    if (done) {
      setScene(null);
      dispatch({ type: "playing", playing: false });
    }
  }, [readPageAloud]);

  /** Reads the whole book aloud from a page (and a sentence on it), turning pages by itself. */
  const playBook = useCallback(
    async (fromPage: number, fromSentence = 0) => {
      const token = ++run.current;
      narrator.current?.stop();
      setScene(null);
      const pages = latest.current.reading?.pages ?? [];
      const start = Math.max(0, Math.min(pages.length - 1, fromPage));
      setAloud("book");
      for (let i = start; i < pages.length; i++) {
        if (token !== run.current) return;
        if (i !== latest.current.pageIndex) {
          dispatch({ type: "page", index: i });
          latest.current = { ...latest.current, pageIndex: i };
          panel.current?.querySelector("#transcript-title")?.scrollIntoView({ block: "start", behavior: "smooth" });
        }
        setAnnounce(tr("say.readingPage", { n: pages[i].number }));
        if (!(await readPageAloud(i, token, i === start ? fromSentence : 0, false))) return;
      }
      if (token === run.current) {
        setScene(null);
        setAloud(null);
        aloudAt.current = null;
        dispatch({ type: "playing", playing: false });
      }
    },
    [readPageAloud, tr],
  );

  const select = useCallback(async (stepIndex: number) => {
    const token = ++run.current;
    narrator.current?.stop();
    setScene(null);
    dispatch({ type: "playing", playing: false });
    dispatch({ type: "active", index: stepIndex });
    const step = latest.current.tour[stepIndex];
    if (!step) return;
    setAnnounce(localizePlace(step.place, langRef.current).name);
    await mapRef.current?.flyTo(step.place);
    if (token === run.current && voice.current && narrator.current?.supported)
      await narrator.current.speak(speakable(step.sentence), voiceLanguage(step.sentence));
  }, [voiceLanguage]);

  /** Select a place on a given page (switching to that page's tour). */
  const selectOnPage = useCallback(
    (placeId: string, pageIndex: number) => {
      if (latest.current.pageIndex !== pageIndex || latest.current.tourKind !== "page") {
        dispatch({ type: "page", index: pageIndex });
        latest.current = { ...latest.current, pageIndex, tour: pageTour(latest.current.reading, pageIndex), tourKind: "page" };
      }
      const i = latest.current.tour.findIndex((s) => s.place.id === placeId);
      if (i >= 0) void select(i);
    },
    [select],
  );

  // Keep the active word in view so the thread can be drawn from it.
  useEffect(() => {
    if (state.active === null) return;
    const word = document.querySelector<HTMLElement>("[data-stitch-from]");
    word?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [state.active, state.pageIndex]);

  // ------------------------------------------------ reading a photo

  const read = useCallback(
    async (image: Blob, source: OcrResult["source"]) => {
      stop();
      readingAbort.current?.abort();
      const service = capture.current;
      if (!service) return;
      const old = latest.current.preview;
      if (old) URL.revokeObjectURL(old);
      const leave = leaves.current;
      dispatch({ type: "reading", preview: URL.createObjectURL(image), bookProgress: null });
      setAnnounce(tr("say.reading"));
      const t0 = performance.now();
      try {
        const page = await service.recognize(
          image,
          source,
          (progress) => dispatch({ type: "progress", progress }),
          ocrLanguagesFor(latest.current.bookId),
        );
        if (leave !== leaves.current) return;
        let bookId = latest.current.bookId;
        let notice: string | null = null;
        const guess = detectBook(page.text);
        if (guess && guess.book.id !== bookId) {
          bookId = guess.book.id;
          notice = recognizedNotice(guess.book);
        }
        const pageRead: PageRead = { number: 1, text: page.text, matches: finder.findPlaces(page.text, bookId), confidence: page.confidence, method: "ocr" };
        const readingResult: Reading = { name: "Photo", kind: "page", pages: [pageRead], partial: false, totalPages: 1, ms: performance.now() - t0 };
        dispatch({ type: "read", reading: readingResult, bookId, notice });
        panel.current?.scrollTo({ top: 0 });
        const steps = pageTour(readingResult, 0);
        setAnnounce(steps.length ? tr("say.found", { n: steps.length }) : tr("say.none"));
        if (steps.length) {
          if (bookId !== latest.current.bookId) await sleep(50);
          mapRef.current?.fitTo(steps.map((s) => s.place));
          // Start the journey on its own, unless the reader picks a place or presses stop first.
          const untouched = run.current;
          await sleep(1500);
          if (run.current === untouched && latest.current.phase === "result" && latest.current.reading === readingResult) void play(0);
        }
      } catch (error) {
        console.error(error);
        dispatch({ type: "problem", problem: READ_FAILED });
      }
    },
    [finder, play, stop, tr],
  );

  // ------------------------------------------------ reading a PDF

  const readPdf = useCallback(
    /** `expected`: the prepared book this PDF is meant to be (its own full novel). Anything else starts as "any book". */
    async (file: Blob, name: string, expected?: string) => {
      stop();
      readingAbort.current?.abort();
      const abort = new AbortController();
      readingAbort.current = abort;
      const service = capture.current;
      if (!service) return;
      const old = latest.current.preview;
      if (old) URL.revokeObjectURL(old);
      const leave = leaves.current;
      const progress: BookProgress = { name, page: 0, pages: 0, method: "text", scanned: 0, found: [] };
      dispatch({ type: "reading", preview: null, bookProgress: { ...progress } });
      setAnnounce(tr("say.opening", { name }));
      const t0 = performance.now();
      let pdf: Awaited<ReturnType<typeof openPdf>> | null = null;
      try {
        pdf = await openPdf(await file.arrayBuffer());
        progress.pages = pdf.pages;
        let thumb: string | null = null;
        void pdf.thumbnail().then((url) => {
          thumb = url;
          if (url && !abort.signal.aborted) dispatch({ type: "preview", preview: url });
        });

        // A reader's own PDF is not the selected book just because that book is selected.
        let bookId = expected ?? ANY_BOOK;
        if (bookId !== latest.current.bookId) {
          // Show this book's atlas (or the plain world) from the first page, not the one that was selected.
          dispatch({ type: "book", bookId });
          dispatch({ type: "reading", preview: null, bookProgress: { ...progress } });
        }
        let notice: string | null = null;
        let decided = false;
        const pages: PageRead[] = [];
        const found = new Map<string, Place>();
        let lastPush = 0;
        const push = (force = false) => {
          const now = performance.now();
          if (!force && now - lastPush < 60) return;
          lastPush = now;
          dispatch({ type: "bookProgress", bookProgress: { ...progress, found: [...found.values()] } });
        };
        const addMatches = (page: PageRead) => {
          page.matches = finder.findPlaces(page.text, bookId);
          for (const m of page.matches) if (!found.has(m.place.id)) found.set(m.place.id, m.place);
        };

        for await (const pg of pdf.read({
          capture: service,
          signal: abort.signal,
          languages: ocrLanguagesFor(bookId),
          onProgress: (p) => {
            progress.page = p.page;
            progress.method = p.method;
            if (p.ocr) dispatch({ type: "progress", progress: p.ocr });
            push(p.method === "ocr");
          },
        })) {
          if (pg.method === "ocr") progress.scanned++;
          const page: PageRead = { number: pg.number, text: pg.text, matches: [], confidence: pg.confidence, method: pg.method };
          pages.push(page);
          if (!decided && (pages.length >= DETECT_AFTER_PAGES || pages.length === pdf.pages)) {
            // Decide which book this is from its first pages, then match them all.
            decided = true;
            const guess = detectWholeBook(pages.map((p) => p.text).join("\n"));
            if (guess && guess.book.id !== bookId) {
              bookId = guess.book.id;
              if (!expected) notice = recognizedNotice(guess.book);
            }
            if (bookId !== latest.current.bookId) {
              dispatch({ type: "book", bookId });
              dispatch({ type: "reading", preview: thumb, bookProgress: { ...progress, found: [] } });
            }
            pages.forEach(addMatches);
          } else if (decided) {
            addMatches(page);
          }
          push();
          // Let the browser paint between text pages.
          if (pg.method === "text" && pages.length % 4 === 0) await sleep(0);
        }
        if (leave !== leaves.current) return;
        if (!decided) pages.forEach(addMatches);
        push(true);
        const partial = pages.length < pdf.pages;
        const libraryId = `${name}|${file.size}`;
        const readingResult: Reading = { name, kind: "book", pages, partial, totalPages: pdf.pages, ms: performance.now() - t0, libraryId };
        if (pages.length === 0) throw new Error("No pages read");
        dispatch({ type: "read", reading: readingResult, bookId, notice });
        // Keep the text (not the PDF) in this browser, so the book can be reopened where the reader left it.
        void library.current
          ?.save(
            // The title of the file the reader opened, not the prepared book it was recognized as.
            { id: libraryId, title: bookTitle(pdf.title, name), bookId, totalPages: pdf.pages, pagesRead: pages.length, partial },
            pages.map((p) => ({ number: p.number, text: p.text, confidence: p.confidence, method: p.method })),
          )
          .then(() => {
            void refreshShelf();
            return navigator.storage?.persist?.();
          })
          .catch(() => {});
        panel.current?.scrollTo({ top: 0 });
        setAnnounce(tr("say.readBook", { pages: pages.length, n: found.size }));
        const b = getBook(bookId);
        if (found.size) mapRef.current?.showView(b?.view ?? WORLD_VIEW);
      } catch (error) {
        if (abort.signal.aborted && latest.current.phase !== "reading") return;
        console.error(error);
        dispatch({ type: "problem", problem: PDF_FAILED });
      } finally {
        void pdf?.close();
      }
    },
    [finder, stop, tr, refreshShelf],
  );

  const readFile = useCallback((file: File) => (isPdf(file) ? readPdf(file, file.name) : read(file, "upload")), [read, readPdf]);

  const readSample = useCallback(
    async (sample: SamplePage) => {
      try {
        const res = await fetch(sample.image);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await read(await res.blob(), "sample");
      } catch {
        dispatch({ type: "problem", problem: SAMPLE_FAILED });
      }
    },
    [read],
  );

  const readWholeBook = useCallback(
    async (b: Book) => {
      try {
        const res = await fetch(b.pdf);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await readPdf(await res.blob(), `${b.title}.pdf`, b.id);
      } catch {
        dispatch({ type: "problem", problem: BOOK_FAILED });
      }
    },
    [readPdf],
  );

  /** Opens a book from the library, on the page where the reader left it. No PDF and no OCR needed. */
  const openSaved = useCallback(
    async (id: string) => {
      stop();
      readingAbort.current?.abort();
      const t0 = performance.now();
      try {
        const stored = await library.current?.load(id);
        if (!stored || stored.pages.length === 0) throw new Error("Saved book not found");
        const { entry } = stored;
        // Older saves could carry the book that happened to be selected; decide again from the text.
        const own = fullNovelOf(id)?.id;
        const guess = own ? undefined : detectWholeBook(stored.pages.slice(0, DETECT_AFTER_PAGES).map((p) => p.text).join("\n"));
        const bookId = own ?? guess?.book.id ?? ANY_BOOK;
        if (bookId !== latest.current.bookId) dispatch({ type: "book", bookId });
        const pages: PageRead[] = stored.pages.map((p) => ({
          number: p.number,
          text: p.text,
          confidence: p.confidence,
          method: p.method,
          matches: finder.findPlaces(p.text, bookId),
        }));
        const resumed: Reading = {
          name: entry.title,
          kind: "book",
          pages,
          partial: entry.partial,
          totalPages: entry.totalPages,
          ms: performance.now() - t0,
          libraryId: id,
        };
        dispatch({ type: "read", reading: resumed, bookId, notice: null });
        dispatch({ type: "page", index: entry.lastPageIndex });
        panel.current?.scrollTo({ top: 0 });
        const placeCount = new Set(pages.flatMap((p) => p.matches.map((m) => m.place.id))).size;
        setAnnounce(tr("say.readBook", { pages: pages.length, n: placeCount }));
        if (placeCount) mapRef.current?.showView(getBook(bookId)?.view ?? WORLD_VIEW);
      } catch (error) {
        console.error(error);
        dispatch({ type: "problem", problem: LIBRARY_FAILED });
      }
    },
    [finder, stop, tr],
  );

  const removeSaved = useCallback(
    async (id: string) => {
      try {
        await library.current?.remove(id);
      } catch {
        /* nothing to remove */
      }
      void refreshShelf();
    },
    [refreshShelf],
  );

  const stopReading = () => readingAbort.current?.abort();

  /** Back to the start screen from any screen: stops the voice, the camera and any reading. */
  const goHome = useCallback(() => {
    leaves.current++;
    setAloud(null);
    stop();
    readingAbort.current?.abort();
    dispatch({ type: "home" });
  }, [stop]);

  // The phone's back button (and the browser's) steps back inside the app instead of leaving it.
  // Each open level (a reading or the camera, then the About dialog) owns one history entry.
  const depth = (state.phase !== "idle" ? 1 : 0) + (aboutOpen ? 1 : 0);
  const depthRef = useRef(depth);
  const pushed = useRef(0);
  useEffect(() => {
    depthRef.current = depth;
    if (typeof window === "undefined") return;
    while (pushed.current < depth) {
      pushed.current++;
      // Keep the router's own state in the entry: Next.js reloads the page on Back without it.
      window.history.pushState({ ...window.history.state, hauntedAtlas: pushed.current }, "");
    }
    if (pushed.current > depth) {
      // Closed from inside the app: drop the extra entries so Back does not stop on them.
      const extra = pushed.current - depth;
      pushed.current = depth;
      window.history.go(-extra);
    }
  }, [depth]);
  useEffect(() => {
    // Entries left from before a reload are not ours to count.
    const own = window.history.state?.hauntedAtlas;
    if (typeof own === "number" && own > 0) window.history.replaceState({ ...window.history.state, hauntedAtlas: 0 }, "");
    const onPop = (e: PopStateEvent) => {
      const mine = typeof e.state?.hauntedAtlas === "number";
      const now = mine ? e.state.hauntedAtlas : 0;
      const wanted = depthRef.current;
      // A step between our own entries (same page): the Next.js router must not handle it,
      // because in a static export it reloads the page instead.
      if (mine || pushed.current > 0) e.stopImmediatePropagation();
      pushed.current = now;
      if (now >= wanted) return; // our own history.go() after closing something
      if (aboutRef.current) {
        setAboutOpen(false);
        if (now < wanted - 1 && latest.current.phase !== "idle") goHome();
      } else if (latest.current.phase !== "idle") {
        goHome();
      }
    };
    // Capture phase: runs before the router's own listener on window.
    window.addEventListener("popstate", onPop, { capture: true });
    return () => window.removeEventListener("popstate", onPop, { capture: true });
  }, [goHome]);

  const openCamera = () => {
    stop();
    capture.current?.warmUp();
    dispatch({ type: "camera" });
  };

  const onCameraProblem = useCallback(
    (problem: CameraProblem) =>
      dispatch({
        type: "problem",
        problem: { title: `camera.${problem.code}.title` as StringKey, detail: `camera.${problem.code}.detail` as StringKey },
      }),
    [],
  );

  const onMapReady = useCallback((controller: MapController, element: HTMLElement) => {
    setMap(controller);
    setMapElement(element);
  }, []);

  const onMapSelect = useCallback(
    (place: Place) => {
      const s = latest.current;
      const i = s.tour.findIndex((t) => t.place.id === place.id);
      if (i >= 0) return void select(i);
      // In a book, jump to the first page that mentions the place.
      const pageIndex = s.reading?.pages.findIndex((p) => p.matches.some((m) => m.place.id === place.id)) ?? -1;
      if (pageIndex >= 0) selectOnPage(place.id, pageIndex);
    },
    [select, selectOnPage],
  );

  const changeBook = (bookId: string) => {
    setAloud(null);
    if (bookId.startsWith(SAVED)) {
      void openSaved(bookId.slice(SAVED.length));
      return;
    }
    stop();
    readingAbort.current?.abort();
    map?.clear();
    dispatch({ type: "book", bookId });
  };

  const reset = () => {
    stop();
    dispatch({ type: "reset" });
    map?.showView(book?.view ?? WORLD_VIEW);
  };

  const goToPage = useCallback(
    (index: number) => {
      stop();
      dispatch({ type: "page", index });
      panel.current?.querySelector("#transcript-title")?.scrollIntoView({ block: "start", behavior: "smooth" });
    },
    [stop],
  );

  // Keyboard: ← → turn pages in a book, Escape stops the journey.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const s = latest.current;
      if (e.key === "Escape" && s.playing) stop();
      if (s.phase !== "result" || s.reading?.kind !== "book" || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") goToPage(s.pageIndex + 1);
      if (e.key === "ArrowLeft") goToPage(s.pageIndex - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goToPage, stop]);

  // ------------------------------------------------ render

  const activeStep = state.active !== null ? state.tour[state.active] : null;
  const page = reading?.pages[state.pageIndex] ?? null;
  const pageSteps = useMemo(() => pageTour(reading, state.pageIndex), [reading, state.pageIndex]);
  const activeMatch = activeStep && activeStep.pageIndex === state.pageIndex ? activeStep.matchIndex : null;
  const foundOfBook = book ? (liveFound ?? state.found).filter((p) => p.bookId === book.id).length : 0;
  const lowConfidence = !isBook && page && (page.confidence < 0.35 || page.text.trim().length < 20);
  const localIndex = useMemo(() => bookIndex.map((e) => ({ ...e, place: L(e.place) })), [bookIndex, L]);
  const activePages =
    isBook && activeStep ? bookIndex.find((e) => e.place.id === activeStep.place.id)?.pageIndexes.map((i) => reading!.pages[i].number) : undefined;

  const hasJourney = isBook ? bookTour.length > 0 : pageSteps.length > 0;
  const canReadPage = !!page && page.text.trim().length >= 40;
  const textLang = book?.language ?? (page ? guessLanguage(page.text) : lang);

  const getNarrator = useCallback(() => narrator.current, []);

  /** Previous or next place of the journey. Keeps playing if it was playing; otherwise shows just that place. */
  const stepBy = (delta: 1 | -1) => {
    const s = latest.current;
    if (aloud === "book") {
      const target = s.pageIndex + delta;
      if (!s.reading || target < 0 || target >= s.reading.pages.length) return;
      if (s.playing) void playBook(target);
      else {
        aloudAt.current = { page: target, sentence: 0 };
        goToPage(target);
      }
      return;
    }
    if (s.tour.length === 0) return;
    const target = Math.max(0, Math.min(s.tour.length - 1, (s.active ?? -1) + delta));
    if (s.playing) void play(target);
    else void select(target);
  };
  const pageCount = reading?.pages.length ?? 0;
  const canStepBack = aloud === "book" ? state.pageIndex > 0 : state.active !== null && state.active > 0;
  const canStepOn =
    aloud === "book"
      ? state.pageIndex < pageCount - 1
      : state.tour.length > 0 && (state.active === null || state.active < state.tour.length - 1);
  const showTransport = aloud === "book" || (state.tour.length > 0 && (state.playing || state.active !== null));
  /** Continue reading the book aloud: from the sentence where it paused, or from the top of this page. */
  const continueBook = () => {
    const at = aloudAt.current;
    void playBook(state.pageIndex, at && at.page === state.pageIndex ? at.sentence : 0);
  };

  // The whole novel of this book, if the reader opened it before: the start screen continues it.
  const fullBookFile = book ? `${book.title}.pdf|` : null;
  const savedFullBook = fullBookFile ? shelf.entries.find((e) => e.bookId === book!.id && e.id.startsWith(fullBookFile)) : undefined;
  const otherShelf = savedFullBook ? shelf.entries.filter((e) => e.id !== savedFullBook.id) : shelf.entries;
  // The reader's own books (not a prepared novel's own file) are added to the book selector.
  const myBooks = shelf.entries.filter((e) => !fullNovelOf(e.id));
  const openLibraryId = state.reading?.libraryId;
  const selectedBook = openLibraryId && myBooks.some((e) => e.id === openLibraryId) ? SAVED + openLibraryId : state.bookId;

  const startJourney = (kind: "page" | "book") => {
    const tour = kind === "book" ? bookTour : pageSteps;
    if (state.tourKind !== kind) {
      dispatch({ type: "tour", kind, tour });
      latest.current = { ...latest.current, tour, tourKind: kind, active: null };
    }
    const from = state.tourKind === kind && state.active !== null && state.active < tour.length - 1 ? state.active : 0;
    void play(from);
  };

  const num = (n: number | string) => <span className="font-serif [font-variant-numeric:lining-nums]">{n}</span>;
  const activePlace = activeStep ? L(activeStep.place) : null;
  const scannedCount = reading ? reading.pages.filter((p) => p.method === "ocr").length : 0;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {/* Header */}
      <header className="relative z-30 flex items-center justify-between gap-3 border-b border-gold/25 bg-ink px-4 py-2.5 sm:px-6">
        <a href="./" className="flex min-w-0 items-center gap-3" aria-label={t("app.home")}>
          <Sigil size={34} />
          <span className="min-w-0 overflow-hidden">
            <span className="block whitespace-nowrap font-display text-[1.3rem] leading-none text-parchment max-[459px]:sr-only sm:text-[1.55rem]">Haunted Atlas</span>
            <span className="hidden font-caps text-[0.8rem] tracking-[0.14em] text-mist sm:block">{t("app.tagline")}</span>
          </span>
        </a>
        <div className="flex shrink-0 items-center gap-2">
          <label className="sr-only" htmlFor="book">
            {t("header.book")}
          </label>
          <select
            id="book"
            value={selectedBook}
            onChange={(e) => changeBook(e.target.value)}
            className="btn-night !min-h-10 max-w-[8.5rem] appearance-none !px-3 !text-base sm:max-w-none"
          >
            {BOOKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortTitle}
              </option>
            ))}
            <option value={ANY_BOOK}>{t("header.anyBook")}</option>
            {myBooks.length > 0 && (
              <optgroup label={t("header.myBooks")}>
                {myBooks.map((e) => (
                  <option key={e.id} value={SAVED + e.id}>
                    {e.title.length > 32 ? `${e.title.slice(0, 31)}…` : e.title}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <div role="group" aria-label={t("header.language")} className="flex overflow-hidden rounded-[0.6rem] border border-gold/45 bg-ink-2/80">
            {(["en", "es"] as const).map((code) => (
              <button
                key={code}
                type="button"
                lang={code}
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                className={`min-h-10 px-2.5 font-caps text-sm tracking-wider transition ${
                  lang === code ? "bg-gold/25 text-parchment" : "text-mist hover:text-parchment"
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className="btn-night !min-h-10 !px-2.5" onClick={() => setAboutOpen(true)} aria-label={t("header.aboutLabel")}>
            <InfoIcon />
            <span className="hidden md:inline">{t("header.about")}</span>
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[minmax(390px,480px)_1fr]">
        {/* Map */}
        <section className="atlas-space sticky top-0 z-20 h-[44dvh] min-h-[260px] border-b border-gold/25 lg:relative lg:order-2 lg:h-auto lg:border-b-0" aria-label={t("atlas.region")}>
          <AtlasMap onReady={onMapReady} onSelect={onMapSelect} cityLights={CITY_LIGHTS} />
          {scene && <SceneOverlay key={`${scene.image ?? ""}|${scene.sentence}`} scene={scene} onClose={() => setScene(null)} />}
          <div className="absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-1.25rem)] rounded-lg border border-gold/30 bg-ink/80 px-3 py-2 backdrop-blur-md sm:left-4 sm:top-4 sm:px-3.5 sm:py-2.5">
            <p className="hidden font-caps text-[0.78rem] tracking-[0.14em] text-mist sm:block">
              {book ? t("atlas.of", { title: book.title }) : t("atlas.ofAny")}
            </p>
            <p className="font-display text-base leading-tight text-parchment sm:text-lg">
              {book
                ? state.revealAll
                  ? t("atlas.allRevealed", { n: book.places.length })
                  : t("atlas.found", { found: foundOfBook, total: book.places.length })
                : t("atlas.cities", { n: (liveFound ?? state.found).length })}
            </p>
            {(book || state.found.length > 0) && (
              <div className="mt-2 flex gap-2">
                {book && (
                  <button type="button" className="btn-night !min-h-8 !px-2.5 !text-sm" onClick={() => dispatch({ type: "reveal" })} aria-pressed={state.revealAll}>
                    <EyeIcon size={16} />
                    <span>
                      {state.revealAll ? (
                        t("atlas.hideRest")
                      ) : (
                        <>
                          <span className="hidden sm:inline">{t("atlas.revealBook")}</span>
                          <span className="sm:hidden">{t("atlas.revealShort")}</span>
                        </>
                      )}
                    </span>
                  </button>
                )}
                {state.found.length > 0 && (
                  <button type="button" className="btn-night !min-h-8 !px-2.5 !text-sm" onClick={reset} aria-label={t("atlas.reset")} title={t("atlas.reset")}>
                    <ResetIcon size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Page panel */}
        <aside ref={panel} data-panel className="paper relative z-10 flex-1 px-5 py-6 sm:px-7 lg:order-1 lg:overflow-y-auto" aria-label={t("page.title")}>
          {state.problem && (
            <div role="alert" className="mb-5 rounded-lg border border-blood/40 bg-blood/10 p-4">
              <p className="font-display text-lg text-blood">{t(state.problem.title)}</p>
              <p className="mt-1 text-sepia/90">{t(state.problem.detail)}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {state.problem.title.startsWith("camera.") && (
                  <button type="button" className="btn-wax !min-h-9 !text-base" onClick={() => nativeCamera.current?.click()}>
                    <CameraIcon size={18} /> {t("camera.native")}
                  </button>
                )}
                <button type="button" className="btn-quill !min-h-9 !text-base" onClick={() => uploadInput.current?.click()}>
                  <UploadIcon size={18} /> {t("start.upload")}
                </button>
                <button type="button" className="btn-quill !min-h-9 !text-base" onClick={() => dispatch({ type: "problem", problem: null })}>
                  {t("problem.dismiss")}
                </button>
              </div>
            </div>
          )}
          <NativeCameraInput ref={nativeCamera} onPhoto={(photo) => void read(photo, "camera")} />
          <input
            ref={uploadInput}
            type="file"
            accept="image/*,application/pdf,.pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void readFile(file);
            }}
          />

          {state.phase === "idle" && (
            <StartPanel
              book={book}
              placeCount={GAZETTEER.length}
              onOpenCamera={openCamera}
              onUpload={(f) => void readFile(f)}
              onSample={(s) => void readSample(s)}
              onWholeBook={(b) => void readWholeBook(b)}
              resume={
                savedFullBook
                  ? {
                      page: savedFullBook.lastPageIndex + 1,
                      total: savedFullBook.totalPages,
                      pct: progressPercent(savedFullBook),
                      onResume: () => void openSaved(savedFullBook.id),
                    }
                  : undefined
              }
              shelf={
                <LibraryShelf entries={otherShelf} persistent={shelf.persistent} onOpen={(id) => void openSaved(id)} onRemove={(id) => void removeSaved(id)} />
              }
            />
          )}

          {state.phase === "camera" && (
            <CameraView onCapture={(b) => void read(b, "camera")} onCancel={() => dispatch({ type: "home" })} onError={onCameraProblem} />
          )}

          {state.phase === "reading" && (
            <ReadingProgress
              preview={state.preview}
              progress={state.progress}
              book={state.bookProgress ? { ...state.bookProgress, found: state.bookProgress.found.map(L) } : null}
              onStop={stopReading}
            />
          )}

          {state.phase === "result" && reading && page && (
            <div className="flex flex-col gap-5">
              {/* Heading */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-caps text-sm tracking-[0.12em] text-sepia-2">
                    {isBook
                      ? t("result.bookLine", {
                          name: reading.name,
                          pages: reading.partial ? t("result.partOf", { read: reading.pages.length, total: reading.totalPages }) : reading.pages.length,
                          secs: (reading.ms / 1000).toFixed(1),
                        })
                      : t("result.pageRead", { pct: Math.round(page.confidence * 100) })}
                  </p>
                  <h2 className="font-display text-[1.75rem] leading-tight text-sepia">
                    {isBook
                      ? bookIndex.length === 1
                        ? t("result.inBookOne")
                        : t("result.inBook", { n: bookIndex.length })
                      : pageSteps.length === 0
                        ? t("result.none")
                        : pageSteps.length === 1
                          ? t("result.one")
                          : t("result.many", { n: pageSteps.length })}
                  </h2>
                </div>
                <div className="flex gap-2">
                  {!isBook && (
                    <button type="button" className="btn-quill !min-h-10 !text-base" onClick={openCamera}>
                      {t("result.nextPage")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-quill !min-h-10 !text-base"
                    onClick={() => {
                      stop();
                      dispatch({ type: "home" });
                    }}
                  >
                    {t("result.back")}
                  </button>
                </div>
              </div>

              {state.notice && (
                <p className="flex items-start gap-2 rounded-lg border border-gold/50 bg-parchment-2/80 p-3 text-sepia" role="status">
                  <BookIcon size={18} className="mt-0.5 shrink-0 text-blood" />
                  {t("result.recognized", { title: state.notice })}
                </p>
              )}
              {isBook && reading.partial && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  {t("result.partial", { n: reading.pages.at(-1)?.number ?? 0 })}
                </p>
              )}
              {isBook && scannedCount > 0 && (
                <p className="text-sm text-sepia-2">
                  {scannedCount === reading.pages.length ? t("result.allScanned", { n: scannedCount }) : t("result.someScanned", { n: scannedCount })}
                </p>
              )}
              {lowConfidence && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  {t("result.lowConfidence")}
                </p>
              )}
              {!lowConfidence && !isBook && pageSteps.length === 0 && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  {prepared ? t("result.noneBook") : t("result.noneAny")}
                </p>
              )}

              {/* Journey controls */}
              {(hasJourney || canReadPage) && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                  {showTransport && (
                    <button
                      type="button"
                      className="btn-quill !px-3"
                      onClick={() => stepBy(-1)}
                      disabled={!canStepBack}
                      aria-label={aloud === "book" ? t("journey.previousPage") : t("journey.previousLabel")}
                      title={aloud === "book" ? t("journey.previousPage") : t("journey.previousLabel")}
                    >
                      <SkipIcon dir="previous" size={18} />
                    </button>
                  )}
                  {state.playing ? (
                    <button type="button" className="btn-wax" onClick={stop}>
                      <PauseIcon /> {t("journey.pause")}
                    </button>
                  ) : aloud === "book" ? (
                    <button type="button" className="btn-wax" onClick={continueBook}>
                      <PlayIcon /> {t("journey.keepReading")}
                    </button>
                  ) : hasJourney ? (
                    <button type="button" className="btn-wax" onClick={() => startJourney(isBook ? "book" : "page")}>
                      <PlayIcon />{" "}
                      {isBook
                        ? state.tourKind === "book" && state.active !== null
                          ? t("journey.bookContinue")
                          : t("journey.book")
                        : state.active === null
                          ? t("journey.begin")
                          : t("journey.continue")}
                    </button>
                  ) : null}
                  {showTransport && (
                    <button
                      type="button"
                      className="btn-quill !px-3"
                      onClick={() => stepBy(1)}
                      disabled={!canStepOn}
                      aria-label={aloud === "book" ? t("journey.nextPage") : t("journey.nextLabel")}
                      title={aloud === "book" ? t("journey.nextPage") : t("journey.nextLabel")}
                    >
                      <SkipIcon dir="next" size={18} />
                    </button>
                  )}
                  </div>
                  {!state.playing && canReadPage && (
                    <button type="button" className={hasJourney ? "btn-quill" : "btn-wax"} onClick={() => void playPage()}>
                      <PlayIcon size={16} /> {t("journey.readPage")}
                    </button>
                  )}
                  {isBook && !state.playing && aloud !== "book" && (
                    <button type="button" className="btn-quill" onClick={() => void playBook(state.pageIndex)}>
                      <BookIcon size={16} /> {t("journey.readBook")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-quill"
                    onClick={() => {
                      if (voiceOn) narrator.current?.stop();
                      setVoiceOn(!voiceOn);
                    }}
                    aria-pressed={voiceOn}
                    disabled={!voiceSupported}
                    title={voiceSupported ? undefined : t("journey.noVoiceTitle")}
                  >
                    {voiceOn && voiceSupported ? <VoiceIcon /> : <MuteIcon />}
                    {voiceSupported ? (voiceOn ? t("journey.voiceOn") : t("journey.voiceOff")) : t("journey.noVoice")}
                  </button>
                  {voiceSupported && voiceOn && <VoicePicker getNarrator={getNarrator} lang={textLang} />}
                  {activeStep && (
                    <span className="font-caps text-sm tracking-wider text-sepia-2">
                      {t("journey.step", { i: state.active! + 1, n: state.tour.length })}
                    </span>
                  )}
                </div>
              )}

              {activePlace && <PlaceCard place={activePlace} pages={activePages ? pageRanges(activePages, 5) : undefined} />}

              {isBook && (
                <BookNavigator
                  part="pager"
                  pages={reading.pages}
                  pageIndex={state.pageIndex}
                  index={localIndex}
                  activePlaceId={activeStep?.place.id ?? null}
                  onGo={goToPage}
                  onPlace={(place, pageIndex) => selectOnPage(place.id, pageIndex)}
                />
              )}

              <section aria-labelledby="transcript-title">
                <h3 id="transcript-title" className="mb-2 flex items-baseline justify-between font-display text-xl text-sepia">
                  {isBook ? (
                    <>
                      <span>{t("page.number", { n: "\u0000" }).split("\u0000").flatMap((part, i) => (i ? [num(page.number), part] : [part]))}</span>
                      <span className="font-caps text-xs tracking-wider text-sepia-2">
                        {page.method === "ocr" ? t("page.scanned", { pct: Math.round(page.confidence * 100) }) : t("page.textLayer")}
                      </span>
                    </>
                  ) : (
                    t("page.title")
                  )}
                </h3>
                <Transcript
                  text={page.text}
                  matches={page.matches}
                  activeMatch={activeMatch}
                  titleFor={(p) => L(p).name}
                  lang={textLang}
                  onSelect={(matchIndex) => {
                    const id = page.matches[matchIndex]?.place.id;
                    if (id) selectOnPage(id, state.pageIndex);
                  }}
                />
              </section>

              {!isBook && pageSteps.length > 0 && (
                <section aria-labelledby="places-title">
                  <h3 id="places-title" className="mb-2 font-display text-xl text-sepia">
                    {t("page.places")}
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {pageSteps.map((s, i) => (
                      <li key={s.place.id}>
                        <button
                          type="button"
                          onClick={() => void select(i)}
                          aria-pressed={state.active === i}
                          className={`rounded-full border px-3 py-1.5 font-display text-[1.02rem] transition ${
                            state.active === i ? "border-thread bg-thread text-[#fff4e6]" : "border-sepia/30 bg-parchment-2/60 text-sepia hover:border-blood/60"
                          }`}
                        >
                          {L(s.place).name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {isBook && (
                <BookNavigator
                  part="index"
                  pages={reading.pages}
                  pageIndex={state.pageIndex}
                  index={localIndex}
                  activePlaceId={activeStep?.place.id ?? null}
                  onGo={goToPage}
                  onPlace={(place, pageIndex) => selectOnPage(place.id, pageIndex)}
                />
              )}
            </div>
          )}

          <p className="sr-only" role="status" aria-live="polite">
            {announce}
          </p>
        </aside>
      </main>

      <StitchOverlay map={map} mapElement={mapElement} place={scene ? null : (activeStep?.place ?? null)} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <StartupGuard />
    </div>
  );
}
