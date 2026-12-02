/** Camera helpers. Browser only, except `describeCameraError`. */

export type CameraProblemCode = "blocked" | "none" | "busy" | "unsupported" | "failed";

export interface CameraProblem {
  /** Stable id; the UI shows the translated text for it. */
  code: CameraProblemCode;
  title: string;
  detail: string;
}

/** Turns a getUserMedia error into words a reader understands. Pure. */
export function describeCameraError(error: unknown): CameraProblem {
  const name =
    typeof error === "object" && error !== null && "name" in error
      ? String((error as { name: unknown }).name)
      : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return {
        code: "blocked",
        title: "The camera is blocked",
        detail: "Allow camera access in your browser settings, or upload a photo of the page instead.",
      };
    case "NotFoundError":
    case "OverconstrainedError":
      return {
        code: "none",
        title: "No camera found",
        detail: "This device has no usable camera. Upload a photo of the page instead.",
      };
    case "NotReadableError":
    case "AbortError":
      return {
        code: "busy",
        title: "The camera is busy",
        detail: "Another app may be using it. Close it and try again, or upload a photo.",
      };
    case "Unsupported":
      return {
        code: "unsupported",
        title: "No camera in this browser",
        detail: "This browser cannot open the camera here (it needs HTTPS). Upload a photo instead.",
      };
    default:
      return {
        code: "failed",
        title: "The camera did not open",
        detail: "Try again, or upload a photo of the page instead.",
      };
  }
}

export function cameraSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

/** Opens the rear camera at a resolution good enough to read print. */
export async function startCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!cameraSupported()) {
    throw Object.assign(new Error("Camera not supported"), { name: "Unsupported" });
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 1920 },
      height: { ideal: 1080 },
    },
  });
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();
  return stream;
}

export function stopCamera(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((t) => t.stop());
}

/** Copies the current video frame into a canvas. */
export function grabFrame(video: HTMLVideoElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx || canvas.width === 0) throw new Error("The camera has no picture yet.");
  ctx.drawImage(video, 0, 0);
  return canvas;
}
