"use client";

import { useEffect, useRef, useState } from "react";
import { describeCameraError, grabFrame, startCamera, stopCamera, type CameraProblem } from "@/capture";
import { useI18n } from "@/i18n";
import NativeCameraInput from "./NativeCameraInput";
import { CameraIcon, CloseIcon } from "./icons";

interface Props {
  onCapture: (image: Blob) => void;
  onCancel: () => void;
  onError: (problem: CameraProblem) => void;
}

/**
 * Live camera preview with a page guide. Stops every track when it closes.
 * The phone's own camera app is always offered too: it works where a live preview cannot
 * (old browsers, in-app browsers) and takes sharper photos.
 */
export default function CameraView({ onCapture, onCancel, onError }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const native = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [busy, setBusy] = useState(false);
  const { t } = useI18n();
  const handlers = useRef({ onError });

  useEffect(() => {
    handlers.current = { onError };
  }, [onError]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let closed = false;
    const el = video.current;
    if (!el) return;
    startCamera(el)
      .then((session) => {
        if (closed) return stopCamera(session.stream);
        stream = session.stream;
        if (session.playing) setReady(true);
        else setNeedsTap(true);
      })
      .catch((e) => {
        if (!closed) handlers.current.onError(describeCameraError(e));
      });
    return () => {
      closed = true;
      stopCamera(stream);
      if (el) el.srcObject = null;
    };
  }, []);

  const startPreview = () => {
    const el = video.current;
    if (!el) return;
    el.play()
      .then(() => {
        setNeedsTap(false);
        setReady(true);
      })
      .catch((e) => onError(describeCameraError(e)));
  };

  const capture = () => {
    if (!video.current || busy) return;
    setBusy(true);
    try {
      grabFrame(video.current).toBlob(
        (blob) => {
          setBusy(false);
          if (blob) onCapture(blob);
        },
        "image/jpeg",
        0.92,
      );
    } catch (e) {
      setBusy(false);
      onError(describeCameraError(e));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="font-caps text-sm tracking-[0.12em] text-sepia-2">{t("camera.eyebrow")}</p>
        <h2 className="font-display text-[1.75rem] leading-tight text-sepia">{t("camera.title")}</h2>
        <p className="mt-1 text-sepia/85">{t("camera.hint")}</p>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-sepia/30 bg-ink shadow-inner">
        <video
          ref={video}
          className="aspect-[3/4] w-full object-cover"
          autoPlay
          playsInline
          muted
          disablePictureInPicture
          aria-label={t("camera.preview")}
        />
        <div className="pointer-events-none absolute inset-[7%] rounded-md" aria-hidden="true">
          {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map(
            (pos) => (
              <span key={pos} className={`absolute h-8 w-8 border-ember ${pos}`} />
            ),
          )}
        </div>
        {needsTap ? (
          <button
            type="button"
            onClick={startPreview}
            className="absolute inset-0 grid place-items-center bg-ink/60 font-display text-lg text-parchment"
          >
            <span className="flex items-center gap-2 rounded-full border border-gold/60 px-4 py-2">
              <CameraIcon /> {t("camera.tap")}
            </span>
          </button>
        ) : (
          !ready && (
            <p className="absolute inset-0 grid place-items-center font-display text-lg text-parchment/80" role="status">
              {t("camera.waking")}
            </p>
          )
        )}
      </div>

      <div className="flex gap-3">
        <button type="button" className="btn-wax flex-1" onClick={capture} disabled={!ready || busy}>
          <CameraIcon /> {t("camera.read")}
        </button>
        <button type="button" className="btn-quill" onClick={onCancel}>
          <CloseIcon /> {t("camera.cancel")}
        </button>
      </div>

      <p className="text-center text-[0.98rem] text-sepia-2">
        {t("camera.nativeHint")}{" "}
        <button type="button" className="underline decoration-blood/50 underline-offset-4 hover:text-blood" onClick={() => native.current?.click()}>
          {t("camera.native")}
        </button>
      </p>
      <NativeCameraInput ref={native} onPhoto={onCapture} />
    </div>
  );
}
