"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * Shown only when the app's scripts never start. The banner is part of the
 * server HTML and fades in after a few seconds by CSS alone; once React is
 * running it removes it before it can appear. So a dead page (scripts blocked,
 * wrong address in development, very old browser) explains itself instead of
 * looking normal while nothing responds. Without scripts the language cannot be
 * chosen, so it says it in English and Spanish.
 */
export default function StartupGuard() {
  const running = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  if (running) return null;
  return (
    <div className="startup-guard fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-xl rounded-xl border border-blood/50 bg-ink/95 p-4 text-parchment shadow-2xl backdrop-blur-md sm:bottom-5" role="alert">
      <p className="font-display text-xl">The atlas did not wake up · El atlas no despertó</p>
      <p className="mt-1 text-[1.02rem] leading-relaxed text-mist">
        The page loaded, but its scripts did not start, so buttons and the globe will not respond. Reload the page. If
        you are running it on your computer, open <b className="text-parchment">http://localhost:3000</b>.
      </p>
      <p className="mt-2 text-[1.02rem] leading-relaxed text-mist" lang="es">
        La página cargó, pero sus scripts no arrancaron, así que los botones y el globo no responderán. Recarga la
        página. Si la ejecutas en tu computador, abre <b className="text-parchment">http://localhost:3000</b>.
      </p>
    </div>
  );
}
