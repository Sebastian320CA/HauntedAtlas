# Design: capture and OCR

## Components
- `src/capture/camera.ts`: `startCamera(video)`, `stopCamera(stream)`, `grabFrame(video)`,
  `describeCameraError(error)` (pure, maps DOMException names to user messages).
- `src/capture/preprocess.ts`: `grayscaleContrast(rgba)` (pure, on `Uint8ClampedArray`) and
  `prepareImage(blob)` (browser: decode, scale to 2000 px, apply filter, encode PNG).
- `src/capture/clean.ts`: `cleanOcrText(raw)` (pure).
- `src/capture/ocr.ts`: `createTesseractCaptureService({ assetBase, onProgress })`. Lazily creates
  one Tesseract.js worker (LSTM only, `eng`), then `recognize` → `OcrResult`.

## Offline OCR assets
`scripts/copy-vendor-assets.mjs` runs before `dev` and `build` and copies into `public/ocr/`:
- `tesseract.js/dist/worker.min.js`
- `tesseract.js-core/tesseract-core{,-simd,-relaxedsimd}-lstm.wasm.js`
- `@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz`, **unzipped** to `eng.traineddata`

The model is stored uncompressed and loaded with `gzip: false`: a host that adds
`Content-Encoding: gzip` to `.gz` files would otherwise make the browser unzip it before
Tesseract tries to unzip it again. The host still compresses the transfer.

`public/ocr/` is generated, so it is git-ignored. The worker is created with `workerPath`,
`corePath` and `langPath` pointing there, so there are no CDN requests.

## Preprocessing
Luma `0.299 R + 0.587 G + 0.114 B`, then a linear stretch between the 2nd and 98th percentile.
Alpha set to 255. Pure function, testable with random pixel arrays.

## Properties (fast-check)
- `grayscaleContrast`: output length equals input length; R = G = B; alpha 255; never throws.
- `cleanOcrText`: idempotent; never throws; no double spaces; never longer than the input.

## Verification
`src/capture/ocr.e2e.test.ts` (`npm run test:ocr`) runs the real OCR in Node on the bundled sample pages and checks
that the expected places are found end-to-end (OCR → clean → match).
