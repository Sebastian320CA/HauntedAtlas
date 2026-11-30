"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import type { CaptureService, MapController, MapMarker, Narrator, OcrProgress, OcrResult, Place, PlaceMatch } from "@/contracts";
import { createTesseractCaptureService, type CameraProblem } from "@/capture";
import { buildTour, readingTime, routesFor, speakable, type TourStep } from "@/journey";
import { createSpeechNarrator } from "@/narration";
import { ANY_BOOK, BOOKS, createPlaceFinder, GAZETTEER, getBook } from "@/places";
import AboutDialog from "@/ui/AboutDialog";
import CameraView from "@/ui/CameraView";
import { EyeIcon, InfoIcon, MuteIcon, PlayIcon, ResetIcon, Sigil, StopIcon, UploadIcon, VoiceIcon } from "@/ui/icons";
import PlaceCard from "@/ui/PlaceCard";
import ReadingProgress from "@/ui/ReadingProgress";
import type { SamplePage } from "@/ui/samples";
import StartPanel from "@/ui/StartPanel";
import StitchOverlay from "@/ui/StitchOverlay";
import Transcript from "@/ui/Transcript";

const AtlasMap = dynamic(() => import("@/map/AtlasMap"), { ssr: false });

// ---------------------------------------------------------------- state

type Phase = "idle" | "camera" | "reading" | "result";

interface Problem {
  title: string;
  detail: string;
}

interface State {
  bookId: string;
  phase: Phase;
  progress: OcrProgress | null;
  preview: string | null;
  page: OcrResult | null;
  matches: PlaceMatch[];
  steps: TourStep[];
  active: number | null;
  playing: boolean;
  found: Place[];
  revealAll: boolean;
  problem: Problem | null;
}

