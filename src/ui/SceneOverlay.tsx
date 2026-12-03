"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";

export interface SceneView {
  /** Picture to show. Without one (or if it fails to load) the sentence is shown as a card. */
  image?: string;
  alt?: string;
  sentence: string;
  /** Language of the sentence, for screen readers. */
  lang: string;
}

/** Covers the globe while a passage without places is read aloud: the picture, or a quiet card. */
export default function SceneOverlay({ scene, onClose }: { scene: SceneView; onClose: () => void }) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  const [failed, setFailed] = useState(false);
  const showImage = !!scene.image && !failed;

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <figure
      className={`absolute inset-0 z-[15] m-0 flex flex-col items-center justify-center bg-ink/90 transition-opacity duration-700 motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
      aria-label={t("scene.label")}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={scene.image}
          alt={scene.alt ?? ""}
          className="h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="max-w-[34rem] px-8 text-center">
          <p aria-hidden="true" className="mb-3 text-3xl text-gold/70">
            ❦
          </p>
          <blockquote lang={scene.lang} className="font-serif text-[1.25rem] italic leading-relaxed text-parchment sm:text-[1.5rem]">
            “{scene.sentence}”
          </blockquote>
        </div>
      )}
      {showImage && (
        <figcaption
          lang={scene.lang}
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent px-5 pb-3 pt-10 text-center font-serif text-[1.02rem] italic leading-snug text-parchment"
        >
          {scene.sentence}
        </figcaption>
      )}
      <button type="button" className="btn-night !min-h-8 absolute right-2.5 top-2.5 !px-2.5 !text-sm" onClick={onClose}>
        {t("scene.close")}
      </button>
    </figure>
  );
}
