export { createMockCaptureService } from "./mock";
export { createTesseractCaptureService, languageKey, OCR_ASSET_BASE } from "./ocr";
export { cleanOcrText } from "./clean";
export { grayscaleContrast, fitSize, prepareImage, MAX_OCR_SIDE } from "./preprocess";
export {
  cameraSupported,
  describeCameraError,
  isInAppBrowser,
  type CameraSession,
  grabFrame,
  startCamera,
  stopCamera,
  type CameraProblem,
  type CameraProblemCode,
} from "./camera";
export { openPdf, isPdf, joinTextItems, MIN_TEXT_LAYER_CHARS, PDF_ASSET_BASE, type OpenedPdf, type PdfPage, type PdfProgress } from "./pdf";
