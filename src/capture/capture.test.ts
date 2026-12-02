import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  cleanOcrText,
  createMockCaptureService,
  describeCameraError,
  isInAppBrowser,
  fitSize,
  grayscaleContrast,
} from "./index";

describe("cleanOcrText", () => {
  it("joins broken lines and words, keeps paragraphs", () => {
    const raw = "We came after night-\nfall to Klausen-\nburgh.  Here I\nstopped.\n\n\nBuda-\nPesth seems a wonderful place.";
    expect(cleanOcrText(raw)).toBe(
      "We came after nightfall to Klausenburgh. Here I stopped.\n\nBuda-Pesth seems a wonderful place.",
    );
  });

  it("is idempotent, never throws, never grows, and leaves no double spaces", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 300, unit: fc.constantFrom("a", "B", " ", "-", "\n", "\t", ".", "é", "\r") }), (raw) => {
        const once = cleanOcrText(raw);
        expect(cleanOcrText(once)).toBe(once);
        expect(once.length).toBeLessThanOrEqual(raw.length);
        expect(once).not.toMatch(/ {2}/);
      }),
    );
    fc.assert(
      fc.property(fc.string(), (raw) => {
        expect(cleanOcrText(cleanOcrText(raw))).toBe(cleanOcrText(raw));
      }),
    );
  });
});

describe("grayscaleContrast", () => {
  it("returns opaque gray pixels of the same size for any input", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 4 * 64 }), (bytes) => {
        const out = grayscaleContrast(new Uint8ClampedArray(bytes));
        expect(out.length).toBe(bytes.length);
        for (let i = 0; i + 3 < Math.floor(out.length / 4) * 4; i += 4) {
          expect(out[i]).toBe(out[i + 1]);
          expect(out[i]).toBe(out[i + 2]);
          expect(out[i + 3]).toBe(255);
        }
      }),
    );
  });

  it("stretches a dull page to full contrast", () => {
    const px = (v: number) => [v, v, v, 255];
    const input = new Uint8ClampedArray([...Array(50)].flatMap(() => px(120)).concat([...Array(50)].flatMap(() => px(160))));
    const out = grayscaleContrast(input);
    expect(out[0]).toBe(0);
    expect(out[out.length - 4]).toBe(255);
  });
});

describe("fitSize", () => {
  it("never exceeds the limit and keeps the aspect ratio", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 12000 }), fc.integer({ min: 1, max: 12000 }), (w, h) => {
        const s = fitSize(w, h, 2000);
        expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(2000);
        expect(s.width).toBeGreaterThan(0);
        const k = Math.min(1, 2000 / Math.max(w, h));
        // Each side is the exact scaled size, rounded (and at least 1 px).
        expect(Math.abs(s.width - w * k)).toBeLessThanOrEqual(1);
        expect(Math.abs(s.height - h * k)).toBeLessThanOrEqual(1);
      }),
    );
  });
});

describe("describeCameraError", () => {
  it("explains common camera failures and always offers a way out", () => {
    for (const name of ["NotAllowedError", "NotFoundError", "NotReadableError", "Unsupported", "Weird", ""]) {
      const p = describeCameraError({ name });
      expect(p.title.length).toBeGreaterThan(5);
      expect(p.detail).toMatch(/upload|try again/i);
    }
    expect(describeCameraError(null).title).toBeTruthy();
    expect(describeCameraError({ name: "InApp" }).code).toBe("inapp");
    expect(describeCameraError({ name: "PermissionDeniedError" }).code).toBe("blocked");
  });

  it("spots the built-in browsers of social apps, not real browsers", () => {
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 Instagram 300.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 [FB_IAB/FB4A;FBAV/450.0]")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36")).toBe(false);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});

describe("mock capture", () => {
  it("returns text with a confidence between 0 and 1", async () => {
    const result = await createMockCaptureService().recognize(new Blob(["x"]), "upload");
    expect(result.text.length).toBeGreaterThan(0);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
    expect(result.source).toBe("upload");
  });
});
