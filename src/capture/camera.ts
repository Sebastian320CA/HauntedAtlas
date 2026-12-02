/** Camera helpers. Browser only, except the pure helpers `describeCameraError` and `isInAppBrowser`. */

export type CameraProblemCode = "blocked" | "none" | "busy" | "unsupported" | "inapp" | "failed";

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
    case "PermissionDeniedError":
    case "SecurityError":
      return {
        code: "blocked",
        title: "The camera is blocked",
        detail: "Allow camera access in your browser settings, or upload a photo of the page instead.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return {
        code: "none",
        title: "No camera found",
        detail: "This device has no usable camera. Upload a photo of the page instead.",
      };
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return {
        code: "busy",
        title: "The camera is busy",
        detail: "Another app may be using it. Close it and try again, or upload a photo.",
      };
    case "InApp":
      return {
        code: "inapp",
        title: "Open this page in your browser",
        detail: "This app's built-in browser cannot use the camera. Open the link in Chrome or Safari, or upload a photo.",
      };
    case "Unsupported":
    case "NotSupportedError":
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

/**
 * True for the built-in browsers of social and chat apps, which often have no camera access
 * for web pages (Instagram, Facebook, Messenger, TikTok, LINE, Snapchat...). Pure.
 */
export function isInAppBrowser(userAgent: string): boolean {
  return /\b(FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Line\/|MicroMessenger|Snapchat|musical_ly|BytedanceWebview|TikTok)\b/i.test(
    userAgent,
  );
}

export function cameraSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

const named = (name: string, message: string) => Object.assign(new Error(message), { name });

/**
 * Constraints to try, best first. Some phones reject a resolution or `facingMode`
 * (OverconstrainedError) or fail to start a high-resolution stream (NotReadableError);
 * the simpler requests usually still work.
 */
const ATTEMPTS: MediaStreamConstraints[] = [
  { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } },
  { audio: false, video: { facingMode: { ideal: "environment" } } },
  { audio: false, video: true },
];

/** Errors worth retrying with simpler constraints. A refusal by the user is not. */
const RETRY = new Set(["OverconstrainedError", "NotReadableError", "TrackStartError", "AbortError", "NotFoundError", "TypeError"]);

async function openStream(): Promise<MediaStream> {
  let last: unknown;
  for (const constraints of ATTEMPTS) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (e) {
      last = e;
      const name = typeof e === "object" && e && "name" in e ? String((e as { name: unknown }).name) : "";
      if (!RETRY.has(name)) throw e;
    }
  }
  throw last;
}

/** Waits until the video knows its size, so a frame can be grabbed. */
function whenSized(video: HTMLVideoElement, ms = 6000): Promise<void> {
  if (video.videoWidth > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      video.removeEventListener("loadedmetadata", done);
      video.removeEventListener("loadeddata", done);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, ms);
    video.addEventListener("loadedmetadata", done);
    video.addEventListener("loadeddata", done);
  });
}

export interface CameraSession {
  stream: MediaStream;
  /** False when the browser refused to autoplay; call `video.play()` from a tap. */
  playing: boolean;
}

/**
 * Opens the rear camera at a resolution good enough to read print.
 * If anything fails after the camera was granted, the camera is released again,
 * so the next attempt does not find it busy.
 */
export async function startCamera(video: HTMLVideoElement): Promise<CameraSession> {
  if (typeof window !== "undefined" && window.isSecureContext === false) throw named("Unsupported", "Camera needs HTTPS");
  if (!cameraSupported()) {
    if (typeof navigator !== "undefined" && isInAppBrowser(navigator.userAgent)) throw named("InApp", "In-app browser");
    throw named("Unsupported", "Camera not supported");
  }
  const stream = await openStream();
  try {
    // iOS Safari only shows a live stream inline when these are set before playing.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("muted", "");
    video.autoplay = true;
    video.srcObject = stream;
    let playing = true;
    try {
      await video.play();
    } catch (e) {
      // Autoplay refused (NotAllowedError) or interrupted (AbortError): the stream is fine,
      // the preview just needs a tap. Anything else is a real failure.
      const name = typeof e === "object" && e && "name" in e ? String((e as { name: unknown }).name) : "";
      if (name !== "NotAllowedError" && name !== "AbortError") throw e;
      playing = false;
    }
    if (playing) await whenSized(video);
    return { stream, playing };
  } catch (e) {
    stopCamera(stream);
    video.srcObject = null;
    throw e;
  }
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
  if (!ctx || canvas.width === 0) throw named("NotReadableError", "The camera has no picture yet.");
  ctx.drawImage(video, 0, 0);
  return canvas;
}
