import type { CaptureService, OcrProgress, OcrResult } from "@/contracts";
import { cleanOcrText } from "./clean";
import { prepareImage } from "./preprocess";

/** Where `scripts/copy-vendor-assets.mjs` puts the OCR worker, core and language data. */
export const OCR_ASSET_BASE = "/ocr";

const STAGES: Record<string, string> = {
  "loading tesseract core": "Waking the reading engine",
  "initializing tesseract": "Waking the reading engine",
  "initialized tesseract": "Waking the reading engine",
  "loading language traineddata": "Learning the alphabet",
  "loading language traineddata (from cache)": "Learning the alphabet",
  "loaded language traineddata": "Learning the alphabet",
  "initializing api": "Opening the book",
  "initialized api": "Opening the book",
  "recognizing text": "Reading the page",
};

type TesseractWorker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;

/**
 * Real OCR with Tesseract.js, fully offline: every asset is served by the app.
 * One worker is created on first use and reused for every page.
 */
export function createTesseractCaptureService(assetBase = OCR_ASSET_BASE): CaptureService {
  let worker: Promise<TesseractWorker> | null = null;
  let report: ((p: OcrProgress) => void) | undefined;

  const getWorker = () => {
    if (!worker) {
      worker = import("tesseract.js").then(({ createWorker, OEM }) =>
        createWorker("eng", OEM.LSTM_ONLY, {
          workerPath: `${assetBase}/worker.min.js`,
          corePath: assetBase,
          langPath: assetBase,
          // Served uncompressed; the host compresses the transfer (see copy-vendor-assets.mjs).
          gzip: false,
          logger: (m: { status: string; progress: number }) =>
            report?.({ stage: STAGES[m.status] ?? "Reading the page", progress: m.progress ?? 0 }),
        }),
      );
      worker.catch(() => {
        worker = null;
      });
    }
    return worker;
  };

  return {
    async recognize(image, source, onProgress): Promise<OcrResult> {
      report = onProgress;
      onProgress?.({ stage: "Preparing the image", progress: 0 });
      const [canvas, w] = await Promise.all([prepareImage(image), getWorker()]);
      const { data } = await w.recognize(canvas);
      onProgress?.({ stage: "Done", progress: 1 });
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
