/**
 * Image preparation before OCR: grayscale plus a contrast stretch between the
 * 2nd and 98th percentile of brightness. Pure function on RGBA pixels.
 */
export function grayscaleContrast(rgba: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length);
  const pixels = Math.floor(rgba.length / 4);
  if (pixels === 0) return out;

  const luma = new Uint8Array(pixels);
  const histogram = new Uint32Array(256);
  for (let i = 0; i < pixels; i++) {
    const o = i * 4;
    const y = Math.round(0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2]);
    luma[i] = y;
    histogram[y]++;
  }

  // low: brightness at the 2nd percentile; high: brightness at the 98th.
  const lowCount = pixels * 0.02;
  const highCount = pixels * 0.98;
  let low = 0;
  let high = 255;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += histogram[v];
    if (acc > lowCount) {
      low = v;
      break;
    }
  }
  acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += histogram[v];
    if (acc >= highCount) {
      high = v;
      break;
    }
  }
  if (high <= low) {
    // Flat image: keep the original brightness.
    low = 0;
    high = 255;
  }
  const scale = 255 / (high - low);

  for (let i = 0; i < pixels; i++) {
    const v = Math.max(0, Math.min(255, Math.round((luma[i] - low) * scale)));
    const o = i * 4;
    out[o] = v;
    out[o + 1] = v;
    out[o + 2] = v;
    out[o + 3] = 255;
  }
  // Any trailing bytes (not a full pixel) are left as zero.
  return out;
}

/** Largest side, in pixels, of the image given to OCR. */
export const MAX_OCR_SIDE = 2000;

/** Size that fits inside `max` on the long edge, keeping the aspect ratio. */
export function fitSize(width: number, height: number, max = MAX_OCR_SIDE) {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const k = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/**
 * Browser only. Decodes an image, scales it to MAX_OCR_SIDE and applies
 * grayscaleContrast. Returns a canvas that Tesseract.js can read directly.
 */
export async function prepareImage(image: Blob | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const source = image instanceof Blob ? await decode(image) : image;
  const { width, height } = fitSize(source.width, source.height);
  if (width === 0) throw new Error("The image is empty.");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot process images.");
  ctx.drawImage(source, 0, 0, width, height);
  if ("close" in source) source.close();
  const data = ctx.getImageData(0, 0, width, height);
  data.data.set(grayscaleContrast(data.data));
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/**
 * Decodes a photo, upright (EXIF orientation applied). Some phone browsers cannot use
 * createImageBitmap for every photo; an <img> element decodes what the browser can show.
 */
async function decode(blob: Blob): Promise<ImageBitmap | HTMLCanvasElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob, { imageOrientation: "from-image" });
    } catch {
      // fall through to <img>
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d")?.drawImage(img, 0, 0);
    return canvas;
  } catch {
    throw new Error("This photo format cannot be read here. Take the photo as JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
