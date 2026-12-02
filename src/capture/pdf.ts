import type { CaptureService, OcrLanguage, OcrProgress } from "@/contracts";
import { cleanOcrText } from "./clean";

/** Where `scripts/copy-vendor-assets.mjs` puts the pdf.js worker and its data. */
export const PDF_ASSET_BASE = "/pdf";

/** Pages with less text than this are treated as scanned images and read with OCR. */
export const MIN_TEXT_LAYER_CHARS = 25;

/** Pixel width a scanned page is rendered at before OCR. */
const OCR_RENDER_WIDTH = 1700;

interface TextItemLike {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
  height?: number;
}

/**
 * Joins pdf.js text items into plain text: a line break at each end of line,
 * and a paragraph break when the vertical gap is clearly larger than a line.
 * Pure and safe for any input.
 */
export function joinTextItems(items: readonly TextItemLike[]): string {
  let out = "";
  let lastY: number | null = null;
  let lineHeight = 0;
  for (const item of items) {
    const str = typeof item?.str === "string" ? item.str : "";
    const y = Array.isArray(item?.transform) && Number.isFinite(item.transform[5]) ? item.transform[5] : null;
    const h = Number.isFinite(item?.height) && (item.height ?? 0) > 0 ? (item.height as number) : 0;
    if (str) {
      if (lastY !== null && y !== null && out && !out.endsWith("\n")) {
        // A jump to a new line without an end-of-line marker.
        if (Math.abs(lastY - y) > Math.max(2, (lineHeight || h) * 0.6)) out += "\n";
      }
      if (lastY !== null && y !== null && out.endsWith("\n") && lineHeight > 0 && lastY - y > lineHeight * 1.75) {
        out += "\n";
      }
      out += str;
      if (y !== null) lastY = y;
      if (h > 0) lineHeight = lineHeight ? Math.min(lineHeight, h) * 0.5 + Math.max(lineHeight, h) * 0.5 : h;
    }
    if (item?.hasEOL && !out.endsWith("\n")) out += "\n";
  }
  return out;
}

export interface PdfPage {
  /** 1-based page number. */
  number: number;
  text: string;
  /** 1 for the text layer; OCR confidence (0 to 1) for scanned pages. */
  confidence: number;
  method: "text" | "ocr";
}

export interface PdfProgress {
  page: number;
  pages: number;
  method: "text" | "ocr";
  /** Progress of OCR inside the current scanned page. */
  ocr?: OcrProgress;
}

type PdfJs = typeof import("pdfjs-dist");
type PdfDocument = Awaited<ReturnType<PdfJs["getDocument"]>["promise"]>;

let pdfjs: Promise<PdfJs> | null = null;
const loadPdfJs = () => {
  if (!pdfjs) {
    pdfjs = import("pdfjs-dist").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = `${PDF_ASSET_BASE}/pdf.worker.min.mjs`;
      return lib;
    });
    pdfjs.catch(() => {
      pdfjs = null;
    });
  }
  return pdfjs;
};

export interface OpenedPdf {
  pages: number;
  /** Title from the PDF metadata, if any. */
  title: string | null;
  /** Small picture of page 1, as an object URL. */
  thumbnail(): Promise<string | null>;
  /** Reads pages in order. Stops early when `signal` is aborted. */
  read(options: {
    capture: CaptureService;
    signal?: AbortSignal;
    onProgress?: (p: PdfProgress) => void;
    /** OCR languages for scanned pages. */
    languages?: OcrLanguage[];
  }): AsyncGenerator<PdfPage>;
  close(): Promise<void>;
}

/** Browser only. Opens a PDF with pdf.js (all files served by the app). */
export async function openPdf(data: ArrayBuffer): Promise<OpenedPdf> {
  const lib = await loadPdfJs();
  const task = lib.getDocument({
    data: new Uint8Array(data),
    standardFontDataUrl: `${PDF_ASSET_BASE}/standard_fonts/`,
    cMapUrl: `${PDF_ASSET_BASE}/cmaps/`,
    wasmUrl: `${PDF_ASSET_BASE}/wasm/`,
    disableWorkerRendering: true,
  });
  const doc: PdfDocument = await task.promise;

  const meta = await doc.getMetadata().catch(() => null);
  const info = (meta?.info ?? {}) as { Title?: unknown };
  const title = typeof info.Title === "string" && info.Title.trim() ? info.Title.trim() : null;

  const render = async (pageNumber: number, width: number) => {
    const page = await doc.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(4, width / base.width) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot draw PDF pages.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    page.cleanup();
    return canvas;
  };

  return {
    pages: doc.numPages,
    title,
    async thumbnail() {
      try {
        const canvas = await render(1, 360);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.8));
        return blob ? URL.createObjectURL(blob) : null;
      } catch {
        return null;
      }
    },
    async *read({ capture, signal, onProgress, languages }) {
      for (let n = 1; n <= doc.numPages; n++) {
        if (signal?.aborted) return;
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        page.cleanup();
        const layer = cleanOcrText(joinTextItems(content.items as TextItemLike[]));
        if (layer.replace(/\s/g, "").length >= MIN_TEXT_LAYER_CHARS) {
          onProgress?.({ page: n, pages: doc.numPages, method: "text" });
          yield { number: n, text: layer, confidence: 1, method: "text" };
          continue;
        }
        // No usable text layer: this page is a scan. Render it and read it with OCR.
        onProgress?.({ page: n, pages: doc.numPages, method: "ocr" });
        const canvas = await render(n, OCR_RENDER_WIDTH);
        if (signal?.aborted) return;
        const result = await capture.recognize(
          canvas,
          "upload",
          (ocr) => onProgress?.({ page: n, pages: doc.numPages, method: "ocr", ocr }),
          languages,
        );
        yield { number: n, text: result.text, confidence: result.confidence, method: "ocr" };
      }
    },
    async close() {
      await task.destroy();
    },
  };
}

export function isPdf(file: Blob & { name?: string }): boolean {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name ?? "");
}
