"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { CaptureService, MapController, MapMarker, Narrator, OcrProgress, OcrResult, Place } from "@/contracts";
import { createTesseractCaptureService, isPdf, openPdf, type CameraProblem } from "@/capture";
import {
  buildBookTour,
  buildTour,
  indexPlaces,
  pageRanges,
  readingTime,
  routesFor,
  speakable,
  type PageRead,
  type TourStep,
} from "@/journey";
import { createSpeechNarrator } from "@/narration";
import { ANY_BOOK, BOOKS, createPlaceFinder, detectBook, GAZETTEER, getBook, type Book } from "@/places";
import AboutDialog from "@/ui/AboutDialog";
import BookNavigator, { nextPageWithPlaces } from "@/ui/BookNavigator";
import CameraView from "@/ui/CameraView";
import { BookIcon, EyeIcon, InfoIcon, MuteIcon, PlayIcon, ResetIcon, Sigil, StopIcon, UploadIcon, VoiceIcon } from "@/ui/icons";
import PlaceCard from "@/ui/PlaceCard";
import ReadingProgress, { type BookProgress } from "@/ui/ReadingProgress";
import type { SamplePage } from "@/ui/samples";
import StartPanel from "@/ui/StartPanel";
import StartupGuard from "@/ui/StartupGuard";
import StitchOverlay from "@/ui/StitchOverlay";
import Transcript from "@/ui/Transcript";

const AtlasMap = dynamic(() => import("@/map/AtlasMap"), { ssr: false });

const WORLD_VIEW = { center: [15, 25] as [number, number], zoom: 1.7 };
/** Pages read before deciding which prepared book a PDF is. */
const DETECT_AFTER_PAGES = 8;

// ---------------------------------------------------------------- state

type Phase = "idle" | "camera" | "reading" | "result";

interface Problem {
  title: string;
  detail: string;
}