type Action =
  | { type: "book"; bookId: string }
  | { type: "camera" }
  | { type: "home" }
  | { type: "reading"; preview: string }
  | { type: "progress"; progress: OcrProgress }
  | { type: "read"; page: OcrResult; matches: PlaceMatch[]; steps: TourStep[] }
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
  page: null,
  matches: [],
  steps: [],
  active: null,
  playing: false,
  found: [],
  revealAll: false,
  problem: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "book":
      return { ...initial, bookId: action.bookId };
    case "camera":
      return { ...state, phase: "camera", problem: null, active: null, playing: false };
    case "home":
      return { ...state, phase: "idle", active: null, playing: false, progress: null };
    case "reading":
      return { ...state, phase: "reading", preview: action.preview, progress: null, problem: null, active: null, playing: false };
    case "progress":
      return { ...state, progress: action.progress };
    case "read": {
      const known = new Set(state.found.map((p) => p.id));
      const added = action.steps.map((s) => s.place).filter((p) => !known.has(p.id));
      return { ...state, phase: "result", page: action.page, matches: action.matches, steps: action.steps, active: null, found: [...state.found, ...added] };
    }
    case "problem":
      return { ...state, problem: action.problem, phase: action.problem && state.phase !== "result" ? "idle" : state.phase };
    case "active":
      return { ...state, active: action.index };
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
    return () => {
      journeys.current++;
      narrator.current?.stop();
      void capture.current?.dispose();
    };
  }, []);

  const book = getBook(state.bookId);
  const prepared = !!book;

  // ------------------------------------------------ map sync

  const markers = useMemo<MapMarker[]>(() => {
    const active = state.active !== null ? state.steps[state.active]?.place.id : null;
    const found = new Set(state.found.map((p) => p.id));
    const list: MapMarker[] = [];
    const seen = new Set<string>();
    for (const p of book?.places ?? []) {
      seen.add(p.id);
      list.push({ place: p, state: p.id === active ? "active" : found.has(p.id) || state.revealAll ? "found" : "ghost" });
    }
    for (const p of state.found) if (!seen.has(p.id)) list.push({ place: p, state: p.id === active ? "active" : "found" });
    return list;
  }, [book, state.found, state.active, state.steps, state.revealAll]);

  const routes = useMemo(() => {
    if (!book) return [];
    const byId = new Map(book.places.map((p) => [p.id, p]));
    const ids = state.revealAll ? new Set(byId.keys()) : new Set(state.found.map((p) => p.id));
    return routesFor(book.journeys, ids, byId);
  }, [book, state.found, state.revealAll]);

  useEffect(() => {
    map?.setMarkers(markers);
  }, [map, markers]);

  useEffect(() => {
    map?.showRoutes(routes);
  }, [map, routes]);

  // Frame the whole book when the map opens and when "reveal" is turned on.
  useEffect(() => {
    if (map && book && (state.revealAll || latest.current.found.length === 0)) {
      map.fitTo(book.places.filter((p) => p.kind !== "district"));
    }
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
      const steps = latest.current.steps;
      if (steps.length === 0) return;
      dispatch({ type: "playing", playing: true });
      for (let i = from; i < steps.length; i++) {
        if (token !== run.current) return;
        dispatch({ type: "active", index: i });
        setAnnounce(`${steps[i].place.name}. Step ${i + 1} of ${steps.length}.`);
        await mapRef.current?.flyTo(steps[i].place);
        if (token !== run.current) return;
        if (!(await say(steps[i].sentence, token))) return;
        await sleep(450);
      }
      if (token === run.current) dispatch({ type: "playing", playing: false });
    },
    [say],
  );

  const select = useCallback(
    async (stepIndex: number) => {
      const token = ++run.current;
      narrator.current?.stop();
      dispatch({ type: "playing", playing: false });
      dispatch({ type: "active", index: stepIndex });
      const step = latest.current.steps[stepIndex];
      if (!step) return;
      setAnnounce(step.place.name);
      await mapRef.current?.flyTo(step.place);
      if (token === run.current && voice.current && narrator.current?.supported) await narrator.current.speak(speakable(step.sentence));
    },
    [],
  );

  // Keep the active word in view so the thread can be drawn from it.
  useEffect(() => {
    if (state.active === null) return;
    const word = document.querySelector<HTMLElement>("[data-stitch-from]");
    word?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [state.active]);

  // ------------------------------------------------ reading

  const read = useCallback(
    async (image: Blob, source: OcrResult["source"]) => {
      stop();
      const service = capture.current;
      if (!service) return;
      const old = latest.current.preview;
      if (old) URL.revokeObjectURL(old);
      dispatch({ type: "reading", preview: URL.createObjectURL(image) });
      setAnnounce("Reading the page.");
      try {
        const page = await service.recognize(image, source, (progress) => dispatch({ type: "progress", progress }));
        const matches = finder.findPlaces(page.text, latest.current.bookId);
        const steps = buildTour(page.text, matches);
        dispatch({ type: "read", page, matches, steps });
        panel.current?.scrollTo({ top: 0 });
        setAnnounce(steps.length ? `Found ${steps.length} places on this page.` : "No known places on this page.");
        if (steps.length) {
          mapRef.current?.fitTo(steps.map((s) => s.place));
          // Start the journey on its own, unless the reader picks a place or presses stop first.
          const untouched = run.current;
          await sleep(1500);
          if (run.current === untouched && latest.current.phase === "result" && latest.current.page === page) void play(0);
        }
      } catch (error) {
        console.error(error);
        dispatch({ type: "problem", problem: READ_FAILED });
      }
    },
    [finder, play, stop],
  );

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
      const i = latest.current.steps.findIndex((s) => s.place.id === place.id);
      if (i >= 0) void select(i);
    },
    [select],
  );

  const changeBook = (bookId: string) => {
    stop();
    map?.clear();
    dispatch({ type: "book", bookId });
  };

  const reset = () => {
    stop();
    dispatch({ type: "reset" });
    map?.fitTo(book?.places.filter((p) => p.kind !== "district") ?? []);
  };

  // ------------------------------------------------ render

  const activeStep = state.active !== null ? state.steps[state.active] : null;
  const foundOfBook = book ? state.found.filter((p) => p.bookId === book.id).length : 0;
  const lowConfidence = state.page && (state.page.confidence < 0.35 || state.page.text.trim().length < 20);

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
            className="btn-night !min-h-10 max-w-[11rem] appearance-none !px-3 !text-base sm:max-w-none"
          >
            {BOOKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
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

      <main className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[minmax(390px,470px)_1fr]">
        {/* Map */}
        <section className="sticky top-0 z-20 h-[44dvh] min-h-[260px] border-b border-gold/25 lg:relative lg:order-2 lg:h-auto lg:border-b-0" aria-label="The atlas">
          <AtlasMap onReady={onMapReady} onSelect={onMapSelect} />
          {prepared && book && (
            <div className="absolute left-2.5 top-2.5 z-10 max-w-[calc(100%-1.25rem)] rounded-lg border border-gold/30 bg-ink/80 px-3 py-2 backdrop-blur-md sm:left-4 sm:top-4 sm:px-3.5 sm:py-2.5">
              <p className="hidden font-caps text-[0.78rem] tracking-[0.14em] text-mist sm:block">The atlas of {book.title}</p>
              <p className="font-display text-base leading-tight text-parchment sm:text-lg">
                {state.revealAll ? (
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
                )}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" className="btn-night !min-h-8 !px-2.5 !text-sm" onClick={() => dispatch({ type: "reveal" })} aria-pressed={state.revealAll}>
                  <EyeIcon size={16} />
                  <span>
                    {state.revealAll ? "Hide the rest" : "Reveal "}
                    {!state.revealAll && <span className="hidden sm:inline">the whole book</span>}
                    {!state.revealAll && <span className="sm:hidden">all</span>}
                  </span>
                </button>
                {state.found.length > 0 && (
                  <button type="button" className="btn-night !min-h-8 !px-2.5 !text-sm" onClick={reset} aria-label="Reset the atlas">
                    <ResetIcon size={16} />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Page panel */}
        <aside ref={panel} data-panel className="paper relative z-10 flex-1 px-5 py-6 sm:px-7 lg:order-1 lg:overflow-y-auto" aria-label="The page">
          {state.problem && (
            <div role="alert" className="mb-5 rounded-lg border border-blood/40 bg-blood/10 p-4">
              <p className="font-display text-lg text-blood">{state.problem.title}</p>
              <p className="mt-1 text-sepia/90">{state.problem.detail}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn-quill !min-h-9 !text-base" onClick={() => uploadInput.current?.click()}>
                  <UploadIcon size={18} /> Upload a photo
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
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void read(file, "upload");
            }}
          />

          {state.phase === "idle" && (
            <StartPanel
              bookTitle={book?.title ?? "any book"}
              prepared={prepared}
              placeCount={book?.places.length ?? 0}
              cityCount={GAZETTEER.length}
              onOpenCamera={openCamera}
              onUpload={(f) => void read(f, "upload")}
              onSample={(s) => void readSample(s)}
            />
          )}

          {state.phase === "camera" && (
            <CameraView onCapture={(b) => void read(b, "camera")} onCancel={() => dispatch({ type: "home" })} onError={onCameraProblem} />
          )}

          {state.phase === "reading" && <ReadingProgress preview={state.preview} progress={state.progress} />}

          {state.phase === "result" && state.page && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">
                    Page read · {Math.round(state.page.confidence * 100)}% sure
                  </p>
                  <h2 className="font-display text-[1.75rem] leading-tight text-sepia">
                    {state.steps.length === 0
                      ? "No known places here"
                      : state.steps.length === 1
                        ? "One place on this page"
                        : `${state.steps.length} places on this page`}
                  </h2>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn-quill !min-h-10 !text-base" onClick={openCamera}>
                    Next page
                  </button>
                  <button type="button" className="btn-quill !min-h-10 !text-base" onClick={() => { stop(); dispatch({ type: "home" }); }}>
                    Back
                  </button>
                </div>
              </div>

              {lowConfidence && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  The photo looks blurry or dark, so some words may be wrong. Try again in better light, closer to the page.
                </p>
              )}
              {!lowConfidence && state.steps.length === 0 && (
                <p className="rounded-lg border border-sepia/30 bg-parchment-2/70 p-3 text-sepia/90" role="status">
                  {prepared
                    ? "None of the places of this book appear on this page. Try another page, or reveal the whole book on the map."
                    : "No major world city is named on this page. Try another page."}
                </p>
              )}

              {state.steps.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {state.playing ? (
                    <button type="button" className="btn-wax" onClick={stop}>
                      <StopIcon /> Stop the journey
                    </button>
                  ) : (
                    <button type="button" className="btn-wax" onClick={() => void play(state.active !== null && state.active < state.steps.length - 1 ? state.active : 0)}>
                      <PlayIcon /> {state.active === null ? "Begin the journey" : "Continue the journey"}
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
                      Step {state.active! + 1} of {state.steps.length}
                    </span>
                  )}
                </div>
              )}

              {activeStep && <PlaceCard place={activeStep.place} />}

              <section aria-labelledby="transcript-title">
                <h3 id="transcript-title" className="mb-2 font-display text-xl text-sepia">
                  The page
                </h3>
                <Transcript
                  text={state.page.text}
                  matches={state.matches}
                  activeMatch={activeStep?.matchIndex ?? null}
                  onSelect={(matchIndex) => {
                    const id = state.matches[matchIndex]?.place.id;
                    const i = state.steps.findIndex((s) => s.place.id === id);
                    if (i >= 0) void select(i);
                  }}
                />
              </section>

              {state.steps.length > 0 && (
                <section aria-labelledby="places-title">
                  <h3 id="places-title" className="mb-2 font-display text-xl text-sepia">
                    Places on this page
                  </h3>
                  <ul className="flex flex-wrap gap-2">
                    {state.steps.map((s, i) => (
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
            </div>
          )}

          <p className="sr-only" role="status" aria-live="polite">
            {announce}
          </p>
        </aside>
      </main>

      <StitchOverlay map={map} mapElement={mapElement} place={activeStep?.place ?? null} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
