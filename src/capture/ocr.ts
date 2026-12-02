import type { CaptureService, OcrLanguage, OcrProgress, OcrResult } from "@/contracts";
import { cleanOcrText } from "./clean";
import { prepareImage } from "./preprocess";

/** Where `scripts/copy-vendor-assets.mjs` puts the OCR worker, core and language data. */
export const OCR_ASSET_BASE = "/ocr";

/** Tesseract status → the step id shown to the reader (translated in the UI). */
const STAGES: Record<string, string> = {
  "loading tesseract core": "wake",
  "initializing tesseract": "wake",
  "initialized tesseract": "wake",
  "loading language traineddata": "alphabet",
  "loading language traineddata (from cache)": "alphabet",
  "loaded language traineddata": "alphabet",
  "initializing api": "open",
  "initialized api": "open",
  "recognizing text": "read",
};

type TesseractWorker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;

/** "eng+spa" style key, in a stable order. */
export const languageKey = (languages: OcrLanguage[] = ["eng"]) =>
  [...new Set(languages.length ? languages : (["eng"] as OcrLanguage[]))].sort().join("+");

/**
 * Real OCR with Tesseract.js, fully offline: every asset is served by the app.
 * One worker is created on first use and reused for every page.
 */
export function createTesseractCaptureService(assetBase = OCR_ASSET_BASE): CaptureService {
  let worker: Promise<TesseractWorker> | null = null;
  let report: ((p: OcrProgress) => void) | undefined;
  // Languages the worker has loaded. Changing them reloads only the language models.
  let loaded = "eng";
  let switching: Promise<void> = Promise.resolve();

  const getWorker = () => {
    if (!worker) {
      loaded = "eng";
      worker = import("tesseract.js").then(({ createWorker, OEM }) =>
        createWorker("eng", OEM.LSTM_ONLY, {
          workerPath: `${assetBase}/worker.min.js`,
          corePath: assetBase,
          langPath: assetBase,
          // Served uncompressed; the host compresses the transfer (see copy-vendor-assets.mjs).
          gzip: false,
          logger: (m: { status: string; progress: number }) =>
            report?.({ stage: STAGES[m.status] ?? "read", progress: m.progress ?? 0 }),
        }),
      );
      worker.catch(() => {
        worker = null;
      });
    }
    return worker;
  };

  return {
    async recognize(image, source, onProgress, languages): Promise<OcrResult> {
      report = onProgress;
      onProgress?.({ stage: "prepare", progress: 0 });
      const [canvas, w] = await Promise.all([prepareImage(image), getWorker()]);
      const wanted = languageKey(languages);
      if (wanted !== loaded) {
        switching = switching.then(async () => {
          if (wanted === loaded) return;
          const { OEM } = await import("tesseract.js");
          await w.reinitialize(wanted, OEM.LSTM_ONLY);
          loaded = wanted;
        });
      }
      await switching;
      const { data } = await w.recognize(canvas);
      onProgress?.({ stage: "done", progress: 1 });
      return {
        text: cleanOcrText(data.text ?? ""),
        confidence: Math.max(0, Math.min(1, (data.confidence ?? 0) / 100)),
        source,
      };
    },
    warmUp() {
      void getWorker().catch(() => {});
    },
    async dispose() {
      const w = worker;
      worker = null;
      if (w) await (await w).terminate();
    },
  };
}