interface Reading {
  name: string;
  kind: "page" | "book";
  pages: PageRead[];
  /** The reader stopped a PDF before its last page. */
  partial: boolean;
  totalPages: number;
  ms: number;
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

const noSubscribe = () => () => {};
/** True in browsers with speech synthesis. False while prerendering, so hydration matches. */
const useVoiceSupported = () =>
  useSyncExternalStore(
    noSubscribe,
    () => typeof window !== "undefined" && "speechSynthesis" in window,
    () => false,
  );

const READ_FAILED: Problem = {
  title: "The page could not be read",
  detail: "Something went wrong while reading the image. Try again, or try another photo.",
};
const PDF_FAILED: Problem = {
  title: "This PDF could not be opened",
  detail: "It may be damaged or protected with a password. Try another file, or a photo of a page.",
};

const recognizedNotice = (book: Book) => `Recognized ${book.title}. Using its prepared atlas.`;

// ---------------------------------------------------------------- component

export default function HauntedAtlas() {
  const [state, dispatch] = useReducer(reducer, initial);
  const [map, setMap] = useState<MapController | null>(null);
  const [mapElement, setMapElement] = useState<HTMLElement | null>(null);
  const [voiceOn, setVoiceOn] = useState(true);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const voiceSupported = useVoiceSupported();

  const finder = useMemo(() => createPlaceFinder(), []);
  const capture = useRef<CaptureService | null>(null);
  const narrator = useRef<Narrator | null>(null);
  const run = useRef(0);
  const readingAbort = useRef<AbortController | null>(null);
  const latest = useRef(state);
  const voice = useRef(voiceOn);
  const mapRef = useRef<MapController | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    latest.current = state;
    voice.current = voiceOn;
    mapRef.current = map;
  });

  useEffect(() => {
    capture.current = createTesseractCaptureService();
    narrator.current = createSpeechNarrator();
    const journeys = run; // a counter, not a DOM node: bumping it cancels the running journey
    const reading = readingAbort;
    return () => {
      journeys.current++;
      reading.current?.abort();
      narrator.current?.stop();
      void capture.current?.dispose();
    };
  }, []);

  const book = getBook(state.bookId);
  const prepared = !!book;
  const reading = state.reading;
  const isBook = reading?.kind === "book";

  const bookIndex = useMemo(() => (reading && reading.kind === "book" ? indexPlaces(reading.pages) : []), [reading]);
  const bookTour = useMemo(() => (reading && reading.kind === "book" ? buildBookTour(reading.pages) : []), [reading]);

  // ------------------------------------------------ map sync

  const liveFound = state.bookProgress?.found;
  const markers = useMemo<MapMarker[]>(() => {
    const active = state.active !== null ? state.tour[state.active]?.place.id : null;
    const foundList = liveFound ?? state.found;
    const found = new Set(foundList.map((p) => p.id));
    const list: MapMarker[] = [];
    const seen = new Set<string>();
    for (const p of book?.places ?? []) {
      seen.add(p.id);
      list.push({ place: p, state: p.id === active ? "active" : found.has(p.id) || state.revealAll ? "found" : "ghost" });
    }
    for (const p of foundList) if (!seen.has(p.id)) list.push({ place: p, state: p.id === active ? "active" : "found" });
    return list;
  }, [book, state.found, liveFound, state.active, state.tour, state.revealAll]);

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
    dispatch({ type: "playing", playing: false });
  }, []);

  const say = useCallback(async (sentence: string, token: number) => {
    const n = narrator.current;
    if (voice.current && n?.supported) await n.speak(speakable(sentence));
    else await sleep(readingTime(sentence));
    return token === run.current;
  }, []);

  const play = useCallback(
    async (from = 0) => {
      const token = ++run.current;
      narrator.current?.stop();
      const steps = latest.current.tour;
      if (steps.length === 0) return;
      dispatch({ type: "playing", playing: true });
      for (let i = from; i < steps.length; i++) {
        if (token !== run.current) return;
        dispatch({ type: "active", index: i });
        const pageNo = latest.current.reading?.pages[steps[i].pageIndex]?.number;
        const inBook = latest.current.reading?.kind === "book";
        setAnnounce(`${steps[i].place.name}${inBook && pageNo ? `, page ${pageNo}` : ""}. Step ${i + 1} of ${steps.length}.`);
        await mapRef.current?.flyTo(steps[i].place);
        if (token !== run.current) return;
        if (!(await say(steps[i].sentence, token))) return;
        await sleep(450);
      }
      if (token === run.current) dispatch({ type: "playing", playing: false });
    },
    [say],
  );

  const select = useCallback(async (stepIndex: number) => {
    const token = ++run.current;
    narrator.current?.stop();
    dispatch({ type: "playing", playing: false });
    dispatch({ type: "active", index: stepIndex });
    const step = latest.current.tour[stepIndex];
    if (!step) return;
    setAnnounce(step.place.name);
    await mapRef.current?.flyTo(step.place);
    if (token === run.current && voice.current && narrator.current?.supported) await narrator.current.speak(speakable(step.sentence));
  }, []);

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
      dispatch({ type: "reading", preview: URL.createObjectURL(image), bookProgress: null });
      setAnnounce("Reading the page.");
      const t0 = performance.now();
      try {
        const page = await service.recognize(image, source, (progress) => dispatch({ type: "progress", progress }));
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
        setAnnounce(steps.length ? `Found ${steps.length} places on this page.` : "No known places on this page.");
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
    [finder, play, stop],
  );

  // ------------------------------------------------ reading a PDF

  const readPdf = useCallback(
    async (file: Blob, name: string) => {
      stop();
      readingAbort.current?.abort();
      const abort = new AbortController();
      readingAbort.current = abort;
      const service = capture.current;
      if (!service) return;
      const old = latest.current.preview;
      if (old) URL.revokeObjectURL(old);
      const progress: BookProgress = { name, page: 0, pages: 0, method: "text", scanned: 0, found: [] };
      dispatch({ type: "reading", preview: null, bookProgress: { ...progress } });
      setAnnounce(`Opening ${name}.`);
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

        let bookId = latest.current.bookId;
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
            const guess = detectBook(pages.map((p) => p.text).join("\n"));
            if (guess && guess.book.id !== bookId) {
              bookId = guess.book.id;
              notice = recognizedNotice(guess.book);
              if (bookId !== latest.current.bookId) dispatch({ type: "book", bookId });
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
        if (!decided) pages.forEach(addMatches);
        push(true);
        const partial = pages.length < pdf.pages;
        const readingResult: Reading = { name, kind: "book", pages, partial, totalPages: pdf.pages, ms: performance.now() - t0 };
        if (pages.length === 0) throw new Error("No pages read");
        dispatch({ type: "read", reading: readingResult, bookId, notice });
        panel.current?.scrollTo({ top: 0 });
        setAnnounce(`Read ${pages.length} pages. Found ${found.size} places.`);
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
    [finder, stop],
  );

  const readFile = useCallback((file: File) => (isPdf(file) ? readPdf(file, file.name) : read(file, "upload")), [read, readPdf]);

  const readSample = useCallback(
    async (sample: SamplePage) => {
      try {
        const res = await fetch(sample.image);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await read(await res.blob(), "sample");
      } catch {
        dispatch({ type: "problem", problem: { title: "The sample page did not load", detail: "Check your connection and try again." } });
      }
    },
    [read],
  );

  const readWholeBook = useCallback(
    async (b: Book) => {
      try {
        const res = await fetch(b.pdf);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await readPdf(await res.blob(), `${b.title}.pdf`);
      } catch {
        dispatch({ type: "problem", problem: { title: "The book did not load", detail: "Check your connection and try again." } });
      }
    },
    [readPdf],
  );

  const stopReading = () => readingAbort.current?.abort();

  const openCamera = () => {
    stop();
    capture.current?.warmUp();
    dispatch({ type: "camera" });
  };

  const onCameraProblem = useCallback((problem: CameraProblem) => dispatch({ type: "problem", problem }), []);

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
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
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
  const activePages =
    isBook && activeStep ? bookIndex.find((e) => e.place.id === activeStep.place.id)?.pageIndexes.map((i) => reading!.pages[i].number) : undefined;

  const startJourney = (kind: "page" | "book") => {
    const tour = kind === "book" ? bookTour : pageSteps;
    if (state.tourKind !== kind) {
      dispatch({ type: "tour", kind, tour });
      latest.current = { ...latest.current, tour, tourKind: kind, active: null };
    }
    const from = state.tourKind === kind && state.active !== null && state.active < tour.length - 1 ? state.active : 0;
    void play(from);
  };

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {/* Header */}
      <header className="relative z-30 flex items-center justify-between gap-3 border-b border-gold/25 bg-ink px-4 py-2.5 sm:px-6">
        <a href="./" className="flex items-center gap-3" aria-label="Haunted Atlas, home">
          <Sigil size={34} />
          <span>
            <span className="block whitespace-nowrap font-display text-[1.4rem] leading-none text-parchment sm:text-[1.55rem]">Haunted Atlas</span>
            <span className="hidden font-caps text-[0.8rem] tracking-[0.14em] text-mist sm:block">A living map for printed books</span>
          </span>
        </a>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="book">
            Book
          </label>
          <select
            id="book"
            value={state.bookId}
            onChange={(e) => changeBook(e.target.value)}
            className="btn-night !min-h-10 max-w-[9.5rem] appearance-none !px-3 !text-base sm:max-w-none"
          >
            {BOOKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.shortTitle}
              </option>
            ))}
            <option value={ANY_BOOK}>Any book</option>
          </select>
          <button type="button" className="btn-night !min-h-10 !px-2.5" onClick={() => setAboutOpen(true)} aria-label="About and credits">
            <InfoIcon />
            <span className="hidden sm:inline">About</span>
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[minmax(390px,480px)_1fr]">
        {/* Map */}
        <section className="atlas-space sticky top-0 z-20 h-[44dvh] min-h-[260px] border-b border-gold/25 lg:relative lg:order-2 lg:h-auto lg:border-b-0" aria-label="The atlas">
          <AtlasMap onReady={onMapReady} onSelect={onMapSelect} />
          <div className="absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-1.25rem)] rounded-lg border border-gold/30 bg-ink/80 px-3 py-2 backdrop-blur-md sm:left-4 sm:top-4 sm:px-3.5 sm:py-2.5">
            <p className="hidden font-caps text-[0.78rem] tracking-[0.14em] text-mist sm:block">
              {book ? `The atlas of ${book.title}` : "The atlas of any book"}
            </p>
            <p className="font-display text-base leading-tight text-parchment sm:text-lg">
              {book ? (
                state.revealAll ? (
                  <>
                    All <span className="font-serif [font-variant-numeric:lining-nums]">{book.places.length}</span> places revealed
                  </>
                ) : (
                  <>
                    <span className="font-serif [font-variant-numeric:lining-nums]">
                      {foundOfBook} of {book.places.length}
                    </span>{" "}
                    places found
                  </>
                )
              ) : (
                <>
                  <span className="font-serif [font-variant-numeric:lining-nums]">{(liveFound ?? state.found).length}</span> cities found
                </>
              )}
            </p>
            {(book || state.found.length > 0) && (
              <div className="mt-2 flex gap-2">
                {book && (
                  <button type="button" className="btn-night !min-h-8 !px-2.5 !text-sm" onClick={() => dispatch({ type: "reveal" })} aria-pressed={state.revealAll}>
                    <EyeIcon size={16} />
                    <span>
                      {state.revealAll ? "Hide the rest" : "Reveal "}
                      {!state.revealAll && <span className="hidden sm:inline">the whole book</span>}
                      {!state.revealAll && <span className="sm:hidden">all</span>}
                    </span>
                  </button>
                )}
                {state.found.length > 0 && (
                  <button type="button" className="btn-night !min-h-8 !px-2.5 !text-sm" onClick={reset} aria-label="Reset the atlas">
                    <ResetIcon size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Page panel */}
        <aside ref={panel} data-panel className="paper relative z-10 flex-1 px-5 py-6 sm:px-7 lg:order-1 lg:overflow-y-auto" aria-label="The page">
          {state.problem && (
            <div role="alert" className="mb-5 rounded-lg border border-blood/40 bg-blood/10 p-4">
              <p className="font-display text-lg text-blood">{state.problem.title}</p>
              <p className="mt-1 text-sepia/90">{state.problem.detail}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-quill !min-h-9 !text-base" onClick={() => uploadInput.current?.click()}>
                  <UploadIcon size={18} /> Photo or PDF
                </button>
                <button type="button" className="btn-quill !min-h-9 !text-base" onClick={() => dispatch({ type: "problem", problem: null })}>
                  Dismiss
                </button>
              </div>
            </div>
          )}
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
              cityCount={GAZETTEER.length}
              onOpenCamera={openCamera}
              onUpload={(f) => void readFile(f)}
              onSample={(s) => void readSample(s)}
              onWholeBook={(b) => void readWholeBook(b)}
            />
          )}

          {state.phase === "camera" && (
            <CameraView onCapture={(b) => void read(b, "camera")} onCancel={() => dispatch({ type: "home" })} onError={onCameraProblem} />
          )}

          {state.phase === "reading" && (
            <ReadingProgress preview={state.preview} progress={state.progress} book={state.bookProgress} onStop={stopReading} />
          )}

          {state.phase === "result" && reading && page && (
            <div className="flex flex-col gap-5">
              {/* Heading */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-caps text-sm tracking-[0.12em] text-sepia-2">
                    {isBook
                      ? `${reading.name} · ${reading.partial ? `${reading.pages.length} of ${reading.totalPages}` : reading.pages.length} pages · ${(reading.ms / 1000).toFixed(1)} s`
                      : `Page read · ${Math.round(page.confidence * 100)}% sure`}
                  </p>
                  <h2 className="font-display text-[1.75rem] leading-tight text-sepia">
                    {isBook
                      ? `${bookIndex.length} ${bookIndex.length === 1 ? "place" : "places"} in this book`
                      : pageSteps.length === 0
                        ? "No known places here"
                        : pageSteps.length === 1
                          ? "One place on this page"
                          : `${pageSteps.length} places on this page`}
                  </h2>
                </div>
                <div className="flex gap-2">
                  {!isBook && (
                    <button type="button" className="btn-quill !min-h-10 !text-base" onClick={openCamera}>
                      Next page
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
                    Back
                  </button>
                </div>
              </div>

              {state.notice && (
                <p className="flex items-start gap-2 rounded-lg border border-gold/50 bg-parchment-2/80 p-3 text-sepia" role="status">
                  <BookIcon size={18} className="mt-0.5 shrink-0 text-blood" />
                  {state.notice}
                </p>
              )}
              {isBook && reading.partial && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  You stopped after page {reading.pages.at(-1)?.number}. The map shows the places up to there.
                </p>
              )}
              {isBook && reading.pages.some((p) => p.method === "ocr") && (
                <p className="text-sm text-sepia-2">
                  {(() => {
                    const n = reading.pages.filter((p) => p.method === "ocr").length;
                    return n === reading.pages.length
                      ? `All ${n} pages are scans, so each one was read with OCR.`
                      : `${n} scanned ${n === 1 ? "page was" : "pages were"} read with OCR; the rest came from the PDF's own text.`;
                  })()}
                </p>
              )}
              {lowConfidence && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  The photo looks blurry or dark, so some words may be wrong. Try again in better light, closer to the page.
                </p>
              )}
              {!lowConfidence && !isBook && pageSteps.length === 0 && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  {prepared
                    ? "None of the places of this book appear on this page. Try another page, or reveal the whole book on the map."
                    : "No major world city is named on this page. Try another page."}
                </p>
              )}

              {/* Journey controls */}
              {(isBook ? bookTour.length > 0 : pageSteps.length > 0) && (
                <div className="flex flex-wrap items-center gap-2">
                  {state.playing ? (
                    <button type="button" className="btn-wax" onClick={stop}>
                      <StopIcon /> Stop the journey
                    </button>
                  ) : (
                    <button type="button" className="btn-wax" onClick={() => startJourney(isBook ? "book" : "page")}>
                      <PlayIcon />{" "}
                      {isBook
                        ? state.tourKind === "book" && state.active !== null
                          ? "Continue through the book"
                          : "Journey through the book"
                        : state.active === null
                          ? "Begin the journey"
                          : "Continue the journey"}
                    </button>
                  )}
                  {isBook && !state.playing && pageSteps.length > 0 && (
                    <button type="button" className="btn-quill" onClick={() => startJourney("page")}>
                      <PlayIcon size={16} /> This page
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
                    title={voiceSupported ? undefined : "This browser has no voice. The journey still plays."}
                  >
                    {voiceOn && voiceSupported ? <VoiceIcon /> : <MuteIcon />}
                    {voiceSupported ? (voiceOn ? "Voice on" : "Voice off") : "No voice here"}
                  </button>
                  {activeStep && (
                    <span className="font-caps text-sm tracking-wider text-sepia-2">
                      Step {state.active! + 1} of {state.tour.length}
                    </span>
                  )}
                </div>
              )}

              {activeStep && <PlaceCard place={activeStep.place} pages={activePages ? pageRanges(activePages, 5) : undefined} />}

              {isBook && (
                <BookNavigator
                  part="pager"
                  pages={reading.pages}
                  pageIndex={state.pageIndex}
                  index={bookIndex}
                  activePlaceId={activeStep?.place.id ?? null}
                  onGo={goToPage}
                  onPlace={(place, pageIndex) => selectOnPage(place.id, pageIndex)}
                />
              )}

              <section aria-labelledby="transcript-title">
                <h3 id="transcript-title" className="mb-2 flex items-baseline justify-between font-display text-xl text-sepia">
                  {isBook ? (
                    <>
                      <span>
                        Page <span className="font-serif [font-variant-numeric:lining-nums]">{page.number}</span>
                      </span>
                      <span className="font-caps text-xs tracking-wider text-sepia-2">
                        {page.method === "ocr" ? `scanned · ${Math.round(page.confidence * 100)}% sure` : "text of the PDF"}
                      </span>
                    </>
                  ) : (
                    "The page"
                  )}
                </h3>
                <Transcript
                  text={page.text}
                  matches={page.matches}
                  activeMatch={activeMatch}
                  onSelect={(matchIndex) => {
                    const id = page.matches[matchIndex]?.place.id;
                    if (id) selectOnPage(id, state.pageIndex);
                  }}
                />
              </section>

              {!isBook && pageSteps.length > 0 && (
                <section aria-labelledby="places-title">
                  <h3 id="places-title" className="mb-2 font-display text-xl text-sepia">
                    Places on this page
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
                          {s.place.name}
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
                  index={bookIndex}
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

      <StitchOverlay map={map} mapElement={mapElement} place={activeStep?.place ?? null} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <StartupGuard />
    </div>
  );
}
